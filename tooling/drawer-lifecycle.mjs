import { parse } from 'svelte/compiler';

// Only diagnose contracts visible in the current template. Parent state stored
// in another component needs a browser test for the full closing transition.
export function checkDrawerLifecycle(source, ast = parse(source)) {
  const roots = new Set();
  for (const script of [ast.module, ast.instance]) {
    for (const stmt of script?.content.body ?? []) {
      if (stmt.type !== 'ImportDeclaration' || stmt.importKind === 'type' ||
          stmt.source.value !== '@mutsuna/ui/drawer') continue;
      for (const spec of stmt.specifiers) {
        if (spec.type === 'ImportNamespaceSpecifier') {
          for (const name of ['Root','Drawer']) roots.add(spec.local.name + '.' + name);
        } else if (['Drawer','Root'].includes(spec.imported?.name)) roots.add(spec.local.name);
      }
    }
  }
  const diagnostics = [];
  function visit(node, guards) {
    if (!node) return;
    if (node.type === 'InlineComponent' && roots.has(node.name)) {
      const attr = node.attributes.find(a => a.name === 'open');
      const expr = attr?.expression ?? attr?.value?.[0]?.expression;
      const getter = expr?.type === 'SequenceExpression' ? expr.expressions[0] : null;
      const value = getter?.type === 'ArrowFunctionExpression' ? getter.body : expr;
      const fixed = attr?.value === true || (value?.type === 'Literal' && value.value === true);
      if (fixed || (value?.type === 'Identifier' && guards.includes(value.name))) {
        const before = source.slice(0, node.start);
        diagnostics.push({ line: before.split('\n').length, column: node.start - before.lastIndexOf('\n'),
          message: 'Drawer.Root は bind:open で開閉し、閉じる動きが終わるまで残してください。後処理は onOpenChangeComplete で行います。' });
      }
    }
    const next = node.type === 'IfBlock' && node.expression?.type === 'Identifier'
      ? [...guards, node.expression.name] : guards;
    for (const child of node.children ?? []) visit(child, next);
    for (const key of ['else','then','catch','pending']) visit(node[key], guards);
  }
  if (roots.size) visit(ast.html, []);
  return diagnostics;
}
