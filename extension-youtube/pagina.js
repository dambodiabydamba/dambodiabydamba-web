// Funciones que se ejecutan DENTRO de la pestaña de YouTube (chrome.scripting, mundo MAIN).
// Cada una debe ser autosuficiente: no puede usar nada de fuera de su cuerpo.
// Deben ser flechas: Chrome las inyecta como texto y la forma abreviada "f() {}" no es válida suelta.
const Pagina = {
  datos: () => {
    const p = document.getElementById(location.pathname.startsWith('/shorts/') ? 'shorts-player' : 'movie_player');
    const v = p?.getPlayerResponse?.()?.videoDetails;
    return v ? { id: v.videoId, titulo: v.title, dur: Number(v.lengthSeconds) || 0, directo: !!v.isLive } : null;
  },

  saltar: t => {
    const p = document.getElementById(location.pathname.startsWith('/shorts/') ? 'shorts-player' : 'movie_player');
    p?.seekTo?.(t, true); p?.playVideo?.();
  },

  // Devuelve [{t, x}] o [] si el vídeo no tiene subtítulos legibles.
  subtitulos: async id => {
    const espera = ms => new Promise(r => setTimeout(r, ms));
    const p = document.getElementById(location.pathname.startsWith('/shorts/') ? 'shorts-player' : 'movie_player');
    const r = p?.getPlayerResponse?.();
    if (r?.videoDetails?.videoId !== id) return [];
    const pistas = r.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
    if (!pistas.length) return [];

    // 1) Archivo de subtítulos. El automático marca el idioma hablado; se prefiere el manual de ese idioma.
    const auto = pistas.find(c => c.kind === 'asr');
    const pista = (auto && pistas.find(c => c.kind !== 'asr' && c.languageCode.split('-')[0] === auto.languageCode.split('-')[0])) || auto || pistas[0];
    try {
      const u = new URL(pista.baseUrl, location.origin);
      u.searchParams.set('fmt', 'json3');
      const txt = await (await fetch(u, { signal: AbortSignal.timeout(8000) })).text();
      const s = txt ? JSON.parse(txt).events.filter(e => e.segs)
        .map(e => ({ t: e.tStartMs / 1000, x: e.segs.map(g => g.utf8 || '').join('').replace(/\s+/g, ' ').trim() })).filter(e => e.x) : [];
      if (s.length) return s;
    } catch {}

    // 2) Panel "Mostrar transcripción" de la propia página.
    const FILA = 'ytd-transcript-segment-renderer, transcript-segment-view-model';
    const dur = Number(r.videoDetails.lengthSeconds) || Infinity;
    const leer = () => [...document.querySelectorAll(FILA)].map(f => {
      const c = f.cloneNode(true);
      const m = [...c.querySelectorAll('*')].find(e => !e.children.length && /^\s*\d+(:\d{2}){1,2}\s*$/.test(e.textContent));
      if (!m) return null;
      const t = m.textContent.trim().split(':').reduce((a, n) => a * 60 + Number(n), 0);
      const texto = c.querySelector('.segment-text, .yt-core-attributed-string, .ytAttributedStringHost');
      if (!texto) m.remove();
      return { t, x: (texto || c).textContent.replace(/\s+/g, ' ').trim() };
    }).filter(s => s && s.x);
    const boton = document.querySelector('ytd-video-description-transcript-section-renderer button');
    const paneles = () => [...document.querySelectorAll('ytd-engagement-panel-section-list-renderer')].filter(e => /transcript/i.test(e.getAttribute('target-id') || ''));
    const abierto = paneles().some(e => /EXPANDED/.test(e.getAttribute('visibility') || ''));
    if (!abierto) {
      if (boton) boton.click();
      else paneles()[0]?.setAttribute('visibility', 'ENGAGEMENT_PANEL_VISIBILITY_EXPANDED');
    }
    let antes = 0, s = [];
    for (let i = 0; i < 20; i++) {
      await espera(500);
      s = leer();
      if (s.length && s.length === antes) break; // ya no crece
      antes = s.length;
    }
    if (!abierto) paneles().forEach(e => e.setAttribute('visibility', 'ENGAGEMENT_PANEL_VISIBILITY_HIDDEN'));
    // Si han cambiado de vídeo a mitad, o los minutos no caben, el texto no es de este.
    if (p.getPlayerResponse()?.videoDetails?.videoId !== id || s.some(e => e.t > dur + 5)) return [];
    return s;
  }
};
if (typeof module !== 'undefined') module.exports = Pagina;
