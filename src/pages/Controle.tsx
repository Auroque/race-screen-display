/**
 * TELA DE CONTROLE (OPERADOR) - ROVARIS LAP
 * 
 * Controla individualmente cada uma das 4 TVs.
 * Permite alternar modos, trocar URLs de iframe e gerenciar patrocinadores.
 * 
 * USO:
 * 1. Abra as TVs com: /tv/tv1, /tv/tv2, etc.
 * 2. Abra esta URL no dispositivo do operador: /controle
 * 3. Selecione a TV desejada e use os controles
 * 
 * FUNCIONALIDADES:
 * - Controle individual por TV
 * - Upload de logos de patrocinadores
 * - Trocar URL do iframe em tempo real
 * - Aplicar comandos para todas as TVs de uma vez
 */

import { useState, useMemo } from "react";
import { useKioskSync } from "@/hooks/useKioskSync";
import { kioskConfig, KioskMode, Sponsor } from "@/config/kioskConfig";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import SponsorUploader from "@/components/SponsorUploader";
import { useOperatorAuth } from "@/hooks/useOperatorAuth";
import { 
  Play, 
  Users, 
  Clock, 
  Monitor, 
  Settings,
  ChevronLeft,
  ChevronRight,
  Wifi,
  WifiOff,
  Tv2,
  Link,
  Send,
  CheckCircle,
  Flag
} from "lucide-react";

