import { useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowDown, ArrowUp, Plus, Trash2, Shield, UserCheck, UserMinus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { Button } from '@/components/ui/button';
import { FLAGS, TEXT_KEYS, useConfig, type CustomCard, type FlagKey, type NavItem } from '@/lib/app-config';
import { DEFAULT_ECONOMY_CONFIG, writeCachedEconomyConfig } from '@/lib/spark-orbs';
import { DEFAULT_REFERRAL_CONFIG, mergeReferralConfig, writeCachedReferralConfig } from '@/lib/referrals';
const field='min-w-0 rounded-lg border border-border bg-background p-2 text-sm';
function Section({title,onSave,children}:{title:string;onSave:()=>void;children:ReactNode}){return <section className="space-y-3 border-b border-border pb-5"><h2 className="font-display text-lg">{title}</h2>{children}<Button size="sm" onClick={onSave}>Save {title.toLowerCase()}</Button></section>;}
export function ControlCenter(){const cfg=useConfig();if(!cfg.ready)return <p className="text-sm text-muted-foreground">Loading…</p>;return <ControlForm cfg={cfg}/>;}

function ModeratorSection({ qc }: { qc: any }) {
  const [newModId, setNewModId] = useState("");
  const modsQuery = useQuery({
    queryKey: ["app-config-mods"],
    queryFn: async () => {
      const { data } = await supabase
        .from("app_config")
        .select("value")
        .eq("key", "moderator_ids")
        .maybeSingle();
      return (Array.isArray(data?.value) ? data.value : []) as string[];
    },
  });

  const studentsQuery = useQuery({
    queryKey: ["all-students-quick"],
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("id, display_name").limit(100);
      return data ?? [];
    },
  });

  const currentMods = modsQuery.data ?? [];

  async function updateMods(next: string[]) {
    const { error } = await supabase.from("app_config").upsert(
      { key: "moderator_ids", value: next, updated_at: new Date().toISOString() },
      { onConflict: "key" }
    );
    if (error) toast.error("Could not update moderators");
    else {
      toast.success("Moderator team updated successfully");
      void qc.invalidateQueries({ queryKey: ["app-config-mods"] });
      void qc.invalidateQueries({ queryKey: ["is-staff"] });
    }
  }

  function addMod(id: string) {
    if (!id.trim()) return;
    if (currentMods.includes(id.trim())) {
      toast.info("User is already a moderator");
      return;
    }
    const next = [...currentMods, id.trim()];
    void updateMods(next);
    setNewModId("");
  }

  function removeMod(id: string) {
    const next = currentMods.filter((m) => m !== id);
    void updateMods(next);
  }

  const nameMap = new Map((studentsQuery.data ?? []).map((s) => [s.id, s.display_name]));

  return (
    <section className="space-y-3 border-b border-border pb-5">
      <div className="flex items-center gap-2">
        <Shield className="size-5 text-brand" />
        <h2 className="font-display text-lg font-bold">Moderators & Staff Team</h2>
      </div>
      <p className="text-xs text-muted-foreground">
        Moderators can pin posts, remove inappropriate comments, resolve flagged chats, and enforce community rules.
      </p>

      {/* Current active mods list */}
      <div className="space-y-2">
        {currentMods.length === 0 ? (
          <p className="text-xs text-muted-foreground italic bg-muted/40 p-3 rounded-xl">
            No moderators assigned yet. Assign trusted circle leaders or students below.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {currentMods.map((id) => (
              <div
                key={id}
                className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card p-2.5 text-xs font-bold"
              >
                <div className="flex items-center gap-2 truncate">
                  <UserCheck className="size-4 text-brand shrink-0" />
                  <span className="truncate">{nameMap.get(id) || id.slice(0, 12) + "..."}</span>
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  className="size-7 text-destructive hover:bg-destructive/10"
                  onClick={() => removeMod(id)}
                  title="Remove moderator"
                >
                  <UserMinus className="size-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add new moderator */}
      <div className="flex gap-2 pt-1">
        <select
          className={`${field} flex-1`}
          value={newModId}
          onChange={(e) => setNewModId(e.target.value)}
        >
          <option value="">Select a student to make Moderator...</option>
          {(studentsQuery.data ?? [])
            .filter((s) => !currentMods.includes(s.id))
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.display_name || "Student"} ({s.id.slice(0, 8)}...)
              </option>
            ))}
        </select>
        <Button size="sm" onClick={() => addMod(newModId)} disabled={!newModId}>
          <Plus className="size-4 mr-1" /> Add Mod
        </Button>
      </div>
    </section>
  );
}

function ControlForm({cfg}:{cfg:ReturnType<typeof useConfig>}){
 const qc=useQueryClient();const save=useMutation({mutationFn:async({key,value}:{key:string;value:unknown})=>{const nowIso=new Date().toISOString();const {error}=await supabase.from('app_config').upsert({key,value:value as Json,updated_at:nowIso},{onConflict:'key'});if(error)throw error;if(key==='flags'&&value&&typeof value==='object'){const f=value as Record<string,boolean>;const [{data:ecoRow},{data:refRow}]=await Promise.all([supabase.from('app_config').select('value').eq('key','spark_economy_config').maybeSingle(),supabase.from('app_config').select('value').eq('key','referral_config').maybeSingle()]);const base=(ecoRow?.value&&typeof ecoRow.value==='object'&&!Array.isArray(ecoRow.value))?ecoRow.value as Record<string,unknown>:DEFAULT_ECONOMY_CONFIG;const nextEco={...DEFAULT_ECONOMY_CONFIG,...base,study_hall_enabled:f['yptFocusRoom']!==false,avatar_enabled:f['studiconAvatar']!==false,enabled:f['sparkOrbs']!==false,ghost_rival_enabled:f['ghostRival']!==false};const nextRef={...mergeReferralConfig(refRow?.value??DEFAULT_REFERRAL_CONFIG),enabled:f['referrals']!==false};await Promise.all([supabase.from('app_config').upsert({key:'spark_economy_config',value:nextEco as unknown as Json,updated_at:nowIso},{onConflict:'key'}),supabase.from('app_config').upsert({key:'referral_config',value:nextRef as unknown as Json,updated_at:nowIso},{onConflict:'key'})]);writeCachedEconomyConfig(nextEco);writeCachedReferralConfig(nextRef);}},onSuccess:()=>{toast.success('Saved — live for everyone within a minute');void qc.invalidateQueries({queryKey:['app-config']});void qc.invalidateQueries({queryKey:['app-config-economy']});void qc.invalidateQueries({queryKey:['app-config-referrals']});},onError:e=>toast.error(e.message)});
 const [flags,setFlags]=useState(cfg.flags),[nav,setNav]=useState<NavItem[]>(cfg.nav),[text,setText]=useState(cfg.text),[timer,setTimer]=useState(cfg.timer),[aiLimit,setAiLimit]=useState(cfg.aiDailyLimit),[banner,setBanner]=useState(cfg.banner),[maint,setMaint]=useState(cfg.maintenance),[cards,setCards]=useState<CustomCard[]>(cfg.cards);
 const put=(key:string,value:unknown)=>save.mutate({key,value});
 const move=(i:number,d:number)=>setNav(n=>{const a=n[i],b=n[i+d];if(!a||!b)return n;const c=[...n];c[i]=b;c[i+d]=a;return c;});
 const patchCard=(id:string,p:Partial<CustomCard>)=>setCards(l=>l.map(c=>c.id===id?{...c,...p}:c));
 return <div className="space-y-5">
 <Section title="Feature switches" onSave={()=>put('flags',flags)}>{(Object.keys(FLAGS) as FlagKey[]).map(k=><label key={k} className="flex items-center justify-between gap-3 text-sm font-bold">{FLAGS[k]}<input type="checkbox" checked={flags[k]} onChange={e=>setFlags(f=>({...f,[k]:e.target.checked}))}/></label>)}</Section>
 <Section title="Navigation" onSave={()=>put('nav',nav)}>{nav.map((n,i)=><div key={n.to} className="flex items-center gap-2"><input className={`${field} flex-1`} value={n.label} maxLength={14} aria-label={`Label for ${n.to}`} onChange={e=>setNav(l=>l.map((x,j)=>j===i?{...x,label:e.target.value}:x))}/><label className="flex items-center gap-1 text-xs font-bold"><input type="checkbox" checked={!n.hidden} disabled={n.to==='/focus'||n.to==='/you'} onChange={e=>setNav(l=>l.map((x,j)=>j===i?{...x,hidden:!e.target.checked}:x))}/>show</label><Button size="icon" variant="ghost" aria-label={`Move ${n.label} up`} disabled={i===0} onClick={()=>move(i,-1)}><ArrowUp className="size-4"/></Button><Button size="icon" variant="ghost" aria-label={`Move ${n.label} down`} disabled={i===nav.length-1} onClick={()=>move(i,1)}><ArrowDown className="size-4"/></Button></div>)}</Section>
 <Section title="Texts" onSave={()=>put('text',text)}>{TEXT_KEYS.map(t=><label key={t.key} className="block text-xs font-bold">{t.label}<input className={`${field} mt-1 w-full`} placeholder={t.fallback} maxLength={120} value={text[t.key]??''} onChange={e=>setText(x=>({...x,[t.key]:e.target.value}))}/></label>)}</Section>
 <Section title="Cards & buttons" onSave={()=>put('cards',cards.filter(c=>c.title.trim()).slice(0,10))}>{cards.map(c=><div key={c.id} className="space-y-2 border-b border-border pb-3"><input aria-label="Card title" className={`${field} w-full`} placeholder="Title" maxLength={60} value={c.title} onChange={e=>patchCard(c.id,{title:e.target.value})}/><textarea aria-label="Card text" className={`${field} w-full`} placeholder="Text (optional)" maxLength={300} value={c.body} onChange={e=>patchCard(c.id,{body:e.target.value})}/><div className="grid grid-cols-2 gap-2"><input aria-label="Button label" className={field} placeholder="Button label" maxLength={24} value={c.buttonLabel} onChange={e=>patchCard(c.id,{buttonLabel:e.target.value})}/><input aria-label="Button URL" className={field} placeholder="https://…" value={c.url} onChange={e=>patchCard(c.id,{url:e.target.value})}/></div><div className="flex items-center justify-between gap-2"><select aria-label="Card placement" className={field} value={c.place} onChange={e=>patchCard(c.id,{place:e.target.value==='hub'?'hub':'focus'})}><option value="focus">Focus page</option><option value="hub">Exam Hub</option></select><label className="flex items-center gap-1 text-xs font-bold"><input type="checkbox" checked={c.on} onChange={e=>patchCard(c.id,{on:e.target.checked})}/>visible</label><Button size="icon" variant="ghost" aria-label="Delete card" onClick={()=>setCards(l=>l.filter(x=>x.id!==c.id))}><Trash2 className="size-4"/></Button></div></div>)}{cards.length<10&&<Button size="sm" variant="secondary" onClick={()=>setCards(l=>[...l,{id:crypto.randomUUID(),title:'',body:'',place:'focus',buttonLabel:'',url:'',on:true}])}><Plus className="size-4"/>Add card</Button>}</Section>
 <Section title="Defaults" onSave={()=>{put('timer',timer);put('ai_limit',aiLimit);}}><div className="grid grid-cols-3 gap-2">{([['focus','Focus min',180],['brk','Break min',60],['rounds','Rounds',12]] as const).map(([k,l,max])=><label key={k} className="text-xs font-bold">{l}<input type="number" min={1} max={max} className={`${field} mt-1 w-full`} value={timer[k]} onChange={e=>setTimer(t=>({...t,[k]:Number(e.target.value)}))}/></label>)}</div><label className="block text-xs font-bold">AI questions per student per day<input type="number" min={1} max={500} className={`${field} mt-1 w-full`} value={aiLimit} onChange={e=>setAiLimit(Number(e.target.value))}/></label></Section>
 <ModeratorSection qc={qc} />
 <Section title="Announcement banner" onSave={()=>put('banner',banner)}><label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={banner.on} onChange={e=>setBanner(b=>({...b,on:e.target.checked}))}/>Show banner</label><input aria-label="Announcement message" className={`${field} w-full`} placeholder="Message (max 200 chars)" maxLength={200} value={banner.text} onChange={e=>setBanner(b=>({...b,text:e.target.value}))}/><select aria-label="Announcement tone" className={field} value={banner.tone} onChange={e=>setBanner(b=>({...b,tone:e.target.value==='warn'?'warn':'info'}))}><option value="info">Info</option><option value="warn">Warning</option></select></Section>
 <Section title="Maintenance mode" onSave={()=>put('maintenance',maint)}><label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={maint.on} onChange={e=>setMaint(m=>({...m,on:e.target.checked}))}/>Maintenance on</label><input aria-label="Maintenance message" className={`${field} w-full`} maxLength={200} value={maint.message} onChange={e=>setMaint(m=>({...m,message:e.target.value}))}/></Section>
 </div>;
}
