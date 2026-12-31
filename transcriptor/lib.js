// Funciones puras: sin DOM ni red, para poder probarlas con Node.
const Lib = {
  idVideo(s) {
    s = (s || '').trim();
    if (/^[\w-]{11}$/.test(s)) return s;
    let u;
    try { u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s); } catch { return null; }
    const h = u.hostname.replace(/^(www|m|music)\./, '');
    let id = null;
    if (h === 'youtu.be') id = u.pathname.split('/')[1];
    else if (h === 'youtube.com' || h === 'youtube-nocookie.com')
      id = u.searchParams.get('v') || (u.pathname.match(/^\/(?:shorts|live|embed|v)\/([^/]+)/) || [])[1];
    return /^[\w-]{11}$/.test(id || '') ? id : null;
  },

  aSegundos(s) {
    return s.replace(/[.,]\d+$/, '').split(':').reduce((a, n) => a * 60 + Number(n), 0);
  },

  reloj(t) {
    t = Math.max(0, Math.floor(t));
    const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = String(t % 60).padStart(2, '0');
    return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
  },

  // Tramos de ~10 min: caben en los límites y mantienen los minutos precisos.
  tramos(dur, largo = 600) {
    if (!dur) return [{ ini: 0, fin: null }];
    const r = [];
    for (let i = 0; i < dur; i += largo) r.push({ ini: i, fin: Math.min(i + largo, Math.ceil(dur)) });
    if (r.length > 1 && r.at(-1).fin - r.at(-1).ini < 30) { const u = r.pop(); r.at(-1).fin = u.fin; }
    return r;
  },

  // Lee "[mm:ss] texto". En un tramo recortado el modelo puede contar desde el
  // principio del tramo o del vídeo; un minuto anterior al tramo es relativo.
  leerLineas(txt, ini = 0) {
    const out = [];
    for (const l of txt.split('\n')) {
      const m = l.match(/^\s*[*-]?\s*\[(\d+(?::\d{2}){1,2})(?:[.,]\d+)?\]\s*(.*)$/);
      if (m) {
        let t = Lib.aSegundos(m[1]);
        if (t < ini) t += ini;
        if (m[2].trim()) out.push({ t, x: m[2].trim() });
      } else if (l.trim() && out.length) out.at(-1).x += ' ' + l.trim();
      else if (l.trim()) out.push({ t: ini, x: l.trim() });
    }
    return out;
  },

  // Texto pegado: .srt/.vtt, copia de YouTube (minuto y texto) o texto sin minutos.
  leerManual(txt) {
    const out = [];
    let t = null, nuevo = false;
    const ls = txt.replace(/\r/g, '').split('\n').map(l => l.trim());
    ls.forEach((l, i) => {
      if (!l || /^WEBVTT/.test(l)) return;
      if (/^\d+$/.test(l) && /-->/.test(ls[i + 1] || '')) return;
      const m = l.match(/^[[(]?(\d{1,2}(?::\d{2}){1,2})(?:[.,]\d+)?[\])]?(\s*-->.*)?(.*)$/);
      if (m) { t = Lib.aSegundos(m[1]); nuevo = true; l = m[2] ? '' : m[3].trim(); }
      l = l.replace(/<[^>]+>/g, '');
      if (!l) return;
      if (nuevo || t === null) out.push({ t, x: l }); else out.at(-1).x += ' ' + l;
      nuevo = false;
    });
    return out;
  },

  textoPlano(segs) {
    return segs.map(s => (s.t === null ? '' : `[${Lib.reloj(s.t)}] `) + s.x).join('\n');
  },

  markdown(d) {
    const e = d.esquema, L = [`# ${d.titulo}`, ''];
    if (d.id) L.push(`https://www.youtube.com/watch?v=${d.id}`, '');
    if (!e) return L.join('\n');
    L.push(e.resumen, '');
    for (const s of e.secciones) {
      L.push(`## ${s.inicio ? `[${s.inicio}] ` : ''}${s.titulo}`);
      for (const p of s.puntos) { L.push(`- ${p.texto}`); for (const x of p.detalles || []) L.push(`  - ${x}`); }
      L.push('');
    }
    for (const [t, k] of [['Ideas clave', 'ideas_clave'], ['Acciones', 'acciones']])
      if (e[k]?.length) L.push(`## ${t}`, ...e[k].map(x => `- ${x}`), '');
    return L.join('\n');
  }
};
if (typeof module !== 'undefined') module.exports = Lib;
