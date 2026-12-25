// Inspect authored literals only. Never execute expressions or inspect rendered user data.
const palette = '(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|mauve|olive|mist|taupe)-(?:50|[1-9]00|950)|black|white';
const utilities = '(?:text|bg|border(?:-[xytrblse])?|divide|outline|ring(?:-offset)?|inset-ring|shadow|inset-shadow|drop-shadow|fill|stroke|accent|caret|decoration|placeholder|from|via|to)';
const literal = String.raw`(?:#[\da-f]{3,4}(?:[\da-f]{2}){0,2}\b|(?:rgba?|hsla?|hwb|oklch|oklab|lab|lch|color)\([^)]*\)|var\(--color-(?:` + palette + String.raw`)\)|\b(?:red|green|blue|orange|yellow|purple|pink|black|white|gray|grey|lime|teal|navy|maroon|silver|aqua|olive|fuchsia|rebeccapurple)\b)`;
const utility = new RegExp('(?<![\\w-])' + utilities + '-(?:' + palette + '|\\[(?:color:)?' + literal + '\\]|\\(--color-(?:' + palette + ')\\))(?=[!\\s/\\x27"\\x60]|$)', 'gi');
const color = new RegExp(literal, 'gi');
const property = /^(?:color|background(?:-color)?|(?:border|outline|text-decoration|column-rule)(?:-[\w-]+)?|fill|stroke|(?:box|text)-shadow|(?:accent|caret|stop|flood)-color)$/i;

export function checkThemeColors(source, ast) {
  const violations = new Map();
  function scan(text, start, pattern) {
    for (const match of text.matchAll(pattern)) {
      if (pattern === color && match.index && /[\w-]/.test(text[match.index - 1])) continue;
      violations.set(start + match.index, match[0]);
    }
  }
  function styles(text, start) {
    const css = text.replace(/\/\*[^]*?\*\//g, s => ' '.repeat(s.length));
    for (const m of css.matchAll(/@apply\s+([^;}]+)|([\w-]+)\s*:\s*([^;{}]+)/g)) {
      if (m[1]) scan(m[1], start + m.index + m[0].length - m[1].length, utility);
      else if (property.test(m[2])) scan(m[3], start + m.index + m[0].length - m[3].length, color);
    }
  }
  function visit(node, mode) {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'Comment') return;
    if (node.type === 'Class') scan(node.name, node.start + 6, utility);
    if (node.type === 'Attribute') {
      mode = node.name === 'style' ? 'style' : property.test(node.name) ? 'color'
        : /class(?:name)?$/i.test(node.name) ? 'class' : null;
    }
    if (node.type === 'StyleDirective' && property.test(node.name)) mode = 'color';
    if (mode && (node.type === 'Text' || node.type === 'TemplateElement' ||
      (node.type === 'Literal' && typeof node.value === 'string'))) {
      const text = source.slice(node.start, node.end);
      if (mode === 'style') styles(text, node.start);
      else scan(text, node.start, mode === 'color' ? color : utility);
      return;
    }
    if (Array.isArray(node)) {
      for (const child of node) visit(child, mode);
      return;
    }
    for (const [key,child] of Object.entries(node)) {
      if (!['loc','metadata','parent','comments'].includes(key)) visit(child, mode);
    }
  }
  if (ast) {
    visit(ast.html, null);
    visit(ast.instance, 'class');
    visit(ast.module, 'class');
    if (ast.css) styles(ast.css.content.styles, ast.css.content.start);
  } else styles(source, 0);
  return [...violations].sort(([a],[b])=>a-b).map(([start,value])=>{
    const before = source.slice(0,start);
    return {line:before.split('\n').length, column:start-before.lastIndexOf('\n'),
      message:'「'+value+'」を直接指定せず、テーマの役割に合う色を使ってください。完了は通常の文字色とチェックで示せます。'};
  });
}
