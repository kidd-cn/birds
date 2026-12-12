/**
 * 百度百科查询别名。
 * 单字鸟名（如「鹗」）在百科首命中是汉字词条（拼音/部首/笔顺），
 * 用别名查询才命中鸟类词条（实测「鱼鹰」→ 鹗｜鹰形目鹗科鸟类）。
 * 云函数侧另有「desc=汉语文字 → found:false」守卫兜底。
 */
const BAIKE_QUERY_ALIAS = {
  鹗: '鱼鹰'
};

function toBaikeQuery(name) {
  return BAIKE_QUERY_ALIAS[name] || name;
}

module.exports = { toBaikeQuery, BAIKE_QUERY_ALIAS };
