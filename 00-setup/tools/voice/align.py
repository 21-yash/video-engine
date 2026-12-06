#!/usr/bin/env python3
"""Forced alignment: align.py audio.wav script.txt out.json  -> [{word,start,end}] seconds (10ms resolution).
Script words are used as-is (so captions match the script exactly), timestamps come from the audio.
Merges shared common_spoken.json with optional per-video spoken.json overrides next to script.txt."""
import sys, os, re, json, wave, subprocess, tempfile
from pocketsphinx import Decoder, get_model_path

wav, scr, out = sys.argv[1:4]
mp = get_model_path()
d = Decoder(
    hmm=os.path.join(mp, 'en-us/en-us'),
    lm=os.path.join(mp, 'en-us/en-us.lm.bin'),
    dict=os.path.join(mp, 'en-us/cmudict-en-us.dict'),
    samprate=16000,
    loglevel='FATAL',
)
over = {}
common_p = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'common_spoken.json')
if os.path.exists(common_p):
    for k, v in json.load(open(common_p, encoding='utf-8')).items():
        over[k.lower().replace('’', "'")] = v
p = os.path.join(os.path.dirname(scr), 'spoken.json')
if os.path.exists(p):
    for k, v in json.load(open(p, encoding='utf-8')).items():
        over[k.lower().replace('’', "'")] = v

text = open(scr, encoding='utf-8').read()
raw_toks = re.findall(r"[A-Za-z0-9][A-Za-z0-9'’.-]*[.,!?;:—]*", text.replace('(', ' ').replace(')', ' '))
disp = [re.sub(r"[.,!?;:—]+$", "", w).rstrip('.-') for w in raw_toks]
pbreaks = [bool(re.search(r"[.,!?;:—]+$", w)) for w in raw_toks]
toks, owner = [], []
for i, w in enumerate(disp):
    norm = w.lower().replace('’', "'")
    s = over.get(norm, norm)
    for t in s.split():
        toks.append(t); owner.append(i)
unk = [t for t in set(toks) if d.lookup_word(t) is None]
if unk:
    print('UNKNOWN WORDS (add to spoken.json):', unk); sys.exit(1)

tmp = os.path.join(tempfile.gettempdir(), '_al16.wav')
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', wav, '-ar', '16000', '-ac', '1', tmp], check=True)
with wave.open(tmp) as wf:
    raw = wf.readframes(wf.getnframes())
d.set_align_text(' '.join(toks))
d.start_utt(); d.process_raw(raw, full_utt=True); d.end_utt()
segs = [(s.word, s.start_frame, s.end_frame) for s in d.seg() if s.word not in ('<s>', '</s>', '<sil>', '[NOISE]', '[SPEECH]')]
if len(segs) != len(toks):
    print('MISMATCH', len(segs), len(toks)); print([s[0] for s in segs]); sys.exit(2)
words = {}
for (w, a, b), o in zip(segs, owner):
    st, en = a / 100, (b + 1) / 100
    if o in words:
        words[o][2] = en
    else:
        words[o] = [disp[o], st, en]
res = []
for k, v in sorted(words.items()):
    item = {'word': v[0], 'start': round(v[1], 3), 'end': round(v[2], 3)}
    if pbreaks[k]:
        item['breakAfter'] = True
    res.append(item)
json.dump(res, open(out, 'w', encoding='utf-8'), indent=1)
print(f'{len(res)} words aligned, last end {res[-1]["end"]}s')
