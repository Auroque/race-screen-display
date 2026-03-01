/**
 * HOOK DE SINCRONIZAÇÃO DO KIOSK - MULTI-TV
 * 
 * Gerencia a comunicação entre múltiplas Telas TV e Tela Controle
 * usando BroadcastChannel com fallback para localStorage.
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { 
  kioskConfig, 
  TVState, 
  KioskCommand, 
  KioskMode,
  createDefaultTVState 
} from "@/config/kioskConfig";

interface UseKioskSyncOptions {
  isController: boolean;
  tvId?: string;
}

type AllTVsState = Record<string, TVState>;

export const useKioskSync = ({ isController, tvId }: UseKioskSyncOptions) => {
  const [tvState, setTvState] = useState<TVState>(() => {
    if (!isController && tvId) {
      try {
        const saved = localStorage.getItem(kioskConfig.storageKeyPrefix + tvId);
        if (saved) return JSON.parse(saved);
      } catch (e) {
        console.warn("Erro ao recuperar estado:", e);
      }
      return createDefaultTVState(tvId);
    }
    return createDefaultTVState("unknown");
  });

  const [allTvsState, setAllTvsState] = useState<AllTVsState>(() => {
    if (isController) {
      const initialState: AllTVsState = {};
      kioskConfig.tvs.forEach(tv => {
        try {
          const saved = localStorage.getItem(kioskConfig.storageKeyPrefix + tv.id);
          initialState[tv.id] = saved ? JSON.parse(saved) : createDefaultTVState(tv.id);
        } catch (e) {
          initialState[tv.id] = createDefaultTVState(tv.id);
        }
      });
      return initialState;
    }
    return {};
  });

  const [connectedTvs, setConnectedTvs] = useState<Set<string>>(new Set());
  const channelRef = useRef<BroadcastChannel | null>(null);
  
  // Use refs to avoid stale closures in event handlers
  const tvStateRef = useRef(tvState);
  tvStateRef.current = tvState;
  
  const allTvsStateRef = useRef(allTvsState);
  allTvsStateRef.current = allTvsState;

  const persistState = useCallback((state: TVState) => {
    try {
      localStorage.setItem(kioskConfig.storageKeyPrefix + state.tvId, JSON.stringify(state));
    } catch (e) {
      console.warn("Erro ao salvar estado:", e);
    }
  }, []);

  const sendCommand = useCallback((command: KioskCommand) => {
    if (channelRef.current) {
      channelRef.current.postMessage(command);
    }
    const event = new CustomEvent("kiosk-command", { detail: command });
    window.dispatchEvent(event);
  }, []);

  // --- Controller commands ---

  const setMode = useCallback((targetTvId: string, mode: KioskMode) => {
    sendCommand({ type: "SET_MODE", tvId: targetTvId, mode });
    setAllTvsState(prev => {
      const updated = { ...prev[targetTvId], mode, currentSlide: 0, lastUpdate: Date.now() };
      persistState(updated);
      return { ...prev, [targetTvId]: updated };
    });
  }, [sendCommand, persistState]);

  const setSlide = useCallback((targetTvId: string, index: number) => {
    sendCommand({ type: "SET_SLIDE", tvId: targetTvId, index });
    setAllTvsState(prev => ({
      ...prev,
      [targetTvId]: { ...prev[targetTvId], currentSlide: index, lastUpdate: Date.now() }
    }));
  }, [sendCommand]);

  const setAutoMode = useCallback((targetTvId: string, enabled: boolean) => {
    sendCommand({ type: "SET_AUTO_MODE", tvId: targetTvId, enabled });
    setAllTvsState(prev => ({
      ...prev,
      [targetTvId]: { ...prev[targetTvId], autoMode: enabled, lastUpdate: Date.now() }
    }));
  }, [sendCommand]);

  const setSlideTime = useCallback((targetTvId: string, seconds: number) => {
    sendCommand({ type: "SET_SLIDE_TIME", tvId: targetTvId, seconds });
    setAllTvsState(prev => ({
      ...prev,
      [targetTvId]: { ...prev[targetTvId], slideTime: seconds, lastUpdate: Date.now() }
    }));
  }, [sendCommand]);

  const setIframeUrl = useCallback((targetTvId: string, url: string, urlType: "race" | "race2" = "race") => {
    sendCommand({ type: "SET_IFRAME_URL", tvId: targetTvId, url, urlType });
    setAllTvsState(prev => {
      const updated = {
        ...prev[targetTvId],
        [urlType === "race" ? "iframeUrl" : "iframeUrl2"]: url,
        lastUpdate: Date.now()
      };
      persistState(updated);
      return { ...prev, [targetTvId]: updated };
    });
  }, [sendCommand, persistState]);

  const updateSponsors = useCallback((targetTvId: string, sponsors: typeof kioskConfig.sponsors) => {
    sendCommand({ type: "UPDATE_SPONSORS", tvId: targetTvId, sponsors });
    setAllTvsState(prev => {
      const updated = {
        ...prev[targetTvId],
        sponsors,
        currentSlide: 0,
        lastUpdate: Date.now()
      };
      persistState(updated);
      return { ...prev, [targetTvId]: updated };
    });
  }, [sendCommand, persistState]);

  const applyToAll = useCallback((action: { type: string; [key: string]: any }) => {
    kioskConfig.tvs.forEach(tv => {
      sendCommand({ ...action, tvId: tv.id } as KioskCommand);
    });
    setAllTvsState(prev => {
      const updated = { ...prev };
      kioskConfig.tvs.forEach(tv => {
        if (action.type === "SET_MODE") {
          updated[tv.id] = { ...updated[tv.id], mode: action.mode, currentSlide: 0, lastUpdate: Date.now() };
        } else if (action.type === "SET_IFRAME_URL") {
          const urlKey = action.urlType === "race" ? "iframeUrl" : "iframeUrl2";
          updated[tv.id] = { ...updated[tv.id], [urlKey]: action.url, lastUpdate: Date.now() };
        } else if (action.type === "UPDATE_SPONSORS") {
          updated[tv.id] = { ...updated[tv.id], sponsors: action.sponsors, currentSlide: 0, lastUpdate: Date.now() };
        }
        persistState(updated[tv.id]);
      });
      return updated;
    });
  }, [sendCommand, persistState]);

  // --- TV commands ---

  const nextSlide = useCallback(() => {
    if (!isController && tvId) {
      setTvState(prev => {
        // Use dynamic sponsors length, not hardcoded config
        const sponsorsLength = (prev.sponsors || kioskConfig.sponsors).length;
        if (sponsorsLength === 0) return prev;
        const nextIndex = (prev.currentSlide + 1) % sponsorsLength;
        const newState = { ...prev, currentSlide: nextIndex, lastUpdate: Date.now() };
        persistState(newState);
        return newState;
      });
    }
  }, [isController, tvId, persistState]);

  /**
   * Inicializa o BroadcastChannel - stable effect, uses refs for state access
   */
  useEffect(() => {
    let mounted = true;

    const handleCommand = (command: KioskCommand) => {
      if (!mounted) return;
      // TV processes commands for its own ID
      if (!isController && tvId) {
        if ("tvId" in command && command.tvId !== tvId) return;

        switch (command.type) {
          case "SET_MODE":
            setTvState(prev => {
              const newState = { ...prev, mode: command.mode, currentSlide: 0, lastUpdate: Date.now() };
              persistState(newState);
              return newState;
            });
            break;
          case "SET_SLIDE":
            setTvState(prev => {
              const newState = { ...prev, currentSlide: command.index, lastUpdate: Date.now() };
              persistState(newState);
              return newState;
            });
            break;
          case "NEXT_SLIDE":
            setTvState(prev => {
              const sponsorsLength = (prev.sponsors || kioskConfig.sponsors).length;
              if (sponsorsLength === 0) return prev;
              const nextIndex = (prev.currentSlide + 1) % sponsorsLength;
              const newState = { ...prev, currentSlide: nextIndex, lastUpdate: Date.now() };
              persistState(newState);
              return newState;
            });
            break;
          case "SET_AUTO_MODE":
            setTvState(prev => {
              const newState = { ...prev, autoMode: command.enabled, lastUpdate: Date.now() };
              persistState(newState);
              return newState;
            });
            break;
          case "SET_SLIDE_TIME":
            setTvState(prev => {
              const newState = { ...prev, slideTime: command.seconds, lastUpdate: Date.now() };
              persistState(newState);
              return newState;
            });
            break;
          case "SET_IFRAME_URL":
            setTvState(prev => {
              const urlKey = command.urlType === "race" ? "iframeUrl" : "iframeUrl2";
              const newState = { ...prev, [urlKey]: command.url, lastUpdate: Date.now() };
              persistState(newState);
              return newState;
            });
            break;
          case "UPDATE_SPONSORS":
            setTvState(prev => {
              const newState = { ...prev, sponsors: command.sponsors, currentSlide: 0, lastUpdate: Date.now() };
              persistState(newState);
              return newState;
            });
            break;
          case "SYNC_STATE":
            setTvState(command.state);
            persistState(command.state);
            break;
          case "REQUEST_STATE":
            // Use ref to get current state without stale closure
            sendCommand({ type: "SYNC_STATE", tvId, state: tvStateRef.current });
            break;
        }
      }

      // Controller updates when receiving SYNC_STATE
      if (isController && command.type === "SYNC_STATE") {
        setAllTvsState(prev => ({
          ...prev,
          [command.tvId]: command.state
        }));
        setConnectedTvs(prev => new Set([...prev, command.tvId]));
      }
    };

    try {
      channelRef.current = new BroadcastChannel(kioskConfig.channelName);
      channelRef.current.onmessage = (event) => {
        handleCommand(event.data as KioskCommand);
      };

      if (!isController && tvId) {
        channelRef.current.postMessage({ type: "REQUEST_STATE", tvId });
      }
      if (isController) {
        kioskConfig.tvs.forEach(tv => {
          channelRef.current?.postMessage({ type: "REQUEST_STATE", tvId: tv.id });
        });
      }
    } catch (e) {
      console.warn("BroadcastChannel não suportado, usando fallback:", e);
    }

    const handleCustomEvent = (e: Event) => {
      handleCommand((e as CustomEvent<KioskCommand>).detail);
    };
    window.addEventListener("kiosk-command", handleCustomEvent);

    const handleStorage = (e: StorageEvent) => {
      if (!mounted) return;
      if (e.key?.startsWith(kioskConfig.storageKeyPrefix) && e.newValue) {
        try {
          const newState = JSON.parse(e.newValue) as TVState;
          if (!isController && tvId && newState.tvId === tvId) {
            setTvState(newState);
          }
          if (isController) {
            setAllTvsState(prev => ({ ...prev, [newState.tvId]: newState }));
          }
        } catch (err) {
          console.warn("Erro ao processar storage event:", err);
        }
      }
    };
    window.addEventListener("storage", handleStorage);

    return () => {
      mounted = false;
      channelRef.current?.close();
      window.removeEventListener("kiosk-command", handleCustomEvent);
      window.removeEventListener("storage", handleStorage);
    };
    // Stable deps only - no handleCommand dependency to avoid reconnection loops
  }, [isController, tvId, persistState, sendCommand]);

  return {
    state: tvState,
    nextSlide,
    allTvsState,
    connectedTvs,
    setMode,
    setSlide,
    setAutoMode,
    setSlideTime,
    setIframeUrl,
    updateSponsors,
    applyToAll,
    sendCommand,
  };
};
