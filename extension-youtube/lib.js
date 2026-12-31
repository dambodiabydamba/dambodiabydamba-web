// Funciones puras: sin DOM ni red, para poder probarlas con Node.
const Lib = {
  idVideo(s) {
    let u;
    try { u = new URL(s); } catch { return null; }
    if (u.origin !== 'https://www.youtube.com') return null;
    const id = u.pathname === '/watch' ? u.searchParams.get('v') : (u.pathname.match(/^\/(?:shorts|live)\/([^/]+)/) || [])[1];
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

  // Une subtítulos sueltos en párrafos de unos 15 segundos.
  agrupar(segs, seg = 15) {
    const out = [];
    for (const s of segs) {
      const u = out.at(-1);
      if (u && s.t - u.t < seg) u.x += ' ' + s.x; else out.push({ t: Math.floor(s.t), x: s.x });
    }
    return out;
  },

  textoPlano(segs) {
    return segs.map(s => `[${Lib.reloj(s.t)}] ${s.x}`).join('\n');
  },

  paraClaude(d) {
    return `Haz un esquema ordenado de este vídeo en ${d.idioma}: resumen de 2 o 3 frases, secciones en orden con su minuto y puntos cortos, ideas clave y acciones que proponga. Usa solo lo que dice la transcripción.

Vídeo: ${d.titulo}
https://www.youtube.com/watch?v=${d.id}

${Lib.textoPlano(d.segs)}`;
  },

  markdown(d) {
    const e = d.esquema, L = [`# ${d.titulo}`, ''];
    L.push(`https://www.youtube.com/watch?v=${d.id}`, '');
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
