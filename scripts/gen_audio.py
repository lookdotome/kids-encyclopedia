#!/usr/bin/env python3
"""Offline edge-tts (zh-CN-XiaoxiaoNeural) audio generator for kids-encyclopedia.
Generates exact word-for-word MP3s for:
  1) public/data/articles/*.json (sections, scienceUpdates, quiz)
  2) public/data/unit-labs/*.json (intro, badge congrats, round instructions & feedback)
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


async def synth(text: str, out_file: Path):
    if out_file.exists() and out_file.stat().st_size > 400:
        return
    for attempt in range(3):
        try:
            comm = edge_tts.Communicate(text, VOICE, rate=RATE)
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
            if lab.get("introAudio") and lab.get("introText"):
                jobs.append((lab["introText"], ROOT / "public" / lab["introAudio"]))
            badge = lab.get("badge", {})
            if badge.get("congratsAudio") and badge.get("congratsText"):
                jobs.append((badge["congratsText"], ROOT / "public" / badge["congratsAudio"]))
            for r in lab.get("rounds", []):
                if r.get("instructionAudio") and r.get("instruction"):
                    jobs.append((r["instruction"], ROOT / "public" / r["instructionAudio"]))
                if r.get("successAudio") and r.get("successText"):
                    jobs.append((r["successText"], ROOT / "public" / r["successAudio"]))
                if r.get("wrongAudio") and r.get("wrongText"):
                    jobs.append((r["wrongText"], ROOT / "public" / r["wrongAudio"]))

    sem = asyncio.Semaphore(5)
    async def worker(t, p):
        async with sem:
            await synth(t, p)

    await asyncio.gather(*(worker(t, p) for t, p in jobs))
    print(f"Generated/verified {len(jobs)} offline MP3s in {OUT_DIR}")


if __name__ == "__main__":
    asyncio.run(main())
