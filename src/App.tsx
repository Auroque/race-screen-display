/**
 * ROVARIS LAP - Sistema de Controle de TVs
 * 
 * Sistema para exibição em TVs de eventos de kart com controle remoto.
 * 
 * ROTAS:
 * - /tv/:id   → Tela de apresentação (abrir nas TVs: /tv/tv1, /tv/tv2, etc.)
 * - /controle → Tela de controle (dispositivo do operador)
 * - /         → Redireciona para /controle
 */

import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import TV from "./pages/TV";
import Controle from "./pages/Controle";
import NotFound from "./pages/NotFound";
import Login from "./pages/Login";
import { OperatorAuthProvider, ProtectedControl } from "./hooks/useOperatorAuth";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <OperatorAuthProvider>
        <Routes>
          {/* Página principal redireciona para controle */}
          <Route path="/" element={<Navigate to="/controle" replace />} />
          
          {/* Tela de apresentação para TVs - usa parâmetro de rota :id */}
          <Route path="/tv/:id" element={<TV />} />
          
          {/* Compatibilidade: rota antiga redireciona para nova */}
          <Route path="/tv" element={<Navigate to="/tv/tv1" replace />} />
          
          {/* Tela de controle para operador */}
          <Route path="/login" element={<Login />} />
          <Route element={<ProtectedControl />}><Route path="/controle" element={<Controle />} /></Route>
          
          {/* Página não encontrada */}
          <Route path="*" element={<NotFound />} />
        </Routes>
        </OperatorAuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
