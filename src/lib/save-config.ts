import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
export function useSaveConfig(quiet = false) {
 const qc = useQueryClient();
 return useMutation({mutationFn: async ({key,value}:{key:string;value:unknown})=>{const {error}=await supabase.from('app_config').upsert({key,value:value as Json,updated_at:new Date().toISOString()},{onConflict:'key'});if(error)throw error;},onSuccess:()=>{if(!quiet)toast.success('Saved');void qc.invalidateQueries({queryKey:['app-config']});},onError:e=>toast.error(e instanceof Error?e.message:'Could not save')});
}
