import { describe, expect, it } from 'vitest';
import { actionPatch, normalizeTVState, toEmbeddableUrl } from './kioskState';
import { createDefaultTVState } from '@/config/kioskConfig';

const videoId = 'dQw4w9WgXcQ';
const embedded = `https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&playsinline=1&rel=0`;

describe('links do YouTube nas TVs', () => {
  it('converte o endereço normal de um vídeo', () => {
    expect(toEmbeddableUrl(`https://www.youtube.com/watch?v=${videoId}`)).toBe(embedded);
  });

  it('converte links curtos e mantém o minuto inicial', () => {
    expect(toEmbeddableUrl(`https://youtu.be/${videoId}?t=90s`)).toBe(`${embedded}&start=90`);
  });

  it('converte links de transmissão ao vivo', () => {
    expect(toEmbeddableUrl(`https://www.youtube.com/live/${videoId}`)).toBe(embedded);
  });

  it('converte links de Shorts', () => {
    expect(toEmbeddableUrl(`https://www.youtube.com/shorts/${videoId}`)).toBe(embedded);
  });

  it('não altera endereços de outros sites', () => {
    const url = 'https://exemplo.com/placar';
    expect(toEmbeddableUrl(url)).toBe(url);
  });

  it('converte links antigos já salvos sem exigir nova configuração', () => {
    const state = { ...createDefaultTVState('tv1'), iframeUrl: '', iframeUrl2: `https://www.youtube.com/watch?v=${videoId}` };
    expect(normalizeTVState('tv1', state).iframeUrl2).toBe(embedded);
  });

  it('salva novos comandos já no formato do player', () => {
    expect(actionPatch({ type: 'SET_IFRAME_URL', url: `https://youtu.be/${videoId}`, urlType: 'race2' })).toEqual({ iframeUrl2: embedded });
  });
});
