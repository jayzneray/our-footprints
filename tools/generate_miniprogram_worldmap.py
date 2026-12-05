#!/usr/bin/env python3
"""生成小程序首屏「点亮地图」的暗色世界轮廓底图（内联 base64）。

投影：等距圆柱，裁剪到足迹覆盖的欧亚非区域
  lng [-25, 145] -> x [0, W]
  lat [ 72, -12] -> y [0, H]
必须与 pages/trips/index.js 里的 PROJ 常量保持一致，金色标记才能落在
正确的地理位置上。输出 miniprogram/data/world-map.js，不要手改。
"""
import base64
import io
import json
import os

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GEO = os.path.join(ROOT, "public", "data", "world-countries.json")
OUT = os.path.join(ROOT, "miniprogram", "data", "world-map.js")
PREVIEW = os.path.join(os.path.dirname(ROOT), "deliverables", "worldmap-preview.png")

W, H = 800, 470
LNG_MIN, LNG_MAX = -25.0, 145.0
LAT_MAX, LAT_MIN = 72.0, -12.0

BG = (27, 23, 18)      # #1b1712，与 hero 背景一致
LAND = (43, 38, 31)    # #2b261f，陆地略亮
LINE = (64, 56, 45)    # #40382d，细描边


def project(lng, lat):
    x = (lng - LNG_MIN) / (LNG_MAX - LNG_MIN) * W
    y = (LAT_MAX - lat) / (LAT_MAX - LAT_MIN) * H
    return x, y


def main():
    with open(GEO, encoding="utf-8") as handle:
        geo = json.load(handle)

    image = Image.new("RGB", (W, H), BG)
    draw = ImageDraw.Draw(image)
    shapes = 0

    for feature in geo.get("features", []):
        geometry = feature.get("geometry") or {}
        coordinates = geometry.get("coordinates") or []
        if geometry.get("type") == "Polygon":
            polygons = [coordinates]
        elif geometry.get("type") == "MultiPolygon":
            polygons = coordinates
        else:
            continue

        for polygon in polygons:
            if not polygon:
                continue
            ring = polygon[0]  # 外环；内环（湖泊）忽略，不影响轮廓观感
            points = [project(float(point[0]), float(point[1])) for point in ring]
            if len(points) > 420:
                step = max(1, len(points) // 420)
                points = points[::step]
            if all(x < -60 or x > W + 60 or y < -60 or y > H + 60 for x, y in points):
                continue

            # 等距圆柱投影下，跨 ±180° 的多边形会横向跳跃，按跳变切段绘制
            segments, current = [], []
            for point in points:
                if current and abs(point[0] - current[-1][0]) > W * 0.5:
                    segments.append(current)
                    current = []
                current.append(point)
            if current:
                segments.append(current)

            for segment in segments:
                if len(segment) >= 3:
                    draw.polygon(segment, fill=LAND, outline=LINE)
                    shapes += 1

    buffer = io.BytesIO()
    image.save(buffer, format="PNG", optimize=True)
    raw = buffer.getvalue()
    data = "data:image/png;base64," + base64.b64encode(raw).decode("ascii")

    with open(OUT, "w", encoding="utf-8") as handle:
        handle.write(
            "// 生成物，请勿手改。重新生成：python3 tools/generate_miniprogram_worldmap.py\n"
            "// 首屏「点亮地图」底图，投影与 pages/trips/index.js 的 PROJ 一致。\n"
            "module.exports = " + json.dumps(data) + ";\n"
        )

    os.makedirs(os.path.dirname(PREVIEW), exist_ok=True)
    image.save(PREVIEW)
    print(
        "地图底图 %d KB → 内联 %d KB，多边形 %d 个，输出 %s"
        % (len(raw) / 1024, len(data) / 1024, shapes, OUT)
    )
    print("预览图:", PREVIEW)


if __name__ == "__main__":
    main()
