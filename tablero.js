'use strict';
const D = window.SRI, AN = [2017,2018,2019,2020,2021,2022,2023,2024,2025];
const MES = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
const MESL = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const C1 = '#2C5282', C2 = '#d9822b', C3 = '#8a94a3', AZ = '#1B365D', VE = '#1E7E34', RO = '#C0392B', CL = '#b9cbe0';
const SIN_PROV = D.prov.indexOf('Sin provincia');
const E = {pag: 1, anio: 2025, prov: -1, imp: -1, ciiu: true};

// ---------- formato ----------
const nf = d => new Intl.NumberFormat('de-DE', {minimumFractionDigits: d, maximumFractionDigits: d});
const F = [0,1,2].map(nf);
const mm = v => F[1].format(v / 1e6);                 // millones de USD
const pc = (v, d = 1) => v == null || !isFinite(v) ? '–' : F[d].format(v * 100) + ' %';
const sg = (v, f) => (v > 0 ? '+' : '') + f(v);
const usd = v => F[2].format(v);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

// ---------- consultas sobre los datos resumidos (importes en centavos) ----------
function sumaA(filtro, clave, n) {                    // mes, provincia, impuesto, contribuyente
  const r = new Array(n).fill(0), A = D.A;
  for (let i = 0; i < A.length; i += 5)
    if (filtro(A[i], A[i+1], A[i+2], A[i+3])) r[clave(A[i], A[i+1], A[i+2], A[i+3])] += A[i+4];
  return r.map(v => v / 100);
}
function sumaT(T, filtro, col, n) {                   // T = B (cantón) o C (sección CIIU), por año
  const r = new Array(n).fill(0);
  for (let i = 0; i < T.length; i += 5)
    if (filtro(T[i], T[i+1], T[i+2], T[i+3])) r[T[i+col]] += T[i+4];
  return r.map(v => v / 100);
}
const anioDe = t => t / 12 | 0;
const okP = p => E.prov < 0 || p === E.prov;
const okI = i => E.imp < 0 || D.ic[i][0] === E.imp;
const suma = a => a.reduce((x, y) => x + y, 0);

// ---------- gráficos ----------
const paso = m => { const p = 10 ** Math.floor(Math.log10(m || 1)); return [.2,.25,.5,1,2,2.5,5].map(k => k * p).find(s => m / s <= 5); };
const marcas = m => { const s = paso(m), r = []; for (let v = 0; v < m + s * .999; v += s) r.push(v); return r; };
const eje = v => { const r = Math.round(v * 100) / 100; return Number.isInteger(r) ? F[0].format(r) : String(r).replace('.', ','); };
const barra = (x, y, w, h, c) => { if (h < .5) return ''; const r = Math.min(4, w / 2, h);
  return `<path fill="${c}" d="M${x} ${y+h}v${-(h-r)}q0 ${-r} ${r} ${-r}h${w-2*r}q${r} 0 ${r} ${r}v${h-r}z"/>`; };
const barraH = (x, y, w, h, c) => { if (w < .5) return ''; const r = Math.min(4, h / 2, w);
  return `<path fill="${c}" d="M${x} ${y}h${w-r}q${r} 0 ${r} ${r}v${h-2*r}q0 ${r} ${-r} ${r}h${-(w-r)}z"/>`; };
const svg = (w, h, s, t) => `<svg viewBox="0 0 ${w} ${h}" height="${h}" role="img" aria-label="${esc(t)}">${s}</svg>`;

/* Columnas y/o líneas sobre un eje común que empieza en cero.
   o: {et, series:[{n,v,c,tipo:'col'|'lin'|'meta'|'pila'}], h, sel, fmt, rotulos} con valores ya en su unidad */
