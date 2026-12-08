/**
 * WXML 标签开闭配对检查。
 *
 * findUnbalancedTags(source): 去掉注释后用栈检查标签开闭；
 * 自闭合的 <tag … /> 不入栈；每条错误说明涉及的标签。
 */

const COMMENT_PATTERN = /<!--[\s\S]*?-->/g;

// 逐个取出 </tag>、<tag …>、<tag … />；属性值内的引号与尖括号先按引号配对消费。
const TAG_PATTERN = /<(\/?)([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>/g;

function findUnbalancedTags(source) {
  const errors = [];
  const stripped = String(source).replace(COMMENT_PATTERN, '');
  const stack = [];
  let match;
  TAG_PATTERN.lastIndex = 0;
  while ((match = TAG_PATTERN.exec(stripped)) !== null) {
    const [, isClose, name, , isSelfClosing] = match;
    if (isClose) {
      const top = stack.pop();
      if (top === undefined) {
        errors.push(`多余的闭合标签 </${name}>，没有对应的开始标签`);
      } else if (top !== name) {
        errors.push(`标签错配: <${top}> 被 </${name}> 提前关闭`);
      }
    } else if (!isSelfClosing) {
      stack.push(name);
    }
  }
  stack.forEach((name) => {
    errors.push(`未闭合的标签 <${name}>`);
  });
  return errors;
}

module.exports = { findUnbalancedTags };
