#!/usr/bin/env python3
"""qa.py <video.mp4> [--words words.json] [--mood study|isolation|office|night|auto]
             [--telemetry qa_telemetry.json] [--expect-rack-focus] [--out-dir dir] [--strict]
Automated visual + staging + audio QA for story-diorama-studio:
- Mean luma, dark pixels (<40), black point (p2), mean saturation
- Median frame-to-frame change (360x640 grey), near-static %, longest static span (s)
- Prop scale or position jumps (CV spike + 3D telemetry)
- Mesh intersection (3D Box3 telemetry + CV character/desk overlap)
- Cropped focus text (edge sign-plaque crop + 3D telemetry)
- Caption position changes across a shot (outlined-glyph Y tracking + telemetry)
- Weak rack focus (Laplacian sharpness drop on old subject + BokehPass CoC telemetry)
- Side-margin framing check (6% safe margin)
- Audio channels, LUFS, true peak
- Writes contact_sheet_2fps.jpg + qa_report.json
"""
import argparse
import glob
import json
import math
import os
import re
import subprocess
import sys
import tempfile
import numpy as np
from PIL import Image, ImageDraw


def probe_video(path: str):
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_format", "-show_streams", "-of", "json", path],
        text=True,
    )
    info = json.loads(out)
    v = next((s for s in info["streams"] if s["codec_type"] == "video"), None)
    a = next((s for s in info["streams"] if s["codec_type"] == "audio"), None)
    dur = float(info["format"].get("duration", 0.0))
    fps_parts = (v["r_frame_rate"] if v else "30/1").split("/")
    fps = float(fps_parts[0]) / float(fps_parts[1] or 1)
    return {
        "duration": dur,
        "width": int(v["width"]) if v else 0,
        "height": int(v["height"]) if v else 0,
        "fps": fps,
        "audio_channels": int(a["channels"]) if a else 0,
    }


def probe_audio_loudness(path: str):
    res = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", path, "-af", "loudnorm=I=-14:TP=-1:print_format=json", "-f", "null", "-"],
        capture_output=True,
        text=True,
    )
    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", res.stderr, re.S)
    if not m:
        return {}
    d = json.loads(m.group(0))
    return {
        "lufs": float(d.get("input_i", -99)),
        "true_peak_db": float(d.get("input_tp", -99)),
        "lra": float(d.get("input_lra", 0)),
    }


def extract_outlined_caption_box(luma: np.ndarray, h: int, w: int):
    """Isolate the primary white outlined caption text band inside y=[48%..90%]."""
    y0, y1 = int(h * 0.48), int(h * 0.90)
    x0, x1 = int(w * 0.12), int(w * 0.88)
    roi = luma[y0:y1, x0:x1]
    white = roi > 245
    if int(white.sum()) < 50:
        return None
    dark = roi < 42
    dark_near = np.zeros_like(dark)
    for dy in (-5, -3, 3, 5):
        for dx in (-5, -3, 3, 5):
            sy0 = max(0, dy)
            sy1 = roi.shape[0] + min(0, dy)
            sx0 = max(0, dx)
            sx1 = roi.shape[1] + min(0, dx)
            dark_near[sy0:sy1, sx0:sx1] |= dark[sy0 - dy : sy1 - dy, sx0 - dx : sx1 - dx]
    outlined = white & dark_near
    row_counts = outlined.sum(axis=1)
    active_rows = np.where(row_counts >= 8)[0]
    if len(active_rows) < 6:
        return None
    # Group contiguous text rows (gap <= 18px) and keep tight caption band <= 145px tall
    groups = []
    cur = [int(active_rows[0])]
    for r in active_rows[1:]:
        if int(r) - cur[-1] <= 18:
            cur.append(int(r))
        else:
            groups.append(cur)
            cur = [int(r)]
    groups.append(cur)
    valid_groups = [g for g in groups if (g[-1] - g[0]) <= 145 and int(row_counts[g[0] : g[-1] + 1].sum()) >= 95]
    if not valid_groups:
        return None
    # Pick highest pixel-density cluster (caption glyphs vs background edges)
    best = max(valid_groups, key=lambda g: int(row_counts[g[0] : g[-1] + 1].sum()))
    ry0, ry1 = best[0], best[-1]
    sub_mask = outlined[ry0 : ry1 + 1, :]
    oys, oxs = np.where(sub_mask)
    if len(oys) < 95:
        return None
    cy0, cy1 = int(oys.min()) + ry0 + y0, int(oys.max()) + ry0 + y0
    cx0, cx1 = int(oxs.min()) + x0, int(oxs.max()) + x0
    return (cx0, cy0, cx1, cy1, int(np.median(oys) + ry0 + y0))