function columnas(w, o) {
  const h = o.h || 250, L = 46, R = 8, T = 18, B = 24, n = o.et.length, f = o.fmt || F[1].format;
  const pila = o.series.filter(s => s.tipo === 'pila');
  const max = Math.max(1e-9, ...o.series.filter(s => s.tipo !== 'pila').flatMap(s => s.v.map(v => v || 0)),
    ...o.et.map((_, i) => suma(pila.map(s => Math.max(0, s.v[i] || 0)))));
  const tk = marcas(max), top = tk[tk.length-1], y = v => T + (h-T-B) * (1 - v / top), bw = (w-L-R) / n, x = i => L + bw * (i + .5);
  let s = tk.map(v => `<line x1="${L}" x2="${w-R}" y1="${y(v)}" y2="${y(v)}" stroke="${v ? '#e7ebf0' : '#b9c2cd'}"/><text x="${L-6}" y="${y(v)+4}" text-anchor="end">${eje(v)}</text>`).join('');
  const bt = Math.min(24, bw * .62), bp = Math.min(40, bw * .62);
  o.et.forEach((e, i) => {
    let ac = 0;
    for (const q of pila) { const v = Math.max(0, q.v[i] || 0), hh = y(ac) - y(ac + v) - (ac ? 2 : 0); if (hh > .5) s += `<rect x="${x(i)-bp/2}" y="${y(ac+v)}" width="${bp}" height="${hh}" fill="${q.c}"/>`; ac += v; }
    for (const q of o.series) if (q.tipo === 'col' && q.v[i] != null) {
      const v = Math.max(0, q.v[i]);
      s += barra(x(i)-bt/2, y(v), bt, y(0)-y(v), q.cs && o.sel === i ? q.cs : q.c);
      if (o.rotulos && bw > 36) { const m = o.series.find(k => k.tipo === 'meta' && k.v[i] != null); s += `<text class="v" text-anchor="middle" x="${x(i)}" y="${Math.min(y(v), m ? y(m.v[i]) : 1e9)-6}">${o.rotulos(q.v[i])}</text>`; }
    }
    s += `<text text-anchor="middle" class="${o.sel === i ? 'sel' : ''}" x="${x(i)}" y="${h-7}">${n > 6 && bw < 32 ? String(e).slice(n === 12 ? 0 : -2, n === 12 ? 1 : undefined) : esc(e)}</text>`;
  });
  for (const q of o.series) {
    if (q.tipo === 'lin') {
      s += `<polyline fill="none" stroke="${q.c}" stroke-width="2" stroke-linejoin="round" points="${q.v.map((v, i) => x(i)+','+y(v)).join(' ')}"/>`
        + q.v.map((v, i) => i === n-1 || i === o.sel ? `<circle cx="${x(i)}" cy="${y(v)}" r="4.5" fill="${q.c}" stroke="#fff" stroke-width="2"/>` : '').join('')
        + `<text class="v" text-anchor="end" x="${w-R}" y="${y(q.v[n-1])-10}">${esc(q.n)}</text>`;
    }
    if (q.tipo === 'meta') s += q.v.map((v, i) => v == null ? '' : `<line x1="${x(i)-bt*.85}" x2="${x(i)+bt*.85}" y1="${y(v)}" y2="${y(v)}" stroke="#fff" stroke-width="5"/><line x1="${x(i)-bt*.85}" x2="${x(i)+bt*.85}" y1="${y(v)}" y2="${y(v)}" stroke="${q.c}" stroke-width="2.5"/>`).join('');
  }
  s += o.et.map((e, i) => `<rect class="zona" tabindex="0" x="${x(i)-bw/2}" y="${T}" width="${bw}" height="${h-T-B}" data-t="${esc(e + (o.series.map(q => '\n' + q.n + ': ' + (q.v[i] == null ? 'sin dato' : f(q.v[i]))).join('')) + (o.extra ? '\n' + o.extra(i) : ''))}"/>`).join('');
  return svg(w, h, s, o.titulo || '');
}
/* Barras horizontales. filas: [{n, v, t, k}] */
function horizontales(w, o) {
  const a = 27, L = Math.min(o.L || 170, w * .44), R = 62, h = o.filas.length * a + 4, m = Math.max(1e-9, ...o.filas.map(f => f.v)), k = Math.floor(L / 6);
  return svg(w, h, o.filas.map((f, i) => { const y = i * a, lw = f.v > 0 ? Math.max(1, f.v / m * (w-L-R)) : 0, on = o.sel === f.k;
    return `<text x="${L-8}" y="${y+18}" text-anchor="end" class="${on ? 'sel' : 'v'}">${esc(f.n.length > k ? f.n.slice(0, k-1) + '…' : f.n)}</text>${barraH(L, y+5, lw, 17, o.sel >= 0 && !on ? CL : C1)}<text class="v" x="${L+lw+6}" y="${y+18}">${o.fmt(f.v)}</text>`
      + `<rect class="zona${o.clic ? ' clic' : ''}" tabindex="0" ${o.clic ? `role="button" data-${o.clic}="${f.k}"` : ''} x="0" y="${y}" width="${w}" height="${a}" data-t="${esc(f.t)}"/>`; }).join(''), o.titulo || '');
}
/* Desvío frente a la meta, en puntos porcentuales */
function desvio(w, d) {
  const h = 230, L = 8, R = 8, m = Math.max(...d.map(r => Math.abs(r.v))), y0 = 26 + (h-70) * m / (m + 5.5), k = (y0-26) / m, bw = (w-L-R) / d.length;
  return svg(w, h, `<line x1="${L}" x2="${w-R}" y1="${y0}" y2="${y0}" stroke="#7d8896"/>` + d.map((r, i) => { const x = L + bw * (i+.5), t = Math.min(24, bw*.6), hh = Math.abs(r.v) * k, up = r.v >= 0;
    return `<rect x="${x-t/2}" y="${up ? y0-hh : y0}" width="${t}" height="${Math.max(1.5, hh)}" fill="${up ? VE : RO}"/><text class="v" text-anchor="middle" x="${x}" y="${up ? y0-hh-6 : y0+hh+15}">${sg(r.v, F[bw < 42 && Math.abs(r.v) >= 1 ? 0 : 1].format)}</text><text text-anchor="middle" class="${r.a === E.anio ? 'sel' : ''}" x="${x}" y="${h-6}">${bw < 34 ? String(r.a).slice(2) : r.a}</text><rect class="zona" tabindex="0" x="${x-bw/2}" y="0" width="${bw}" height="${h-22}" data-t="${esc(r.t)}"/>`; }).join(''), 'Desvío del cumplimiento frente a la meta, en puntos porcentuales');
}

