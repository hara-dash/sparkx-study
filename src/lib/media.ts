import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useUser } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";

const MAX_BYTES = 5 * 1024 * 1024;
export const IMAGE_ACCEPT = "image/png,image/jpeg,image/webp,image/gif";

/** Upload a picture or GIF (no video) to the private media bucket; returns its storage path. */
export async function uploadImage(file: File, userId: string, folder: string) {
  if (!file.type.startsWith("image/")) throw new Error("Only pictures and GIFs are allowed");
  if (file.size > MAX_BYTES) throw new Error("Image must be under 5 MB");
  const ext = (file.name.split(".").pop() || "img").toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `${userId}/${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from("media")
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return path;
}

const memMediaCache = new Map<string, string>();

function readCachedMediaUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (/^(https?:|data:)/.test(path)) return path;
  if (memMediaCache.has(path)) return memMediaCache.get(path)!;
  try {
    const raw = localStorage.getItem(`media_url_${path}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.url === "string" && parsed.exp > Date.now()) {
        memMediaCache.set(path, parsed.url);
        return parsed.url;
      }
    }
  } catch {}
  return null;
}

function writeCachedMediaUrl(path: string, url: string) {
  memMediaCache.set(path, url);
  try {
    localStorage.setItem(
      `media_url_${path}`,
      JSON.stringify({ url, exp: Date.now() + 50 * 60_000 })
    );
  } catch {}
}

/** Signed URL for a stored media path (cached ~50 min). */
export function useMediaUrl(path: string | null | undefined) {
  return useQuery({
    queryKey: ["media-url", path],
    enabled: !!path && !/^(https?:|data:)/.test(path),
    staleTime: 50 * 60_000,
    initialData: () => (path ? (readCachedMediaUrl(path) ?? undefined) : undefined),
    queryFn: async () => {
      if (!path) return null;
      const cached = readCachedMediaUrl(path);
      if (cached) return cached;
      const { data, error } = await supabase.storage.from("media").createSignedUrl(path, 3600);
      if (error) throw error;
      if (data?.signedUrl) {
        writeCachedMediaUrl(path, data.signedUrl);
      }
      return data.signedUrl;
    },
  });
}

export async function uploadAvatar(file: File, userId: string) {
  if (!file.type.startsWith("image/") || file.size > MAX_BYTES) throw new Error("Choose an image under 5 MB");
  const url=URL.createObjectURL(file);
  try {
    const image=new Image();
    await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=reject;image.src=url;});
    const canvas=document.createElement("canvas");canvas.width=256;canvas.height=256;
    const ctx=canvas.getContext("2d");if(!ctx) throw new Error("Image editor unavailable");
    const size=Math.min(image.width,image.height);
    ctx.drawImage(image,(image.width-size)/2,(image.height-size)/2,size,size,0,0,256,256);
    const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("Could not resize photo")),"image/jpeg",0.82));
    return await uploadImage(new File([blob],"avatar.jpg",{type:"image/jpeg"}),userId,"avatars");
  } finally {URL.revokeObjectURL(url);}
}
export function AvatarMigration() {
  const {user}=useUser();const qc=useQueryClient();
  useEffect(()=>{
    if(!user) return;
    const id=user.id;
    void (async()=>{
      const {data}=await supabase.from("profiles").select("avatar_url").eq("id",id).maybeSingle();
      if(!data?.avatar_url?.startsWith("data:image/")) return;
      const blob=await (await fetch(data.avatar_url)).blob();
      const path=await uploadAvatar(new File([blob],"avatar.jpg",{type:blob.type}),id);
      const {error}=await supabase.from("profiles").update({avatar_url:path}).eq("id",id).eq("avatar_url",data.avatar_url);
      if(error) throw error;
      void qc.invalidateQueries({queryKey:["profile"]});void qc.invalidateQueries({queryKey:["public-profiles"]});
    })().catch(()=>{/* Original photo stays intact if migration cannot finish. */});
  },[user?.id,qc]);
  return null;
}