const Controle = () => {
  // Hook de sincronização (modo Controller)
  const { 
    isLoading, error, refetch,
    allTvsState,
    connectedTvs,
    setMode, 
    setSlide, 
    setAutoMode,
    setSlideTime,
    setIframeUrl,
    updateSponsors,
    applyToAll,
  } = useKioskSync({ isController: true });

  const { signOut } = useOperatorAuth();

  // TV selecionada atualmente
  const [selectedTv, setSelectedTv] = useState(kioskConfig.tvs[0].id);
  
  // URLs editáveis
  const [editedUrl1, setEditedUrl1] = useState<string | null>(null);
  const [editedUrl2, setEditedUrl2] = useState<string | null>(null);
  
  // Painel de configurações
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Estado da TV selecionada
  const currentTvState = allTvsState[selectedTv];

  // Patrocinadores atuais da TV selecionada
  const currentSponsors = useMemo(() => 
    currentTvState?.sponsors || kioskConfig.sponsors,
    [currentTvState]
  );

  // Nome da TV selecionada
  const selectedTvName = useMemo(() => 
    kioskConfig.tvs.find(t => t.id === selectedTv)?.name || selectedTv,
    [selectedTv]
  );

  // Atualiza URLs editáveis quando muda de TV
  const handleTvSelect = (tvId: string) => {
    setSelectedTv(tvId);
    setEditedUrl1(null);
    setEditedUrl2(null);
  };

  // Aplica URL apenas para a TV selecionada
  const applyUrlToSelected = (urlType: "race" | "race2") => {
    const url = urlType === "race" ? (editedUrl1 ?? currentTvState?.iframeUrl ?? "") : (editedUrl2 ?? currentTvState?.iframeUrl2 ?? "");
    if (url.trim()) {
      setIframeUrl(selectedTv, url.trim(), urlType);
    }
  };

  // Aplica URL para todas as TVs
  const applyUrlToAll = (urlType: "race" | "race2") => {
    const url = urlType === "race" ? (editedUrl1 ?? currentTvState?.iframeUrl ?? "") : (editedUrl2 ?? currentTvState?.iframeUrl2 ?? "");
    if (url.trim()) {
      applyToAll({ type: "SET_IFRAME_URL", url: url.trim(), urlType });
    }
  };

  // Aplica patrocinadores vindos do uploader
  const handleApplySponsorsToTv = (sponsors: Sponsor[]) => {
    updateSponsors(selectedTv, sponsors);
  };

  const handleApplySponsorsToAll = (sponsors: Sponsor[]) => {
    applyToAll({ type: "UPDATE_SPONSORS", sponsors });
  };

  // Aplica modo para todas as TVs
  const applyModeToAll = (mode: KioskMode) => {
    applyToAll({ type: "SET_MODE", mode });
  };

  // Helper para mostrar ícone de modo
  const getModeIcon = (mode: KioskMode) => {
    switch (mode) {
      case "race": return <Play className="w-4 h-4" />;
      case "race2": return <Flag className="w-4 h-4" />;
      case "sponsors": return <Users className="w-4 h-4" />;
    }
  };

  // Helper para nome do modo
  const getModeName = (mode: KioskMode) => {
    switch (mode) {
      case "race": return "Placar";
      case "race2": return "Corrida";
      case "sponsors": return "Patrocinadores";
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="bg-card border-b border-border px-4 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Monitor className="w-6 h-6 text-primary" />
            <h1 className="text-xl font-bold">Rovaris Lap – Controle</h1>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Wifi className="w-4 h-4 text-primary" />
            <span>{connectedTvs.size} TV(s) conectada(s)</span>
            <Button variant="outline" size="sm" onClick={signOut}>Sair</Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 space-y-6">
        {isLoading && <p role="status">Carregando configurações...</p>}
        {error && <div role="alert">Não foi possível carregar as TVs. <Button onClick={()=>refetch()}>Tentar novamente</Button></div>}
        <fieldset disabled={isLoading || !!error} className="space-y-6">
        {/* Seletor de TVs */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Selecione a TV</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {kioskConfig.tvs.map((tv) => {
                const tvState = allTvsState[tv.id];
                const isConnected = connectedTvs.has(tv.id);
                
                return (
                  <button
                    key={tv.id}
                    aria-label={tv.name}
                    aria-pressed={selectedTv === tv.id}
                    onClick={() => handleTvSelect(tv.id)}
                    className={`
                      flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all
                      ${selectedTv === tv.id 
                        ? 'border-primary bg-primary/10' 
                        : 'border-border hover:border-primary/50 bg-card'
                      }
                    `}
                  >
                    <div className="flex items-center gap-2">
                      <Tv2 className="w-5 h-5" />
                      <span className="font-medium">{tv.name}</span>
                      {isConnected ? (
                        <CheckCircle className="w-4 h-4 text-primary" />
                      ) : (
                        <WifiOff className="w-4 h-4 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      {getModeIcon(tvState?.mode || "race")}
                      <span>{getModeName(tvState?.mode || "race")}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Controles de modo */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Modo de Exibição - {selectedTvName}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Botões para TV selecionada */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Button
                onClick={() => setMode(selectedTv, "race")}
                variant={currentTvState?.mode === "race" ? "default" : "outline"}
                className="flex items-center gap-2"
              >
                <Play className="w-5 h-5" />
                Mostrar Placar
              </Button>
              <Button
                onClick={() => setMode(selectedTv, "race2")}
                variant={currentTvState?.mode === "race2" ? "default" : "outline"}
                className="flex items-center gap-2"
              >
                <Flag className="w-5 h-5" />
                Mostrar Corrida
              </Button>
              <Button
                onClick={() => setMode(selectedTv, "sponsors")}
                variant={currentTvState?.mode === "sponsors" ? "default" : "outline"}
                className="flex items-center gap-2"
              >
                <Users className="w-5 h-5" />
                Mostrar Patrocinadores
              </Button>
            </div>
            
            {/* Aplicar para todas */}
            <div className="border-t border-border pt-4">
              <Label className="text-sm text-muted-foreground mb-2 block">Aplicar para todas as TVs:</Label>
              <div className="flex gap-2 flex-wrap">
                <Button variant="secondary" size="sm" onClick={() => applyModeToAll("race")}>
                  <Play className="w-4 h-4 mr-1" /> Placar
                </Button>
                <Button variant="secondary" size="sm" onClick={() => applyModeToAll("race2")}>
                  <Flag className="w-4 h-4 mr-1" /> Corrida
                </Button>
                <Button variant="secondary" size="sm" onClick={() => applyModeToAll("sponsors")}>
                  <Users className="w-4 h-4 mr-1" /> Patrocinadores
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Editor de URLs */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Link className="w-5 h-5" />
              URLs dos Iframes
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* URL do Placar */}
            <div className="space-y-2">
              <Label htmlFor="race-url" className="flex items-center gap-2">
                <Play className="w-4 h-4" />
                URL do Placar (race)
              </Label>
              <div className="flex gap-2">
                <Input
                  type="url"
                  id="race-url"
                  value={editedUrl1 ?? currentTvState?.iframeUrl ?? ""}
                  onChange={(e) => setEditedUrl1(e.target.value)}
                  placeholder="https://exemplo.com/placar"
                  className="flex-1"
                />
                <Button onClick={() => applyUrlToSelected("race")} size="icon" title="Aplicar nesta TV">
                  <Send className="w-4 h-4" />
                </Button>
                <Button onClick={() => applyUrlToAll("race")} variant="secondary" size="sm">
                  Todas
                </Button>
              </div>
            </div>

            {/* URL da Corrida alternativa */}
            <div className="space-y-2">
              <Label htmlFor="race2-url" className="flex items-center gap-2">
                <Flag className="w-4 h-4" />
                URL da Corrida (race2)
              </Label>
              <div className="flex gap-2">
                <Input
                  type="url"
                  id="race2-url"
                  value={editedUrl2 ?? currentTvState?.iframeUrl2 ?? ""}
                  onChange={(e) => setEditedUrl2(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="flex-1"
                />
                <Button onClick={() => applyUrlToSelected("race2")} size="icon" title="Aplicar nesta TV">
                  <Send className="w-4 h-4" />
                </Button>
                <Button onClick={() => applyUrlToAll("race2")} variant="secondary" size="sm">
                  Todas
                </Button>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              Pode colar o link normal do YouTube: ele será convertido automaticamente para exibição na TV. O vídeo inicia sem som; a transmissão precisa permitir incorporação.
            </p>
          </CardContent>
        </Card>

        {/* Upload de Patrocinadores */}
        <SponsorUploader
          onApplyToTv={handleApplySponsorsToTv}
          onApplyToAll={handleApplySponsorsToAll}
          selectedTvName={selectedTvName}
        />

        {/* Navegação de slides (só aparece no modo patrocinadores) */}
        {currentTvState?.mode === "sponsors" && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Navegação de Slides</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-center gap-6">
                <Button
                  aria-label="Slide anterior"
                  disabled={currentSponsors.length === 0}
                  onClick={() => setSlide(selectedTv, (currentTvState.currentSlide - 1 + currentSponsors.length) % currentSponsors.length)}
                  variant="outline"
                  size="icon"
                >
                  <ChevronLeft className="w-6 h-6" />
                </Button>
                <div className="text-center">
                  <span className="text-2xl font-bold">{currentSponsors.length ? currentTvState.currentSlide + 1 : 0}</span>
                  <span className="text-muted-foreground mx-2">/</span>
                  <span className="text-xl text-muted-foreground">{currentSponsors.length}</span>
                </div>
                <Button
                  aria-label="Próximo slide"
                  disabled={currentSponsors.length === 0}
                  onClick={() => setSlide(selectedTv, (currentTvState.currentSlide + 1) % currentSponsors.length)}
                  variant="outline"
                  size="icon"
                >
                  <ChevronRight className="w-6 h-6" />
                </Button>
              </div>
              
              {/* Preview dos slides */}
              <div className="flex flex-wrap justify-center gap-2 mt-4">
                {currentSponsors.map((sponsor, index) => (
                  <button
                    key={sponsor.id}
                    aria-label={`Mostrar slide ${index + 1}`}
                    onClick={() => setSlide(selectedTv, index)}
                    className={`
                      w-16 h-12 rounded border-2 overflow-hidden bg-black/50
                      ${index === currentTvState.currentSlide 
                        ? 'border-primary' 
                        : 'border-border hover:border-primary/50'
                      }
                    `}
                  >
                    <img 
                      src={sponsor.logo} 
                      alt="" 
                      className="w-full h-full object-contain p-1" 
                    />
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Configurações */}
        <Card>
          <CardHeader className="pb-2">
            <button 
              onClick={() => setSettingsOpen(!settingsOpen)}
              className="flex items-center gap-2 w-full text-left"
            >
              <Settings className="w-5 h-5" />
              <CardTitle className="text-lg flex-1">Configurações da {selectedTvName}</CardTitle>
              <ChevronRight className={`w-5 h-5 transition-transform ${settingsOpen ? "rotate-90" : ""}`} />
            </button>
          </CardHeader>
          
          {settingsOpen && (
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Tempo por slide (segundos)
                </Label>
                <Input
                  type="number"
                  min="1"
                  max="60"
                  value={currentTvState?.slideTime || 5}
                  aria-label="Tempo por slide (segundos)"
                  onChange={(e) => { const seconds = Number(e.target.value); if (seconds >= 1 && seconds <= 60) setSlideTime(selectedTv, seconds); }}
                  className="w-20"
                />
              </div>
              
              <div className="flex items-center justify-between">
                <Label>Modo Automático</Label>
                <Button
                  onClick={() => setAutoMode(selectedTv, !currentTvState?.autoMode)}
                  variant={currentTvState?.autoMode ? "default" : "outline"}
                  size="sm"
                >
                  {currentTvState?.autoMode ? "ATIVO" : "INATIVO"}
                </Button>
              </div>
            </CardContent>
          )}
        </Card>

        {/* Instruções */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Instruções</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground">
              <li>Abra cada TV com sua URL: <code className="bg-muted px-1 rounded">/tv/tv1</code>, <code className="bg-muted px-1 rounded">/tv/tv2</code>, etc.</li>
              <li>Selecione a TV desejada acima</li>
              <li>Use os botões para alternar o conteúdo</li>
              <li>Faça upload das logos dos patrocinadores</li>
              <li>Altere as URLs dos iframes em tempo real</li>
            </ol>
            <div className="mt-4 p-3 bg-muted rounded-lg text-sm">
              <strong>Importante:</strong> TVs e controle precisam de internet. Use o endereço publicado em todos os dispositivos. Alguns sites bloqueiam exibição incorporada; nesses casos, abra o placar diretamente na TV. O modo automático exibe patrocinadores a cada 5 minutos por 30 segundos.
            </div>
          </CardContent>
        </Card>
        </fieldset>
      </main>

      {/* Footer */}
      <footer className="text-center py-4 text-sm text-muted-foreground border-t border-border mt-6">
        <p>Rovaris Lap v2.0</p>
      </footer>
    </div>
  );
};

export default Controle;
