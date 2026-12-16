#!/usr/bin/env python3
"""生成 tabBar 图标(6 张 81×81 RGBA PNG,纯 stdlib,无 PIL 依赖)。

字形:home=三角屋顶+方身,guide=翻开书,me=头圆+肩半圆。
颜色:未选中 #9aa79e,选中 #1e6b45。输出到 miniprogram/images/tabbar/。
"""
import zlib, struct, os

SIZE = 81
GRAY = (154, 167, 158, 255)   # #9aa79e
GREEN = (30, 107, 69, 255)    # #1e6b45
OUT = os.path.join(os.path.dirname(__file__), '..', 'miniprogram', 'images', 'tabbar')


def in_home(x, y):
    """三角屋顶(顶点 40,10 → 底 12..68,44)+ 方身(24,44..68)。"""
    if 24 <= x <= 56 and 44 <= y <= 68:
        return True
    if 12 <= y <= 44:
        # 屋顶斜边:从 (40,10) 向下展开
        half = (y - 10) * (28 / 34) + 12 - 12  # 顶点在 x=40
        return abs(x - 40.5) <= half
    return False


def in_guide(x, y):
    """翻开书:两页对称梯形 + 中缝。"""
    if not (12 <= y <= 66):
        return False
    if 38 <= x <= 43:
        return True  # 中缝
    if x < 38:
        t = (y - 12) / 54
        return 8 + t * 6 <= x <= 36
    t = (y - 12) / 54
    return 45 <= x <= 73 - t * 6


def in_me(x, y):
    """头圆(圆心 40.5,28 r=13)+ 肩半圆(圆心 40.5,66 r=22,只取上半)。"""
    if (x - 40.5) ** 2 + (y - 27) ** 2 <= 13 ** 2:
        return True
    if 44 <= y <= 68 and (x - 40.5) ** 2 + (y - 68) ** 2 <= 22 ** 2:
        return True
    return False


def png(path, inside, color):
    rows = []
    for y in range(SIZE):
        row = bytearray([0])  # filter type 0
        for x in range(SIZE):
            if inside(x, y):
                row += bytes(color)
            else:
                row += bytes((0, 0, 0, 0))
        rows.append(bytes(row))
    raw = b''.join(rows)
    def chunk(tag, data):
        c = struct.pack('>I', len(data)) + tag + data
        return c + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)
    ihdr = struct.pack('>IIBBBBB', SIZE, SIZE, 8, 6, 0, 0, 0)
    body = chunk(b'IHDR', ihdr) + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b'')
    with open(path, 'wb') as f:
        f.write(b'\x89PNG\r\n\x1a\n' + body)


os.makedirs(OUT, exist_ok=True)
for name, shape in (('home', in_home), ('guide', in_guide), ('me', in_me)):
    for suffix, color in (('', GRAY), ('-active', GREEN)):
        png(os.path.join(OUT, f'{name}{suffix}.png'), shape, color)
        print('wrote', f'{name}{suffix}.png')
