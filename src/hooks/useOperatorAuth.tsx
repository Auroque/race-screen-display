import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Navigate, Outlet } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
const AuthContext = createContext({ loading: true, authorized: false, signOut: async () => {} });
export function OperatorAuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const queryClient = useQueryClient();
  useEffect(() => {
    let active = true, generation = 0;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const validate = async () => {
      const current = ++generation;
      try {
        const { data: { user } } = await supabase.auth.getUser();
        const allowed = user ? (await supabase.rpc('has_role', { _user_id: user.id, _role: 'operator' })).data === true : false;
        if (active && current === generation) setAuthorized(allowed);
      } catch {
        if (active && current === generation) setAuthorized(false);
      } finally {
        if (active && current === generation) setLoading(false);
      }
    };
    // Listener antes da primeira consulta; não faz chamadas de autenticação dentro do callback.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') { generation++; setAuthorized(false); setLoading(false); queryClient.clear(); }
      else if (event !== 'TOKEN_REFRESHED') {
        // Uma nova tarefa libera o lock de autenticação antes de consultar a sessão.
        const timer = setTimeout(() => { timers.delete(timer); if (active) void validate(); }, 0);
        timers.add(timer);
      }
    });
    void validate();
    return () => { active = false; timers.forEach(clearTimeout); subscription.unsubscribe(); };
  }, [queryClient]);
  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) toast.error('Não foi possível sair. Tente novamente.');
  };
  return <AuthContext.Provider value={{ loading, authorized, signOut }}>{children}</AuthContext.Provider>;
}
export const useOperatorAuth = () => useContext(AuthContext);
export function ProtectedControl() {
  const { loading, authorized } = useOperatorAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center" role="status">Verificando acesso...</div>;
  return authorized ? <Outlet /> : <Navigate to="/login" replace />;
}
