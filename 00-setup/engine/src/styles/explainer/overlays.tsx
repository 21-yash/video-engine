// explainer-shorts-studio 2D UI overlay layers:
// 1. ExplainerCaptions (calm layer: 1-2 words, white Poppins SemiBold, ~70% height, soft shadow, NO bounce)
// 2. ExplainerLabels (loud layer: chunky rounded Fredoka/Lilita One, category colors, #2a1a1a outline, 8-frame pop-in)
// 3. ExplainerCounters & PinTiles (3-step discrete counters with shake & unit below)
// 4. ExplainerGauges (in-HUD dial with overshoot needle & handle watermark)
// 5. ExplainerIcons (red X, red ?, arrows, stopwatch <1 ms, rewind <<, starburst, sparkles, cartoon eyes, thought bubble, check)
import React from "react";
import { Easing, interpolate } from "remotion";
import { WordTiming } from "../captions";
import {
  EXPLAINER_T,
  ExplainerCounterSpec,
  ExplainerGaugeSpec,
  ExplainerIconSpec,
  ExplainerLabelSpec,
} from "./tokens";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const backOut = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

/** Groups words into 1-2 word beats (up to 3 short function words) per 07_CAPTIONS_LABELS_UI.md. */
function buildExplainerCaptionChunks(words: WordTiming[]): { text: string; start: number; end: number }[] {
  const chunks: { text: string; start: number; end: number }[] = [];
  const SHORT_FN = new Set(["a", "an", "the", "is", "it", "in", "on", "to", "of", "and", "or", "so", "but", "not", "at"]);
  let i = 0;
  while (i < words.length) {
    const w0 = words[i];
    const w1 = words[i + 1];
    const clean0 = w0.word.toLowerCase().replace(/[^a-z0-9']/g, "");
    const clean1 = w1?.word.toLowerCase().replace(/[^a-z0-9']/g, "") ?? "";
    const hasPunct0 = /[.,!?;:—]$/.test(w0.word);

    if (
      w1 &&
      !w0.breakAfter &&
      !hasPunct0 &&
      w1.start - w0.end < 0.08 &&
      (w0.word.length + w1.word.length <= 13 || SHORT_FN.has(clean0) || SHORT_FN.has(clean1))
    ) {
      const w2 = words[i + 2];
      const hasPunct1 = /[.,!?;:—]$/.test(w1.word);
      if (
        w2 &&
        !w1.breakAfter &&
        !hasPunct1 &&
        w2.start - w1.end < 0.06 &&
        SHORT_FN.has(clean0) &&
        w0.word.length + w1.word.length + w2.word.length <= 14
      ) {
        chunks.push({ text: `${w0.word} ${w1.word} ${w2.word}`, start: w0.start, end: w2.end });
        i += 3;
      } else {
        chunks.push({ text: `${w0.word} ${w1.word}`, start: w0.start, end: w1.end });
        i += 2;
      }
    } else {
      chunks.push({ text: w0.word, start: w0.start, end: w0.end });
      i += 1;
    }
  }
  return chunks;
}

/** Calm caption layer at ~70% height: 1-2 words, white Poppins SemiBold, crisp shadow + thin 3px stroke, zero bounce. Auto-hidden in 16:9. */
export const ExplainerCaptions: React.FC<{
  words: WordTiming[];
  s: number;
  width: number;
  height: number;
}> = ({ words, s, width, height }) => {
  const chunks = React.useMemo(() => buildExplainerCaptionChunks(words ?? []), [words]);
  if (width >= height || !words || words.length === 0) return null;
  let activeIdx = -1;
  for (let i = 0; i < chunks.length; i++) {
    if (s >= chunks[i].start - 0.02) activeIdx = i;
  }
  if (activeIdx < 0) return null;
  const cur = chunks[activeIdx];
  const next = chunks[activeIdx + 1];
  const endCutoff = Math.min(cur.end + 0.35, next ? next.start - 0.01 : 1e9);
  if (s > endCutoff) return null;

  const k = width / 1080;
  const display = cur.text.replace(/[.,!?;:"\u201c\u201d]/g, "");
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: height * 0.70,
        transform: "translateY(-50%)",
        textAlign: "center",
        pointerEvents: "none",
        padding: `0 ${64 * k}px`,
      }}
    >
      <span
        style={{
          fontFamily: EXPLAINER_T.font.caption,
          fontWeight: 700,
          fontSize: 50 * k,
          lineHeight: 1.12,
          color: EXPLAINER_T.captionWhite,
          WebkitTextStroke: `${(3 * k).toFixed(2)}px #1c1a24`,
          paintOrder: "stroke fill",
          textShadow: `0 ${(3 * k).toFixed(2)}px ${(7 * k).toFixed(2)}px rgba(0, 0, 0, 0.68), 0 ${(1.5 * k).toFixed(2)}px ${(2.5 * k).toFixed(2)}px rgba(28, 26, 36, 0.48)`,
          letterSpacing: 0.2 * k,
        }}
      >
        {display}
      </span>
    </div>
  );
};

/** Loud pop-up term labels: Fredoka/Lilita One, category fill, #2a1a1a stroke + shadow, 8f back-out pop-in. */
export const ExplainerLabels: React.FC<{
  labels?: ExplainerLabelSpec[];
  s: number;
  width: number;
  height: number;
}> = ({ labels = [], s, width, height }) => {
  return (
    <>
      {labels.map((lb, idx) => {
        if (s < lb.t0 || s > lb.t1) return null;
        const age = s - lb.t0;
        const rem = lb.t1 - s;
        const popU = Math.min(1, age / EXPLAINER_T.timing.labelPopInS);
        const fadeU = rem < EXPLAINER_T.timing.labelFadeOutS ? rem / EXPLAINER_T.timing.labelFadeOutS : 1;

        const scale = (popU < 1 ? backOut(popU) : 1) * (0.85 + 0.15 * fadeU);
        const rotDeg = popU < 1 ? (1 - popU) * -5 : 0;
        const [xp, yp] = lb.posPct ?? [50, 22];
        const fill = EXPLAINER_T.categories[lb.category] ?? EXPLAINER_T.categories.object;
        const labelPx = Math.round(height * 0.056);
        const strokePx = Math.max(4, Math.round(labelPx * 0.105));
        const shadowY = Math.max(2.5, Math.round(labelPx * 0.048));
        const subPx = Math.max(18, Math.round(labelPx * 0.36));
        const subStrokePx = Math.max(3, Math.round(subPx * 0.16));

        let shownText = lb.text;
        if (lb.typewriter) {
          const count = Math.max(1, Math.min(lb.text.length, Math.floor(age * 16) + 1));
          shownText = lb.text.slice(0, count);
        }

        const crossP = lb.crossOutAt !== undefined && s >= lb.crossOutAt
          ? Math.min(1, (s - lb.crossOutAt) / EXPLAINER_T.timing.redXDrawS)
          : 0;
        const xStroke = Math.max(7, Math.round(labelPx * 0.17));
        const xOutline = xStroke + Math.max(4, Math.round(labelPx * 0.08));
        const arrowSize = Math.round(labelPx * 0.56);

        return (
          <div
            key={lb.id ?? `lb-${idx}`}
            style={{
              position: "absolute",
              left: `${xp}%`,
              top: `${yp}%`,
              transform: `translate(-50%, -50%) scale(${scale.toFixed(4)}) rotate(${rotDeg.toFixed(2)}deg)`,
              opacity: fadeU,
              textAlign: "center",
              pointerEvents: "none",
              overflow: "visible",
            }}
          >
            {lb.arrow === "up" && (
              <svg
                width={arrowSize}
                height={Math.round(arrowSize * 1.2)}
                viewBox="0 0 52 64"
                style={{
                  display: "block",
                  margin: `0 auto ${Math.round(labelPx * (lb.sparkles ? 0.36 : 0.06))}px`,
                  overflow: "visible",
                }}
              >
                <path
                  d="M20 60 H32 V28 H44 L26 6 L8 28 H20 Z"
                  fill={fill}
                  stroke={EXPLAINER_T.outlineDark}
                  strokeWidth={5}
                  strokeLinejoin="round"
                />
              </svg>
            )}

            <div style={{ display: "inline-flex", alignItems: "center", gap: Math.round(labelPx * 0.14), overflow: "visible" }}>
              {lb.arrow === "left" && (
                <svg width={Math.round(arrowSize * 1.2)} height={arrowSize} viewBox="0 0 64 52" style={{ overflow: "visible", flexShrink: 0 }}>
                  <path
                    d="M60 20 V32 H28 V44 L6 26 L28 8 V20 Z"
                    fill={fill}
                    stroke={EXPLAINER_T.outlineDark}
                    strokeWidth={5}
                    strokeLinejoin="round"
                  />
                </svg>
              )}

              <div
                style={{
                  position: "relative",
                  display: "inline-block",
                  padding: `${Math.round(labelPx * 0.04)}px ${Math.round(labelPx * 0.08)}px`,
                  overflow: "visible",
                }}
              >
                <div
                  style={{
                    fontFamily: EXPLAINER_T.font.label,
                    fontWeight: 700,
                    fontSize: labelPx,
                    lineHeight: 1.04,
                    color: fill,
                    WebkitTextStroke: `${strokePx}px ${EXPLAINER_T.outlineDark}`,
                    paintOrder: "stroke fill",
                    filter: `drop-shadow(0px ${shadowY}px 0px ${EXPLAINER_T.outlineDark})`,
                    whiteSpace: "nowrap",
                    letterSpacing: Math.max(0.5, Math.round(labelPx * 0.01)),
                  }}
                >
                  {shownText}
                </div>

                {lb.sparkles && (
                  <svg
                    width={Math.round(labelPx * 1.8)}
                    height={Math.round(labelPx * 0.54)}
                    viewBox="-90 -44 180 54"
                    style={{
                      position: "absolute",
                      left: "50%",
                      bottom: "100%",
                      marginBottom: Math.max(2, Math.round(labelPx * 0.03)),
                      transform: `translateX(-50%) scale(${Math.min(1, popU * 1.15).toFixed(3)})`,
                      overflow: "visible",
                      pointerEvents: "none",
                    }}
                  >
                    {[
                      { x1: -44, y1: 6, x2: -60, y2: -18 },
                      { x1: 0, y1: 2, x2: 0, y2: -26 },
                      { x1: 44, y1: 6, x2: 60, y2: -18 },
                    ].map((tk, si) => (
                      <g key={si}>
                        <line
                          x1={tk.x1}
                          y1={tk.y1}
                          x2={tk.x2}
                          y2={tk.y2}
                          stroke={EXPLAINER_T.outlineDark}
                          strokeWidth={12}
                          strokeLinecap="round"
                        />
                        <line
                          x1={tk.x1}
                          y1={tk.y1}
                          x2={tk.x2}
                          y2={tk.y2}
                          stroke="#f6c744"
                          strokeWidth={6.5}
                          strokeLinecap="round"
                        />
                      </g>
                    ))}
                  </svg>
                )}

                {crossP > 0 && (
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    style={{
                      position: "absolute",
                      left: "-4%",
                      top: "-4%",
                      width: "108%",
                      height: "108%",
                      overflow: "visible",
                      pointerEvents: "none",
                    }}
                  >
                    <line
                      x1={4}
                      y1={12}
                      x2={4 + 92 * Math.min(1, crossP * 2)}
                      y2={12 + 76 * Math.min(1, crossP * 2)}
                      stroke={EXPLAINER_T.outlineDark}
                      strokeWidth={xOutline}
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                    />
                    <line
                      x1={4}
                      y1={12}
                      x2={4 + 92 * Math.min(1, crossP * 2)}
                      y2={12 + 76 * Math.min(1, crossP * 2)}
                      stroke={EXPLAINER_T.icons.redX}
                      strokeWidth={xStroke}
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                    />
                    {crossP > 0.5 && (
                      <>
                        <line
                          x1={95}
                          y1={11}
                          x2={95 - 91 * Math.min(1, (crossP - 0.5) * 2)}
                          y2={11 + 78 * Math.min(1, (crossP - 0.5) * 2)}
                          stroke={EXPLAINER_T.outlineDark}
                          strokeWidth={xOutline}
                          strokeLinecap="round"
                          vectorEffect="non-scaling-stroke"
                        />
                        <line
                          x1={95}
                          y1={11}
                          x2={95 - 91 * Math.min(1, (crossP - 0.5) * 2)}
                          y2={11 + 78 * Math.min(1, (crossP - 0.5) * 2)}
                          stroke={EXPLAINER_T.icons.redX}
                          strokeWidth={xStroke}
                          strokeLinecap="round"
                          vectorEffect="non-scaling-stroke"
                        />
                      </>
                    )}
                  </svg>
                )}
              </div>

              {lb.arrow === "right" && (
                <svg width={Math.round(arrowSize * 1.2)} height={arrowSize} viewBox="0 0 64 52" style={{ overflow: "visible", flexShrink: 0 }}>
                  <path
                    d="M4 20 V32 H36 V44 L58 26 L36 8 V20 Z"
                    fill={fill}
                    stroke={EXPLAINER_T.outlineDark}
                    strokeWidth={5}
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </div>

            {lb.subText && (
              <div
                style={{
                  marginTop: Math.max(4, Math.round(labelPx * 0.06)),
                  fontFamily: EXPLAINER_T.font.caption,
                  fontWeight: 700,
                  fontSize: subPx,
                  color: "#fdf9f6",
                  WebkitTextStroke: `${subStrokePx}px ${EXPLAINER_T.outlineDark}`,
                  paintOrder: "stroke fill",
                }}
              >
                {lb.subText}
              </div>
            )}

            {lb.arrow === "down" && (
              <svg
                width={arrowSize}
                height={Math.round(arrowSize * 1.2)}
                viewBox="0 0 52 64"
                style={{ display: "block", margin: `${Math.round(labelPx * 0.06)}px auto 0`, overflow: "visible" }}
              >
                <path
                  d="M20 4 H32 V36 H44 L26 58 L8 36 H20 Z"
                  fill={fill}
                  stroke={EXPLAINER_T.outlineDark}
                  strokeWidth={5}
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </div>
        );
      })}
    </>
  );
};

/** 3-step discrete counters & 4-digit PIN tile rows. */
export const ExplainerCounters: React.FC<{
  counters?: ExplainerCounterSpec[];
  s: number;
  width: number;
  height: number;
}> = ({ counters = [], s, width, height }) => {
  const k = width / 1080;
  return (
    <>
      {counters.map((ct, idx) => {
        const firstT = ct.steps[0]?.t ?? ct.pinTiles?.[0]?.t ?? 0;
        if (s < firstT || s > ct.t1) return null;
        const [xp, yp] = ct.posPct ?? [50, 18];

        let activeStep = ct.steps[0];
        for (const st of ct.steps) {
          if (s >= st.t) activeStep = st;
        }
        const ageStep = activeStep ? s - activeStep.t : 1;
        const shake = activeStep && ageStep < EXPLAINER_T.timing.counterStepS ? Math.sin(ageStep * 90) * 4 * k : 0;

        let activePin = ct.pinTiles?.[0];
        if (ct.pinTiles) {
          for (const pt of ct.pinTiles) {
            if (s >= pt.t) activePin = pt;
          }
        }

        const counterPx = Math.round(height * 0.072);
        const unitPx = Math.round(height * 0.032);
        return (
          <div
            key={ct.id ?? `ct-${idx}`}
            style={{
              position: "absolute",
              left: `${xp}%`,
              top: `${yp}%`,
              transform: `translate(calc(-50% + ${shake.toFixed(1)}px), -50%)`,
              textAlign: "center",
              pointerEvents: "none",
            }}
          >
            {activeStep && (
              <>
                <div
                  style={{
                    fontFamily: EXPLAINER_T.font.label,
                    fontWeight: 700,
                    fontSize: counterPx,
                    lineHeight: 0.96,
                    color: activeStep.color ?? EXPLAINER_T.categories.process,
                    WebkitTextStroke: `${Math.max(4, Math.round(counterPx * 0.095))}px ${EXPLAINER_T.outlineDark}`,
                    paintOrder: "stroke fill",
                    filter: `drop-shadow(0px ${Math.max(3, Math.round(counterPx * 0.04))}px 0px ${EXPLAINER_T.outlineDark})`,
                  }}
                >
                  {activeStep.value}
                </div>
                {ct.unit && (
                  <div
                    style={{
                      marginTop: Math.max(3, Math.round(unitPx * 0.1)),
                      fontFamily: EXPLAINER_T.font.label,
                      fontWeight: 700,
                      fontSize: unitPx,
                      color: EXPLAINER_T.white,
                      WebkitTextStroke: `${Math.max(3, Math.round(unitPx * 0.13))}px ${EXPLAINER_T.outlineDark}`,
                      paintOrder: "stroke fill",
                    }}
                  >
                    {ct.unit}
                  </div>
                )}
              </>
            )}

            {activePin && (
              <div style={{ display: "flex", gap: 10 * k, justifyContent: "center", marginTop: 12 * k }}>
                {activePin.digits.map((dg, di) => {
                  const st = activePin.states[di] ?? "neutral";
                  const bg = st === "ok" ? "#7ed957" : st === "bad" ? "#e03a2f" : "#fdf9f6";
                  const fg = st === "neutral" ? "#1c1a24" : "#ffffff";
                  return (
                    <div
                      key={di}
                      style={{
                        width: 68 * k,
                        height: 82 * k,
                        background: bg,
                        border: `${5 * k}px solid ${EXPLAINER_T.outlineDark}`,
                        borderRadius: 10 * k,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontFamily: EXPLAINER_T.font.label,
                        fontSize: 48 * k,
                        color: fg,
                        boxShadow: `0 ${4 * k}px 0 ${EXPLAINER_T.outlineDark}`,
                      }}
                    >
                      {st === "hidden" ? "•" : dg}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </>
  );
};

/** Pressure gauge overlay with overshoot needle + channel watermark printed on dial face. */
export const ExplainerGauges: React.FC<{
  gauges?: ExplainerGaugeSpec[];
  s: number;
  width: number;
  handle?: string;
}> = ({ gauges = [], s, width, handle = "@studio" }) => {
  const k = width / 1080;
  return (
    <>
      {gauges.map((gg, idx) => {
        if (s < gg.t0 || s > gg.t1) return null;
        const [xp, yp] = gg.posPct ?? [50, 32];
        const sc = (gg.scale ?? 1) * k;

        let normVal = gg.needleKeys[0]?.value ?? 0.2;
        for (let i = 0; i < gg.needleKeys.length - 1; i++) {
          const a = gg.needleKeys[i];
          const b = gg.needleKeys[i + 1];
          if (s >= a.t && s <= b.t) {
            const u = interpolate(s, [a.t, b.t], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
            normVal = a.value + (b.value - a.value) * u;
            break;
          }
          if (s > b.t) normVal = b.value;
        }
        const deg = -125 + normVal * 250;

        return (
          <div
            key={gg.id ?? `gg-${idx}`}
            style={{
              position: "absolute",
              left: `${xp}%`,
              top: `${yp}%`,
              transform: `translate(-50%, -50%) scale(${sc.toFixed(3)})`,
              pointerEvents: "none",
            }}
          >
            <svg width={240} height={240} viewBox="-120 -120 240 240" style={{ overflow: "visible" }}>
              <circle cx={0} cy={4} r={110} fill="rgba(28, 26, 36, 0.28)" />
              <circle cx={0} cy={0} r={108} fill="#6b7d92" stroke={EXPLAINER_T.outlineDark} strokeWidth={7} />
              <circle cx={0} cy={0} r={99} fill="none" stroke="#a7b8c8" strokeWidth={2.5} opacity={0.65} />
              {[-135, -45, 45, 135].map((bDeg, bi) => {
                const rad = (bDeg * Math.PI) / 180;
                return (
                  <circle
                    key={bi}
                    cx={Math.cos(rad) * 99}
                    cy={Math.sin(rad) * 99}
                    r={5}
                    fill="#a7b8c8"
                    stroke={EXPLAINER_T.outlineDark}
                    strokeWidth={2.5}
                  />
                );
              })}
              <circle cx={0} cy={0} r={90} fill="#fdf9f6" stroke={EXPLAINER_T.outlineDark} strokeWidth={5} />
              {/* Green -> Yellow -> Red arc */}
              <path d="M -64 46 A 78 78 0 0 1 -55 -55" fill="none" stroke="#3ca35a" strokeWidth={18} />
              <path d="M -55 -55 A 78 78 0 0 1 55 -55" fill="none" stroke="#f6c744" strokeWidth={18} />
              <path d="M 55 -55 A 78 78 0 0 1 64 46" fill="none" stroke="#e03a2f" strokeWidth={18} />
              {Array.from({ length: 11 }).map((_, ti) => {
                const a = ((-125 + ti * 25) * Math.PI) / 180;
                return (
                  <line
                    key={ti}
                    x1={Math.sin(a) * 62}
                    y1={-Math.cos(a) * 62}
                    x2={Math.sin(a) * 78}
                    y2={-Math.cos(a) * 78}
                    stroke={EXPLAINER_T.outlineDark}
                    strokeWidth={3.5}
                    strokeLinecap="round"
                  />
                );
              })}
              <text
                x={0}
                y={56}
                textAnchor="middle"
                fontFamily={EXPLAINER_T.font.caption}
                fontWeight={700}
                fontSize={16}
                fill="#475866"
                opacity={0.75}
              >
                {gg.handleText ?? handle}
              </text>
              <g transform={`rotate(${deg.toFixed(1)})`}>
                <polygon points="-5,14 5,14 2,-74 -2,-74" fill="#e03a2f" stroke={EXPLAINER_T.outlineDark} strokeWidth={3} />
              </g>
              <circle cx={0} cy={0} r={12} fill={EXPLAINER_T.outlineDark} />
            </svg>
          </div>
        );
      })}
    </>
  );
};

/** Nine visual verb icons + thought bubbles + green checkmarks + time badges. */
export const ExplainerIcons: React.FC<{
  icons?: ExplainerIconSpec[];
  s: number;
  width: number;
}> = ({ icons = [], s, width }) => {
  const k = width / 1080;
  return (
    <>
      {icons.map((ic, idx) => {
        if (s < ic.t0 || s > ic.t1) return null;
        const age = s - ic.t0;
        const sc = (ic.scale ?? 1) * k;
        const [xp, yp] = ic.posPct;

        if (ic.type === "red_x") {
          const p = Math.min(1, age / EXPLAINER_T.timing.redXDrawS);
          return (
            <div
              key={ic.id ?? `ic-${idx}`}
              style={{
                position: "absolute",
                left: `${xp}%`,
                top: `${yp}%`,
                transform: `translate(-50%, -50%) scale(${sc.toFixed(3)})`,
                pointerEvents: "none",
              }}
            >
              <svg width={210} height={210} viewBox="0 0 210 210">
                <line
                  x1={28}
                  y1={28}
                  x2={28 + 154 * Math.min(1, p * 2)}
                  y2={28 + 154 * Math.min(1, p * 2)}
                  stroke={EXPLAINER_T.outlineDark}
                  strokeWidth={34}
                  strokeLinecap="round"
                />
                <line
                  x1={28}
                  y1={28}
                  x2={28 + 154 * Math.min(1, p * 2)}
                  y2={28 + 154 * Math.min(1, p * 2)}
                  stroke={EXPLAINER_T.icons.redX}
                  strokeWidth={24}
                  strokeLinecap="round"
                />
                {p > 0.5 && (
                  <>
                    <line
                      x1={182}
                      y1={28}
                      x2={182 - 154 * Math.min(1, (p - 0.5) * 2)}
                      y2={28 + 154 * Math.min(1, (p - 0.5) * 2)}
                      stroke={EXPLAINER_T.outlineDark}
                      strokeWidth={34}
                      strokeLinecap="round"
                    />
                    <line
                      x1={182}
                      y1={28}
                      x2={182 - 154 * Math.min(1, (p - 0.5) * 2)}
                      y2={28 + 154 * Math.min(1, (p - 0.5) * 2)}
                      stroke={EXPLAINER_T.icons.redX}
                      strokeWidth={24}
                      strokeLinecap="round"
                    />
                  </>
                )}
              </svg>
            </div>
          );
        }

        if (ic.type === "question") {
          const bounce = 1 + Math.abs(Math.sin(age * Math.PI * 3.5)) * 0.14 * Math.max(0, 1 - age);
          return (
            <div
              key={ic.id ?? `ic-${idx}`}
              style={{
                position: "absolute",
                left: `${xp}%`,
                top: `${yp}%`,
                transform: `translate(-50%, -50%) scale(${(sc * bounce).toFixed(3)})`,
                fontFamily: EXPLAINER_T.font.label,
                fontSize: 132,
                color: EXPLAINER_T.icons.question,
                WebkitTextStroke: `12px ${EXPLAINER_T.outlineDark}`,
                paintOrder: "stroke fill",
                filter: `drop-shadow(0 5px 0 ${EXPLAINER_T.outlineDark})`,
                pointerEvents: "none",
              }}
            >
              ?
            </div>
          );
        }

        if (ic.type === "arrow") {
          const grow = Math.min(1, age / (10 / 60));
          const pulse = 1 + Math.sin(age * Math.PI * 5) * 0.08;
          const col = ic.color ?? EXPLAINER_T.icons.arrowOrange;
          return (
            <div
              key={ic.id ?? `ic-${idx}`}
              style={{
                position: "absolute",
                left: `${xp}%`,
                top: `${yp}%`,
                transform: `translate(-50%, -50%) rotate(${ic.rotDeg ?? 0}deg) scale(${(sc * pulse * grow).toFixed(3)})`,
                pointerEvents: "none",
              }}
            >
              <svg width={160} height={80} viewBox="0 0 160 80">
                <path
                  d="M12 28 H96 V10 L148 40 L96 70 V52 H12 Z"
                  fill={col}
                  stroke={EXPLAINER_T.outlineDark}
                  strokeWidth={7}
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          );
        }

        if (ic.type === "stopwatch") {
          const sweepDeg = (age / Math.max(0.2, ic.t1 - ic.t0)) * 320;
          return (
            <div
              key={ic.id ?? `ic-${idx}`}
              style={{
                position: "absolute",
                left: `${xp}%`,
                top: `${yp}%`,
                transform: `translate(-50%, -50%) scale(${sc.toFixed(3)})`,
                display: "flex",
                alignItems: "center",
                gap: 14,
                pointerEvents: "none",
              }}
            >
              <svg width={96} height={108} viewBox="0 0 96 108">
                <rect x={38} y={4} width={20} height={12} rx={3} fill={EXPLAINER_T.icons.stopwatchRing} stroke={EXPLAINER_T.outlineDark} strokeWidth={4} />
                <circle cx={48} cy={58} r={42} fill={EXPLAINER_T.icons.stopwatchRing} stroke={EXPLAINER_T.outlineDark} strokeWidth={5} />
                <circle cx={48} cy={58} r={32} fill={EXPLAINER_T.icons.stopwatchFace} stroke={EXPLAINER_T.outlineDark} strokeWidth={3} />
                <line
                  x1={48}
                  y1={58}
                  x2={48 + Math.sin((sweepDeg * Math.PI) / 180) * 24}
                  y2={58 - Math.cos((sweepDeg * Math.PI) / 180) * 24}
                  stroke="#e03a2f"
                  strokeWidth={5}
                  strokeLinecap="round"
                />
                <circle cx={48} cy={58} r={5} fill={EXPLAINER_T.outlineDark} />
              </svg>
              {ic.text && (
                <div
                  style={{
                    fontFamily: EXPLAINER_T.font.label,
                    fontSize: 64,
                    color: "#e03a2f",
                    WebkitTextStroke: `9px ${EXPLAINER_T.outlineDark}`,
                    paintOrder: "stroke fill",
                  }}
                >
                  {ic.text}
                </div>
              )}
            </div>
          );
        }

        if (ic.type === "rewind" || ic.type === "time_badge") {
          return (
            <div
              key={ic.id ?? `ic-${idx}`}
              style={{
                position: "absolute",
                left: `${xp}%`,
                top: `${yp}%`,
                transform: `translate(-50%, -50%) scale(${sc.toFixed(3)})`,
                fontFamily: EXPLAINER_T.font.label,
                fontSize: ic.type === "rewind" ? 48 : 44,
                color: ic.color ?? "#f6c744",
                WebkitTextStroke: `8px ${EXPLAINER_T.outlineDark}`,
                paintOrder: "stroke fill",
                pointerEvents: "none",
                whiteSpace: "nowrap",
              }}
            >
              {ic.text ?? "<<"}
            </div>
          );
        }

        if (ic.type === "check") {
          const p = backOut(Math.min(1, age / 0.16));
          return (
            <div
              key={ic.id ?? `ic-${idx}`}
              style={{
                position: "absolute",
                left: `${xp}%`,
                top: `${yp}%`,
                transform: `translate(-50%, -50%) scale(${(sc * p).toFixed(3)})`,
                pointerEvents: "none",
              }}
            >
              <svg width={88} height={88} viewBox="0 0 88 88">
                <path
                  d="M16 46 L36 66 L74 22"
                  fill="none"
                  stroke={EXPLAINER_T.outlineDark}
                  strokeWidth={18}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M16 46 L36 66 L74 22"
                  fill="none"
                  stroke={EXPLAINER_T.icons.checkGreen}
                  strokeWidth={11}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          );
        }

        if (ic.type === "eyes") {
          const blink = Math.sin(age * 4.5) > 0.92 ? 0.15 : 1.0;
          return (
            <div
              key={ic.id ?? `ic-${idx}`}
              style={{
                position: "absolute",
                left: `${xp}%`,
                top: `${yp}%`,
                transform: `translate(-50%, -50%) scale(${sc.toFixed(3)})`,
                pointerEvents: "none",
              }}
            >
              <svg width={240} height={130} viewBox="0 0 240 130">
                {[-54, 54].map((dx, ei) => (
                  <g key={ei} transform={`translate(${120 + dx}, 72)`}>
                    <path d="M -32 -44 Q 0 -58 32 -44" fill="none" stroke={EXPLAINER_T.icons.eyesBrow} strokeWidth={10} strokeLinecap="round" />
                    <ellipse cx={0} cy={0} rx={34} ry={40 * blink} fill="#fdf9f6" stroke={EXPLAINER_T.outlineDark} strokeWidth={5} />
                    {blink > 0.3 && (
                      <>
                        <circle cx={6} cy={4} r={14} fill={EXPLAINER_T.icons.eyesIris} stroke={EXPLAINER_T.outlineDark} strokeWidth={3} />
                        <circle cx={6} cy={4} r={7} fill={EXPLAINER_T.outlineDark} />
                        <circle cx={11} cy={-2} r={4} fill="#ffffff" />
                      </>
                    )}
                  </g>
                ))}
              </svg>
            </div>
          );
        }

        if (ic.type === "thought_bubble") {
          const p = backOut(Math.min(1, age / 0.18));
          return (
            <div
              key={ic.id ?? `ic-${idx}`}
              style={{
                position: "absolute",
                left: `${xp}%`,
                top: `${yp}%`,
                transform: `translate(-50%, -50%) scale(${(sc * p).toFixed(3)})`,
                pointerEvents: "none",
              }}
            >
              <svg width={170} height={140} viewBox="0 0 170 140">
                <circle cx={34} cy={122} r={8} fill="#fdf9f6" stroke={EXPLAINER_T.outlineDark} strokeWidth={4} />
                <circle cx={52} cy={104} r={13} fill="#fdf9f6" stroke={EXPLAINER_T.outlineDark} strokeWidth={4} />
                <ellipse cx={96} cy={56} rx={64} ry={44} fill="#fdf9f6" stroke={EXPLAINER_T.outlineDark} strokeWidth={5} />
                <text x={96} y={64} textAnchor="middle" fontFamily={EXPLAINER_T.font.label} fontSize={28} fill={EXPLAINER_T.outlineDark}>
                  {ic.text ?? ic.glyph ?? "💡"}
                </text>
              </svg>
            </div>
          );
        }

        if (ic.type === "starburst") {
          const p = backOut(Math.min(1, age / 0.15));
          return (
            <div
              key={ic.id ?? `ic-${idx}`}
              style={{
                position: "absolute",
                left: `${xp}%`,
                top: `${yp}%`,
                transform: `translate(-50%, -50%) scale(${(sc * p).toFixed(3)})`,
                pointerEvents: "none",
              }}
            >
              <svg width={180} height={180} viewBox="-90 -90 180 180">
                <polygon
                  points="0,-82 18,-26 76,-42 32,2 82,36 22,28 16,82 -14,28 -74,48 -32,0 -78,-36 -18,-26"
                  fill={EXPLAINER_T.icons.starburstTips}
                  stroke={EXPLAINER_T.outlineDark}
                  strokeWidth={6}
                  strokeLinejoin="round"
                />
                <circle cx={0} cy={0} r={26} fill={EXPLAINER_T.icons.starburstCore} />
              </svg>
            </div>
          );
        }

        if (ic.type === "sparkles") {
          const p = backOut(Math.min(1, age / 0.14));
          return (
            <div
              key={ic.id ?? `ic-${idx}`}
              style={{
                position: "absolute",
                left: `${xp}%`,
                top: `${yp}%`,
                transform: `translate(-50%, -50%) scale(${(sc * p).toFixed(3)})`,
                pointerEvents: "none",
              }}
            >
              <svg width={140} height={70} viewBox="-70 -42 140 60" style={{ overflow: "visible" }}>
                {[
                  { x1: -36, y1: 6, x2: -52, y2: -18 },
                  { x1: 0, y1: 2, x2: 0, y2: -26 },
                  { x1: 36, y1: 6, x2: 52, y2: -18 },
                ].map((tk, si) => (
                  <g key={si}>
                    <line x1={tk.x1} y1={tk.y1} x2={tk.x2} y2={tk.y2} stroke={EXPLAINER_T.outlineDark} strokeWidth={12} strokeLinecap="round" />
                    <line x1={tk.x1} y1={tk.y1} x2={tk.x2} y2={tk.y2} stroke="#f6c744" strokeWidth={6.5} strokeLinecap="round" />
                  </g>
                ))}
              </svg>
            </div>
          );
        }

        return null;
      })}
    </>
  );
};
