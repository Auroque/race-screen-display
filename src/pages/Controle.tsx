/**
 * TELA DE CONTROLE (OPERADOR)
 * 
 * Esta página é usada pelo operador para controlar o que aparece nas TVs.
 * Pode ser aberta em notebook, tablet ou celular.
 * 
 * USO:
 * 1. Abra as TVs com a URL: /tv
 * 2. Abra esta URL no dispositivo do operador: /controle
 * 3. Use os botões para alternar entre Placar e Patrocinadores
 * 
 * COMUNICAÇÃO:
 * Envia comandos via BroadcastChannel para todas as TVs conectadas.
 * Funciona apenas na mesma origem (mesmo domínio/porta).
 */

import { useState } from "react";
import { useKioskSync } from "@/hooks/useKioskSync";
import { kioskConfig } from "@/config/kioskConfig";
import { 
  Play, 
  Users, 
  Zap, 
  Clock, 
  Monitor, 
  Settings,
  ChevronLeft,
  ChevronRight,
  Wifi,
  WifiOff
} from "lucide-react";

const Controle = () => {
  // Hook de sincronização (modo Controller)
  const { 
    state, 
    connected,
    setMode, 
    setSlide, 
    setAutoMode,
    setSlideTime,
    setAutoInterval,
    setAutoReturn 
  } = useKioskSync({ isController: true });

  // Painel de configurações aberto/fechado
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="control-container">
      {/* Header */}
      <header className="control-header">
        <div className="control-header-content">
          <h1 className="control-title">
            <Monitor className="w-6 h-6" />
            Controle de TV
          </h1>
          <div className="control-status">
            {connected ? (
              <span className="status-connected">
                <Wifi className="w-4 h-4" />
                Conectado
              </span>
            ) : (
              <span className="status-disconnected">
                <WifiOff className="w-4 h-4" />
                Aguardando TVs
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="control-main">
        {/* Status atual */}
        <section className="control-section">
          <h2 className="section-title">Estado Atual</h2>
          <div className="current-mode">
            <div className={`mode-card ${state.mode === "race" ? "active" : ""}`}>
              <Play className="w-8 h-8" />
              <span>Placar</span>
            </div>
            <div className={`mode-card ${state.mode === "sponsors" ? "active" : ""}`}>
              <Users className="w-8 h-8" />
              <span>Patrocinadores</span>
            </div>
          </div>
        </section>

        {/* Controles principais */}
        <section className="control-section">
          <h2 className="section-title">Controles</h2>
          <div className="control-buttons">
            <button
              onClick={() => setMode("race")}
              className={`control-btn-main ${state.mode === "race" ? "active" : ""}`}
            >
              <Play className="w-6 h-6" />
              Mostrar Placar
            </button>
            <button
              onClick={() => setMode("sponsors")}
              className={`control-btn-main sponsors ${state.mode === "sponsors" ? "active" : ""}`}
            >
              <Users className="w-6 h-6" />
              Mostrar Patrocinadores
            </button>
          </div>
        </section>

        {/* Navegação de slides (só aparece no modo patrocinadores) */}
        {state.mode === "sponsors" && (
          <section className="control-section">
            <h2 className="section-title">Navegação de Slides</h2>
            <div className="slide-navigation">
              <button
                onClick={() => setSlide((state.currentSlide - 1 + kioskConfig.sponsors.length) % kioskConfig.sponsors.length)}
                className="nav-btn"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <div className="slide-indicator">
                <span className="slide-current">{state.currentSlide + 1}</span>
                <span className="slide-separator">/</span>
                <span className="slide-total">{kioskConfig.sponsors.length}</span>
              </div>
              <button
                onClick={() => setSlide((state.currentSlide + 1) % kioskConfig.sponsors.length)}
                className="nav-btn"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </div>
            
            {/* Preview dos slides */}
            <div className="slide-previews">
              {kioskConfig.sponsors.map((sponsor, index) => (
                <button
                  key={sponsor.id}
                  onClick={() => setSlide(index)}
                  className={`slide-preview ${index === state.currentSlide ? "active" : ""}`}
                >
                  <img src={sponsor.logo} alt={sponsor.name} />
                  <span>{sponsor.name}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Modo automático */}
        <section className="control-section">
          <h2 className="section-title">Modo Automático</h2>
          <button
            onClick={() => setAutoMode(!state.autoMode)}
            className={`auto-toggle-btn ${state.autoMode ? "active" : ""}`}
          >
            <Zap className="w-5 h-5" />
            <span>Modo Automático</span>
            <span className="toggle-status">{state.autoMode ? "ATIVO" : "INATIVO"}</span>
          </button>
          {state.autoMode && (
            <p className="auto-info">
              Alternará para patrocinadores a cada {Math.floor(state.autoInterval / 60)} min
              e retornará ao placar após {state.autoReturn} seg.
            </p>
          )}
        </section>

        {/* Configurações */}
        <section className="control-section">
          <button 
            onClick={() => setSettingsOpen(!settingsOpen)}
            className="settings-toggle"
          >
            <Settings className="w-5 h-5" />
            <span>Configurações</span>
            <ChevronRight className={`w-5 h-5 transition-transform ${settingsOpen ? "rotate-90" : ""}`} />
          </button>
          
          {settingsOpen && (
            <div className="settings-panel">
              <div className="setting-item">
                <label>
                  <Clock className="w-4 h-4" />
                  Tempo por slide (segundos)
                </label>
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={state.slideTime}
                  onChange={(e) => setSlideTime(Number(e.target.value))}
                  className="setting-input"
                />
              </div>
              
              <div className="setting-item">
                <label>
                  <Zap className="w-4 h-4" />
                  Intervalo automático (segundos)
                </label>
                <input
                  type="number"
                  min="30"
                  max="3600"
                  value={state.autoInterval}
                  onChange={(e) => setAutoInterval(Number(e.target.value))}
                  className="setting-input"
                />
              </div>
              
              <div className="setting-item">
                <label>
                  <Clock className="w-4 h-4" />
                  Retorno automático (segundos)
                </label>
                <input
                  type="number"
                  min="5"
                  max="300"
                  value={state.autoReturn}
                  onChange={(e) => setAutoReturn(Number(e.target.value))}
                  className="setting-input"
                />
              </div>
            </div>
          )}
        </section>

        {/* Instruções */}
        <section className="control-section instructions">
          <h2 className="section-title">Instruções</h2>
          <ol className="instructions-list">
            <li>Abra <code>/tv</code> nas TVs em modo fullscreen (F11)</li>
            <li>Use os botões acima para alternar o conteúdo</li>
            <li>Múltiplas TVs respondem simultaneamente</li>
            <li>O modo automático alterna sozinho</li>
          </ol>
          <div className="network-warning">
            <strong>⚠️ Importante:</strong> A comunicação funciona apenas 
            se TV e Controle estiverem no mesmo domínio/origem.
            Para redes diferentes, seria necessário um servidor WebSocket.
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="control-footer">
        <p>Kiosk Display Control v1.0</p>
      </footer>
    </div>
  );
};

export default Controle;