// ---------- piezas de página ----------
let dib = [];                                         // gráficos por dibujar con el ancho real
function carta(tam, tit, sub, dibujo, tabla, ley) {
  const i = dib.push(dibujo) - 1;
  return `<section class="carta s${tam}"><h3>${tit}</h3><p>${sub}</p>${ley || ''}<div data-g="${i}"></div>${tabla ? `<details><summary>Ver tabla</summary><div class="tabla">${tabla}</div></details>` : ''}</section>`;
}
const leyenda = a => `<div class="ley">${a.map(([n, c]) => `<span><i style="background:${c}"></i>${esc(n)}</span>`).join('')}</div>`;
const kpi = (t, v, s, c) => `<div class="kpi"><span>${t}</span><b class="${c || ''}">${v}</b><small>${s || ''}</small></div>`;
const tabla = (cab, filas, o = {}) => `<table><thead><tr>${cab.map((c, i) => `<th scope="col" class="${(o.tx || []).includes(i) ? 'tx' : ''}">${c}</th>`).join('')}</tr></thead><tbody>${filas.map((f, j) => `<tr class="${o.cls ? o.cls(j) : ''}">${f.map((v, i) => `<td class="${(o.tx || []).includes(i) ? 'tx' : ''}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const tabAnios = (cols, sers, f) => tabla(['Año', ...cols], AN.map((a, i) => [a, ...sers.map(s => s[i] == null ? '–' : f(s[i]))]));
const ambito = () => [E.prov >= 0 ? D.prov[E.prov] : 'todo el país', E.imp >= 0 ? D.imp[E.imp] : 'todos los impuestos'].join(', ');

// ---------- páginas ----------
const PAG = {
1: {n: 'Resumen y metas', f: ['anio'], v() {
  const R = D.anual, i = AN.indexOf(E.anio), r = R[i], a = R[i-1], cum = r.total / r.meta, ok = r.total >= r.meta, yoy = a && r.total / a.total - 1;
  const cagr = (R[8].total / R[0].total) ** (1/8) - 1, prov = E.anio === 2017 ? ' (provisional)' : '';
  const per = sumaA(() => true, t => { let k = 0; D.per.forEach((p, j) => { if (t >= p[2]) k = j; }); return k; }, D.per.length).map((v, j) => ({n: D.per[j][0], v: v / D.per[j][1] / 1e6, k: j, t: `${D.per[j][0]}\n${D.per[j][1]} meses\nPromedio mensual: ${F[1].format(v / D.per[j][1] / 1e6)} millones`}));
  return `<h2>Resumen ejecutivo y metas, ${E.anio}</h2><div class="kpis">
    ${kpi('Recaudación total', mm(r.total), 'millones de USD')}
    ${kpi('Meta', mm(r.meta), r.tipoMeta)}
    ${kpi('Cumplimiento de la meta', pc(cum, 2), 'Brecha: ' + sg(r.total - r.meta, mm) + ' millones')}
    ${kpi('Estado', (ok ? '✓ Cumple' : '✕ No cumple'), prov ? 'Provisional: meta de prensa' : 'Recaudación frente a meta', ok ? 'bien' : 'mal')}
    ${a ? kpi('Variación anual', (yoy >= 0 ? '▲ ' : '▼ ') + pc(Math.abs(yoy), 2), 'frente a ' + (E.anio-1), yoy >= 0 ? 'bien' : 'mal') : kpi('Variación anual', '–', 'No hay datos de 2016')}
    ${kpi('Crecimiento anual compuesto', pc(cagr, 2), '2017–2025, sin descontar inflación')}</div>
  <div class="fila">${carta(7, 'Recaudación real y meta por año', 'Millones de USD. Meta de 2017: prensa', w => columnas(w, {titulo: 'Recaudación y meta por año', et: AN, sel: i, rotulos: F[0].format, series: [{n: 'Recaudación', v: R.map(x => x.total/1e6), c: C1, cs: AZ, tipo: 'col'}, {n: 'Meta', v: R.map(x => x.meta/1e6), c: C2, tipo: 'meta'}], extra: j => 'Cumplimiento: ' + pc(R[j].total / R[j].meta, 2)}), '', leyenda([['Recaudación', C1], ['Meta', C2]]))}
  ${carta(5, 'Distancia a la meta', 'Puntos porcentuales por encima o por debajo del 100 %', w => desvio(w, R.map(x => ({a: x.anio, v: (x.total/x.meta-1)*100, t: `${x.anio}\nCumplimiento: ${pc(x.total/x.meta, 2)}\n${x.total >= x.meta ? 'Cumple' : 'No cumple'}${x.anio === 2017 ? ' (provisional)' : ''}`}))), '', leyenda([['Cumple', VE], ['No cumple', RO]]))}</div>
  <div class="fila">${carta(5, 'Promedio mensual por periodo de gestión', 'Millones de USD. Se compara el promedio porque los periodos duran distinto; el primero tiene solo cinco meses e incluye abril, que suele ser alto', w => horizontales(w, {titulo: 'Promedio mensual por periodo', filas: per, fmt: F[1].format, L: 140}))}
  <section class="carta s7 texto"><h3>Cómo leer las metas</h3><p><b>Meta de 2017:</b> el Informe de Labores 2017 del SRI no publica la meta anual ni indica el motivo. Se usa la proyección de 13.700 millones que el director del SRI declaró a El Comercio en enero de 2017. Es una cifra redondeada y por verificar; la diferencia (20,75 millones) es menor que ese redondeo, así que no permite afirmar un incumplimiento.</p><p><b>Metas de 2020 y 2021:</b> fueron reestimadas durante el año, por lo que su cumplimiento no es directamente comparable con el de los demás años.</p></section></div>
  <section class="carta"><h3>Detalle anual</h3><p>Millones de USD</p><div class="tabla">${tabla(['Año','Recaudación','Meta','Brecha','Cumplimiento','Estado','Variación anual','Fuente de la meta'], R.map((x, j) => [x.anio, mm(x.total), mm(x.meta), sg(x.total-x.meta, mm), pc(x.total/x.meta, 2), `<span class="${x.total >= x.meta ? 'bien' : 'mal'}">${x.total >= x.meta ? '✓ Cumple' : '✕ No cumple'}${x.anio === 2017 ? ' (prov.)' : ''}</span>`, j ? sg(x.total/R[j-1].total-1, v => pc(v, 2)) : '–', `<a href="${esc(x.uMeta)}" target="_blank" rel="noopener" title="${esc(x.fMeta)}">${esc(x.tipoMeta)}</a>`]), {tx: [5,7], cls: j => j === i ? 'sel' : ''})}</div></section>`; }},

2: {n: 'Impuestos', f: ['anio','prov'], v() {
  const i = AN.indexOf(E.anio), nI = D.imp.length;
  const m = sumaA((t, p) => okP(p), (t, p, k) => anioDe(t) * nI + D.ic[k][0], 9 * nI), s = g => AN.map((_, a) => m[a*nI+g] / 1e6);
  const c = sumaA((t, p) => okP(p), (t, p, k) => anioDe(t) * 3 + D.ic[k][1], 27), cl = g => AN.map((_, a) => c[a*3+g] / 1e6);
  const di = cl(0), ind = cl(1), na = cl(2), tot = AN.map((_, a) => di[a] + ind[a] + na[a]), pr = di.map((v, a) => v / (v + ind[a]));
  const lug = E.prov >= 0 ? D.prov[E.prov] : 'todo el país';
  const det = D.imp.map((n, g) => ({n, v: s(g)[i], a: i ? s(g)[i-1] : null})).sort((x, y) => y.v - x.v);
  return `<h2>Estructura tributaria e impuestos, ${E.anio}, ${esc(lug)}</h2><div class="kpis">
    ${kpi('Impuestos directos', F[1].format(di[i]), 'millones de USD')}${kpi('Impuestos indirectos', F[1].format(ind[i]), 'millones de USD')}
    ${kpi('Progresividad', pc(pr[i], 2), 'directos ÷ (directos + indirectos)')}
    ${kpi('IVA', pc(s(0)[i] / tot[i]), 'de la recaudación')}${kpi('Impuesto a la Renta', pc(s(1)[i] / tot[i]), 'de la recaudación')}</div>
  <div class="fila">${carta(7, 'IVA e Impuesto a la Renta', 'Millones de USD por año', w => columnas(w, {titulo: 'IVA e Impuesto a la Renta', et: AN, sel: i, series: [{n: 'IVA', v: s(0), c: C1, tipo: 'lin'}, {n: 'Renta', v: s(1), c: C2, tipo: 'lin'}]}), tabAnios(['IVA', 'Impuesto a la Renta'], [s(0), s(1)], F[1].format), leyenda([['IVA', C1], ['Impuesto a la Renta', C2]]))}
  ${carta(5, 'Impuestos directos e indirectos', 'Millones de USD por año. Clasificación provisional', w => columnas(w, {titulo: 'Directos e indirectos', et: AN, sel: i, series: [{n: 'Directos', v: di, c: C1, tipo: 'pila'}, {n: 'Indirectos', v: ind, c: C2, tipo: 'pila'}, {n: 'No aplica', v: na, c: C3, tipo: 'pila'}], extra: j => 'Progresividad: ' + pc(pr[j], 2)}), tabAnios(['Directos','Indirectos','No aplica'], [di, ind, na], F[1].format), leyenda([['Directos', C1], ['Indirectos', C2], ['No aplica', C3]]))}</div>
  <div class="fila">${[[2,'ICE'],[3,'ISD'],[4,'Contribuciones Temporales']].map(([g, n]) => carta(4, n, 'Millones de USD por año. Escala propia', w => columnas(w, {titulo: n, h: 190, et: AN, sel: i, series: [{n, v: s(g), c: CL, cs: AZ, tipo: 'col'}]}), tabAnios([n], [s(g)], F[1].format))).join('')}</div>
  <div class="fila"><section class="carta s6"><h3>Composición de ${E.anio}</h3><p>Millones de USD</p><div class="tabla">${tabla(['Impuesto','Recaudación','Participación','Variación anual'], det.map(d => [d.n, F[1].format(d.v), pc(d.v / tot[i]), d.a > 0 ? sg(d.v / d.a - 1, pc) : '–']))}</div></section>
  <section class="carta s6"><h3>Hitos fiscales del periodo</h3><p>Dan contexto; el tablero no demuestra que causen las variaciones</p><div class="hitos"><div><b>2020</b>Pandemia de COVID-19</div><div><b>2022</b>Vigencia del RIMPE. No figura con ese nombre en los datos</div><div><b>2024</b>Autorretenciones del Impuesto a la Renta</div><div><b>Abril de 2024</b>IVA del 15 %</div></div></section></div>
  <div class="nota"><p><b>Clasificación provisional:</b> son indirectos el IVA, el ICE y el impuesto a las botellas plásticas. «No aplica» reúne intereses, multas y otros conceptos no tributarios. Queda por validar con un experto el tratamiento del ISD, la contaminación vehicular y la minería. La progresividad describe la estructura tributaria, no la carga por nivel de ingreso.</p></div>`; }},

3: {n: 'Territorio y sectores', f: ['anio','prov','imp','ciiu'], v() {
  const y = AN.indexOf(E.anio), iok = g => E.imp < 0 || g === E.imp;
  const p = sumaT(D.B, (a, _, k, g) => a === y && iok(g), 1, D.prov.length), tp = suma(p);
  const ord = p.map((v, k) => ({v, k})).filter(o => o.k !== SIN_PROV).sort((a, b) => b.v - a.v), hhi = suma(ord.map(o => (o.v / (tp - p[SIN_PROV])) ** 2));
  const filP = ord.map((o, j) => ({n: `${j+1}. ${D.prov[o.k]}`, v: o.v / 1e6, k: o.k, t: `${D.prov[o.k]} (${D.reg[o.k]})\n${mm(o.v)} millones\n${pc(o.v / tp, 2)} del total\nClic para filtrar`}));
  const s = sumaT(D.C, (a, q, _, g) => a === y && okP(q) && iok(g), 2, D.sec.length), ts = suma(s);
  const filS = s.map((v, k) => ({n: D.sec[k][0], v: v / 1e6, k, std: D.sec[k][2], t: `${D.sec[k][1]}\n${mm(v)} millones\n${pc(v / ts, 2)} del total`})).filter(f => (f.std || !E.ciiu) && f.v !== 0).sort((a, b) => b.v - a.v);
  const cb = {}; for (let i = 0; i < D.B.length; i += 5) if (D.B[i] === y && okP(D.B[i+1]) && iok(D.B[i+3])) { const k = D.B[i+1] + '|' + D.B[i+2]; cb[k] = (cb[k] || 0) + D.B[i+4] / 100; }
  const can = Object.entries(cb).map(([k, v]) => [k.split('|').map(Number), v]).sort((a, b) => b[1] - a[1]).slice(0, 25), tc = suma(Object.values(cb));
  const reg = {}; p.forEach((v, k) => reg[D.reg[k]] = (reg[D.reg[k]] || 0) + v);
  return `<h2>Análisis territorial y sectorial, ${E.anio}</h2><div class="kpis">
    ${kpi('Primera provincia', esc(D.prov[ord[0].k]), pc(ord[0].v / tp) + ' del total nacional')}
    ${kpi('Tres primeras provincias', pc(suma(ord.slice(0,3).map(o => o.v)) / tp), 'del total nacional')}
    ${kpi('Concentración geográfica', F[2].format(hhi), 'Índice Herfindahl: 0,04 (repartido) a 1')}
    ${kpi('Costa', pc(reg.Costa / tp), 'del total nacional')}${kpi('Sierra', pc(reg.Sierra / tp), 'del total nacional')}${kpi('Amazonía', pc(reg['Amazonía'] / tp), 'del total nacional')}</div>
  <div class="fila">${carta(6, 'Recaudación por provincia', `Millones de USD, ${E.imp >= 0 ? D.imp[E.imp] : 'todos los impuestos'}. Haz clic en una provincia para filtrar`, w => horizontales(w, {titulo: 'Recaudación por provincia', filas: filP, fmt: F[1].format, sel: E.prov, clic: 'prov', L: 225}))}
  ${carta(6, 'Recaudación por sección CIIU', 'Millones de USD, ' + esc(ambito()), w => horizontales(w, {titulo: 'Recaudación por sección CIIU', filas: filS, fmt: F[1].format, L: 200}))}</div>
  <section class="carta"><h3>Cantones con mayor recaudación</h3><p>Los 25 primeros, millones de USD, ${esc(ambito())}</p><div class="tabla">${tabla(['Cantón','Provincia','Recaudación','Participación'], can.map(([k, v]) => [esc(D.cant[k[1]]), esc(D.prov[k[0]]), mm(v), pc(v / tc, 2)]), {tx: [1]})}</div></section>
  <div class="nota" style="margin-top:14px"><p>No se ha confirmado si el SRI asigna los importes por domicilio fiscal, de modo que una provincia puede reunir la recaudación de empresas que operan en otras. Los registros sin código CIIU válido se conservan como «Sin clasificar» para que el total no cambie.</p>${p[SIN_PROV] ? `<p>Sin provincia registrada en ${E.anio}: ${mm(p[SIN_PROV])} millones.</p>` : ''}</div>`; }},

4: {n: 'Contribuyentes y estacionalidad', f: ['anio','prov','imp'], v() {
  const y = AN.indexOf(E.anio), ok = (t, p, k) => okP(p) && okI(k);
  const tt = sumaA(ok, (t, p, k, c) => anioDe(t) * 3 + (c >> 1), 27), tipo = g => AN.map((_, a) => { const s = tt[a*3] + tt[a*3+1] + tt[a*3+2]; return s ? tt[a*3+g] / s * 100 : 0; });
  const g = sumaA((t, p, k) => ok(t, p, k) && t >= 51, (t, p, k, c) => anioDe(t) * 2 + (c & 1), 18), gr = AN.map((a, j) => a < 2021 || !(g[j*2] + g[j*2+1]) ? null : g[j*2+1] / (g[j*2] + g[j*2+1]) * 100);
  const m = sumaA(ok, t => t, 108), med = MES.map((_, k) => suma(AN.map((_, a) => m[a*12+k])) / 9e6), tri = [0,1,2,3].map(q => med[q*3] + med[q*3+1] + med[q*3+2]);
  const act = MES.map((_, k) => m[y*12+k] / 1e6), actT = [0,1,2,3].map(q => act[q*3] + act[q*3+1] + act[q*3+2]), max = Math.max(...m), min = Math.min(...m), mx = act.indexOf(Math.max(...act));
  const p1 = v => F[1].format(v) + ' %', col = v => { const f = .06 + .9 * (max > min ? (v - min) / (max - min) : 0); return `background:rgba(44,82,130,${f.toFixed(2)});color:${f > .72 ? '#fff' : '#1d2733'}`; };
  const T = [0,1,2].map(tipo);
  return `<h2>Perfil del contribuyente y estacionalidad, ${E.anio}</h2><div class="kpis">
    ${D.tipo.map((n, k) => kpi(n === 'No tiene' ? 'Sin tipo registrado' : n, p1(T[k][y]), 'de la recaudación')).join('')}
    ${kpi('Grandes contribuyentes', gr[y] == null ? '–' : p1(gr[y]), gr[y] == null ? 'Dato disponible desde abril de 2021' : E.anio === 2021 ? 'abril a diciembre (provisional)' : 'de la recaudación (provisional)')}
    ${kpi('Mes más alto', MESL[mx], F[1].format(act[mx]) + ' millones de USD')}</div>
  <div class="fila">${carta(7, 'Sociedades y personas naturales', 'Porcentaje de la recaudación por año, ' + esc(ambito()), w => columnas(w, {titulo: 'Aporte por tipo de contribuyente', et: AN, sel: y, fmt: p1, series: [{n: 'Sociedades', v: T[0], c: C1, tipo: 'pila'}, {n: 'Personas Naturales', v: T[1], c: C2, tipo: 'pila'}, {n: 'Sin tipo', v: T[2], c: C3, tipo: 'pila'}]}), tabAnios(['Sociedades','Personas Naturales','Sin tipo'], T, p1), leyenda([['Sociedades', C1], ['Personas Naturales', C2], ['Sin tipo', C3]]))}
  ${carta(5, 'Aporte de los grandes contribuyentes', 'Porcentaje de la recaudación. 2021 incluye solo de abril a diciembre', w => columnas(w, {titulo: 'Aporte de grandes contribuyentes', et: AN.slice(4), sel: y - 4, fmt: p1, rotulos: p1, series: [{n: 'Grandes contribuyentes', v: gr.slice(4), c: CL, cs: AZ, tipo: 'col'}]}))}</div>
  <div class="fila">${carta(7, 'Recaudación por mes', `Millones de USD. Barras: promedio 2017–2025. Marca: ${E.anio}`, w => columnas(w, {titulo: 'Recaudación por mes', et: MES, series: [{n: 'Promedio 2017–2025', v: med, c: CL, tipo: 'col'}, {n: String(E.anio), v: act, c: AZ, tipo: 'meta'}]}), tabla(['Mes','Promedio 2017–2025', E.anio], MES.map((n, k) => [n, F[1].format(med[k]), F[1].format(act[k])])), leyenda([['Promedio 2017–2025', CL], [E.anio, AZ]]))}
  ${carta(5, 'Recaudación por trimestre', `Millones de USD. Barras: promedio 2017–2025. Marca: ${E.anio}`, w => columnas(w, {titulo: 'Recaudación por trimestre', et: ['T1','T2','T3','T4'], series: [{n: 'Promedio 2017–2025', v: tri, c: CL, tipo: 'col'}, {n: String(E.anio), v: actT, c: AZ, tipo: 'meta'}]}), '', leyenda([['Promedio 2017–2025', CL], [E.anio, AZ]]))}</div>
  <section class="carta"><h3>Recaudación por año y mes</h3><p>Millones de USD. Un tono más oscuro indica mayor recaudación</p><div class="tabla calor">${`<table><thead><tr><th>Año</th>${MES.map(n => `<th style="text-align:center">${n}</th>`).join('')}</tr></thead><tbody>${AN.map((a, j) => `<tr><td>${a}</td>${MES.map((_, k) => `<td style="${col(m[j*12+k])}">${F[max < 1e8 ? 1 : 0].format(m[j*12+k] / 1e6)}</td>`).join('')}</tr>`).join('')}</tbody></table>`}</div></section>
  <div class="nota" style="margin-top:14px"><p><b>Grandes contribuyentes:</b> el SRI informa este dato desde abril de 2021. Los códigos SI, S, G y Q se agrupan como «sí» de forma provisional, porque su significado no está confirmado.</p></div>`; }},

5: {n: 'Auditoría', f: [], v() {
  const R = D.anual, tot = suma(R.map(r => r.total)), est = suma(R.map(r => r.est)), of = suma(R.map(r => r.oficial)), fil = suma(R.map(r => r.filas));
  return `<h2>Auditoría y conciliación oficial</h2><div class="kpis">
    ${kpi('Registros procesados', F[0].format(fil), 'nueve archivos de datos abiertos')}${kpi('Recaudación 2017–2025', mm(tot), 'millones de USD')}
    ${kpi('Cobertura CIIU', pc(est / tot, 2), 'del monto tiene sección válida')}${kpi('Diferencia máxima anual', '0,01 %', 'frente al total de cada informe del SRI')}</div>
  <section class="carta" style="margin-bottom:14px"><h3>Conciliación con los totales publicados</h3><p>Importes en USD. Diferencia = total del tablero menos total oficial</p><div class="tabla">${tabla(['Año','Total del tablero','Total oficial del SRI','Diferencia','Diferencia (%)','Resultado','Fuente'], [...R.map(r => [r.anio, usd(r.total), usd(r.oficial), usd(r.total - r.oficial), nf(4).format((r.total / r.oficial - 1) * 100) + ' %', r.res, `<a href="${esc(r.uOf)}" target="_blank" rel="noopener">${esc(r.fOf)}</a>`]), ['Total', usd(tot), usd(of), usd(tot - of), nf(4).format((tot / of - 1) * 100) + ' %', '', '']], {tx: [5,6], cls: j => j === 9 ? 'total' : ''})}</div></section>
  <section class="carta" style="margin-bottom:14px"><h3>Control de registros y clasificación CIIU</h3><p>Importes en USD</p><div class="tabla">${tabla(['Año','Registros','Con sección CIIU','Sin clasificar','Cobertura'], [...R.map(r => [r.anio, F[0].format(r.filas), usd(r.est), usd(r.total - r.est), pc(r.est / r.total, 2)]), ['Total', F[0].format(fil), usd(est), usd(tot - est), pc(est / tot, 2)]], {cls: j => j === 9 ? 'total' : ''})}</div></section>
  <div class="nota"><p><b>Cómo leer el resultado:</b> «Dentro del redondeo» indica que la diferencia no supera la mitad de la precisión con que el SRI publicó la cifra. «Diferencia mínima» supera ese redondeo, pero es menor que 0,01 %.</p><p><b>Limitaciones:</b> el SRI publica cifras redondeadas, por lo que no puede afirmarse una coincidencia exacta. En cinco años (2019–2022 y 2024) el informe no indica que el total sea bruto y se dedujo. Frente a la cifra que el SRI corrigió después, la diferencia de 2018 es de 0,011 %. La conciliación es anual y nacional.</p></div>`; }}
};

// ---------- interacción ----------
const $ = id => document.getElementById(id);
function filtros() {
  const f = PAG[E.pag].f, sel = (id, n, ops, v) => `<label>${n}<select id="f-${id}">${ops.map(([k, t]) => `<option value="${k}"${k === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  $('filtros').innerHTML = f.map(k => ({
    anio: () => sel('anio', 'Año', AN.map(a => [a, a]).reverse(), E.anio),
    prov: () => sel('prov', 'Provincia', [[-1, 'Todas'], ...D.prov.map((p, i) => [i, p]).sort((a, b) => a[1].localeCompare(b[1], 'es'))], E.prov),
    imp: () => sel('imp', 'Impuesto', [[-1, 'Todos'], ...D.imp.map((p, i) => [i, p])], E.imp),
    ciiu: () => sel('ciiu', 'Secciones CIIU', [[1, 'Solo estándar (A–U)'], [0, 'Todas']], +E.ciiu)
  })[k]()).join('') + (f.length > 1 && (E.prov >= 0 || E.imp >= 0) ? '<button id="limpiar">Quitar filtros</button>' : '');
}
function dibujar() { document.querySelectorAll('[data-g]').forEach(e => { e.innerHTML = dib[e.dataset.g](Math.max(260, e.clientWidth)); }); }
function pintar() {
  dib = []; $('tip').hidden = true;
  $('nav').innerHTML = Object.entries(PAG).map(([k, p]) => `<a href="#${k}"${+k === E.pag ? ' aria-current="page"' : ''}>${p.n}</a>`).join('');
  filtros(); $('pagina').innerHTML = PAG[E.pag].v(); dibujar();
  const nav = $('nav'), act = nav.querySelector('[aria-current]'); nav.scrollLeft = act.offsetLeft - nav.offsetLeft - 20;
}
function ruta() { const p = +location.hash.slice(1); E.pag = PAG[p] ? p : 1; pintar(); scrollTo(0, 0); }
$('filtros').addEventListener('change', e => { const k = e.target.id.slice(2), v = +e.target.value; E[k] = k === 'ciiu' ? !!v : v; pintar(); $('f-' + k).focus(); });
$('filtros').addEventListener('click', e => { if (e.target.id === 'limpiar') { E.prov = E.imp = -1; pintar(); } });
const elegir = e => { const z = e.target.closest('[data-prov]'); if (z) { const k = +z.dataset.prov; E.prov = E.prov === k ? -1 : k; pintar(); } };
$('pagina').addEventListener('click', elegir);
$('pagina').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-prov]')) { e.preventDefault(); elegir(e); } });
function mostrar(z, x, y) { const t = $('tip'); t.textContent = z.dataset.t; t.hidden = false; t.style.left = Math.max(6, Math.min(x + 14, innerWidth - t.offsetWidth - 8)) + 'px'; t.style.top = (y + 18 + t.offsetHeight > innerHeight ? y - t.offsetHeight - 12 : y + 18) + 'px'; }
document.addEventListener('pointermove', e => { const z = e.target.closest && e.target.closest('[data-t]'); if (z) mostrar(z, e.clientX, e.clientY); else $('tip').hidden = true; });
document.addEventListener('focusin', e => { if (e.target.matches('[data-t]:focus-visible')) { const r = e.target.getBoundingClientRect(); mostrar(e.target, r.left + r.width / 2, r.top + 20); } });
let an = innerWidth; addEventListener('resize', () => { if (innerWidth !== an) { an = innerWidth; dibujar(); } });
addEventListener('hashchange', ruta); ruta();
