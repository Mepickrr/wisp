#!/usr/bin/env python3
"""Word-level timings for the reference recording, via forced alignment.

For every line timed in src/content/hanuman-chalisa.audio.json, aligns that line's
known words to the real audio with Meta's MMS forced aligner (torchaudio MMS_FA) and
writes "words": {"verseId:line": [[start, end], ...]} (seconds, full-recording timeline)
back into the same JSON. One entry per word, same order as the Devanagari/Roman text.

One-off, offline tool. Needs: torch, torchaudio (2.7), uroman. macOS `afconvert` decodes the MP3.
    python3 -m venv .venv-align && .venv-align/bin/pip install torch==2.7.1 torchaudio==2.7.1 uroman
    .venv-align/bin/python scripts/align-words.py
"""
import array, json, pathlib, re, subprocess, sys, tempfile, wave

import torch
import torchaudio

ROOT = pathlib.Path(__file__).resolve().parent.parent
CONFIG = ROOT / "src/content/hanuman-chalisa.audio.json"
TEXT = ROOT / "src/content/hanuman-chalisa.json"
SR = 16000
PAD = 2.0  # line timings are rounded to whole seconds; star tokens soak up the extra audio


def words(s: str):  # must match words() in src/lib/content.ts
    return [w for w in re.split(r"\s+", re.sub(r"-", " ", re.sub(r"[।॥,.!?;:\"'()]", " ", s))) if w]


def load_audio(mp3: pathlib.Path) -> torch.Tensor:
    with tempfile.TemporaryDirectory() as d:
        wav = pathlib.Path(d) / "a.wav"
        subprocess.run(["afconvert", "-f", "WAVE", "-d", f"LEI16@{SR}", "-c", "1", str(mp3), str(wav)], check=True)
        with wave.open(str(wav)) as w:
            pcm = array.array("h", w.readframes(w.getnframes()))
    return torch.tensor(pcm, dtype=torch.float32).unsqueeze(0) / 32768.0


def romaniser():
    try:
        import uroman
        u = uroman.Uroman()
        return lambda w: u.romanize_string(w)
    except ImportError:
        return None


def main():
    cfg = json.loads(CONFIG.read_text())
    verses = {v["id"]: v for v in json.loads(TEXT.read_text())["verses"]}
    audio = load_audio(ROOT / "public" / cfg["full"].lstrip("/"))
    total = audio.size(1) / SR

    bundle = torchaudio.pipelines.MMS_FA
    model = bundle.get_model(with_star=True).eval()
    report = {}
    tokenizer, aligner = bundle.get_tokenizer(), bundle.get_aligner()
    roman = romaniser()
    vocab = set(bundle.get_dict()) - {"*"}

    def token_text(dev: str, rom: str) -> str:
        t = (roman(dev) if roman else rom).lower()
        t = "".join(c for c in t if c in vocab and c != "-")
        return t or re.sub(r"[^a-z]", "", rom.lower())

    # Align one verse at a time over a generous window. A <star> token before, between and
    # after lines absorbs audio that isn't in the text (music, refrains, repeated lines), so
    # rounded line boundaries and repeats don't drag word timings around.
    out = {}
    by_verse = {}
    for key in cfg["lines"]:
        by_verse.setdefault(key.split(":")[0], []).append(key)
    for vid, keys in sorted(by_verse.items(), key=lambda kv: cfg["lines"][kv[1][0]]["start"]):
        keys.sort(key=lambda k: int(k.split(":")[1]))
        start = max(0.0, cfg["lines"][keys[0]]["start"] - PAD)
        end = min(total, cfg["lines"][keys[-1]]["end"] + PAD)
        chunk = audio[:, int(start * SR): int(end * SR)]
        transcript, owner = ["*"], [None]
        for key in keys:
            line = verses[vid]["lines"][int(key.split(":")[1])]
            dev, rom = words(line["devanagari"]), words(line["roman"])
            assert len(dev) == len(rom), key
            for wi, (d, r) in enumerate(zip(dev, rom)):
                transcript.append(token_text(d, r))
                owner.append((key, wi, d))
            transcript.append("*")
            owner.append(None)
        with torch.inference_mode():
            emission, _ = model(chunk)
            spans = aligner(emission[0], tokenizer(transcript))
        ratio = chunk.size(1) / emission.size(1) / SR
        for o, word_spans in zip(owner, spans):
            if o is None:
                continue
            key, wi, d = o
            s_ = start + word_spans[0].start * ratio
            e_ = start + word_spans[-1].end * ratio
            sc = sum(x.score * len(x) for x in word_spans) / sum(len(x) for x in word_spans)
            out.setdefault(key, []).append([round(s_, 2), round(e_, 2)])
            report.setdefault(key, []).append(f"{d}@{s_:.2f}({sc:.2f})")
    for key in sorted(report, key=lambda k: out[k][0][0]):
        print(f"{key:13} " + "  ".join(report[key]))

    cfg["words"] = out
    CONFIG.write_text(json.dumps(cfg, indent=2, ensure_ascii=False) + "\n")
    print(f"wrote word timings for {len(out)} lines → {CONFIG.relative_to(ROOT)}", file=sys.stderr)


if __name__ == "__main__":
    main()
