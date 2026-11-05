export async function shareCard(o:{title:string;big:string;lines:string[]}){
 const c=document.createElement('canvas');c.width=1080;c.height=1350;const g=c.getContext('2d');if(!g)return;
 const css=getComputedStyle(document.documentElement);const brand=css.getPropertyValue('--color-brand').trim()||css.getPropertyValue('--brand').trim();const ink=css.getPropertyValue('--color-ink').trim()||css.getPropertyValue('--ink').trim();const foreground=css.getPropertyValue('--color-cream').trim()||css.getPropertyValue('--cream').trim();
 const grad=g.createLinearGradient(0,0,1080,1350);grad.addColorStop(0,ink);grad.addColorStop(1,brand);g.fillStyle=grad;g.fillRect(0,0,1080,1350);g.fillStyle=foreground;g.textAlign='center';g.font='700 54px system-ui, sans-serif';g.fillText(o.title,540,260,960);g.font='800 180px system-ui, sans-serif';g.fillText(o.big,540,640,960);g.font='600 56px system-ui, sans-serif';o.lines.forEach((l,i)=>g.fillText(l,540,800+i*90,960));g.globalAlpha=.7;g.font='600 40px system-ui, sans-serif';g.fillText('Study Spark',540,1230);
 const blob:Blob|null=await new Promise(r=>c.toBlob(r,'image/png'));if(!blob)return;const file=new File([blob],'study-spark-week.png',{type:'image/png'});
 if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file],title:o.title});return;}catch(e){if(e instanceof DOMException&&e.name==='AbortError')return;}}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
