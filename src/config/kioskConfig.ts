/**
 * CONFIGURAÇÕES DO KIOSK
 * 
 * Altere os valores abaixo conforme necessário:
 * - iframeUrl: URL do placar da corrida
 * - sponsors: Lista de imagens dos patrocinadores
 * - slideshowInterval: Tempo entre cada slide (ms)
 * - autoModeInterval: Tempo para alternar automaticamente (ms)
 * - autoReturnDelay: Tempo para retornar ao placar (ms)
 */

export const kioskConfig = {
  // URL do iframe com o placar da corrida
  iframeUrl: "https://www.formula1.com/en/racing/2024",
  
  // Lista de imagens dos patrocinadores (URLs ou caminhos locais)
  sponsors: [
    {
      name: "Patrocinador 1",
      logo: "https://images.unsplash.com/photo-1611532736597-de2d4265fba3?w=800&h=400&fit=crop",
    },
    {
      name: "Patrocinador 2", 
      logo: "https://images.unsplash.com/photo-1599305445671-ac291c95aaa9?w=800&h=400&fit=crop",
    },
    {
      name: "Patrocinador 3",
      logo: "https://images.unsplash.com/photo-1560179707-f14e90ef3623?w=800&h=400&fit=crop",
    },
    {
      name: "Patrocinador 4",
      logo: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&h=400&fit=crop",
    },
  ],
  
  // Tempo de exibição de cada slide (em milissegundos)
  slideshowInterval: 5000, // 5 segundos
  
  // Intervalo para alternar automaticamente para patrocinadores (em milissegundos)
  autoModeInterval: 300000, // 5 minutos
  
  // Tempo para retornar automaticamente ao placar (em milissegundos)
  autoReturnDelay: 30000, // 30 segundos
  
  // Tempo de inatividade para ocultar controles (em milissegundos)
  hideControlsDelay: 3000, // 3 segundos
};
