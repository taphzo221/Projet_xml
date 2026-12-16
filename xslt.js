const $ = s => document.querySelector(s);
const SHEETS = {
  perso:      {auto: true, nom: 'mon-document.xml'},
  classement: {xsl: 'classement.xsl', xml: 'elections.xml',  nom: 'elections.xml'},
  region:     {xsl: 'region.xsl',     xml: 'elections.xml',  nom: 'elections.xml', param: true},
  presidents: {xsl: 'presidents.xsl', xml: 'presidents.xml', nom: 'presidents.xml'}
};
let PERSO_XML = `<?xml version="1.0" encoding="UTF-8"?>
<bibliotheque>
  <livre ref="L1"><titre>Une si longue lettre</titre><auteur>Mariama Bâ</auteur><annee>1979</annee></livre>
  <livre ref="L2"><titre>L'Aventure ambiguë</titre><auteur>Cheikh Hamidou Kane</auteur><annee>1961</annee></livre>
  <livre ref="L3"><titre>Les Bouts de bois de Dieu</titre><auteur>Ousmane Sembène</auteur><annee>1960</annee></livre>
</bibliotheque>`;
let cur = 'perso', ELECTIONS = null, LAST_HTML = '', NOM_XML = 'mon-document.xml', minuteur = null;
const texte = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' introuvable'); return r.text(); };

// ---------- Analyse XML avec message d'erreur lisible ----------
function analyser(txt, quoi) {
  if (!txt.trim()) throw new Error(quoi + ' : le contenu est vide.');
  const d = new DOMParser().parseFromString(txt.replace(/^\uFEFF/, ''), 'application/xml');
  const pe = d.querySelector('parsererror');
  if (pe) { const m = (pe.querySelector('div') || pe).textContent.trim().split('\n')[0];
    throw new Error(quoi + (quoi.startsWith('La ') ? ' est mal formée : ' : ' est mal formé : ') + m); }
  return d;
}

