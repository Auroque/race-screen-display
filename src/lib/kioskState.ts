import { createDefaultTVState, type TVState, type KioskMode, type KioskCommand } from '@/config/kioskConfig';
export type ControlAction = Exclude<KioskCommand, { type: 'APPLY_TO_ALL' | 'SYNC_STATE' | 'REQUEST_STATE' | 'NEXT_SLIDE' }>;
export type BulkAction = ControlAction extends infer T ? T extends ControlAction ? Omit<T, 'tvId'> : never : never;
export function isSafeUrl(url: string) {
  try { const parsed = new URL(url); return ['https:', 'http:'].includes(parsed.protocol) && !parsed.username && !parsed.password && url.length <= 2048; } catch { return false; }
}

/** Converte links normais do YouTube para o player que permite exibição em iframe. */
export function toEmbeddableUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase().replace(/^(www|m)\./, '');
    const parts = parsed.pathname.split('/').filter(Boolean);
    let videoId = '';

    if (host === 'youtu.be') videoId = parts[0] || '';
    if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      if (parts[0] === 'watch') videoId = parsed.searchParams.get('v') || '';
      if (['live', 'shorts', 'embed', 'v'].includes(parts[0])) videoId = parts[1] || '';
    }
    if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) return url;

    const params = new URLSearchParams({ autoplay: '1', mute: '1', playsinline: '1', rel: '0' });
    const start = parsed.searchParams.get('start') || parsed.searchParams.get('t');
    if (start && /^\d+s?$/.test(start)) params.set('start', start.replace(/s$/, ''));
    const list = parsed.searchParams.get('list');
    if (list) params.set('list', list);
    const embedHost = host === 'youtube-nocookie.com' ? 'www.youtube-nocookie.com' : 'www.youtube.com';
    return `https://${embedHost}/embed/${videoId}?${params.toString()}`;
  } catch {
    return url;
  }
}

export function normalizeTVState(tvId: string, value: unknown): TVState {
  const base = createDefaultTVState(tvId);
  if (!value || typeof value !== 'object') return { ...base, sponsors: [] };
  const s = value as TVState;
  const sponsors = Array.isArray(s.sponsors) ? s.sponsors.filter(x => x && isSafeUrl(x.logo)) : [];
  return {
    ...base,
    ...s,
    tvId,
    iframeUrl: toEmbeddableUrl(s.iframeUrl || base.iframeUrl),
    iframeUrl2: toEmbeddableUrl(s.iframeUrl2 || base.iframeUrl2),
    sponsors,
    slideTime: Math.min(60, Math.max(1, Math.round(Number(s.slideTime) || 5))),
    currentSlide: sponsors.length ? Math.max(0, Math.floor(Number(s.currentSlide) || 0)) % sponsors.length : 0,
  };
}
export function actionPatch(action: BulkAction): Partial<TVState> {
  switch (action.type) {
    case 'SET_MODE': return { mode: action.mode, currentSlide: 0 };
    case 'SET_SLIDE': return { currentSlide: Math.max(0, Math.floor(action.index)) };
    case 'SET_AUTO_MODE': return { autoMode: action.enabled };
    case 'SET_SLIDE_TIME': {
      if (!Number.isFinite(action.seconds) || action.seconds < 1 || action.seconds > 60) throw new Error('O tempo deve estar entre 1 e 60 segundos.');
      return { slideTime: Math.round(action.seconds) };
    }
    case 'SET_IFRAME_URL': {
      if (!isSafeUrl(action.url)) throw new Error('Informe um endereço completo começando com https:// ou http://, sem usuário ou senha.');
      const url = toEmbeddableUrl(action.url.trim());
      return action.urlType === 'race' ? { iframeUrl: url } : { iframeUrl2: url };
    }
    case 'UPDATE_SPONSORS': {
      if (action.sponsors.length > 100 || action.sponsors.some(x => !isSafeUrl(x.logo))) throw new Error('Lista de patrocinadores inválida.');
      return { sponsors: action.sponsors, currentSlide: 0 };
    }
  }
}
// O slideshow sempre roda; o modo automático alterna corrida e intervalos de patrocinadores.
export function playbackState(state: TVState, now: number): { mode: KioskMode; currentSlide: number } {
  let mode = state.mode;
  let slideAnchor = state.lastUpdate;
  const started = state.modeStartedAt || state.lastUpdate;
  if (state.autoMode && state.sponsors.length > 0) {
    const raceMs = state.autoInterval * 1000, sponsorMs = state.autoReturn * 1000;
    const elapsed = Math.max(0, now - started);
    const position = elapsed % (raceMs + sponsorMs);
    if (state.mode === 'sponsors') {
      mode = position < sponsorMs ? 'sponsors' : 'race';
      slideAnchor = started + Math.floor(elapsed / (raceMs + sponsorMs)) * (raceMs + sponsorMs);
    } else {
      mode = position >= raceMs ? 'sponsors' : state.mode;
      slideAnchor = started + Math.floor(elapsed / (raceMs + sponsorMs)) * (raceMs + sponsorMs) + raceMs;
    }
  }
  const steps = mode === 'sponsors' ? Math.floor(Math.max(0, now-slideAnchor)/(state.slideTime*1000)) : 0;
  return { mode, currentSlide: state.sponsors.length ? (state.currentSlide + steps) % state.sponsors.length : 0 };
}
