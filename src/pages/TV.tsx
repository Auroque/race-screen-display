/**
 * TELA DE APRESENTAÇÃO (TV)
 * 
 * Esta página deve ser aberta nas TVs em modo fullscreen/kiosk.
 * Não exibe controles, botões ou cursor - apenas o conteúdo.
 * 
 * USO:
 * 1. Abra esta URL nas TVs: /tv
 * 2. Pressione F11 para fullscreen
 * 3. O conteúdo será controlado remotamente via /controle
 * 
 * COMUNICAÇÃO:
 * Recebe comandos via BroadcastChannel da tela de controle.
 * Funciona com múltiplas TVs simultaneamente.
 * 
 * ANIMAÇÕES:
 * - Transições suaves entre modos (fade-zoom, slide, etc.)
 * - Configurável via kioskConfig.animation
 * - Fallback automático para navegadores sem suporte
 */

import { useEffect, useRef, useState, useCallback } from "react";
import { useKioskSync } from "@/hooks/useKioskSync";
import { kioskConfig, KioskMode } from "@/config/kioskConfig";

const TV = () => {
  // Hook de sincronização (modo TV = não é controller)
  const { state, nextSlide } = useKioskSync({ isController: false });
  
  // Estado para detectar erro no iframe
  const [iframeError, setIframeError] = useState(false);
  
  // Estado de animação - controla transições entre modos
  const [displayMode, setDisplayMode] = useState<KioskMode>(state.mode);
  const [isAnimating, setIsAnimating] = useState(false);
  const [animationPhase, setAnimationPhase] = useState<"enter" | "exit" | "idle">("idle");
  
  // Estado do slide atual para animação
  const [displaySlide, setDisplaySlide] = useState(state.currentSlide);
  const [slideAnimating, setSlideAnimating] = useState(false);
  
  // Timer do slideshow
  const slideshowTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  /**
   * Classe CSS para o tipo de animação configurado
   */
  const getAnimationClass = useCallback((phase: "enter" | "exit") => {
    const { type } = kioskConfig.animation;
    
    // Fallback: se navegador não suportar animações
    if (!CSS.supports("animation", "none")) {
      return "";
    }
    
    switch (type) {
      case "fade":
        return phase === "exit" ? "anim-fade-out" : "anim-fade-in";
      case "fade-zoom":
        return phase === "exit" ? "anim-fade-zoom-out" : "anim-fade-zoom-in";
      case "slide-left":
        return phase === "exit" ? "anim-slide-left-out" : "anim-slide-left-in";
      case "slide-right":
        return phase === "exit" ? "anim-slide-right-out" : "anim-slide-right-in";
      case "slide-up":
        return phase === "exit" ? "anim-slide-up-out" : "anim-slide-up-in";
      case "none":
      default:
        return "";
    }
  }, []);

  /**
   * Gerencia transição animada ao trocar de modo
   */
  useEffect(() => {
    if (state.mode !== displayMode && !isAnimating) {
      const { duration } = kioskConfig.animation;
      
      // Inicia animação de saída
      setIsAnimating(true);
      setAnimationPhase("exit");
      
      // Após animação de saída, troca o conteúdo e faz entrada
      setTimeout(() => {
        setDisplayMode(state.mode);
        setAnimationPhase("enter");
        
        // Finaliza animação após entrada
        setTimeout(() => {
          setIsAnimating(false);
          setAnimationPhase("idle");
        }, duration);
      }, duration);
    }
  }, [state.mode, displayMode, isAnimating]);

  /**
   * Gerencia animação de transição entre slides
   */
  useEffect(() => {
    if (state.currentSlide !== displaySlide && !slideAnimating && displayMode === "sponsors") {
      const { duration } = kioskConfig.animation;
      
      setSlideAnimating(true);
      
      setTimeout(() => {
        setDisplaySlide(state.currentSlide);
        setSlideAnimating(false);
      }, duration / 2);
    }
  }, [state.currentSlide, displaySlide, slideAnimating, displayMode]);

  /**
   * Gerencia o slideshow automático de patrocinadores
   */
  useEffect(() => {
    if (state.mode === "sponsors") {
      slideshowTimer.current = setInterval(() => {
        nextSlide();
      }, state.slideTime * 1000);
    }

    return () => {
      if (slideshowTimer.current) {
        clearInterval(slideshowTimer.current);
      }
    };
  }, [state.mode, state.slideTime, nextSlide]);

  /**
   * Esconde o cursor após 1 segundo de inatividade
   */
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    
    const hideCursor = () => {
      document.body.classList.add("hide-cursor");
    };
    
    const showCursor = () => {
      document.body.classList.remove("hide-cursor");
      clearTimeout(timer);
      timer = setTimeout(hideCursor, 1000);
    };

    // Inicia com cursor escondido
    timer = setTimeout(hideCursor, 1000);
    
    window.addEventListener("mousemove", showCursor);
    
    return () => {
      window.removeEventListener("mousemove", showCursor);
      clearTimeout(timer);
      document.body.classList.remove("hide-cursor");
    };
  }, []);

  /**
   * Ativa fullscreen automaticamente ao clicar
   */
  const handleClick = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  };

  // Classe de animação baseada na fase atual
  const contentAnimationClass = animationPhase !== "idle" 
    ? getAnimationClass(animationPhase) 
    : "";

  // Duração CSS para animações
  const animationStyle = {
    "--animation-duration": `${kioskConfig.animation.duration}ms`
  } as React.CSSProperties;

  return (
    <div 
      className="tv-container"
      onClick={handleClick}
      style={animationStyle}
    >
      {/* MODO CORRIDA: exibe iframe com placar */}
      {displayMode === "race" && (
        <div className={`tv-content ${contentAnimationClass}`}>
          {iframeError ? (
            // Fallback se o iframe for bloqueado
            <div className="tv-fallback">
              <div className="tv-fallback-icon">🏁</div>
              <h1 className="tv-fallback-title">Placar ao Vivo</h1>
              <p className="tv-fallback-text">
                O site do placar não permite exibição em iframe.
              </p>
              <p className="tv-fallback-url">{kioskConfig.iframeUrl}</p>
            </div>
          ) : (
            <iframe
              src={kioskConfig.iframeUrl}
              className="tv-iframe"
              title="Placar da Corrida"
              allow="autoplay; fullscreen"
              onError={() => setIframeError(true)}
            />
          )}
        </div>
      )}

      {/* MODO PATROCINADORES: slideshow com animações */}
      {displayMode === "sponsors" && (
        <div className={`tv-sponsors ${contentAnimationClass}`}>
          {kioskConfig.sponsors.map((sponsor, index) => (
            <div
              key={sponsor.id}
              className={`tv-sponsor-slide ${
                index === displaySlide ? "active" : "inactive"
              } ${slideAnimating && index === displaySlide ? "slide-entering" : ""}`}
            >
              <img
                src={sponsor.logo}
                alt={sponsor.name}
                className="tv-sponsor-logo"
              />
              <span className="tv-sponsor-name">{sponsor.name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TV;
