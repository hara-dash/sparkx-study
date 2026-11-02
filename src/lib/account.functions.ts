import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

export const deleteMyAccount = createServerFn({method:'POST'})
  .middleware([requireSupabaseAuth])
  .inputValidator((input:unknown)=>z.object({confirmation:z.literal('DELETE')}).parse(input))
  .handler(async ({context})=>{
    const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
    const prefix=context.userId;
    async function removeFolder(path:string):Promise<void> {
      const {data,error}=await supabaseAdmin.storage.from('media').list(path,{limit:1000});
      if(error) throw new Error('Could not remove your photos. Please try again.');
      const files:string[]=[];
      for(const entry of data ?? []) { const name=`${path}/${entry.name}`;if(entry.id) files.push(name);else await removeFolder(name); }
      if(files.length) {const {error:e}=await supabaseAdmin.storage.from('media').remove(files);if(e) throw new Error('Could not remove your photos. Please try again.');}
    }
    await removeFolder(prefix);
    const {error:cleanup}=await supabaseAdmin.rpc('prepare_account_deletion',{_user:context.userId});
    if(cleanup) throw new Error('Could not remove your account data. Please try again.');
    const {error}=await supabaseAdmin.auth.admin.deleteUser(context.userId);
    if(error) throw new Error('Could not finish deleting your account. Please try again.');
    return {ok:true};
  });