/**
 * COMPONENTE DE UPLOAD DE PATROCINADORES
 * 
 * Permite fazer upload de logos de patrocinadores via drag-and-drop ou seleção.
 * Lista os logos existentes e permite aplicar às TVs.
 */

import { useState, useEffect, useCallback } from "react";
import { 
  Upload, 
  Trash2, 
  Image as ImageIcon, 
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Loader2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  uploadMultipleSponsorLogos, 
  listSponsorLogos, 
  deleteSponsorLogo,
  SponsorFile 
} from "@/services/sponsorStorage";
import { Sponsor } from "@/config/kioskConfig";

interface SponsorUploaderProps {
  onApplyToTv: (sponsors: Sponsor[]) => void;
  onApplyToAll: (sponsors: Sponsor[]) => void;
  selectedTvName: string;
}

const SponsorUploader = ({ onApplyToTv, onApplyToAll, selectedTvName }: SponsorUploaderProps) => {
  const [logos, setLogos] = useState<SponsorFile[]>([]);
  const [selectedLogos, setSelectedLogos] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  /**
   * Carrega a lista de logos do storage
   */
  const loadLogos = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await listSponsorLogos();
      setLogos(result);
      // Seleciona todos por padrão
      setSelectedLogos(new Set(result.map(l => l.id)));
    } catch (error) {
      setMessage({ type: 'error', text: 'Erro ao carregar logos' });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLogos();
  }, [loadLogos]);

  /**
   * Faz upload de arquivos
   */
  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    // Valida tipos de arquivo
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml', 'image/webp'];
    const validFiles = Array.from(files).filter(f => validTypes.includes(f.type));

    if (validFiles.length === 0) {
      setMessage({ type: 'error', text: 'Apenas imagens são permitidas (PNG, JPG, SVG, WebP)' });
      return;
    }

    setIsUploading(true);
    setMessage(null);

    try {
      const fileList = Object.assign(validFiles, { length: validFiles.length, item: (i: number) => validFiles[i] }) as unknown as FileList;
      const uploaded = await uploadMultipleSponsorLogos(fileList);
      
      if (uploaded.length > 0) {
        setMessage({ type: 'success', text: `${uploaded.length} logo(s) enviado(s) com sucesso!` });
        await loadLogos();
      } else {
        setMessage({ type: 'error', text: 'Erro ao enviar logos' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Erro ao fazer upload' });
    } finally {
      setIsUploading(false);
    }
  };

  /**
   * Remove um logo
   */
  const handleDelete = async (logo: SponsorFile) => {
    if (!confirm(`Remover ${logo.name}?`)) return;

    try {
      const success = await deleteSponsorLogo(logo.id);
      if (success) {
        setMessage({ type: 'success', text: 'Logo removido' });
        await loadLogos();
      } else {
        setMessage({ type: 'error', text: 'Erro ao remover logo' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Erro ao remover logo' });
    }
  };

  /**
   * Toggle seleção de um logo
   */
  const toggleLogoSelection = (logoId: string) => {
    setSelectedLogos(prev => {
      const next = new Set(prev);
      if (next.has(logoId)) {
        next.delete(logoId);
      } else {
        next.add(logoId);
      }
      return next;
    });
  };

  /**
   * Seleciona/deseleciona todos
   */
  const toggleSelectAll = () => {
    if (selectedLogos.size === logos.length) {
      setSelectedLogos(new Set());
    } else {
      setSelectedLogos(new Set(logos.map(l => l.id)));
    }
  };

  /**
   * Converte logos selecionados para formato de Sponsor
   */
  const getSelectedSponsors = (): Sponsor[] => {
    return logos
      .filter(logo => selectedLogos.has(logo.id))
      .map((logo, index) => ({
        id: index + 1,
        name: logo.name.replace(/\.[^/.]+$/, ''), // Remove extensão
        logo: logo.url
      }));
  };

  /**
   * Drag and drop handlers
   */
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    handleUpload(e.dataTransfer.files);
  };

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-lg">
          <ImageIcon className="w-5 h-5 text-primary" />
          Upload de Patrocinadores
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Área de upload */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`
            relative border-2 border-dashed rounded-lg p-6 text-center cursor-pointer
            transition-all duration-200
            ${isDragOver ? 'border-primary bg-primary/10' : 'border-muted-foreground/30 hover:border-primary/50'}
            ${isUploading ? 'pointer-events-none opacity-50' : ''}
          `}
        >
          <input
            type="file"
            multiple
            accept="image/png,image/jpeg,image/jpg,image/svg+xml,image/webp"
            onChange={(e) => handleUpload(e.target.files)}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            disabled={isUploading}
          />
          
          {isUploading ? (
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <span className="text-sm text-muted-foreground">Enviando...</span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <Upload className="w-8 h-8 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                Arraste imagens aqui ou clique para selecionar
              </span>
              <span className="text-xs text-muted-foreground/70">
                PNG, JPG, SVG, WebP • Múltiplos arquivos
              </span>
            </div>
          )}
        </div>

        {/* Mensagem de status */}
        {message && (
          <div className={`flex items-center gap-2 p-2 rounded text-sm ${
            message.type === 'success' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
          }`}>
            {message.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            {message.text}
          </div>
        )}

        {/* Lista de logos */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">
              {logos.length} logo(s) • {selectedLogos.size} selecionado(s)
            </span>
            <div className="flex gap-2">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={toggleSelectAll}
                className="text-xs"
              >
                {selectedLogos.size === logos.length ? 'Desmarcar todos' : 'Selecionar todos'}
              </Button>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={loadLogos}
                disabled={isLoading}
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : logos.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">
              Nenhum logo enviado ainda
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 max-h-48 overflow-y-auto p-1">
              {logos.map((logo) => (
                <div
                  key={logo.id}
                  onClick={() => toggleLogoSelection(logo.id)}
                  className={`
                    relative group rounded-lg overflow-hidden cursor-pointer
                    aspect-square bg-black/50 border-2 transition-all
                    ${selectedLogos.has(logo.id) ? 'border-primary' : 'border-transparent hover:border-muted-foreground/50'}
                  `}
                >
                  <img 
                    src={logo.url} 
                    alt={logo.name}
                    className="w-full h-full object-contain p-1"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Crect fill='%23333' width='100' height='100'/%3E%3C/svg%3E";
                    }}
                  />
                  
                  {/* Checkbox de seleção */}
                  {selectedLogos.has(logo.id) && (
                    <div className="absolute top-1 right-1 w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                      <CheckCircle className="w-3 h-3 text-primary-foreground" />
                    </div>
                  )}
                  
                  {/* Botão de deletar */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(logo);
                    }}
                    className="absolute bottom-1 right-1 p-1 bg-destructive/80 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="w-3 h-3 text-destructive-foreground" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Botões de aplicar */}
        {logos.length > 0 && selectedLogos.size > 0 && (
          <div className="flex gap-2 pt-2">
            <Button 
              onClick={() => onApplyToTv(getSelectedSponsors())}
              className="flex-1"
              variant="secondary"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Aplicar na {selectedTvName}
            </Button>
            <Button 
              onClick={() => onApplyToAll(getSelectedSponsors())}
              className="flex-1"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Aplicar em Todas
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default SponsorUploader;
