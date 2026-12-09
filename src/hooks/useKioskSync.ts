/** Estado compartilhado na Lovable Cloud; TVs nunca podem gravar comandos. */
import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { kioskConfig, createDefaultTVState, type TVState, type KioskMode, type Sponsor } from '@/config/kioskConfig';
import { normalizeTVState, actionPatch, type BulkAction } from '@/lib/kioskState';
import type { Json } from '@/integrations/supabase/types';
import { toast } from 'sonner';
export const useKioskSync = ({ isController, tvId }: { isController: boolean; tvId?: string }) => {
  const client = useQueryClient();
  const scope = isController ? 'all' : tvId;
  const queryKey = ['tv-states', scope];
  const valid = isController || kioskConfig.tvs.some(tv => tv.id === tvId);
  const { data: allTvsState = {}, isLoading, error, refetch } = useQuery({
    queryKey, enabled: valid,
    queryFn: async () => {
      let query = supabase.from('tv_states').select('tv_id,state');
      if (!isController) query = query.eq('tv_id', tvId!);
      const { data, error } = await query;
      if (error) throw error;
      return Object.fromEntries(data.map(row => [row.tv_id, normalizeTVState(row.tv_id, row.state)])) as Record<string, TVState>;
    },
    staleTime: 10000,
  });
  const [connectedTvs, setConnectedTvs] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (!valid) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => { clearTimeout(timer); timer = setTimeout(() => { if (active) void client.invalidateQueries({ queryKey: ['tv-states', scope] }); }, 100); };
    // Cada tabela contém só configurações públicas. Comandos são validados pelo banco, não por BroadcastChannel.
    const changes = supabase.channel(`tv-state-${scope}-${crypto.randomUUID()}`).on('postgres_changes', {
      event: 'UPDATE', schema: 'public', table: 'tv_states', ...(!isController ? { filter: `tv_id=eq.${tvId}` } : {}),
    }, refresh).subscribe(status => { if (status === 'SUBSCRIBED') refresh(); });
    const presence = supabase.channel('kiosk-tv-presence', { config: { presence: { key: isController ? `controller-${crypto.randomUUID()}` : `${tvId}-${crypto.randomUUID()}` } } });
    presence.on('presence', { event: 'sync' }, () => {
      if (!active) return;
      const ids = Object.values(presence.presenceState<{ tvId?: string }>()).flat().map(x=>x.tvId).filter(id=>kioskConfig.tvs.some(tv=>tv.id===id));
      setConnectedTvs(new Set(ids));
    }).subscribe(async status => { if (status === 'SUBSCRIBED' && !isController && active) await presence.track({ tvId }); });
    return () => { active=false; clearTimeout(timer); void supabase.removeChannel(changes); void supabase.removeChannel(presence); };
  }, [client, scope, valid, isController, tvId]);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const mutation = useMutation({ mutationFn: async ({ ids, action }: { ids: string[]; action: BulkAction }) => {
    if (!isController) throw new Error('Somente o operador pode controlar as TVs.');
    const patch = actionPatch(action);
    const { data, error } = await supabase.rpc('patch_tv_states', { _ids: ids, _patch: patch as Json });
    if (error) throw new Error('Não foi possível salvar. Verifique seu acesso e sua conexão.');
    return data;
  }, onSuccess: () => client.invalidateQueries({ queryKey: ['tv-states'] }), onError: (e) => toast.error(e.message) });
  const execute = (ids: string[], action: BulkAction) => {
    // Mantém a ordem de cliques rápidos, sem sobrescrever configurações de outro campo.
    queue.current = queue.current.catch(()=>{}).then(()=>mutation.mutateAsync({ ids, action })).catch(()=>{});
  };
  // Mantém o estado inicial estável durante o carregamento para não reiniciar efeitos da TV.
  const fallbackState = useMemo(() => ({ ...createDefaultTVState(tvId || 'tv1'), sponsors: [] }), [tvId]);
  return {
    state: allTvsState[tvId!] || fallbackState,
    allTvsState, connectedTvs, isLoading, error, refetch,
    setMode: (id: string, mode: KioskMode) => execute([id], { type: 'SET_MODE', mode }),
    setSlide: (id: string, index: number) => execute([id], { type: 'SET_SLIDE', index }),
    setAutoMode: (id: string, enabled: boolean) => execute([id], { type: 'SET_AUTO_MODE', enabled }),
    setSlideTime: (id: string, seconds: number) => execute([id], { type: 'SET_SLIDE_TIME', seconds }),
    setIframeUrl: (id: string, url: string, urlType: 'race' | 'race2') => execute([id], { type: 'SET_IFRAME_URL', url, urlType }),
    updateSponsors: (id: string, sponsors: Sponsor[]) => execute([id], { type: 'UPDATE_SPONSORS', sponsors }),
    applyToAll: (action: BulkAction) => execute(kioskConfig.tvs.map(tv=>tv.id), action),
  };
};
