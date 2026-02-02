/**
 * CONFIGURAÇÕES CENTRALIZADAS DO KIOSK
 * 
 * Altere os valores abaixo conforme necessário.
 * Estas configurações são compartilhadas entre TV e Controle.
 */

// Tipos de animação disponíveis
export type AnimationType = "fade" | "fade-zoom" | "slide-left" | "slide-right" | "slide-up" | "none";

export const kioskConfig = {
  // URL do iframe com o placar da corrida
  // Se o site bloquear iframe, será exibido um aviso
  iframeUrl: "https://www.formula1.com/en/racing/2024",
  
  // Lista de imagens dos patrocinadores
  sponsors: [
    {
      id: 1,
      name: "Patrocinador Premium",
      logo: "https://images.unsplash.com/photo-1611532736597-de2d4265fba3?w=800&h=400&fit=crop",
    },
    {
      id: 2,
      name: "Patrocinador Ouro", 
      logo: "https://images.unsplash.com/photo-1599305445671-ac291c95aaa9?w=800&h=400&fit=crop",
    },
    {
      id: 3,
      name: "Patrocinador Prata",
      logo: "https://images.unsplash.com/photo-1560179707-f14e90ef3623?w=800&h=400&fit=crop",
    },
    {
      id: 4,
      name: "Patrocinador Bronze",
      logo: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&h=400&fit=crop",
    },
  ],
  
  // Tempo de exibição de cada slide (em segundos)
  defaultSlideTime: 5,
  
  // Tempo do modo automático - exibir patrocinadores a cada X segundos
  defaultAutoInterval: 300, // 5 minutos
  
  // Tempo para retornar ao placar automaticamente (em segundos)
  defaultAutoReturn: 30,
  
  // CONFIGURAÇÕES DE ANIMAÇÃO
  animation: {
    // Tipo de animação: "fade" | "fade-zoom" | "slide-left" | "slide-right" | "slide-up" | "none"
    type: "fade-zoom" as AnimationType,
    // Duração da animação em milissegundos (300-800ms recomendado)
    duration: 500,
    // Animação de entrada do slideshow
    slideAnimation: "fade" as AnimationType,
  },
  
  // Canal de comunicação (BroadcastChannel)
  channelName: "kiosk-sync-channel",
  
  // Chave do localStorage para estado persistente
  storageKey: "kiosk-state",
};

// Tipos para o estado do kiosk
export type KioskMode = "race" | "sponsors";

export interface KioskState {
  mode: KioskMode;
  currentSlide: number;
  autoMode: boolean;
  slideTime: number;
  autoInterval: number;
  autoReturn: number;
  lastUpdate: number;
  // Estado de transição (para animações)
  isTransitioning?: boolean;
}

// Estado inicial padrão
export const defaultKioskState: KioskState = {
  mode: "race",
  currentSlide: 0,
  autoMode: false,
  slideTime: kioskConfig.defaultSlideTime,
  autoInterval: kioskConfig.defaultAutoInterval,
  autoReturn: kioskConfig.defaultAutoReturn,
  lastUpdate: Date.now(),
  isTransitioning: false,
};

// Tipos de comandos para sincronização
export type KioskCommand = 
  | { type: "SET_MODE"; mode: KioskMode }
  | { type: "SET_SLIDE"; index: number }
  | { type: "NEXT_SLIDE" }
  | { type: "SET_AUTO_MODE"; enabled: boolean }
  | { type: "SET_SLIDE_TIME"; seconds: number }
  | { type: "SET_AUTO_INTERVAL"; seconds: number }
  | { type: "SET_AUTO_RETURN"; seconds: number }
  | { type: "SYNC_STATE"; state: KioskState }
  | { type: "REQUEST_STATE" };
