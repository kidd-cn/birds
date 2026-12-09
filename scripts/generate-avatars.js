#!/usr/bin/env node
'use strict';

/**
 * generate-avatars.js — 离线生成 13 张互异鸟类头像 PNG（200x200）。
 *
 * 设计契约见 .superpowers/sdd/2026-12-09-phase-2-experience-loop/task-3-brief.md：
 * - 纯色圆形徽章底（半径 92）+ 居中扁平鸟形剪影 + 物种标志特征
 * - 纯色块、无渐变（控制单张 ≤ 8KB）；徽章外透明
 * - 输出：miniprogram/images/avatars/<id>.png，<id> 对应 avatar-system 的 AVATARS
 * - 确定性：纯字符串模板拼 SVG，无随机数，重复运行输出一致
 *
 * 用法：node scripts/generate-avatars.js
 */

const path = require('path');
const fs = require('fs');
const sharp = require('sharp');

const OUT_DIR = path.join(__dirname, '..', 'miniprogram', 'images', 'avatars');
const SIZE = 200;
const CX = 100;
const CY = 100;
const BADGE_R = 92;

/* ---------------- SVG 小工具（全部返回字符串片段） ---------------- */

const ellipse = (cx, cy, rx, ry, fill, rot = 0, extra = '') =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}"` +
  (rot ? ` transform="rotate(${rot} ${cx} ${cy})"` : '') + `${extra}/>`;

const circle = (cx, cy, r, fill, extra = '') =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"${extra}/>`;

const poly = (pts, fill) =>
  `<polygon points="${pts.map(p => p.join(',')).join(' ')}" fill="${fill}"/>`;

const strokePath = (d, color, w) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;

/** 尖羽：从 (cx,cy) 圆边缘沿 angleDeg 展开的细长三角（羽冠/冠羽用） */
function spike(cx, cy, r0, angleDeg, len, w, fill) {
  const a = (angleDeg * Math.PI) / 180;
  const bx = cx + r0 * Math.cos(a);
  const by = cy + r0 * Math.sin(a);
  const tx = bx + len * Math.cos(a);
  const ty = by + len * Math.sin(a);
  const px = -Math.sin(a) * w;
  const py = Math.cos(a) * w;
  return poly([[+(bx + px).toFixed(1), +(by + py).toFixed(1)], [+(tx).toFixed(1), +(ty).toFixed(1)],
    [+(bx - px).toFixed(1), +(by - py).toFixed(1)]], fill);
}

/** 扇形羽冠：一排尖羽 + 外半段黑色端斑（戴胜） */
function fanCrest(cx, cy, r0, angles, lens, w, fill, tipColor) {
  const parts = [];
  angles.forEach((ang, i) => {
    parts.push(spike(cx, cy, r0, ang, lens[i], w, fill));
    parts.push(spike(cx, cy, r0 + lens[i] * 0.45, ang, lens[i] * 0.55, w * 0.8, tipColor));
  });
  return parts;
}

/* ---------------- 13 个物种定义（取色与特征按 brief 物种区分表） ---------------- */

// 常用简写
const DARK = '#263238';      // 喙/眼通用深色
const WHITE = '#FAFAFA';

