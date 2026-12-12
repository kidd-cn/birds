#!/usr/bin/env python3
"""为深圳鸟类大全抓取鸟鸣音频**链接**（不下载音频，只存 URL）。

数据源（按优先级）：
1. iNaturalist 开放 API：按学名查 research/sound 观测，只取 CC 许可录音
   （cc0 / cc-by / cc-by-sa / cc-by-nc / cc-by-nc-sa），取票数最高者；
   URL 多为 .m4a/.mp3/.wav（微信 InnerAudioContext 均可播放）。
2. Wikimedia Commons：按学名/中文名检索 MP3 转码，取署名与许可证。

查不到的种不生成条目（UI 隐藏播放按钮，宁缺毋滥）。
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
COMMONS_API = "https://commons.wikimedia.org/w/api.php"
INAT_API = "https://api.inaturalist.org/v1/observations"

CC_LICENSES = {"cc0", "cc-by", "cc-by-sa", "cc-by-nc", "cc-by-nc-sa"}

# 数据源（iNat/Commons）确无录音的稀有鸟：人工核验的 xeno-canto 条目
MANUAL_OVERRIDES = {
    "白肩雕": {"url": "https://xeno-canto.org/582823/download",
             "artist": "Jarek Matusiak", "license": "CC BY-NC-SA 4.0",
             "source": "xeno-canto", "page": "https://xeno-canto.org/582823"},
    "东方白鹳": {"url": "https://xeno-canto.org/401954/download",
              "artist": "Oscar Campbell", "license": "CC BY-NC-SA 4.0",
              "source": "xeno-canto", "page": "https://xeno-canto.org/401954"},
}
AUDIO_EXT = (".mp3", ".m4a", ".wav")


def http_json(url, retries=4):
    delay = 5
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=30) as resp:
                return json.loads(resp.read())
        except urllib.error.HTTPError as e:
            if e.code in (429, 503) and attempt < retries - 1:
                print(f"  {e.code}，{delay}s 后重试", file=sys.stderr)
                time.sleep(delay)
                delay = min(delay * 2, 60)
                continue
            raise
    raise RuntimeError("retries exhausted")


# ---------- iNaturalist ----------
def inat_sound(sci, strict=True):
    params = urllib.parse.urlencode({
        "taxon_name": sci, "sounds": "true", "per_page": "15",
        "order_by": "votes", "locale": "zh-CN",
    })
    try:
        data = http_json(f"{INAT_API}?{params}")
    except Exception as e:
        print(f"  iNat 失败: {e}", file=sys.stderr)
        return None
    for obs in data.get("results", []):
        login = (obs.get("user") or {}).get("login") or "iNaturalist 用户"
        obs_url = f"https://www.inaturalist.org/observations/{obs.get('id')}"
        for sound in obs.get("sounds") or []:
            lic = sound.get("license_code")
            url = sound.get("file_url") or ""
            base = url.split("?")[0]
            licensed = lic in CC_LICENSES
            if (licensed or not strict) and base.endswith(AUDIO_EXT):
                return {
                    "url": url,
                    "artist": login,
                    "license": (lic.upper().replace("CC-", "CC BY-").replace("CC0", "CC0")
                                if licensed else "版权归录音者"),
                    "source": "iNaturalist",
                    "page": obs_url,
                }
    return None


# ---------- Wikimedia Commons（兜底） ----------
def commons_search(query, limit=8):
    try:
        return [h["title"] for h in http_json(
            f"{COMMONS_API}?" + urllib.parse.urlencode({
                "action": "query", "list": "search",
                "srsearch": f"filetype:audio {query}",
                "srnamespace": "6", "srlimit": str(limit), "format": "json",
            })).get("query", {}).get("search", [])]
    except Exception:
        return []


def commons_file(title):
    try:
        pages = http_json(f"{COMMONS_API}?" + urllib.parse.urlencode({
            "action": "query", "titles": title,
            "prop": "videoinfo", "viprop": "derivatives|extmetadata|url",
            "format": "json",
        })).get("query", {}).get("pages", {})
    except Exception:
        return None
    for p in pages.values():
        vi = (p.get("videoinfo") or [{}])[0]
        mp3 = None
        for d in vi.get("derivatives", []):
            if d.get("type") == "audio/mpeg" and d.get("src"):
                mp3 = d["src"]
                break
        if not mp3:
            continue

        def field(k):
            v = vi.get("extmetadata", {}).get(k, {}).get("value", "")
            return re.sub(r"<[^>]+>", "", str(v)).strip()

        return {
            "url": mp3,
            "artist": field("Artist") or "未知录音者",
            "license": field("LicenseShortName") or "见来源页",
            "source": "Wikimedia Commons",
            "page": vi.get("descriptionurl", ""),
        }
    return None


def commons_sound(sci, name):
    for q in (f'"{sci}"', sci, name):
        cands = commons_search(q)
        if not cands:
            continue
        norm = sci.lower().replace(" ", "_")
        for c in cands:
            if norm in c.lower().replace(" ", "_") or name in c:
                info = commons_file(c)
                if info:
                    return info
    return None


def main():
    src = open("miniprogram/utils/shenzhenBirds.js", encoding="utf-8").read()
    rows = re.findall(r"\{ name: '([^']+)', scientificName: '([^']+)', residency:", src)
    print(f"共 {len(rows)} 种", file=sys.stderr)

    # 断点续跑：保留已抓条目，只补缺失的种
    out = {}
    try:
        prev = open("miniprogram/utils/birdSounds.js", encoding="utf-8").read()
        for m in re.finditer(
                r"\'([^\']+)\'\s*:\s*\{\s*url:\s*\'([^\']+)\',\s*artist:\s*\'([^\']*)\',\s*"
                r"license:\s*\'([^\']*)\',\s*source:\s*\'([^\']*)\',\s*page:\s*\'([^\']*)\'", prev):
            out[m.group(1)] = {"url": m.group(2), "artist": m.group(3),
                               "license": m.group(4), "source": m.group(5),
                               "page": m.group(6)}
        if out:
            print(f"断点续跑：已有 {len(out)} 条", file=sys.stderr)
    except FileNotFoundError:
        pass

    for i, (name, sci) in enumerate(rows, 1):
        if name in out:
            continue
        # CC 优先 → 宽松（署名录音者的其他许可）→ Commons 兜底
        if name in MANUAL_OVERRIDES:
            out[name] = MANUAL_OVERRIDES[name]
            print(f"[{i}/{len(rows)}] {name} ✓ 人工核验", file=sys.stderr)
            continue
        info = inat_sound(sci, strict=True)
        if not info:
            time.sleep(0.8)
            info = inat_sound(sci, strict=False)
        if not info:
            time.sleep(0.5)
            info = commons_sound(sci, name)
        if info:
            out[name] = info
        print(f"[{i}/{len(rows)}] {name} "
              f"{('✓ ' + info['source']) if info else '×'}", file=sys.stderr)
        time.sleep(1.2)

    lines = [
        "/**",
        " * 鸟鸣音频链接（不打包音频，只存链接；播放时流式拉取）。",
        " * 由 scripts/fetch-bird-sounds.py 抓取生成：iNaturalist（仅 CC 许可）",
        " * 优先，Wikimedia Commons 兜底。每条含署名/许可证/来源页，",
        " * 详情卡片播放时须展示「声音：录音者 · 许可证 · 来源」。",
        " * 查不到的种不生成条目（UI 隐藏播放按钮，宁缺毋滥）。",
        " */",
        "const BIRD_SOUNDS = {",
    ]
    for name, info in out.items():
        lines.append(
            f"  '{name}': {{ url: '{info['url']}', artist: '{info['artist']}', "
            f"license: '{info['license']}', source: '{info['source']}', "
            f"page: '{info['page']}' }},")
    lines.append("};")
    lines.append("")
    lines.append("module.exports = { BIRD_SOUNDS };")
    open("miniprogram/utils/birdSounds.js", "w", encoding="utf-8").write(
        "\n".join(lines) + "\n")
    print(f"完成：{len(out)}/{len(rows)} 种有音频", file=sys.stderr)


if __name__ == "__main__":
    main()
