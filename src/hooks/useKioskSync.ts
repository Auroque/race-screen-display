/**
 * HOOK DE SINCRONIZAÇÃO DO KIOSK
 * 
 * Gerencia a comunicação entre Tela TV e Tela Controle
 * usando BroadcastChannel com fallback para localStorage.
 * 
 * Funciona apenas na mesma origem (same-origin).
 * Para redes diferentes, seria necessário WebSocket com backend.
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { 
  kioskConfig, 
  KioskState, 
  KioskCommand, 
  defaultKioskState 
} from "@/config/kioskConfig";

interface UseKioskSyncOptions {
  // Se true, este é o controle que envia comandos
  // Se false, é a TV que recebe comandos
  isController: boolean;
}

export const useKioskSync = ({ isController }: UseKioskSyncOptions) => {
  // Estado atual do kiosk
  const [state, setState] = useState<KioskState>(() => {
    // Tenta recuperar estado do localStorage
    try {
      const saved = localStorage.getItem(kioskConfig.storageKey);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.warn("Erro ao recuperar estado:", e);
    }
    return defaultKioskState;
  });

  // Indica se há TVs conectadas (para o controle saber)
  const [connected, setConnected] = useState(false);

  // Referência para o BroadcastChannel
  const channelRef = useRef<BroadcastChannel | null>(null);

  /**
   * Persiste o estado no localStorage
   */
  const persistState = useCallback((newState: KioskState) => {
    try {
      localStorage.setItem(kioskConfig.storageKey, JSON.stringify(newState));
    } catch (e) {
      console.warn("Erro ao salvar estado:", e);
    }
  }, []);

  /**
   * Envia um comando para todas as TVs/controles
   */
  const sendCommand = useCallback((command: KioskCommand) => {
    if (channelRef.current) {
      channelRef.current.postMessage(command);
    }
    
    // Fallback: também dispara evento de storage para tabs que não suportam BC
    const event = new CustomEvent("kiosk-command", { detail: command });
    window.dispatchEvent(event);
  }, []);

  /**
   * Atualiza o estado e sincroniza
   */
  const updateState = useCallback((updates: Partial<KioskState>) => {
    setState(prev => {
      const newState = { 
        ...prev, 
        ...updates, 
        lastUpdate: Date.now() 
      };
      persistState(newState);
      
      // Se é o controle, envia comando de sync para as TVs
      if (isController) {
        sendCommand({ type: "SYNC_STATE", state: newState });
      }
      
      return newState;
    });
  }, [isController, persistState, sendCommand]);

  /**
   * Comandos específicos para o controle
   */
  const setMode = useCallback((mode: KioskState["mode"]) => {
    updateState({ mode, currentSlide: 0 });
    sendCommand({ type: "SET_MODE", mode });
  }, [updateState, sendCommand]);

  const setSlide = useCallback((index: number) => {
    updateState({ currentSlide: index });
    sendCommand({ type: "SET_SLIDE", index });
  }, [updateState, sendCommand]);

  const nextSlide = useCallback(() => {
    setState(prev => {
      const nextIndex = (prev.currentSlide + 1) % kioskConfig.sponsors.length;
      const newState = { ...prev, currentSlide: nextIndex, lastUpdate: Date.now() };
      persistState(newState);
      return newState;
    });
  }, [persistState]);

  const setAutoMode = useCallback((enabled: boolean) => {
    updateState({ autoMode: enabled });
    sendCommand({ type: "SET_AUTO_MODE", enabled });
  }, [updateState, sendCommand]);

  const setSlideTime = useCallback((seconds: number) => {
    updateState({ slideTime: seconds });
    sendCommand({ type: "SET_SLIDE_TIME", seconds });
  }, [updateState, sendCommand]);

  const setAutoInterval = useCallback((seconds: number) => {
    updateState({ autoInterval: seconds });
  }, [updateState]);

  const setAutoReturn = useCallback((seconds: number) => {
    updateState({ autoReturn: seconds });
  }, [updateState]);

  /**
   * Processa comandos recebidos (para a TV)
   */
  const handleCommand = useCallback((command: KioskCommand) => {
    switch (command.type) {
      case "SET_MODE":
        setState(prev => ({ ...prev, mode: command.mode, currentSlide: 0, lastUpdate: Date.now() }));
        break;
      case "SET_SLIDE":
        setState(prev => ({ ...prev, currentSlide: command.index, lastUpdate: Date.now() }));
        break;
      case "NEXT_SLIDE":
        setState(prev => ({
          ...prev,
          currentSlide: (prev.currentSlide + 1) % kioskConfig.sponsors.length,
          lastUpdate: Date.now()
        }));
        break;
      case "SET_AUTO_MODE":
        setState(prev => ({ ...prev, autoMode: command.enabled, lastUpdate: Date.now() }));
        break;
      case "SET_SLIDE_TIME":
        setState(prev => ({ ...prev, slideTime: command.seconds, lastUpdate: Date.now() }));
        break;
      case "SYNC_STATE":
        setState(command.state);
        persistState(command.state);
        break;
      case "REQUEST_STATE":
        // Se é o controle, responde com o estado atual
        if (isController) {
          sendCommand({ type: "SYNC_STATE", state });
        }
        break;
    }
  }, [isController, persistState, sendCommand, state]);

  /**
   * Inicializa o BroadcastChannel
   */
  useEffect(() => {
    // Cria o canal de comunicação
    try {
      channelRef.current = new BroadcastChannel(kioskConfig.channelName);
      
      channelRef.current.onmessage = (event) => {
        handleCommand(event.data as KioskCommand);
        setConnected(true);
      };

      // Se é TV, solicita estado atual ao controle
      if (!isController) {
        channelRef.current.postMessage({ type: "REQUEST_STATE" });
      }

    } catch (e) {
      console.warn("BroadcastChannel não suportado, usando fallback:", e);
    }

    // Listener para fallback via CustomEvent
    const handleCustomEvent = (e: Event) => {
      const command = (e as CustomEvent<KioskCommand>).detail;
      handleCommand(command);
    };
    window.addEventListener("kiosk-command", handleCustomEvent);

    // Listener para storage events (outra forma de fallback)
    const handleStorage = (e: StorageEvent) => {
      if (e.key === kioskConfig.storageKey && e.newValue) {
        try {
          const newState = JSON.parse(e.newValue);
          setState(newState);
        } catch (err) {
          console.warn("Erro ao processar storage event:", err);
        }
      }
    };
    window.addEventListener("storage", handleStorage);

    return () => {
      channelRef.current?.close();
      window.removeEventListener("kiosk-command", handleCustomEvent);
      window.removeEventListener("storage", handleStorage);
    };
  }, [handleCommand, isController]);

  return {
    state,
    connected,
    setMode,
    setSlide,
    nextSlide,
    setAutoMode,
    setSlideTime,
    setAutoInterval,
    setAutoReturn,
    sendCommand,
  };
};