const SPECIES = [
  {
    id: 'sparrow', name: '小麻雀',
    bg: '#E8D9C0', body: '#8D6E63', headColor: '#A98274', accent: '#37332E',
    headShape: { cx: 63, cy: 74, r: 20 },
    legs: { x1: 94, x2: 112, top: 138, bottom: 156, color: '#4E342E' },
    features: [
      poly([[144, 112], [166, 106], [168, 114], [146, 122]], '#6D4C41'),            // 短尾
      ellipse(108, 112, 24, 13, '#6D4C41', -18),                                    // 深色翼
      ellipse(100, 131, 20, 9, '#BCAAA4'),                                          // 浅色腹
      circle(61, 79, 6.5, '#37332E'),                                               // 黑色颊斑
      poly([[43, 70], [30, 75], [43, 80]], '#4E342E')                               // 短锥嘴
    ],
    eye: { cx: 56, cy: 69, r: 3, fill: '#2E2018' }
  },
  {
    id: 'pigeon', name: '城市鸽',
    bg: '#D9E2EC', body: '#78909C', accent: '#546E7A',
    legs: { x1: 94, x2: 112, top: 138, bottom: 156, color: '#A1887F' },
    features: [
      poly([[144, 114], [168, 108], [172, 122], [148, 126]], '#607D8B'),            // 扇尾
      ellipse(110, 110, 26, 14, '#607D8B', -15),                                    // 翼
      ellipse(76, 94, 13, 8, '#546E7A'),                                            // 蓝灰颈
      ellipse(130, 108, 11, 7, WHITE, -20),                                         // 白色臀
      poly([[43, 70], [33, 75], [43, 79]], '#37474F')                               // 短嘴
    ],
    eye: { cx: 56, cy: 69, r: 3, fill: '#37474F' }
  },
  {
    id: 'swallow', name: '小燕子',
    bg: '#DCE9F5', body: '#37474F', accent: '#E53935',
    bodyShape: { cx: 96, cy: 116, rx: 40, ry: 20 },
    headShape: { cx: 60, cy: 80, r: 17 },
    legs: { x1: 88, x2: 104, top: 130, bottom: 150, color: '#90A4AE', w: 3 },
    features: [
      poly([[78, 104], [132, 94], [152, 106], [96, 116]], '#1A4E8F'),               // 深蓝翼/背
      ellipse(92, 126, 18, 8, '#FFE0B2'),                                           // 浅色腹
      circle(55, 91, 6.5, '#E53935'),                                               // 红色喉部
      poly([[134, 110], [172, 126], [140, 120]], '#37474F'),                        // 剪刀尾上叉
      poly([[134, 118], [168, 142], [138, 126]], '#37474F'),                        // 剪刀尾下叉
      poly([[44, 78], [34, 81], [44, 84]], DARK)                                    // 短嘴
    ],
    eye: { cx: 54, cy: 76, r: 2.8, fill: '#ECEFF1' }
  },
  {
    id: 'kingfisher', name: '蓝翠鸟',
    bg: '#D2EAF7', body: '#1E88E5', headColor: '#1976D2', accent: '#FB8C00',
    headShape: { cx: 62, cy: 72, r: 19 },
    legs: { x1: 92, x2: 106, top: 136, bottom: 150, color: '#E53935', w: 3 },
    features: [
      poly([[44, 68], [14, 77], [44, 80]], DARK),                                   // 细长直嘴
      ellipse(100, 128, 26, 12, '#FB8C00'),                                         // 橙色腹部
      ellipse(74, 94, 9, 6, '#E3F2FD'),                                             // 白色颈斑
      ellipse(108, 110, 24, 12, '#1565C0', -15)                                     // 深蓝翼
    ],
    eye: { cx: 56, cy: 68, r: 3, fill: '#102040' }
  },
  {
    id: 'egret', name: '白鹭仙子',
    bg: '#EAF2E6', body: '#F5F5F0', accent: '#F9A825',
    outline: { color: '#B5C4AF', width: 2 },
    bodyShape: { cx: 110, cy: 118, rx: 30, ry: 21 },
    headShape: { cx: 66, cy: 58, r: 11 },
    neck: [{ d: 'M 88 108 C 64 104 62 86 66 64', under: '#B5C4AF', over: '#F5F5F0', w: 12 }],
    legs: { x1: 104, x2: 118, top: 134, bottom: 158, color: '#212121', w: 3.5 },
    features: [
      poly([[56, 56], [16, 66], [56, 62]], '#F9A825')                               // 黄色细嘴
    ],
    eye: { cx: 62, cy: 56, r: 2.4, fill: DARK }
  },
  {
    id: 'hoopoe', name: '戴胜',
    bg: '#F2E4C8', body: '#C9A227', accent: '#263238',
    headShape: { cx: 62, cy: 72, r: 19 },
    legs: { x1: 94, x2: 112, top: 138, bottom: 156, color: '#6D4C41' },
    features: [
      ...fanCrest(62, 72, 17, [-100, -76, -52, -30], [28, 31, 29, 25], 4.5, '#C9A227', '#263238'), // 扇形羽冠、端部黑色
      strokePath('M 44 76 Q 28 84 22 102', '#4E342E', 3.2),                         // 细长下弯嘴
      ellipse(108, 112, 26, 13, '#9E7B1E', -18),                                    // 翼
      strokePath('M 90 108 L 128 100', '#FAF3E0', 3),                               // 翼上白纹
      strokePath('M 94 116 L 130 108', '#FAF3E0', 3),
      poly([[140, 110], [164, 106], [166, 118], [142, 122]], DARK)                  // 黑色尾带
    ],
    eye: { cx: 56, cy: 69, r: 3, fill: '#3E2723' }
  },
  {
    id: 'magpie', name: '蓝鹊',
    bg: '#DDE7F2', body: '#3949AB', headColor: '#2E3F9E', accent: WHITE,
    headShape: { cx: 60, cy: 74, r: 18 },
    legs: { x1: 92, x2: 108, top: 136, bottom: 156, color: '#37474F' },
    features: [
      poly([[136, 110], [182, 134], [178, 141], [134, 121]], '#3949AB'),            // 超长蓝色尾羽
      ellipse(106, 108, 24, 12, '#283593', -15),                                    // 深蓝翼
      ellipse(96, 126, 20, 11, WHITE),                                              // 白色腹部
      poly([[43, 70], [33, 74], [43, 78]], DARK)                                    // 短嘴
    ],
    eye: { cx: 54, cy: 71, r: 3, fill: '#1A2352' }
  },
  {
    id: 'lapwing', name: '凤头麦鸡',
    bg: '#E3EEDD', body: '#5B7B4A', headColor: '#4E6B3F', accent: '#7E57C2',
    headShape: { cx: 62, cy: 72, r: 18 },
    legs: { x1: 94, x2: 112, top: 138, bottom: 158, color: '#33691E' },
    features: [
      strokePath('M 60 55 Q 62 34 78 26', '#33691E', 2.5),                          // 细长冠羽
      strokePath('M 66 55 Q 74 36 92 32', '#33691E', 2.5),
      ellipse(114, 106, 20, 9, '#7E57C2', -18),                                     // 绿紫金属光泽背
      ellipse(96, 128, 18, 10, WHITE),                                              // 白色腹
      poly([[45, 70], [34, 74], [45, 78]], '#33422A')                               // 短嘴
    ],
    eye: { cx: 56, cy: 69, r: 3, fill: '#1B3321' }
  },
  {
    id: 'goose', name: '斑头雁',
    bg: '#E5E9EC', body: '#90A4AE', headColor: WHITE, accent: '#212121',
    outline: { color: '#9FB2BC', width: 1.5 },
    bodyShape: { cx: 106, cy: 122, rx: 44, ry: 26 },
    headShape: { cx: 64, cy: 64, r: 17 },
    neck: [{ d: 'M 68 80 L 84 106', under: '#9FB2BC', over: '#CFD8DC', w: 13 }],
    legs: { x1: 96, x2: 116, top: 142, bottom: 158, color: '#E88C4A', w: 4 },
    features: [
      strokePath('M 49 58 L 79 58', '#212121', 4.5),                                // 头部黑色横纹
      strokePath('M 48 67 L 80 67', '#212121', 4.5),
      ellipse(88, 118, 16, 22, '#ECEFF1'),                                          // 白色前胸
      poly([[146, 114], [170, 108], [172, 120], [148, 124]], '#78909C'),            // 灰扇尾
      poly([[48, 70], [34, 76], [48, 80]], '#ED9F2E')                               // 橙黄嘴
    ],
    eye: { cx: 57, cy: 60, r: 2.6, fill: '#263238' }
  },
  {
    id: 'redstart', name: '北红尾鸲',
    bg: '#F7E3D4', body: '#B7492C', headColor: '#B0BEC5', accent: '#E0763C',
    headShape: { cx: 62, cy: 72, r: 19 },
    legs: { x1: 94, x2: 112, top: 138, bottom: 156, color: '#5D4037' },
    features: [
      poly([[138, 112], [164, 106], [166, 118], [142, 122]], '#E0763C'),            // 锈橙尾
      ellipse(106, 110, 24, 12, '#8B3A22', -15),                                    // 深锈翼
      ellipse(98, 129, 24, 11, '#E0763C'),                                          // 锈橙腹部
      poly([[43, 70], [33, 74], [43, 78]], DARK)                                    // 短嘴
    ],
    eye: { cx: 56, cy: 69, r: 3, fill: '#263238' }
  },
  {
    id: 'spoonbill', name: '黑脸琵鹭',
    bg: '#E4DCF2', body: '#ECEAE4', accent: DARK,
    outline: { color: '#B4AECB', width: 2 },
    bodyShape: { cx: 104, cy: 116, rx: 34, ry: 23 },
    headShape: { cx: 70, cy: 58, r: 11 },
    neck: [{ d: 'M 84 104 C 66 100 64 84 70 62', under: '#B4AECB', over: '#ECEAE4', w: 11 }],
    legs: { x1: 96, x2: 112, top: 132, bottom: 156, color: '#212121', w: 3.5 },
    features: [
      poly([[58, 56], [28, 60], [28, 65], [58, 61]], DARK),                         // 长嘴直段
      ellipse(26, 62, 7.5, 6, DARK),                                                // 匙状端
      ellipse(62, 58, 7.5, 7, DARK)                                                 // 黑色脸
    ],
    eye: { cx: 62, cy: 58, r: 1.6, fill: WHITE }
  },
  {
    id: 'crested_ibis', name: '朱鹮',
    bg: '#F6DFD8', body: '#D96C57', accent: '#E53935',
    headShape: { cx: 62, cy: 70, r: 19 },
    legs: { x1: 94, x2: 112, top: 138, bottom: 156, color: '#8D4A3A' },
    features: [
      strokePath('M 76 60 Q 92 56 98 74', '#D96C57', 4),                            // 下垂冠羽
      strokePath('M 78 64 Q 96 64 102 82', '#B95644', 3.5),
      strokePath('M 44 74 Q 28 84 22 100', '#6B4A3F', 3.2),                         // 下弯长嘴
      ellipse(110, 108, 22, 11, '#A9A4A2', -15),                                    // 灰色羽
      circle(54, 66, 6.5, '#E53935')                                                // 朱红面颊
    ],
    eye: { cx: 54, cy: 65, r: 2.2, fill: '#3E2723' }
  },
  {
    id: 'oriental_stork', name: '东方白鹳',
    bg: '#E8EEF2', body: '#FAFAF8', accent: '#D32F2F',
    outline: { color: '#B9C4CC', width: 2 },
    bodyShape: { cx: 104, cy: 118, rx: 36, ry: 24 },
    headShape: { cx: 68, cy: 54, r: 11 },
    neck: [{ d: 'M 86 104 L 70 60', under: '#B9C4CC', over: '#FAFAF8', w: 11 }],
    legs: { x1: 96, x2: 114, top: 136, bottom: 158, color: '#C62828', w: 3.5 },
    features: [
      poly([[58, 52], [20, 63], [58, 58]], '#D32F2F'),                              // 红色长嘴
      ellipse(116, 106, 24, 13, DARK, -18),                                         // 黑翅
      poly([[138, 114], [160, 110], [162, 122], [140, 126]], DARK),                 // 黑尾
      circle(63, 52, 4, 'none', ' stroke="#D32F2F" stroke-width="2"')               // 红色眼周
    ],
    eye: { cx: 63, cy: 52, r: 2, fill: DARK }
  }
];