// ---------- Coloration syntaxique (XML, XSLT, HTML) ----------
function colorer(src) {
  const RE = /(<!--[\s\S]*?-->)|(<\?[\s\S]*?\?>)|(<!\[CDATA\[[\s\S]*?\]\]>)|(<![A-Za-z][^>]*>)|(<\/?)([A-Za-z_][\w:.-]*)((?:\s+[^\s=\/>]+(?:\s*=\s*(?:"[^"]*"|'[^']*'))?)*)(\s*)(\/?>)|(&#?\w+;)/g;
  const sp = (c, t) => `<span class="k-${c}">${esc(t)}</span>`;
  let out = '', last = 0, m;
  while ((m = RE.exec(src))) {
    out += esc(src.slice(last, m.index)); last = RE.lastIndex;
    if (m[1]) out += sp('c', m[1]);
    else if (m[2] || m[3] || m[4]) out += sp('d', m[2] || m[3] || m[4]);
    else if (m[5]) {
      out += sp('p', m[5]) + sp(/^xsl:/.test(m[6]) ? 'x' : 't', m[6]);
      m[7].replace(/(\s+)([^\s=\/>]+)(?:(\s*=\s*)("[^"]*"|'[^']*'))?/g, (_, ws, an, eq, v) => {
        out += esc(ws) + sp('a', an) + (eq ? sp('p', eq) + sp('v', v) : ''); return ''; });
      out += esc(m[8]) + sp('p', m[9]);
    } else if (m[10]) out += sp('e', m[10]);
  }
  return out + esc(src.slice(last));
}
// Calque coloré placé derrière un <textarea> transparent
function sync(t) { t.previousElementSibling.style.transform = `translate(${-t.scrollLeft}px, ${-t.scrollTop}px)`; }
function majHl(t) { t.previousElementSibling.innerHTML = colorer(t.value) + '\n'; sync(t); }
function setTexte(sel, v) { const t = $(sel); t.value = v; majHl(t); t.scrollTop = 0; t.scrollLeft = 0; sync(t); }

// ---------- Génération automatique de la feuille XSLT ----------
function genererXslt(doc) {
  const NS_XMLNS = 'http://www.w3.org/2000/xmlns/', NS_XML = 'http://www.w3.org/XML/1998/namespace';
  const ns = new Map(), S = {}, ordre = [], racine = doc.documentElement;
  const st = n => S[n] || (S[n] = {attrs: [], kids: [], rep: new Set(), parents: new Set()});
  const reg = (uri, pre) => { if (!ns.has(uri)) ns.set(uri, pre || 'n' + (ns.size + 1)); return ns.get(uri); };
  const nomEl = e => e.namespaceURI ? reg(e.namespaceURI, e.prefix) + ':' + e.localName : e.localName;
  const nomAt = a => a.namespaceURI === NS_XML ? 'xml:' + a.localName : a.namespaceURI ? reg(a.namespaceURI, a.prefix) + ':' + a.localName : a.localName;
  const court = n => n.replace(/^.*:/, '');

  // 1. Analyse de la structure
  for (const e of doc.getElementsByTagName('*')) {
    const n = nomEl(e), s = st(n), cnt = {};
    if (!ordre.includes(n)) ordre.push(n);
    [...e.attributes].filter(a => a.namespaceURI !== NS_XMLNS).forEach(a => { const an = nomAt(a); if (!s.attrs.includes(an)) s.attrs.push(an); });
    [...e.children].forEach(c => { const cn = nomEl(c); cnt[cn] = (cnt[cn] || 0) + 1;
      if (!s.kids.includes(cn)) s.kids.push(cn); st(cn).parents.add(n); });
    Object.keys(cnt).forEach(k => { if (cnt[k] > 1) s.rep.add(k); });
  }
  const nomRacine = nomEl(racine);
  ordre.forEach(n => { const s = S[n]; s.listOf = (s.kids.length === 1 && s.rep.has(s.kids[0])) ? s.kids[0] : null; });
  const seulementEnregistrement = n => S[n].parents.size > 0 && [...S[n].parents].every(p => S[p].listOf === n);

  // 2. Écriture de la feuille
  const out = [], E = (d, t) => out.push('  '.repeat(d) + t);
  const attrsBloc = d => { E(d, '<xsl:for-each select="@*">'); E(d + 1, '<p class="attr"><b><xsl:value-of select="name()"/></b> : <xsl:value-of select="."/></p>'); E(d, '</xsl:for-each>'); };
  E(0, '<?xml version="1.0" encoding="UTF-8"?>');
  E(0, '<!-- Feuille XSLT générée automatiquement à partir de la structure de ton XML -->');
  const decl = [...ns].map(([u, p]) => `\n    xmlns:${p}="${u}"`).join('');
  E(0, '<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform"' + decl + (ns.size ? '\n    exclude-result-prefixes="' + [...ns.values()].join(' ') + '"' : '') + '>');
  E(1, '<xsl:output method="html" encoding="UTF-8" indent="yes"/>');
  E(0, ''); E(1, '<xsl:template match="/">'); E(2, '<xsl:apply-templates select="*"/>'); E(1, '</xsl:template>');

  for (const n of ordre) {
    const s = S[n], h = n === nomRacine ? 'h2' : 'h3';
    if ((!s.kids.length && n !== nomRacine) || seulementEnregistrement(n)) continue;
    E(0, '');
    if (s.listOf) {                                   // --- liste d'enregistrements -> tableau
      const X = s.listOf, x = S[X], simple = !x.kids.length;
      E(1, `<!-- <${court(n)}> : liste de <${court(X)}> -> tableau -->`);
      E(1, `<xsl:template match="${n}">`);
      E(2, `<${h}>${court(n)}</${h}>`);
      if (s.attrs.length) attrsBloc(2);
      E(2, '<table class="xt">'); E(3, '<thead>'); E(4, '<tr>');
      x.attrs.forEach(a => E(5, `<th>${court(a)}</th>`));
      x.kids.forEach(k => E(5, `<th>${court(k)}</th>`));
      if (simple) E(5, '<th>valeur</th>');
      E(4, '</tr>'); E(3, '</thead>'); E(3, '<tbody>');
      E(4, `<xsl:for-each select="${X}">`); E(5, '<tr>');
      x.attrs.forEach(a => E(6, `<td><xsl:value-of select="@${a}"/></td>`));
      x.kids.forEach(k => {
        if (S[k].kids.length) E(6, `<td><xsl:apply-templates select="${k}"/></td>`);
        else if (x.rep.has(k)) { E(6, '<td>'); E(7, `<xsl:for-each select="${k}"><xsl:value-of select="."/><xsl:if test="position() != last()">, </xsl:if></xsl:for-each>`); E(6, '</td>'); }
        else E(6, `<td><xsl:value-of select="${k}"/></td>`);
      });
      if (simple) E(6, '<td><xsl:value-of select="."/></td>');
      E(5, '</tr>'); E(4, '</xsl:for-each>'); E(3, '</tbody>'); E(2, '</table>'); E(1, '</xsl:template>');
    } else if (s.kids.length) {                       // --- bloc : titre, attributs, enfants
      E(1, `<!-- <${court(n)}> : bloc -->`);
      E(1, `<xsl:template match="${n}">`); E(2, '<div class="bloc">'); E(3, `<${h}>${court(n)}</${h}>`);
      if (s.attrs.length) attrsBloc(3);
      s.kids.forEach(k => {
        if (S[k].kids.length) E(3, `<xsl:apply-templates select="${k}"/>`);
        else { E(3, `<xsl:for-each select="${k}">`); E(4, `<p><b>${court(k)}</b> : <xsl:value-of select="."/></p>`); E(3, '</xsl:for-each>'); }
      });
      E(2, '</div>'); E(1, '</xsl:template>');
    } else {                                          // --- racine sans enfant
      E(1, `<xsl:template match="${n}">`); E(2, `<${h}>${court(n)}</${h}>`);
      if (s.attrs.length) attrsBloc(2);
      E(2, '<p><xsl:value-of select="."/></p>'); E(1, '</xsl:template>');
    }
  }
  E(0, ''); E(0, '</xsl:stylesheet>');
  return out.join('\n') + '\n';
}

// ---------- Code HTML indenté ----------
const VIDES = new Set(['br', 'hr', 'img', 'input', 'meta', 'link']);
const EN_LIGNE = new Set(['a', 'b', 'i', 'em', 'strong', 'span', 'img', 'br', 'code', 'small', 'sup', 'sub']);
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function joli(n, d = 0) {
  const pad = '  '.repeat(d);
  if (n.nodeType === 3) { const t = n.textContent.replace(/\s+/g, ' ').trim(); return t ? pad + esc(t) + '\n' : ''; }
  if (n.nodeType === 8) return pad + '<!--' + n.textContent + '-->\n';
  if (n.nodeType !== 1) return '';
  const t = n.localName, at = [...n.attributes].map(a => ` ${a.name}="${a.value.replace(/"/g, '&quot;')}"`).join('');
  const f = [...n.childNodes].filter(k => !(k.nodeType === 3 && !k.textContent.trim()));
  if (!f.length) return pad + (VIDES.has(t) ? `<${t}${at}>` : `<${t}${at}></${t}>`) + '\n';
  if (f.every(k => k.nodeType === 3 || (k.nodeType === 1 && EN_LIGNE.has(k.localName))))
    return pad + `<${t}${at}>` + f.map(k => k.nodeType === 3 ? esc(k.textContent.replace(/\s+/g, ' ')) : k.outerHTML).join('').trim() + `</${t}>\n`;
  return pad + `<${t}${at}>\n` + f.map(k => joli(k, d + 1)).join('') + pad + `</${t}>\n`;
}

// ---------- Transformation ----------
function appliquer() {
  const sortie = $('#apercu'); $('#code').textContent = ''; LAST_HTML = ''; $('#telecharger').disabled = true;
  try {
    const src = analyser($('#xml').value, 'Le document XML');
    if ($('#auto').checked) setTexte('#xsl', genererXslt(src));
    const sty = analyser($('#xsl').value, 'La feuille XSLT');
    const p = new XSLTProcessor();
    try { p.importStylesheet(sty); } catch (e) { throw new Error('La feuille XSLT est invalide : ' + e.message); }
    if (cur === 'region') p.setParameter(null, 'region', $('#region').value);
    let frag;
    try { frag = p.transformToFragment(src, document); } catch (e) { throw new Error('La transformation a échoué : ' + e.message); }
    if (!frag) throw new Error('La transformation a échoué : vérifie que la feuille est du XSLT 1.0 valide (xsl:stylesheet, version="1.0").');
    sortie.innerHTML = ''; sortie.appendChild(frag);
    const vide = !sortie.textContent.trim() || (sortie.querySelector('table') && !sortie.querySelector('tbody tr'));
    if (vide) {
      const ns = src.documentElement.namespaceURI, w = document.createElement('div'); w.className = 'avert';
      w.textContent = 'Résultat vide : la feuille ne trouve rien à afficher dans ton XML. Vérifie les chemins (match, select) par rapport à la racine <' + src.documentElement.nodeName + '>.' +
        (ns ? ' Ton XML déclare un espace de noms (xmlns="' + ns + '") : il faut le déclarer aussi dans la feuille avec un préfixe.' : '') +
        ($('#auto').checked ? '' : ' Astuce : coche « Générer la feuille XSLT automatiquement ».');
      sortie.appendChild(w);
    }
    const code = [...sortie.childNodes].filter(n => n.className !== 'avert').map(n => joli(n)).join('');
    $('#code').innerHTML = colorer(code);
    if (code.trim() && !vide) { LAST_HTML = code; $('#telecharger').disabled = false; }
  } catch (e) { sortie.innerHTML = '<div class="erreur"></div>'; sortie.firstChild.textContent = e.message; }
}

// ---------- Téléchargement du fichier HTML complet ----------
function telecharger() {
  if (!LAST_HTML) return;
  const base = NOM_XML.replace(/\.[^.]+$/, '') || 'resultat';
  const corps = LAST_HTML.trimEnd().split('\n').map(l => '    ' + l).join('\n');
  const doc = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>${esc(base)}</title>
  <style>
    body { font-family: system-ui, Segoe UI, Roboto, sans-serif; margin: 2rem; color: #1c2330; }
    table { border-collapse: collapse; width: 100%; }
    th, td { text-align: left; padding: 6px 10px; border-bottom: 1px solid #e2e6ec; vertical-align: top; }
    th { background: #00853F; color: #fff; }
    .bloc { border-left: 4px solid #00853F; padding-left: 12px; margin: 10px 0; }
    .attr { color: #667085; margin: 2px 0; }
  </style>
</head>
<body>
${corps}
</body>
</html>
`;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([doc], {type: 'text/html;charset=utf-8'}));
  a.download = base + '.html';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- Interface ----------
function marquer(k) {
  cur = k; NOM_XML = SHEETS[k].nom;
  document.querySelectorAll('#choix .sheet').forEach(b => b.classList.toggle('on', b.dataset.k === k));
  $('#region').hidden = !SHEETS[k].param; $('#nomxml').textContent = NOM_XML;
}
async function choisir(k) {
  marquer(k); const S = SHEETS[k];
  $('#auto').checked = !!S.auto;
  if (S.auto) setTexte('#xml', PERSO_XML);
  else { setTexte('#xml', await texte(S.xml)); setTexte('#xsl', await texte(S.xsl)); }
  appliquer();
}
function importer(fichier) {
  const r = new FileReader();
  r.onload = () => {
    const t = String(r.result), estXsl = /\.xslt?$/i.test(fichier.name) || /<xsl:(stylesheet|transform)\b/.test(t);
    if (estXsl) { setTexte('#xsl', t); $('#auto').checked = false; appliquer(); }
    else { PERSO_XML = t; SHEETS.perso.nom = fichier.name; choisir('perso'); }
  };
  r.onerror = () => { $('#apercu').innerHTML = '<div class="erreur">Lecture du fichier impossible.</div>'; };
  r.readAsText(fichier, 'UTF-8');
}
async function init() {
  try { ELECTIONS = analyser(await texte('elections.xml'), 'elections.xml'); } catch (e) { /* les exemples du projet seront indisponibles */ }
  if (ELECTIONS) { const r = ELECTIONS.evaluate('//region', ELECTIONS, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
    for (let i = 0; i < r.snapshotLength; i++) { const n = r.snapshotItem(i); $('#region').add(new Option(n.querySelector('nom').textContent, n.getAttribute('id'))); }
    $('#region').value = 'r-thies'; }
  $('#choix').onclick = e => { if (e.target.dataset.k) choisir(e.target.dataset.k).catch(err => { $('#apercu').innerHTML = '<div class="erreur">' + esc(err.message) + ' — lance un serveur local (python -m http.server).</div>'; }); };
  $('#region').onchange = appliquer;
  $('#appliquer').onclick = appliquer;
  $('#telecharger').onclick = telecharger;
  $('#importer').onclick = () => $('#fichier').click();
  $('#fichier').onchange = e => { if (e.target.files[0]) importer(e.target.files[0]); e.target.value = ''; };
  $('#xml').oninput = () => {                       // saisie : bascule en mode automatique et régénère
    if (cur !== 'perso') { marquer('perso'); $('#auto').checked = true; }
    PERSO_XML = $('#xml').value; clearTimeout(minuteur); if ($('#auto').checked) minuteur = setTimeout(appliquer, 500);
  };
  $('#xsl').oninput = () => { $('#auto').checked = false; };
  ['#xml', '#xsl'].forEach(s => { $(s).addEventListener('input', () => majHl($(s))); $(s).addEventListener('scroll', () => sync($(s))); });
  ['#xml', '#xsl'].forEach(s => $(s).addEventListener('keydown', e => { if (e.ctrlKey && e.key === 'Enter') appliquer(); }));
  document.querySelectorAll('[data-copie]').forEach(b => b.onclick = () => {
    const t = $(b.dataset.copie), v = t.value !== undefined ? t.value : t.textContent;
    if (navigator.clipboard) navigator.clipboard.writeText(v); b.textContent = 'Copié ✓'; setTimeout(() => b.textContent = 'Copier', 1500); });
  choisir('perso');
}
init();
