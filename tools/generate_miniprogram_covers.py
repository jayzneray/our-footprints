#!/usr/bin/env python3
"""把官网公开目录的 480px 缩略封面复制进小程序本地资源。

小程序卡片封面原来是远程 960px 大图（GitHub Pages，国内加载慢）。
改成本地 /assets/covers/<trip-id>.webp 后首屏与滚动都无需联网。
公开数据或照片换了，重新跑本脚本即可。
"""
import json
import os
import re
import shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CATALOG = os.path.join(ROOT, "miniprogram", "data", "catalog.js")
PHOTOS = os.path.join(ROOT, "public", "photos")
OUT = os.path.join(ROOT, "miniprogram", "assets", "covers")


def load_catalog():
    with open(CATALOG, encoding="utf-8") as handle:
        source = handle.read()
    match = re.search(r"const CATALOG\s*=\s*(\{.*\})\s*;", source, re.S)
    if not match:
        raise RuntimeError("catalog.js 里没找到 CATALOG 定义")
    return json.loads(match.group(1))


def main():
    catalog = load_catalog()
    os.makedirs(OUT, exist_ok=True)
    copied, skipped = 0, []
    for trip in catalog["trips"]:
        cover = trip.get("cover") or {}
        thumb = cover.get("thumb") or ""
        marker = "/public/photos/"
        if marker not in thumb:
            skipped.append(trip["id"])
            continue
        src = os.path.join(PHOTOS, thumb.split(marker, 1)[1])
        if not os.path.isfile(src):
            skipped.append(trip["id"])
            continue
        shutil.copyfile(src, os.path.join(OUT, trip["id"] + ".webp"))
        copied += 1
    total = sum(os.path.getsize(os.path.join(OUT, name)) for name in os.listdir(OUT))
    print(f"封面 {copied} 张，共 {total / 1024:.0f} KB，输出 {OUT}")
    if skipped:
        print("无本地封面（走远程缩略图）:", ", ".join(skipped))


if __name__ == "__main__":
    main()
