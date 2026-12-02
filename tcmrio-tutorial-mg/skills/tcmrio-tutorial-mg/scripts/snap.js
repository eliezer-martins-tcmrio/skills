// Snapshot de tela para o vídeo, para páginas que exigem login. Cole no console do navegador (já logado no sistema, num
// ambiente de desenvolvimento ou homologação), com server.mjs rodando, e chame em cada tela:
//           await __snap('01-lista')
//           await __snap('a0-ficha', { pasta: 'meu-video', trocas: [['NOME COMPLETO REAL', 'PESSOA DE EXEMPLO'], ['901234', '123456']] })
// Depois rode node shoot.mjs <pasta> para virar PNG.
// Grava um HTML autocontido (CSS e imagens embutidos, scripts removidos) em captures/[pasta/]<nome>.html.
// `trocas` substitui textos da página antes da captura (nome, matrícula), para não expor dados pessoais.
window.__snap = async (name, { pasta = '', trocas = [] } = {}) => {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { let v = n.nodeValue; for (const [de, para] of trocas) v = v.split(de).join(para); if (v !== n.nodeValue) n.nodeValue = v; }
  const toData = async (u) => {
    try { const r = await fetch(u, { credentials: 'include' }); const b = await r.blob();
      return await new Promise(res => { const f = new FileReader(); f.onload = () => res(f.result); f.readAsDataURL(b); }); }
    catch (e) { return u; }
  };
  const fixUrls = async (css, base) => {
    const re = /url\(\s*['"]?([^'")]+)['"]?\s*\)/g;
    for (const m of [...css.matchAll(re)]) {
      if (m[1].startsWith('data:')) continue;
      css = css.split(m[0]).join(`url("${await toData(new URL(m[1], base).href)}")`);
    }
    return css;
  };
  // Folhas de outra origem (static da intranet) não expõem cssRules: viram @import, que só vale no topo da folha.
  let styles = '', imports = '';
  for (const ss of document.styleSheets) {
    try { styles += await fixUrls([...ss.cssRules].map(r => r.cssText).join('\n'), ss.href || location.href) + '\n'; }
    catch (e) { if (ss.href) imports += `@import url("${ss.href}");\n`; }
  }
  styles = imports + styles;
  // Persiste o estado atual dos campos no HTML (o arquivo escolhido num input file não dá para guardar).
  document.querySelectorAll('input,textarea').forEach(i => {
    if (i.type === 'checkbox' || i.type === 'radio') i.checked ? i.setAttribute('checked', '') : i.removeAttribute('checked');
    else if (i.tagName === 'TEXTAREA') i.textContent = i.value;
    else if (i.type !== 'file') i.setAttribute('value', i.value);
  });
  document.querySelectorAll('select').forEach(s => [...s.options].forEach(o => o.selected ? o.setAttribute('selected', '') : o.removeAttribute('selected')));
  const clone = document.documentElement.cloneNode(true);
  clone.querySelectorAll('script,link[rel=stylesheet],style,link[rel=preload]').forEach(e => e.remove());
  for (const img of clone.querySelectorAll('img')) {
    const s = img.getAttribute('src');
    if (s && !s.startsWith('data:')) img.setAttribute('src', await toData(new URL(s, location.href).href));
    img.removeAttribute('srcset'); img.removeAttribute('loading');
  }
  clone.querySelector('head').insertAdjacentHTML('afterbegin', `<base href="${location.origin}/"><style>${styles}</style>`);
  const r = await fetch(`http://127.0.0.1:9911/save?name=${encodeURIComponent(name)}&pasta=${encodeURIComponent(pasta)}`, { method: 'POST', body: '<!doctype html>' + clone.outerHTML });
  return await r.text();
};
