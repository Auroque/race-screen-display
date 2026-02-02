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
 */

import { useEffect, useRef, useState } from "react";
import { useKioskSync } from "@/hooks/useKioskSync";
import { kioskConfig } from "@/config/kioskConfig";

const TV = () => {
  // Hook de sincronização (modo TV = não é controller)
  const { state, nextSlide } = useKioskSync({ isController: false });
  
  // Estado para detectar erro no iframe
  const [iframeError, setIframeError] = useState(false);
  
  // Timer do slideshow
  const slideshowTimer = useRef<NodeJS.Timeout | null>(null);
  
  // Timer do modo automático
  const autoModeTimer = useRef<NodeJS.Timeout | null>(null);
  const autoReturnTimer = useRef<NodeJS.Timeout | null>(null);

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
    let timer: NodeJS.Timeout;
    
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

  return (
    <div 
      className="tv-container"
      onClick={handleClick}
    >
      {/* MODO CORRIDA: exibe iframe com placar */}
      {state.mode === "race" && (
        <div className="tv-content">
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

      {/* MODO PATROCINADORES: slideshow */}
      {state.mode === "sponsors" && (
        <div className="tv-sponsors">
          {kioskConfig.sponsors.map((sponsor, index) => (
            <div
              key={sponsor.id}
              className={`tv-sponsor-slide ${
                index === state.currentSlide ? "active" : "inactive"
              }`}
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
