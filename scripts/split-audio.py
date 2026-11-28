#!/usr/bin/env python3
"""Cut per-line and per-verse clips out of the full reference recording.

Reads timings from src/content/hanuman-chalisa.audio.json, writes MP3 clips to
public/audio/hanuman-chalisa/ and records them under "clips" in the same JSON.
Cuts on MP3 frame boundaries (~26 ms) without re-encoding; the original is untouched.
No dependencies (ffmpeg not required).
"""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
CONFIG = ROOT / "src/content/hanuman-chalisa.audio.json"
OUT_DIR = ROOT / "public/audio/hanuman-chalisa"

BITRATES = {  # kbps by (mpeg1?, index), Layer III
    True: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320],
    False: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160],
}
RATES = {3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000]}


def frames(data: bytes):
    """Yield (offset, length, start_seconds) for each MPEG audio frame."""
    pos, t = 0, 0.0
    if data[:3] == b"ID3":  # skip ID3v2 tag
        size = (data[6] << 21) | (data[7] << 14) | (data[8] << 7) | data[9]
        pos = 10 + size + (10 if data[5] & 0x10 else 0)
    while pos + 4 <= len(data):
        h = int.from_bytes(data[pos:pos + 4], "big")
        version, layer = (h >> 19) & 3, (h >> 17) & 3
        br_i, sr_i, pad = (h >> 12) & 15, (h >> 10) & 3, (h >> 9) & 1
        if (h >> 21) != 0x7FF or layer != 1 or version == 1 or br_i in (0, 15) or sr_i == 3:
            pos += 1  # not a Layer III frame header; resync
            continue
        mpeg1 = version == 3
        rate = RATES[version][sr_i]
        samples = 1152 if mpeg1 else 576
        length = (144 if mpeg1 else 72) * BITRATES[mpeg1][br_i] * 1000 // rate + pad
        yield pos, length, t
        pos += length
        t += samples / rate


def main():
    cfg = json.loads(CONFIG.read_text())
    data = (ROOT / "public" / cfg["full"].lstrip("/")).read_bytes()
    all_frames = list(frames(data))
    # The first frame of a VBR file is a Xing/Info header describing the WHOLE file; never copy it.
    first = data[all_frames[0][0]:all_frames[0][0] + all_frames[0][1]]
    if b"Xing" in first or b"Info" in first:
        all_frames = all_frames[1:]

    def cut(start: float, end: float) -> bytes:
        return b"".join(data[o:o + n] for o, n, t in all_frames if start <= t < end)

    lines = cfg["lines"]
    segments = dict(lines)
    for verse in sorted({k.split(":")[0] for k in lines}):
        idx = sorted(int(k.split(":")[1]) for k in lines if k.startswith(verse + ":"))
        segments[verse] = {"start": lines[f"{verse}:{idx[0]}"]["start"], "end": lines[f"{verse}:{idx[-1]}"]["end"]}

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    clips = {}
    for key, seg in segments.items():
        name = key
        if ":" in key:  # 1-based line numbers in file names
            v, li = key.split(":")
            name = f"{v}-line-{int(li) + 1}"
        (OUT_DIR / f"{name}.mp3").write_bytes(cut(seg["start"], seg["end"]))
        clips[key] = f"/audio/hanuman-chalisa/{name}.mp3"
        print(f"{key:14} {seg['start']:>6}–{seg['end']:<6} → {clips[key]}")
    cfg["clips"] = dict(sorted(clips.items()))
    CONFIG.write_text(json.dumps(cfg, indent=2, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
