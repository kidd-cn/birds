/**
 * 鸟鸣音频（Wikimedia Commons 开放资源，MP3 转码）。
 * 由 scripts/fetch-bird-sounds.py 抓取生成；每条含署名与许可证，
 * 详情卡片播放时须展示「声音来自 Wikimedia Commons · 录音者 · 许可证」。
 * 查不到的种不生成条目（UI 隐藏播放按钮，宁缺毋滥）。
 */
const BIRD_SOUNDS = {
  '黑翅长脚鹬': { url: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/5/5e/Black-winged_stilt_%28Himantopus_himantopus_himantopus%29.ogg/Black-winged_stilt_%28Himantopus_himantopus_himantopus%29.ogg.mp3', artist: 'Ashahar alias Krishna Khan', license: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Black-winged_stilt_(Himantopus_himantopus_himantopus).ogg' },
  '凤头䴙䴘': { url: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/3/30/Great_Crested_Grebe_%28Podiceps_cristatus%29_%28W1CDR0001488_BD4%29.ogg/Great_Crested_Grebe_%28Podiceps_cristatus%29_%28W1CDR0001488_BD4%29.ogg.mp3', artist: '未知录音者', license: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Great_Crested_Grebe_(Podiceps_cristatus)_(W1CDR0001488_BD4).ogg' },
  '白肩雕': { url: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c0/De-Kaiseradler.ogg/De-Kaiseradler.ogg.mp3', artist: 'Jeuwre', license: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:De-Kaiseradler.ogg' },
  '红耳鹎': { url: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/f/f5/Red-whiskered_bulbul_%28Pycnonotus_jocosus%29.wav/Red-whiskered_bulbul_%28Pycnonotus_jocosus%29.wav.mp3', artist: 'Subhashish Panigrahi', license: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Red-whiskered_bulbul_(Pycnonotus_jocosus).wav' },
  '小䴙䴘': { url: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/7/7e/Tachybaptus_ruficollis_%28call%29.wav/Tachybaptus_ruficollis_%28call%29.wav.mp3', artist: 'Flor WMCH', license: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Tachybaptus_ruficollis_(call).wav' },
  '白胸苦恶鸟': { url: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/1/13/White_breasted_waterhen.wav/White_breasted_waterhen.wav.mp3', artist: 'Ganesh Mohan T', license: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:White_breasted_waterhen.wav' },
  '画眉': { url: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/a/ad/%E7%95%AB%E7%9C%89%E9%B3%A5%E5%94%B1%E3%80%8C%E8%AB%8B%E4%BD%A0%E2%80%A6%E6%AD%BB%E7%B5%A6%E4%BD%A0%E7%9C%8B%E3%80%8D.ogg/%E7%95%AB%E7%9C%89%E9%B3%A5%E5%94%B1%E3%80%8C%E8%AB%8B%E4%BD%A0%E2%80%A6%E6%AD%BB%E7%B5%A6%E4%BD%A0%E7%9C%8B%E3%80%8D.ogg.mp3', artist: 'Jidanni', license: 'CC0', page: 'https://commons.wikimedia.org/wiki/File:%E7%95%AB%E7%9C%89%E9%B3%A5%E5%94%B1%E3%80%8C%E8%AB%8B%E4%BD%A0%E2%80%A6%E6%AD%BB%E7%B5%A6%E4%BD%A0%E7%9C%8B%E3%80%8D.ogg' },
};

module.exports = { BIRD_SOUNDS };
