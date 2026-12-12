#!/usr/bin/env python3
"""为深圳鸟类大全抓取鸟鸣音频（Wikimedia Commons，开放 API 无需 key）。

策略：按学名检索 Commons 音频文件（filetype:audio "<scientificName>"），
候选优先选标题含学名的文件；取 MP3 转码地址（微信音频仅支持 mp3/aac/m4a/wav）
与署名/许可证元数据。查不到的种不生成条目（宁缺毋滥，UI 隐藏播放按钮）。

输出：miniprogram/utils/birdSounds.js
"""
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

UA = {"User-Agent": "shenzhen-bird-demo/0.1 (school science project; contact: none)"}
API = "https://commons.wikimedia.org/w/api.php"


def api(params, retries=4):
    """带 429/网络退避重试的 API 调用（Commons 限流严格）。"""
    url = API + "?" + urllib.parse.urlencode(params)
    delay = 5
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=30) as resp:
                return json.loads(resp.read())
        except urllib.error.HTTPError as e:
            if e.code in (429, 503) and attempt < retries - 1:
                print(f"  429/503，等待 {delay}s 重试", file=sys.stderr)
                time.sleep(delay)
                delay = min(delay * 2, 60)
                continue
            raise
    raise RuntimeError("retries exhausted")


def search_audio(query, limit=8):
    try:
        r = api({
            "action": "query", "list": "search",
            "srsearch": f'filetype:audio {query}',
            "srnamespace": "6", "srlimit": str(limit), "format": "json",
        })
        return [h["title"] for h in r.get("query", {}).get("search", [])]
    except Exception as e:
        print(f"  search({query}) 失败: {e}", file=sys.stderr)
        return []


def file_info(title):
    try:
        r = api({
            "action": "query", "titles": title,
            "prop": "videoinfo", "viprop": "derivatives|extmetadata|url",
            "format": "json",
        })
    except Exception:
        return None
    pages = r.get("query", {}).get("pages", {})
    for p in pages.values():
        vi = (p.get("videoinfo") or [{}])[0]
        mp3 = None
        for d in vi.get("derivatives", []):
            if d.get("type") == "audio/mpeg" and d.get("src"):
                mp3 = d["src"]
                break
        if not mp3:
            continue
        meta = vi.get("extmetadata", {})

        def field(k):
            v = meta.get(k, {}).get("value", "")
            v = re.sub(r"<[^>]+>", "", str(v)).strip()
            return v

        return {
            "url": mp3,
            "artist": field("Artist") or "未知录音者",
            "license": field("LicenseShortName") or "见来源页",
            "page": vi.get("descriptionurl", ""),
            "title": title,
        }
    return None


def pick(candidates, sci, name):
    """优先标题含学名（忽略大小写/空格）的文件，其次含中文名。"""
    norm = sci.lower().replace(" ", "_")
    for c in candidates:
        if norm in c.lower().replace(" ", "_"):
            return c
    for c in candidates:
        if name in c:
            return c
    return candidates[0] if candidates else None


def main():
    # 从数据集读取全部学名（node 导出太绕，直接正则解析数据文件）
    src = open("miniprogram/utils/shenzhenBirds.js", encoding="utf-8").read()
    rows = re.findall(
        r"\{ name: '([^']+)', scientificName: '([^']+)', residency:", src)
    print(f"共 {len(rows)} 种", file=sys.stderr)

    # 断点续跑：保留已抓到的条目（重跑只补缺失的）
    out = {}
    try:
        prev = open("miniprogram/utils/birdSounds.js", encoding="utf-8").read()
        for m in re.finditer(
                r"'([^']+)': \{ url: '([^']+)', artist: '([^']+)', "
                r"license: '([^']+)', page: '([^']*)' \}", prev):
            out[m.group(1)] = {
                "url": m.group(2), "artist": m.group(3),
                "license": m.group(4), "page": m.group(5)}
        if out:
            print(f"断点续跑：已有 {len(out)} 条", file=sys.stderr)
    except FileNotFoundError:
        pass

    for i, (name, sci) in enumerate(rows, 1):
        if name in out:
            continue
        try:
            cands = search_audio(f'"{sci}"')
            if not cands:
                cands = search_audio(sci)
            if not cands:
                cands = search_audio(name)     # 中文名兜底（如「畫眉」文件）
            title = pick(cands, sci, name)
            if title:
                info = file_info(title)
                if info:
                    out[name] = info
            print(f"[{i}/{len(rows)}] {name} {'✓' if name in out else '×'}",
                  file=sys.stderr)
        except Exception as e:
            print(f"[{i}/{len(rows)}] {name} ERR {e}", file=sys.stderr)
        time.sleep(2.5)

    lines = [
        "/**",
        " * 鸟鸣音频（Wikimedia Commons 开放资源，MP3 转码）。",
        " * 由 scripts/fetch-bird-sounds.py 抓取生成；每条含署名与许可证，",
        " * 详情卡片播放时须展示「声音来自 Wikimedia Commons · 录音者 · 许可证」。",
        " * 查不到的种不生成条目（UI 隐藏播放按钮，宁缺毋滥）。",
        " */",
        "const BIRD_SOUNDS = {",
    ]
    for name, info in out.items():
        lines.append(
            f"  '{name}': {{ url: '{info['url']}', artist: '{info['artist']}', "
            f"license: '{info['license']}', page: '{info['page']}' }},")
    lines.append("};")
    lines.append("")
    lines.append("module.exports = { BIRD_SOUNDS };")
    open("miniprogram/utils/birdSounds.js", "w", encoding="utf-8").write(
        "\n".join(lines) + "\n")
    print(f"完成：{len(out)}/{len(rows)} 种有音频", file=sys.stderr)


if __name__ == "__main__":
    main()
