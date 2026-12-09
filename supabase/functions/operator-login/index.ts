import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@4';
import { resolveOperatorAccount } from './resolve-account.ts';
const bodySchema = z.object({ username: z.string().trim().toLowerCase().max(64), password: z.string().min(1).max(256) });
const respond = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
// Somente a senha protegida pode provisionar o operador; nunca aceita cadastro público.
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return respond({ error: 'Método inválido.' }, 405);
  try {
    const parsed = bodySchema.safeParse(await req.json());
    if (!parsed.success) return respond({ error: 'Informe usuário e senha.' }, 400);
    const { username, password } = parsed.data;
    const expected = Deno.env.get('KIOSK_OPERATOR_PASSWORD');
    if (!expected) return respond({ error: 'A senha do operador ainda não foi configurada.' }, 503);
    const hash = async (value: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
    const a = await hash(password), b = await hash(expected);
    let difference = 0;
    for (let i=0; i<a.length; i++) difference |= a[i] ^ b[i];
    if (username !== 'gvr' || difference !== 0) return respond({ error: 'Usuário ou senha incorretos.' }, 401);
    const url = Deno.env.get('SUPABASE_URL')!;
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } });
    const email = 'gvr@kiosk.local';
    const userId = await resolveOperatorAccount({
      findProfile: async () => {
        const { data, error } = await admin.from('profiles').select('id').eq('username', 'gvr').maybeSingle();
        if (error) throw error;
        return data?.id;
      },
      findAccount: async () => {
        for (let page = 1; ; page++) {
          const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 100 });
          if (error) throw error;
          const existing = data.users.find(user => user.email?.toLowerCase() === email);
          if (existing) return existing.id;
          if (data.users.length < 100) return undefined;
        }
      },
      createAccount: async () => {
        const { data, error } = await admin.auth.admin.createUser({ email, password: expected, email_confirm: true, app_metadata: { kiosk_operator: true } });
        if (error) throw error;
        return data.user.id;
      },
      saveProfile: async id => {
        const { error } = await admin.from('profiles').upsert({ id, username: 'gvr' }, { onConflict: 'id' });
        if (error) throw error;
      },
    });
    const { error: roleError } = await admin.from('user_roles').upsert({ user_id: userId, role: 'operator' }, { onConflict: 'user_id,role' });
    if (roleError) throw roleError;
    const client = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } });
    let { data, error } = await client.auth.signInWithPassword({ email, password });
    // Após validar o segredo, sincroniza a conta existente quando a senha foi trocada.
    if (error?.code === 'invalid_credentials') {
      const { error: updateError } = await admin.auth.admin.updateUserById(userId, { password: expected });
      if (updateError) return respond({ error: 'Não foi possível atualizar a senha do operador.' }, 500);
      ({ data, error } = await client.auth.signInWithPassword({ email, password }));
    }
    if (error || !data.session) return respond({ error: 'Não foi possível entrar. Verifique a senha configurada.' }, 401);
    return respond({ access_token: data.session.access_token, refresh_token: data.session.refresh_token });
  } catch {
    return respond({ error: 'Não foi possível entrar agora. Tente novamente.' }, 500);
  }
});
