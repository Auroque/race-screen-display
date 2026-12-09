import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { Flag, LockKeyhole, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useOperatorAuth } from '@/hooks/useOperatorAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
export default function Login() {
  const { loading, authorized } = useOperatorAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setPending(true); setError('');
    try {
      const { data, error: loginError } = await supabase.functions.invoke('operator-login', { body: { username, password }, timeout: 15000 });
      if (loginError) {
        let message = 'Não foi possível entrar. Verifique sua conexão.';
        if ('context' in loginError) {
          try { message = (await loginError.context.json()).error || message; } catch { /* resposta indisponível */ }
        }
        throw new Error(message);
      }
      if (!data?.access_token || !data?.refresh_token) throw new Error('Não foi possível entrar.');
      const { error: sessionError } = await supabase.auth.setSession(data);
      if (sessionError) throw new Error('Não foi possível validar o acesso.');
      setPassword('');
    } catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível entrar.'); }
    finally { setPending(false); }
  };
  if (authorized) return <Navigate to="/controle" replace />;
  return <main className="min-h-screen flex items-center justify-center px-5 py-12 bg-background">
    <div className="w-full max-w-md">
      <div className="flex items-center gap-3 mb-10"><div className="bg-primary p-3 rounded-xl"><Flag className="w-7 h-7 text-primary-foreground" /></div><div><p className="font-bold text-2xl tracking-tight">Rovaris Lap</p><p className="text-muted-foreground text-sm">Controle de TVs · Evento ao vivo</p></div></div>
      <section className="bg-card border border-border rounded-2xl p-8 shadow-xl">
        <LockKeyhole className="w-6 h-6 text-primary mb-5" /><h1 className="text-2xl font-bold mb-2">Acesso do operador</h1><p className="text-sm text-muted-foreground mb-7">Entre para controlar as quatro TVs.</p>
        <form onSubmit={submit} className="space-y-5">
          <div className="space-y-2"><Label htmlFor="username">Usuário</Label><Input id="username" autoComplete="username" required value={username} onChange={e=>setUsername(e.target.value)} disabled={pending} /></div>
          <div className="space-y-2"><Label htmlFor="password">Senha</Label><Input id="password" type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} disabled={pending} /></div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={loading || pending}>{pending ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Entrando...</> : 'Entrar'}</Button>
        </form>
      </section><p className="mt-6 text-center text-xs text-muted-foreground">As TVs continuam exibindo conteúdo sem precisar entrar.</p>
    </div>
  </main>;
}
