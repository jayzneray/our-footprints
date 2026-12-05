#!/usr/bin/env python3
"""把公开目录的封面压缩后内联进小程序代码包（data/covers.js）。

为什么内联，而不是放在 assets/ 里：
微信开发者工具 CLI 的 upload/preview 走编译缓存，静态资源目录不一定被
重新打进包；卡片封面一旦降级到远程 GitHub Pages，国内真机就会慢甚至空白。
把封面做成 base64 写进 JS 模块后，它随代码包一起编译，零网络、零缓存依赖，
首屏必出。WXML 读取 coverMap[trip.id]，失败才依次降级远程缩略图 / 品牌占位。

公开数据或照片换了，重新跑本脚本即可。不要手改 data/covers.js。
"""
import base64
import io
import json
import os
import re

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CATALOG = os.path.join(ROOT, "miniprogram", "data", "catalog.js")
PHOTOS = os.path.join(ROOT, "public", "photos")
OUT = os.path.join(ROOT, "miniprogram", "data", "covers.js")

WIDTH = 400
QUALITY = 42


def load_catalog():
    with open(CATALOG, encoding="utf-8") as handle:
        source = handle.read()
    match = re.search(r"const CATALOG\s*=\s*(\{.*\})\s*;", source, re.S)
    if not match:
        raise RuntimeError("catalog.js 里没找到 CATALOG 定义")
    return json.loads(match.group(1))


def main():
    catalog = load_catalog()
    covers = {}
    skipped = []
    total_jpeg = 0
    for trip in catalog["trips"]:
        thumb = (trip.get("cover") or {}).get("thumb") or ""
        marker = "/public/photos/"
        if marker not in thumb:
            skipped.append(trip["id"])
            continue
        src = os.path.join(PHOTOS, thumb.split(marker, 1)[1])
        if not os.path.isfile(src):
            skipped.append(trip["id"])
            continue
        image = Image.open(src).convert("RGB")
        if image.width > WIDTH:
            image = image.resize(
                (WIDTH, round(image.height * WIDTH / image.width)), Image.LANCZOS
            )
        buffer = io.BytesIO()
        image.save(buffer, format="JPEG", quality=QUALITY, optimize=True, progressive=True)
        raw = buffer.getvalue()
        total_jpeg += len(raw)
        covers[trip["id"]] = "data:image/jpeg;base64," + base64.b64encode(raw).decode("ascii")

    lines = [
        "// 生成物，请勿手改。重新生成：python3 tools/generate_miniprogram_covers.py",
        "// 卡片封面内联（零网络）。key = trip.id，value = data:image/jpeg;base64,…",
        "module.exports = {",
    ]
    for key, value in covers.items():
        lines.append("  %s: %s," % (json.dumps(key, ensure_ascii=False), json.dumps(value)))
    lines.append("};")
    with open(OUT, "w", encoding="utf-8") as handle:
        handle.write("\n".join(lines) + "\n")

    inline = sum(len(value) for value in covers.values())
    print(
        "封面 %d 张：JPEG %.0f KB → 内联 %.0f KB，输出 %s"
        % (len(covers), total_jpeg / 1024, inline / 1024, OUT)
    )
    if skipped:
        print("无封面（沿用原有远程路径）:", ", ".join(skipped))


if __name__ == "__main__":
    main()
