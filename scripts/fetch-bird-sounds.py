#!/usr/bin/env python3
"""为深圳鸟类大全抓取鸟鸣音频**链接**（不下载音频，只存 URL）。

数据源（按优先级）：
1. 人工核验覆盖（MANUAL_OVERRIDES）：iNat/Commons 无可用录音，或自动抓到
   的音频实为视频音轨/人声时使用；覆盖项**优先于**自动抓取。
2. iNaturalist 开放 API：按学名查 research/sound 观测，只取 CC 许可录音
   （cc0 / cc-by / cc-by-sa / cc-by-nc / cc-by-nc-sa），取票数最高者；
   URL 多为 .m4a/.mp3/.wav（微信 InnerAudioContext 均可播放）。
3. Wikimedia Commons：按学名/中文名检索 MP3 转码，取署名与许可证。

注意：iNat 只保证观测物种与 CC 许可，**不保证音频是目标鸟种**（可能是
手机视频音轨、人声或背景其他鸟）。关键鸟种需人工试听核验。
`startTime`（秒）可选，用于跳过长录音开头的环境声，直接从叫声处播放。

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

# 人工核验条目：优先于自动抓取。
# - 白肩雕 / 东方白鹳：iNat/Commons 确无录音，补 xeno-canto。
# - 黑脸琵鹭：iNat 唯一录音（observation 385453306）实为手机视频音轨里的人声，
#   不是鸟叫；改用 xeno-canto XC134758（John Wright，日本佐贺，2013-05-24，
#   亚成鸟叫声，极轻低频的两声）。录音 00:27 处有叫声，故从 26.8s 开始播。
# - 针尾鸭 / 绿头鸭：iNat 按票数把同一条杂交个体（Mallard × Northern Pintail，
#   加拿大）排到最前，导致两种共用一条录音；改用 BirdNET 核验过的单种录音。
MANUAL_OVERRIDES = {
    "白肩雕": {"url": "https://xeno-canto.org/582823/download",
             "artist": "Jarek Matusiak", "license": "CC BY-NC-SA 4.0",
             "source": "xeno-canto", "page": "https://xeno-canto.org/582823"},
    "东方白鹳": {"url": "https://xeno-canto.org/401954/download",
              "artist": "Oscar Campbell", "license": "CC BY-NC-SA 4.0",
              "source": "xeno-canto", "page": "https://xeno-canto.org/401954"},
    "黑脸琵鹭": {"url": "https://xeno-canto.org/134758/download",
              "artist": "John Wright", "license": "CC BY-NC-SA 3.0",
              "source": "xeno-canto", "page": "https://xeno-canto.org/134758",
              "startTime": 26.8},
    "针尾鸭": {"url": "https://xeno-canto.org/738731/download",
             "artist": "Seth Beaudreault", "license": "CC BY-NC-SA 4.0",
             "source": "xeno-canto", "page": "https://xeno-canto.org/738731"},
    "绿头鸭": {"url": "https://upload.wikimedia.org/wikipedia/commons/6/69/Anas_platyrhynchos_-_Mallard_XC62258.mp3",
             "artist": "Jonathon Jongsma", "license": "CC BY-SA 3.0",
             "source": "Wikimedia Commons",
             "page": "https://commons.wikimedia.org/wiki/File:Anas_platyrhynchos_-_Mallard_XC62258.mp3"},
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
def inat_sound(sci, strict=True, exclude_pages=None):
    params = urllib.parse.urlencode({
        "taxon_name": sci, "sounds": "true", "per_page": "15",
        "order_by": "votes", "locale": "zh-CN",
    })
    exclude_pages = exclude_pages or set()
    try:
        data = http_json(f"{INAT_API}?{params}")
    except Exception as e:
        print(f"  iNat 失败: {e}", file=sys.stderr)
        return None
    for obs in data.get("results", []):
        taxon = obs.get("taxon") or {}
        # 只认精确到种的观测：排除杂交个体、家养变种、属/科级鉴定
        if (taxon.get("name") or "").lower() != sci.lower() or taxon.get("rank") != "species":
            continue
        obs_url = f"https://www.inaturalist.org/observations/{obs.get('id')}"
        if obs_url in exclude_pages:
            continue
        login = (obs.get("user") or {}).get("login") or "iNaturalist 用户"
        for sound in obs.get("sounds") or []:
            lic = sound.get("license_code")
            url = sound.get("file_url") or ""
            base = url.split("?")[0]
            licensed = lic in CC_LICENSES
            if (licensed or not strict) and base.endswith(AUDIO_EXT):
                return {
                    "url": url,
                    "artist": login,
                    "license": (lic.upper().replace("CC-", "CC ")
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
                r"license:\s*\'([^\']*)\',\s*source:\s*\'([^\']*)\',\s*page:\s*\'([^\']*)\'"
                r"(?:,\s*startTime:\s*([\d.]+))?\s*\}", prev):
            entry = {"url": m.group(2), "artist": m.group(3),
                     "license": m.group(4), "source": m.group(5),
                     "page": m.group(6)}
            if m.group(7):
                entry["startTime"] = float(m.group(7))
            out[m.group(1)] = entry
        if out:
            print(f"断点续跑：已有 {len(out)} 条", file=sys.stderr)
    except FileNotFoundError:
        pass

    # 去重：同一录音页/URL 不能被两个鸟种复用（杂交观测会同时命中两个种）
    used_pages = {info.get("page") for info in out.values() if info.get("page")}
    used_urls = {info.get("url") for info in out.values() if info.get("url")}

    for i, (name, sci) in enumerate(rows, 1):
        # 人工核验项始终优先（含断点续跑时纠正旧条目）
        if name in MANUAL_OVERRIDES:
            info = MANUAL_OVERRIDES[name]
            out[name] = info
            if info.get("page"):
                used_pages.add(info["page"])
            if info.get("url"):
                used_urls.add(info["url"])
            print(f"[{i}/{len(rows)}] {name} ✓ 人工核验", file=sys.stderr)
            continue
        if name in out:
            continue
        # CC 优先 → 宽松（署名录音者的其他许可）→ Commons 兜底
        info = inat_sound(sci, strict=True, exclude_pages=used_pages)
        if not info:
            time.sleep(0.8)
            info = inat_sound(sci, strict=False, exclude_pages=used_pages)
        if not info:
            time.sleep(0.5)
            info = commons_sound(sci, name)
            if info and (info.get("page") in used_pages or info.get("url") in used_urls):
                info = None
        if info:
            out[name] = info
            if info.get("page"):
                used_pages.add(info["page"])
            if info.get("url"):
                used_urls.add(info["url"])
        print(f"[{i}/{len(rows)}] {name} "
              f"{('✓ ' + info['source']) if info else '×'}", file=sys.stderr)
        time.sleep(1.2)

    # 修正历史生成的许可证文案（旧版把 cc-by-nc 拼成 CC BY-BY-NC）
    for info in out.values():
        info["license"] = info.get("license", "").replace("CC BY-BY", "CC BY")

    lines = [
        "/**",
        " * 鸟鸣音频链接（不打包音频，只存链接；播放时流式拉取）。",
        " * 由 scripts/fetch-bird-sounds.py 抓取生成：人工核验的 xeno-canto 条目",
        " * 优先，iNaturalist（仅 CC 许可）次之，Wikimedia Commons 兜底。",
        " * 每条含署名/许可证/来源页，详情卡片播放时须展示",
        " * 「声音：录音者 · 许可证 · 来源」；startTime 用于跳过录音开头环境声。",
        " * 查不到的种不生成条目（UI 隐藏播放按钮，宁缺毋滥）。",
        " */",
        "const BIRD_SOUNDS = {",
    ]
    for name, info in out.items():
        extra = f", startTime: {info['startTime']}" if "startTime" in info else ""
        lines.append(
            f"  '{name}': {{ url: '{info['url']}', artist: '{info['artist']}', "
            f"license: '{info['license']}', source: '{info['source']}', "
            f"page: '{info['page']}'{extra} }},")
    lines.append("};")
    lines.append("")
    lines.append("module.exports = { BIRD_SOUNDS };")
    open("miniprogram/utils/birdSounds.js", "w", encoding="utf-8").write(
        "\n".join(lines) + "\n")
    print(f"完成：{len(out)}/{len(rows)} 种有音频", file=sys.stderr)


if __name__ == "__main__":
    main()
