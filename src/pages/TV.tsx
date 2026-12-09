/** Abrir /tv/tv1 até /tv/tv4; F11 no Chrome/Edge. As TVs não exigem login. */
import { useEffect, useState, type CSSProperties } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { useKioskSync } from '@/hooks/useKioskSync';
import { kioskConfig, type KioskMode } from '@/config/kioskConfig';
import { playbackState } from '@/lib/kioskState';
function RaceFrame({ url, title }: { url: string; title: string }) {
  const [failed, setFailed] = useState(false);
  // X-Frame-Options/CSP externos nem sempre disparam onError. Use uma URL que autorize embed.
  // Nesses casos, abrir o placar diretamente na TV é o fallback; não há como contornar a proteção.
  return failed ? <div className="tv-fallback"><p className="tv-fallback-title">Conteúdo indisponível</p><p className="tv-fallback-text">Verifique se o endereço permite exibição nesta tela.</p></div> :
    <iframe src={url} className="tv-iframe" title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" onError={()=>setFailed(true)} />;
}
function TVDisplay({ tvId }: { tvId: string }) {
  const { state } = useKioskSync({ isController: false, tvId });
  const [now, setNow] = useState(Date.now());
  const [failedLogos, setFailedLogos] = useState<string[]>([]);
  const sponsors = state.sponsors.filter(s=>!failedLogos.includes(s.logo));
  const playback = playbackState({ ...state, sponsors }, now);
  const [displayMode, setDisplayMode] = useState<KioskMode>(playback.mode);
  const [phase, setPhase] = useState<'enter' | 'exit' | 'idle'>('idle');
  useEffect(() => { const interval = setInterval(()=>setNow(Date.now()), 250); return ()=>clearInterval(interval); }, []);
  useEffect(() => { setFailedLogos(current => current.length === 0 ? current : []); }, [state.sponsors]);
  useEffect(() => {
    if (playback.mode === displayMode) { setPhase('idle'); return; }
    const duration = kioskConfig.animation.type === 'none' ? 0 : kioskConfig.animation.duration;
    setPhase('exit');
    const timer = setTimeout(()=> { setDisplayMode(playback.mode); setPhase('enter'); }, duration);
    return ()=>clearTimeout(timer);
  }, [playback.mode, displayMode]);
  useEffect(() => {
    if (phase !== 'enter') return;
    const timer = setTimeout(()=>setPhase('idle'), kioskConfig.animation.duration);
    return ()=>clearTimeout(timer);
  }, [phase]);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const hide = ()=>document.body.classList.add('hide-cursor');
    const show = ()=> { document.body.classList.remove('hide-cursor'); clearTimeout(timer); timer=setTimeout(hide,1000); };
    show(); window.addEventListener('mousemove',show);
    return ()=> { clearTimeout(timer); window.removeEventListener('mousemove',show); document.body.classList.remove('hide-cursor'); };
  }, []);
  const animationNames = { fade: 'fade', 'fade-zoom': 'fade-zoom', 'slide-left': 'slide-left', 'slide-right': 'slide-right', 'slide-up': 'slide-up', none: '' };
  const name = animationNames[kioskConfig.animation.type];
  const animation = phase !== 'idle' && name ? `anim-${name}-${phase === 'exit' ? 'out' : 'in'}` : '';
  return <div className="tv-container" data-testid="tv-display" data-mode={displayMode} style={{ '--animation-duration': `${kioskConfig.animation.duration}ms` } as CSSProperties} onClick={()=> { if (!document.fullscreenElement) void document.documentElement.requestFullscreen?.().catch(()=>{}); }}>
    {displayMode === 'race' && <div className={`tv-content ${animation}`}><RaceFrame key={state.iframeUrl} url={state.iframeUrl} title="Placar da Corrida" /></div>}
    {displayMode === 'race2' && <div className={`tv-content ${animation}`}><RaceFrame key={state.iframeUrl2} url={state.iframeUrl2} title="Corrida Alternativa" /></div>}
    {displayMode === 'sponsors' && <div className={`tv-sponsors ${animation}`}>
      {sponsors.map((sponsor,index)=><div key={sponsor.logo} className={`tv-sponsor-slide ${index === playback.currentSlide ? 'active' : 'inactive'}`}><img src={sponsor.logo} alt="" className="tv-sponsor-logo" onError={()=>setFailedLogos(prev=>prev.includes(sponsor.logo) ? prev : [...prev,sponsor.logo])} /></div>)}
    </div>}
  </div>;
}
export default function TV() {
  const { id } = useParams<{ id: string }>();
  if (!kioskConfig.tvs.some(tv=>tv.id===id)) return <Navigate to="/tv/tv1" replace />;
  return <TVDisplay key={id} tvId={id!} />;
}
