#!/usr/bin/env python3
"""Offline edge-tts (zh-CN-XiaoxiaoNeural) audio generator for kids-encyclopedia.
Generates exact word-for-word MP3s for:
  1) public/data/articles/*.json (sections, scienceUpdates, quiz)
  2) public/data/unit-labs/*.json (stages audio, successAudio, wrongAudio, conclusionAudio, victoryAudio)
"""
import asyncio
import json
import socket
from pathlib import Path

import aiohttp
import edge_tts

_orig_init = aiohttp.TCPConnector.__init__
def _ipv4_init(self, *args, **kwargs):
    kwargs["family"] = socket.AF_INET
    return _orig_init(self, *args, **kwargs)
aiohttp.TCPConnector.__init__ = _ipv4_init

VOICE = "zh-CN-XiaoxiaoNeural"
RATE = "-6%"
ROOT = Path(__file__).resolve().parent.parent
ART_DIR = ROOT / "public/data/articles"
LAB_DIR = ROOT / "public/data/unit-labs"
OUT_DIR = ROOT / "public/audio"


def clean_tts(text: str) -> str:
    return text.replace("→", "，")


async def synth(text: str, out_file: Path):
    if out_file.exists() and out_file.stat().st_size > 400:
        return
    for attempt in range(3):
        try:
            comm = edge_tts.Communicate(clean_tts(text), VOICE, rate=RATE)
            await comm.save(str(out_file))
            return
        except Exception:
            if attempt == 2:
                raise
            await asyncio.sleep(0.8 * (attempt + 1))


async def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    jobs = []
    for f in sorted(ART_DIR.glob("*.json")):
        art = json.loads(f.read_text(encoding="utf-8"))
        for sec in art.get("sections", []):
            if sec.get("audio"):
                spoken = f"{sec['heading']}。" + "".join(sec.get("paragraphs", []))
                jobs.append((spoken, ROOT / "public" / sec["audio"]))
        for su in art.get("scienceUpdates", []):
            if su.get("audio"):
                spoken = f"科学新发现：{su['topic']}。{su['era90s']}{su['today']}"
                jobs.append((spoken, ROOT / "public" / su["audio"]))
        for q in art.get("quiz", []):
            if q.get("audio"):
                spoken = f"趣味问答：{q['question']}。解析：{q['explanation']}"
                jobs.append((spoken, ROOT / "public" / q["audio"]))

    if LAB_DIR.exists():
        for f in sorted(LAB_DIR.glob("*.json")):
            lab = json.loads(f.read_text(encoding="utf-8"))
            if lab.get("victoryAudio") and lab.get("victoryText"):
                jobs.append((lab["victoryText"], ROOT / "public" / lab["victoryAudio"]))
            for st in lab.get("stages", []):
                if st.get("audio") and st.get("instruction"):
                    jobs.append((f"{st['title']}。{st['instruction']}", ROOT / "public" / st["audio"]))
                if st.get("successAudio") and st.get("successText"):
                    jobs.append((st["successText"], ROOT / "public" / st["successAudio"]))
                if st.get("wrongAudio") and st.get("wrongHint"):
                    jobs.append((st["wrongHint"], ROOT / "public" / st["wrongAudio"]))
                if st.get("conclusionAudio") and st.get("conclusion"):
                    jobs.append((st["conclusion"], ROOT / "public" / st["conclusionAudio"]))

    sem = asyncio.Semaphore(5)
    async def worker(t, p):
        async with sem:
            await synth(t, p)

    await asyncio.gather(*(worker(t, p) for t, p in jobs))

    # Verify zero missing and zero empty files
    missing = [str(p) for _, p in jobs if not p.exists() or p.stat().st_size < 400]
    if missing:
        raise SystemExit(f"Missing/empty MP3s: {missing}")
    print(f"Verified {len(jobs)}/{len(jobs)} non-empty offline MP3s in {OUT_DIR}")


if __name__ == "__main__":
    asyncio.run(main())
