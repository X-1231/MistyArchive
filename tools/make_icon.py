"""生成应用图标（开发期资源生成脚本，不参与应用运行）。

图标语义：深色档案底 + 黄铜色放大镜，呼应"在旧档案里找线索"的主题。
输出 216x216 PNG，分别写入 AppScope 与 entry 的资源目录。
"""

import os
from PIL import Image, ImageDraw

SIZE = 216
BG = (14, 18, 24)
BG2 = (26, 34, 44)
BRASS = (200, 164, 100)
BRASS_DIM = (128, 104, 64)


def build(size: int) -> Image.Image:
    img = Image.new("RGB", (size, size), BG)
    draw = ImageDraw.Draw(img)
    # 对角渐变底色
    for i in range(size):
        ratio = i / size
        color = (
            int(BG[0] + (BG2[0] - BG[0]) * ratio),
            int(BG[1] + (BG2[1] - BG[1]) * ratio),
            int(BG[2] + (BG2[2] - BG[2]) * ratio),
        )
        draw.line([(i, 0), (0, i)], fill=color)
        draw.line([(size, i), (i, size)], fill=color)

    # 档案横线，暗示纸页
    for idx in range(4):
        y = int(size * (0.30 + idx * 0.12))
        draw.line([(int(size * 0.16), y), (int(size * 0.62), y)], fill=(48, 60, 74), width=2)

    # 放大镜
    cx, cy, r = int(size * 0.52), int(size * 0.44), int(size * 0.19)
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], outline=BRASS, width=5)
    draw.ellipse([cx - r + 9, cy - r + 9, cx + r - 9, cy + r - 9], outline=BRASS_DIM, width=2)
    draw.line([(cx + int(r * 0.72), cy + int(r * 0.72)), (int(size * 0.84), int(size * 0.82))],
              fill=BRASS, width=7)
    # 高光
    draw.arc([cx - r + 6, cy - r + 6, cx + r - 6, cy + r - 6], 200, 260, fill=(232, 208, 160), width=3)
    return img


def main() -> None:
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    targets = [
        os.path.join(root, "AppScope", "resources", "base", "media", "app_icon.png"),
        os.path.join(root, "entry", "src", "main", "resources", "base", "media", "app_icon.png"),
        os.path.join(root, "docs", "图片", "应用图标.png"),
    ]
    icon = build(SIZE)
    for path in targets:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        icon.save(path, "PNG")
        print("written", path, os.path.getsize(path), "bytes")


if __name__ == "__main__":
    main()
