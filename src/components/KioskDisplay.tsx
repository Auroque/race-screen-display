/**
 * KIOSK DISPLAY COMPONENT
 * 
 * Componente principal para exibição em TVs (modo kiosk/fullscreen)
 * 
 * Funcionalidades:
 * - Modo Corrida: exibe iframe com placar
 * - Modo Patrocinadores: slideshow de logos
 * - Troca manual via botões ou teclado (P/R)
 * - Modo automático opcional
 * - Controles auto-hide após inatividade
 * 
 * Atalhos:
 * - P: Mostrar patrocinadores
 * - R: Voltar para corrida
 * - F: Tela cheia
 * - A: Toggle modo automático
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { kioskConfig } from "@/config/kioskConfig";
import { Play, Users, Zap, Monitor, Volume2 } from "lucide-react";

type Mode = "race" | "sponsors";

export const KioskDisplay = () => {
  // Estado atual do modo de exibição
  const [mode, setMode] = useState<Mode>("race");
  
  // Índice do slide atual no modo patrocinadores
  const [currentSlide, setCurrentSlide] = useState(0);
  
  // Modo automático ativo/inativo
  const [autoMode, setAutoMode] = useState(false);
  
  // Controles visíveis ou ocultos
  const [controlsVisible, setControlsVisible] = useState(true);
  
  // Referência para timers
  const hideControlsTimer = useRef<NodeJS.Timeout | null>(null);
  const slideshowTimer = useRef<NodeJS.Timeout | null>(null);
  const autoModeTimer = useRef<NodeJS.Timeout | null>(null);
  const autoReturnTimer = useRef<NodeJS.Timeout | null>(null);

  /**
   * Reseta o timer de ocultação dos controles
   * Chamado sempre que há interação do usuário
   */
  const resetHideTimer = useCallback(() => {
    setControlsVisible(true);
    
    if (hideControlsTimer.current) {
      clearTimeout(hideControlsTimer.current);
    }
    
    hideControlsTimer.current = setTimeout(() => {
      setControlsVisible(false);
    }, kioskConfig.hideControlsDelay);
  }, []);

  /**
   * Alterna para o modo de patrocinadores
   */
  const showSponsors = useCallback(() => {
    setMode("sponsors");
    setCurrentSlide(0);
    resetHideTimer();
    
    // Se modo automático ativo, agenda retorno ao placar
    if (autoMode) {
      if (autoReturnTimer.current) {
        clearTimeout(autoReturnTimer.current);
      }
      autoReturnTimer.current = setTimeout(() => {
        setMode("race");
      }, kioskConfig.autoReturnDelay);
    }
  }, [autoMode, resetHideTimer]);

  /**
   * Retorna para o modo de corrida (placar)
   */
  const showRace = useCallback(() => {
    setMode("race");
    resetHideTimer();
    
    // Cancela retorno automático se houver
    if (autoReturnTimer.current) {
      clearTimeout(autoReturnTimer.current);
    }
  }, [resetHideTimer]);

  /**
   * Ativa/desativa o modo automático
   */
  const toggleAutoMode = useCallback(() => {
    setAutoMode((prev) => !prev);
    resetHideTimer();
  }, [resetHideTimer]);

  /**
   * Ativa tela cheia
   */
  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
    resetHideTimer();
  }, [resetHideTimer]);

  /**
   * Gerencia atalhos de teclado
   */
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      resetHideTimer();
      
      switch (e.key.toLowerCase()) {
        case "p":
          showSponsors();
          break;
        case "r":
          showRace();
          break;
        case "f":
          toggleFullscreen();
          break;
        case "a":
          toggleAutoMode();
          break;
      }
    };

    window.addEventListener("keydown", handleKeyPress);
    return () => window.removeEventListener("keydown", handleKeyPress);
  }, [showSponsors, showRace, toggleFullscreen, toggleAutoMode, resetHideTimer]);

  /**
   * Detecta movimento do mouse para mostrar controles
   */
  useEffect(() => {
    const handleMouseMove = () => {
      resetHideTimer();
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [resetHideTimer]);

  /**
   * Gerencia o slideshow de patrocinadores
   */
  useEffect(() => {
    if (mode === "sponsors") {
      slideshowTimer.current = setInterval(() => {
        setCurrentSlide((prev) => 
          (prev + 1) % kioskConfig.sponsors.length
        );
      }, kioskConfig.slideshowInterval);
    }

    return () => {
      if (slideshowTimer.current) {
        clearInterval(slideshowTimer.current);
      }
    };
  }, [mode]);

  /**
   * Gerencia o modo automático
   */
  useEffect(() => {
    if (autoMode && mode === "race") {
      autoModeTimer.current = setInterval(() => {
        showSponsors();
      }, kioskConfig.autoModeInterval);
    }

    return () => {
      if (autoModeTimer.current) {
        clearInterval(autoModeTimer.current);
      }
    };
  }, [autoMode, mode, showSponsors]);

  /**
   * Inicializa o timer de ocultação dos controles
   */
  useEffect(() => {
    resetHideTimer();
    
    return () => {
      if (hideControlsTimer.current) {
        clearTimeout(hideControlsTimer.current);
      }
    };
  }, [resetHideTimer]);

  return (
    <div className={`kiosk-container ${!controlsVisible ? "hide-cursor" : ""}`}>
      {/* Borda decorativa estilo corrida */}
      <div className="racing-border" />

      {/* Indicador de modo atual */}
      <div 
        className={`mode-indicator ${mode} ${controlsVisible ? "opacity-100" : "opacity-0"}`}
      >
        {mode === "race" ? (
          <>
            <Play className="inline w-4 h-4 mr-2" />
            Placar ao Vivo
          </>
        ) : (
          <>
            <Users className="inline w-4 h-4 mr-2" />
            Patrocinadores
          </>
        )}
      </div>

      {/* Dicas de atalhos de teclado */}
      <div className={`keyboard-hint ${controlsVisible ? "opacity-100" : "opacity-0"}`}>
        <span>
          <span className="keyboard-key">P</span> Patrocinadores
        </span>
        <span>
          <span className="keyboard-key">R</span> Corrida
        </span>
        <span>
          <span className="keyboard-key">F</span> Tela Cheia
        </span>
        <span>
          <span className="keyboard-key">A</span> Auto
        </span>
      </div>

      {/* MODO CORRIDA: iframe com placar */}
      {mode === "race" && (
        <iframe
          src={kioskConfig.iframeUrl}
          className="kiosk-iframe fade-in"
          title="Placar da Corrida"
          allow="autoplay; fullscreen"
        />
      )}

      {/* MODO PATROCINADORES: slideshow */}
      {mode === "sponsors" && (
        <div className="sponsor-container fade-in">
          {kioskConfig.sponsors.map((sponsor, index) => (
            <div
              key={index}
              className={`sponsor-slide ${
                index === currentSlide ? "active" : "inactive"
              }`}
            >
              <img
                src={sponsor.logo}
                alt={sponsor.name}
                className="sponsor-logo"
              />
              <span className="sponsor-name">{sponsor.name}</span>
            </div>
          ))}

          {/* Indicadores de slide (dots) */}
          <div className="slideshow-dots">
            {kioskConfig.sponsors.map((_, index) => (
              <button
                key={index}
                className={`slideshow-dot ${
                  index === currentSlide ? "active" : ""
                }`}
                onClick={() => setCurrentSlide(index)}
                aria-label={`Ir para slide ${index + 1}`}
              />
            ))}
          </div>
        </div>
      )}

      {/* Controles flutuantes */}
      <div className={`kiosk-controls ${controlsVisible ? "visible" : "hidden"}`}>
        {mode === "race" ? (
          <button
            onClick={showSponsors}
            className="control-btn-primary pulse-glow"
          >
            <Users className="w-5 h-5" />
            Patrocinadores
          </button>
        ) : (
          <button
            onClick={showRace}
            className="control-btn-primary pulse-glow"
          >
            <Play className="w-5 h-5" />
            Voltar ao Placar
          </button>
        )}

        <button
          onClick={toggleAutoMode}
          className={`auto-toggle ${autoMode ? "auto-toggle-active" : ""}`}
        >
          <Zap className={`w-5 h-5 ${autoMode ? "text-green-400" : "text-muted-foreground"}`} />
          <span className={autoMode ? "text-green-400 font-semibold" : "text-muted-foreground"}>
            Auto {autoMode ? "ON" : "OFF"}
          </span>
        </button>

        <button
          onClick={toggleFullscreen}
          className="control-btn-secondary"
        >
          <Monitor className="w-5 h-5" />
          Tela Cheia
        </button>
      </div>
    </div>
  );
};

export default KioskDisplay;