/* ---------------- 模板组装 ---------------- */

/**
 * 由物种规格拼出 200x200 SVG：圆形徽章底 + 扁平鸟形 + 标志特征。
 * @param {{id:string,bg:string,body:string,accent:string,features:Array<string>}} spec
 * @returns {string} SVG 文本
 */
function birdSvg(spec) {
  const el = [];
  // 徽章底
  el.push(circle(CX, CY, BADGE_R, spec.bg));
  // 身后层（预留）
  el.push(...(spec.behind || []));
  // 腿（画在身体下层，露出下段）
  if (spec.legs) {
    const { x1, x2, top, bottom, color, w = 3.5 } = spec.legs;
    el.push(strokePath(`M ${x1} ${top} L ${x1 - 2} ${bottom}`, color, w));
    el.push(strokePath(`M ${x2} ${top} L ${x2 + 2} ${bottom}`, color, w));
  }
  // 身体（可选描边，提升浅色羽与浅底的可辨识度）
  const b = spec.bodyShape || { cx: 102, cy: 118, rx: 40, ry: 25 };
  const outline = spec.outline
    ? ` stroke="${spec.outline.color}" stroke-width="${spec.outline.width}"` : '';
  el.push(ellipse(b.cx, b.cy, b.rx, b.ry, spec.body, 0, outline));
  // 颈部（先描边层后填充层）
  if (spec.neck) {
    for (const seg of spec.neck) el.push(strokePath(seg.d, seg.under, seg.w + 4));
    for (const seg of spec.neck) el.push(strokePath(seg.d, seg.over, seg.w));
  }
  // 头部
  const h = spec.headShape || { cx: 63, cy: 73, r: 19 };
  el.push(circle(h.cx, h.cy, h.r, spec.headColor || spec.body, outline));
  // 物种标志特征
  el.push(...(spec.features || []));
  // 眼睛
  if (spec.eye) el.push(circle(spec.eye.cx, spec.eye.cy, spec.eye.r, spec.eye.fill));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" ` +
    `width="${SIZE}" height="${SIZE}">${el.join('')}</svg>`;
}

/* ---------------- 产出 ---------------- */

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  let total = 0;
  for (const spec of SPECIES) {
    const svg = birdSvg(spec);
    const out = path.join(OUT_DIR, `${spec.id}.png`);
    const info = await sharp(Buffer.from(svg))
      .png({ compressionLevel: 9 })
      .toFile(out);
    total += info.size;
    const flag = info.size > 8192 ? '  << 超 8KB，需简化' : '';
    console.log(`${spec.id.padEnd(15)} ${String(info.size).padStart(6)} B${flag}`);
  }
  console.log(`total ${total} B across ${SPECIES.length} files (cap: 8192 B each, < 102400 B total)`);
}

module.exports = { SPECIES, birdSvg };

if (require.main === module) {
  main().catch(err => { console.error(err); process.exitCode = 1; });
}
