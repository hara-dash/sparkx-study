import { useState } from 'react';
import { useMutation,useQuery,useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { Download,Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { deleteMyAccount } from '@/lib/account.functions';
import { useLang } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { AlertDialog,AlertDialogContent,AlertDialogHeader,AlertDialogTitle,AlertDialogDescription,AlertDialogFooter,AlertDialogCancel } from '@/components/ui/alert-dialog';

export function PrivacySettings({userId}:{userId:string}) {
  const {lang,setLang,t}=useLang(); const qc=useQueryClient();const navigate=useNavigate();const deleteAccount=useServerFn(deleteMyAccount);
  const [open,setOpen]=useState(false);const [confirmation,setConfirmation]=useState('');
  const q=useQuery({queryKey:['privacy',userId],queryFn:async()=>{const {data,error}=await supabase.from('profiles').select('is_private,hide_from_focus_room').eq('id',userId).single();if(error)throw error;return data;}});
  const save=useMutation({mutationFn:async(patch:{is_private?:boolean;hide_from_focus_room?:boolean})=>{const {error}=await supabase.from('profiles').update(patch).eq('id',userId);if(error)throw error;},onSuccess:()=>{void qc.invalidateQueries();toast.success('Privacy updated');},onError:()=>toast.error('Could not save privacy settings')});
  const download=useMutation({mutationFn:async()=>{const {data,error}=await supabase.rpc('export_my_data');if(error)throw error;const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=`study-spark-data-${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},onError:()=>toast.error('Could not export your data')});
  const remove=useMutation({mutationFn:async()=>{await deleteAccount({data:{confirmation:'DELETE'}});await qc.cancelQueries();qc.clear();for(const key of Object.keys(localStorage))if(key.includes(userId))localStorage.removeItem(key);await supabase.auth.signOut();await navigate({to:'/auth',replace:true});},onError:(e)=>toast.error(e.message)});
  return <div className="mt-4 space-y-4 border-t border-border pt-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-display text-base">{t('language')}</h3><div className="flex gap-1" role="group" aria-label="Language"><Button size="sm" variant={lang==='en'?'default':'outline'} onClick={()=>setLang('en')}>English</Button><Button size="sm" variant={lang==='hi'?'default':'outline'} onClick={()=>setLang('hi')}>हिन्दी</Button></div></div>
    <h3 className="font-display text-base">{t('privacy')}</h3>
    <div className="flex items-center justify-between gap-4"><div><label htmlFor="private-profile" className="text-sm font-bold">{t('privateProfile')}</label><p className="text-xs text-muted-foreground">Only circle members see your identity and study times.</p></div><Switch id="private-profile" checked={q.data?.is_private??false} disabled={!q.data||save.isPending} onCheckedChange={value=>save.mutate({is_private:value})}/></div>
    <div className="flex items-center justify-between gap-4"><label htmlFor="hide-focus" className="text-sm font-bold">{t('hideFocus')}</label><Switch id="hide-focus" checked={q.data?.hide_from_focus_room??false} disabled={!q.data||save.isPending} onCheckedChange={value=>save.mutate({hide_from_focus_room:value})}/></div>
    {q.isError&&<p role="alert" className="text-sm text-destructive">Could not load privacy settings.</p>}
    <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={download.isPending} onClick={()=>download.mutate()}><Download/>{t('download')}</Button><Button variant="destructive" onClick={()=>setOpen(true)}><Trash2/>{t('deleteAccount')}</Button></div>
    <AlertDialog open={open} onOpenChange={setOpen}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{t('deleteAccount')}?</AlertDialogTitle><AlertDialogDescription>Your account, photos, sessions and private data will be permanently removed. Community posts and comments remain under [Deleted user]. Type DELETE to confirm.</AlertDialogDescription></AlertDialogHeader><Input aria-label="Type DELETE to confirm" value={confirmation} onChange={e=>setConfirmation(e.target.value)} autoComplete="off"/><AlertDialogFooter><AlertDialogCancel disabled={remove.isPending}>{t('cancel')}</AlertDialogCancel><Button variant="destructive" disabled={confirmation!=='DELETE'||remove.isPending} onClick={()=>remove.mutate()}>{remove.isPending?'Deleting…':t('deleteAccount')}</Button></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </div>;
}