def laplacian_sharpness(patch: np.ndarray, mask: np.ndarray | None = None) -> float:
    if patch.shape[0] < 4 or patch.shape[1] < 4:
        return 0.0
    lap = np.abs(
        4.0 * patch[1:-1, 1:-1]
        - patch[:-2, 1:-1]
        - patch[2:, 1:-1]
        - patch[1:-1, :-2]
        - patch[1:-1, 2:]
    )
    if mask is not None:
        m = mask[1:-1, 1:-1] & mask[:-2, 1:-1] & mask[2:, 1:-1] & mask[1:-1, :-2] & mask[1:-1, 2:]
        return float(lap[m].mean()) if m.any() else 0.0
    return float(lap.mean())


def analyze_frames(video_path: str, words_path: str | None, out_dir: str, fps: float, expect_rack_focus: bool, start_sec: float = 0.0):
    os.makedirs(out_dir, exist_ok=True)
    words = []
    if words_path and os.path.exists(words_path):
        with open(words_path, "r", encoding="utf-8") as f:
            words = json.load(f)

    with tempfile.TemporaryDirectory() as td:
        subprocess.run(
            ["ffmpeg", "-v", "error", "-i", video_path, f"{td}/full_%04d.png"],
            check=True,
        )
        full_paths = sorted(glob.glob(f"{td}/full_*.png"))
        if not full_paths:
            raise RuntimeError(f"No frames extracted from {video_path}")

        lumas, darks, p2s, p50s, sats = [], [], [], [], []
        grays_360 = []
        bot_patches = []
        bot_sharpness = []
        center_sharpness = []
        margin_intrusions = []
        caption_overlaps = []
        caption_ys = []
        cropped_signs = []
        partial_edge_heads = []
        translucent_chars = []

        base_luma = None
        for idx, p in enumerate(full_paths):
            im = Image.open(p).convert("RGB")
            w, h = im.size
            arr = np.asarray(im, np.float32)
            r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
            luma = 0.299 * r + 0.587 * g + 0.114 * b
            if base_luma is None:
                base_luma = luma
            elif grays_360 and float(np.abs(np.asarray(im.resize((360, 640), Image.Resampling.BILINEAR).convert("L"), np.float32) - grays_360[-1]).mean()) > 18.0:
                base_luma = luma
            mx = np.maximum(np.maximum(r, g), b)
            mn = np.minimum(np.minimum(r, g), b)
            sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6) * 255.0, 0.0)

            lumas.append(float(luma.mean()))
            darks.append(float((luma < 40).mean() * 100.0))
            p2s.append(float(np.percentile(luma, 2)))
            p50s.append(float(np.percentile(luma, 50)))
            sats.append(float(sat.mean()))

            g360 = np.asarray(im.resize((360, 640), Image.Resampling.BILINEAR).convert("L"), np.float32)
            grays_360.append(g360)

            by0, by1 = int(h * 0.66), int(h * 0.94)
            bx0, bx1 = int(w * 0.15), int(w * 0.85)
            bot = luma[by0:by1, bx0:bx1]
            bot_nocap = np.where(bot > 235, np.median(bot), bot)
            bot_patches.append(bot_nocap)

            # 6% side-margin framing check in hero vertical band (18%..72% height)
            y0, y1 = int(h * 0.18), int(h * 0.72)
            m6 = int(w * 0.06)
            ink_mask = luma[y0:y1, :] < 35
            edge_touch = (ink_mask[:, :m6].mean() + ink_mask[:, w - m6 :].mean()) * 0.5
            margin_intrusions.append(float(edge_touch))

            # Cropped yellow/cream sign plaque touching outer 1.5% side edges in upper/mid frame (20%..78%)
            sy0, sy1 = int(h * 0.20), int(h * 0.78)
            edge_w = max(8, int(w * 0.015))
            for side_name, sl in [("left", arr[sy0:sy1, :edge_w]), ("right", arr[sy0:sy1, w - edge_w :])]:
                sr, sg, sb = sl[..., 0], sl[..., 1], sl[..., 2]
                sign_px = (sr > 205) & (sg > 180) & (sb < 155)
                dark_txt = (sr < 50) & (sg < 50) & (sb < 50)
                if sign_px.mean() > 0.025 and dark_txt.mean() > 0.004:
                    cropped_signs.append((idx, side_name, round(float(sign_px.mean()), 3)))

            # Caption position & collision tracking (pad -0.04s/+0.08s so first caption frame is always checked)
            t = start_sec + idx / max(1.0, fps)
            has_word = any(wd["start"] - 0.04 <= t <= wd["end"] + 0.08 for wd in words) if words else True
            cbox = extract_outlined_caption_box(luma, h, w) if has_word else None
            bot_mask = np.ones_like(bot, dtype=bool)
            if cbox:
                cx0, cy0, cx1, cy1, cmed = cbox
                caption_ys.append((idx, cmed, cy0, cy1))
                # Exclude 2D HTML caption + outline halo so only 3D scene sharpness is measured
                mx0, mx1 = max(0, cx0 - 12 - bx0), min(bx1 - bx0, cx1 + 12 - bx0)
                my0, my1 = max(0, cy0 - 12 - by0), min(by1 - by0, cy1 + 12 - by0)
                if mx1 > mx0 and my1 > my0:
                    bot_mask[my0:my1, mx0:mx1] = False
                sub = arr[max(0, cy0 - 6) : min(h, cy1 + 6), max(0, cx0 - 6) : min(w, cx1 + 6)]
                sub_r, sub_g, sub_b = sub[..., 0], sub[..., 1], sub[..., 2]
                sign_gold = (sub_r > 200) & (sub_g > 160) & (sub_b < 130) & ~((sub_r > 240) & (sub_g > 240) & (sub_b > 240))
                if sign_gold.mean() > 0.12:
                    caption_overlaps.append((round(t, 2), round(float(sign_gold.mean()), 3)))
            bot_sharpness.append(laplacian_sharpness(bot, bot_mask))

            # Center/upper-center subject sharpness (for new-subject clarity after rack focus / cut)
            cy0_s, cy1_s = int(h * 0.22), int(h * 0.62)
            cx0_s, cx1_s = int(w * 0.18), int(w * 0.82)
            ctr = luma[cy0_s:cy1_s, cx0_s:cx1_s]
            ctr_mask = np.ones_like(ctr, dtype=bool)
            if cbox:
                cmx0, cmx1 = max(0, cbox[0] - 12 - cx0_s), min(cx1_s - cx0_s, cbox[2] + 12 - cx0_s)
                cmy0, cmy1 = max(0, cbox[1] - 12 - cy0_s), min(cy1_s - cy0_s, cbox[3] + 12 - cy0_s)
                if cmx1 > cmx0 and cmy1 > cmy0:
                    ctr_mask[cmy0:cmy1, cmx0:cmx1] = False
            center_sharpness.append(laplacian_sharpness(ctr, ctr_mask))

            # Edge-poking partial head detection (bottom 12% strip with warm character head skin + dark ink)
            earr = arr[int(h * 0.88) : h, int(w * 0.20) : int(w * 0.80)]
            eluma = luma[int(h * 0.88) : h, int(w * 0.20) : int(w * 0.80)]
            eskin = (
                (earr[..., 0] > 205)
                & (earr[..., 1] > 180)
                & (earr[..., 2] > 165)
                & ((earr[..., 0] - earr[..., 2]) >= 10)
                & ((earr[..., 0] - earr[..., 2]) < 55)
            ).mean()
            eink = (eluma < 45).mean()
            if eskin > 0.04 and eink > 0.015:
                partial_edge_heads.append((idx, "bottom", round(float(eskin), 3), round(float(eink), 3)))

            # Half-transparent character detection on moving entry regions (pale head + washed ink without crisp dark ink)
            for side_tag, dx_a, dx_b in [("left", 0, int(w * 0.28)), ("right", int(w * 0.72), w)]:
                darr = arr[int(h * 0.34) : int(h * 0.56), dx_a:dx_b]
                dluma = luma[int(h * 0.34) : int(h * 0.56), dx_a:dx_b]
                dbase = base_luma[int(h * 0.34) : int(h * 0.56), dx_a:dx_b]
                dmotion = (np.abs(dluma - dbase) > 10.0).mean()
                if dmotion < 0.04:
                    continue
                dskin = ((darr[..., 0] > 165) & (darr[..., 1] > 155) & (darr[..., 2] > 135) & ((darr[..., 0] - darr[..., 2]) < 55)).mean()
                ddark = (dluma < 40).mean()
                dwash = ((dluma >= 45) & (dluma < 110)).mean()
                if dskin > 0.015 and dwash > 0.08 and ddark < 0.008 and dwash > 8.0 * max(ddark, 1e-4):
                    translucent_chars.append((idx, side_tag, round(float(dskin), 3), round(float(dwash), 3), round(float(ddark), 4)))

        diffs = [float(np.abs(grays_360[i] - grays_360[i - 1]).mean()) for i in range(1, len(grays_360))]
        bot_diffs = [float(np.abs(bot_patches[i] - bot_patches[i - 1]).mean()) for i in range(1, len(bot_patches))]
        near_static_pct = float((np.array(diffs) < 0.5).mean() * 100.0) if diffs else 0.0

        # Detect isolated prop scale/position jump spikes in lower third (not hard cuts)
        prop_jump_spikes = []
        for i in range(2, len(bot_diffs) - 2):
            if diffs[i] > 18.0:
                continue  # whole-frame cut
            neighbors = bot_diffs[max(0, i - 4) : i] + bot_diffs[i + 1 : min(len(bot_diffs), i + 5)]
            loc_med = float(np.median(neighbors)) if neighbors else 1.0
            if bot_diffs[i] > max(12.0, loc_med * 3.2):
                prop_jump_spikes.append((i + 1, round(bot_diffs[i], 2), round(loc_med, 2)))

        # Caption position jump inside same shot (split at hard cuts diffs[i] > 18)
        shot_breaks = {i + 1 for i, d in enumerate(diffs) if d > 18.0}
        cap_jumps = []
        if caption_ys:
            seg = [caption_ys[0]]
            segs = [seg]
            for item in caption_ys[1:]:
                if any(b <= item[0] and b > seg[-1][0] for b in shot_breaks):
                    seg = [item]
                    segs.append(seg)
                else:
                    seg.append(item)
            for s_idx, s_items in enumerate(segs):
                ys = [x[1] for x in s_items]
                span = max(ys) - min(ys)
                if span > 18:
                    cap_jumps.append({"shot": s_idx, "y_min": min(ys), "y_max": max(ys), "span_px": span})

        # Rack focus blur check on foreground/old subject region
        n_head = min(15, max(5, len(bot_sharpness) // 5))
        n_tail = min(20, max(5, len(bot_sharpness) // 4))
        sharp_start = float(np.mean(bot_sharpness[:n_head])) if bot_sharpness else 0.0
        sharp_end = float(np.mean(bot_sharpness[-n_tail:])) if bot_sharpness else 0.0
        center_sharp_end = float(np.mean(center_sharpness[-n_tail:])) if center_sharpness else 0.0
        # On a hard-cut close-up shot (no foreground object left in tail), compare background/lower zone vs sharp center target
        tail_has_cut = any(b >= max(0, len(bot_sharpness) - n_tail - 12) for b in shot_breaks)
        sharp_ref = max(sharp_start, center_sharp_end) if (shot_breaks and not tail_has_cut) else sharp_start
        sharp_ratio = round(sharp_end / max(sharp_ref, 1e-3), 3)

        # Longest consecutive static span (< 0.5)
        max_run = 0
        cur_run = 0
        for d in diffs:
            if d < 0.5:
                cur_run += 1
                max_run = max(max_run, cur_run)
            else:
                cur_run = 0
        max_static_span_sec = round(max_run / max(1.0, fps), 2)

        # Build 2 fps contact sheet
        step = max(1, int(round(fps / 2.0)))
        picks = list(range(0, len(full_paths), step))
        cols = min(5, max(1, len(picks)))
        rows = math.ceil(len(picks) / cols)
        tw, th = 270, 480
        sheet = Image.new("RGB", (cols * tw, rows * (th + 24)), (14, 16, 22))
        draw = ImageDraw.Draw(sheet)
        for j, fi in enumerate(picks):
            r_idx, c_idx = divmod(j, cols)
            tile = Image.open(full_paths[fi]).convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)
            x0, y0 = c_idx * tw, r_idx * (th + 24)
            sheet.paste(tile, (x0, y0 + 24))
            draw.text((x0 + 8, y0 + 5), f"f{fi} ({fi / fps:.2f}s) L:{lumas[fi]:.0f}", fill=(240, 240, 240))
        sheet_path = os.path.join(out_dir, "contact_sheet_2fps.jpg")
        sheet.save(sheet_path, quality=90)

    return {
        "frame_count": len(full_paths),
        "mean_luma": round(float(np.mean(lumas)), 2),
        "dark_lt40_pct": round(float(np.mean(darks)), 2),
        "black_p2": round(float(np.mean(p2s)), 2),
        "median_p50": round(float(np.mean(p50s)), 2),
        "mean_sat": round(float(np.mean(sats)), 2),
        "median_frame_change": round(float(np.median(diffs)), 2) if diffs else 0.0,
        "mean_frame_change": round(float(np.mean(diffs)), 2) if diffs else 0.0,
        "near_static_pct": round(near_static_pct, 2),
        "max_static_span_sec": max_static_span_sec,
        "max_margin_ink_frac": round(max(margin_intrusions) if margin_intrusions else 0.0, 3),
        "prop_jump_spikes": prop_jump_spikes[:8],
        "caption_position_jumps": cap_jumps,
        "cropped_edge_signs": cropped_signs[:8],
        "caption_sign_overlaps": caption_overlaps[:8],
        "fg_sharpness_start": round(sharp_start, 2),
        "fg_sharpness_end": round(sharp_end, 2),
        "fg_sharpness_ratio": sharp_ratio,
        "center_sharp_end": round(center_sharp_end, 2),
        "partial_edge_heads": partial_edge_heads[:10],
        "translucent_characters": translucent_chars[:10],
        "expect_rack_focus": expect_rack_focus,
        "contact_sheet": sheet_path,
    }


def analyze_telemetry(telemetry_path: str):
    with open(telemetry_path, "r", encoding="utf-8") as f:
        tel = json.load(f)
    errs = []
    if tel.get("propJumps"):
        errs.append(f"TELEM_PROP_JUMP: {tel['propJumps'][:3]}")
    if tel.get("meshIntersections"):
        errs.append(f"MESH_INTERSECTION: {tel['meshIntersections'][:3]}")
    if tel.get("croppedFocusText"):
        errs.append(f"CROPPED_FOCUS_TEXT: {tel['croppedFocusText'][:3]}")
    if tel.get("captionJumps"):
        errs.append(f"TELEM_CAPTION_JUMP: {tel['captionJumps'][:3]}")
    if tel.get("weakRackFocus"):
        errs.append(f"TELEM_WEAK_RACK_FOCUS: {tel['weakRackFocus'][:3]}")
    if tel.get("rackFocusFollowErrors"):
        errs.append(f"RACK_FOCUS_DRIFT: {tel['rackFocusFollowErrors'][:3]}")
    return tel, errs


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video", help="Path to MP4 video")
    ap.add_argument("--words", default=None, help="Optional words.json path")
    ap.add_argument("--mood", default="auto", choices=["auto", "study", "isolation", "office", "night"])
    ap.add_argument("--telemetry", default=None, help="Optional 3D qa_telemetry.json path")
    ap.add_argument("--expect-rack-focus", action="store_true", help="Assert old foreground subject blurs")
    ap.add_argument("--start-sec", type=float, default=0.0, help="Start timestamp (sec) if video is a frame slice")
    ap.add_argument("--out-dir", default=None, help="Output dir for contact_sheet_2fps.jpg and qa_report.json")
    ap.add_argument("--strict", action="store_true", help="Exit non-zero if any P0/look threshold fails")
    args = ap.parse_args()

    out_dir = args.out_dir or os.path.join(os.path.dirname(os.path.abspath(args.video)), "qa_out")
    vinfo = probe_video(args.video)
    ainfo = probe_audio_loudness(args.video)
    fstats = analyze_frames(args.video, args.words, out_dir, vinfo["fps"], args.expect_rack_focus, args.start_sec)

    luma_min = 105.0 if args.mood == "study" else (95.0 if args.mood == "night" else 115.0)
    dark_max = 15.0 if args.mood == "study" else (20.0 if args.mood == "night" else 12.0)

    errors = []
    if fstats["mean_luma"] < luma_min:
        errors.append(f"LOW_LUMA: {fstats['mean_luma']} < {luma_min}")
    if fstats["dark_lt40_pct"] > dark_max:
        errors.append(f"TOO_DARK: {fstats['dark_lt40_pct']}% > {dark_max}%")
    if fstats["mean_sat"] > 130.0:
        errors.append(f"HIGH_SAT: {fstats['mean_sat']} > 130")
    if fstats["max_static_span_sec"] > 2.5:
        errors.append(f"STATIC_SPAN: {fstats['max_static_span_sec']}s > 2.5s")
    if fstats["prop_jump_spikes"]:
        errors.append(f"PROP_SCALE_OR_POS_JUMP: {fstats['prop_jump_spikes']}")
    if fstats["caption_position_jumps"]:
        errors.append(f"CAPTION_POSITION_JUMP: {fstats['caption_position_jumps']}")
    if fstats["cropped_edge_signs"] and not args.telemetry:
        errors.append(f"CROPPED_FOCUS_TEXT: {fstats['cropped_edge_signs']}")
    if fstats["caption_sign_overlaps"]:
        errors.append(f"CAPTION_COLLISION: {len(fstats['caption_sign_overlaps'])} frames overlap sign")
    if args.expect_rack_focus and fstats["fg_sharpness_ratio"] > 0.72:
        errors.append(f"WEAK_RACK_FOCUS: fg sharpness ratio {fstats['fg_sharpness_ratio']} > 0.72")
    if args.expect_rack_focus and fstats["center_sharp_end"] < 2.1:
        errors.append(f"NEW_SUBJECT_BLURRED: center sharpness {fstats['center_sharp_end']} < 2.1")
    if len(fstats["partial_edge_heads"]) >= 3:
        errors.append(f"PARTIAL_EDGE_HEAD: {len(fstats['partial_edge_heads'])} frames {fstats['partial_edge_heads'][:3]}")
    if len(fstats["translucent_characters"]) >= 2:
        errors.append(f"TRANSLUCENT_CHARACTER: {len(fstats['translucent_characters'])} frames {fstats['translucent_characters'][:3]}")
    if vinfo["audio_channels"] and vinfo["audio_channels"] < 2:
        errors.append(f"MONO_AUDIO: {vinfo['audio_channels']}ch (expected stereo)")

    telem_summary = None
    if args.telemetry and os.path.exists(args.telemetry):
        tel, tel_errs = analyze_telemetry(args.telemetry)
        errors.extend(tel_errs)
        telem_summary = {k: tel.get(k) for k in ["propJumps", "meshIntersections", "croppedFocusText", "captionJumps", "weakRackFocus"]}

    report = {
        "video": args.video,
        "mood": args.mood,
        **vinfo,
        **ainfo,
        **fstats,
        "telemetry": telem_summary,
        "errors": errors,
        "passed": len(errors) == 0,
    }
    report_path = os.path.join(out_dir, "qa_report.json")
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)

    print(json.dumps(report, indent=2))
    if args.strict and errors:
        sys.exit(1)


if __name__ == "__main__":
    main()
