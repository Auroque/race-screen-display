/**
 * KIOSK TV DISPLAY - Página Principal
 * 
 * Aplicação para exibição em TVs (modo kiosk/fullscreen)
 * Alterna entre placar de corrida e patrocinadores
 * 
 * USO:
 * 1. Abra a página no Chrome em modo fullscreen (F11)
 * 2. Use os atalhos de teclado ou clique nos botões:
 *    - P: Mostrar patrocinadores
 *    - R: Voltar para corrida
 *    - F: Tela cheia
 *    - A: Toggle modo automático
 * 
 * CONFIGURAÇÃO:
 * Edite o arquivo src/config/kioskConfig.ts para alterar:
 * - URL do iframe
 * - Lista de patrocinadores
 * - Tempos de exibição
 */

import KioskDisplay from "@/components/KioskDisplay";

const Index = () => {
  return <KioskDisplay />;
};

export default Index;
