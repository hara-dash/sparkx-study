import { useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { formatDuration } from '@/lib/auth';
import { sparksFromSeconds } from '@/lib/stats';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
export type SummaryData={id:string;seconds:number;subject:string;distractions:number};
export function SessionSummary({data,onClose}:{data:SummaryData|null;onClose:()=>void}){
 const [rating,setRating]=useState(0),[note,setNote]=useState(''),[busy,setBusy]=useState(false);
 function close(){if(busy)return;setRating(0);setNote('');onClose();}
 async function save(){if(!data||busy)return;setBusy(true);try{const {error}=await supabase.from('session_notes').insert({session_id:data.id,rating:rating||null,note:note.trim().slice(0,300)||null,distractions:Math.min(999,Math.max(0,data.distractions))});if(error&&error.code!=='23505'){toast.error('Could not save note');return;}setRating(0);setNote('');onClose();}catch{toast.error('Could not save note');}finally{setBusy(false);}}
 return <Dialog open={!!data} onOpenChange={o=>{if(!o)close();}}><DialogContent className="rounded-3xl"><DialogHeader><DialogTitle className="font-display">Nice session! ✨</DialogTitle><DialogDescription>{data?`${formatDuration(data.seconds)} of ${data.subject||'study'} · +${sparksFromSeconds(data.seconds)} sparks`:''}</DialogDescription></DialogHeader><p className="text-sm font-bold">How focused were you?</p><div className="flex gap-2" role="radiogroup" aria-label="Focus rating">{['😫','😕','😐','🙂','🔥'].map((e,i)=><Button key={e} variant="ghost" role="radio" aria-checked={rating===i+1} aria-label={`${i+1} of 5`} onClick={()=>setRating(i+1)} className={`size-11 rounded-2xl text-xl ${rating===i+1?'bg-brand':'bg-cream'}`}>{e}</Button>)}</div>{!!data?.distractions&&<p className="text-xs text-muted-foreground">You left the app {data.distractions} time{data.distractions>1?'s':''} during this session.</p>}<Textarea value={note} maxLength={300} onChange={e=>setNote(e.target.value)} placeholder="What did you cover? (optional)"/><div className="flex gap-2"><Button onClick={()=>void save()} disabled={busy} className="flex-1">Save</Button><Button variant="secondary" disabled={busy} onClick={close}>Skip</Button></div></DialogContent></Dialog>;
}
