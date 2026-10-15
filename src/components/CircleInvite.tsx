import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import QRCode from "qrcode";
import { Copy, Link2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export function CircleInvite({ circleId }: { circleId: string }) {
  const [busy, setBusy] = useState(false);
  const invite = useQuery({ queryKey: ["circle-invite", circleId], queryFn: async () => {
    const { data, error } = await supabase.from("circle_invites").select("token").eq("group_id", circleId).maybeSingle();
    if (error) throw error;
    if (!data) return null;
    const url = `${window.location.origin}/invite/${data.token}`;
    return { url, qr: await QRCode.toDataURL(url, { width: 240, margin: 2 }) };
  } });
  async function generate() {
    setBusy(true);
    const { error } = await supabase.from("circle_invites").upsert({ group_id: circleId, token: crypto.randomUUID() });
    if (error) toast.error(error.message);
    else { await invite.refetch(); toast.success("Invitation ready"); }
    setBusy(false);
  }
  return <section className="space-y-3 border-t border-border py-4">
    <h2 className="font-display text-lg">Invite members</h2>
    {invite.data && <div className="flex flex-col items-start gap-3 sm:flex-row">
      <img src={invite.data.qr} alt="Circle invitation QR code" className="size-36 rounded-lg" />
      <div className="min-w-0 space-y-3"><p className="break-all text-xs text-muted-foreground">{invite.data.url}</p>
        <Button variant="outline" size="sm" onClick={async () => { try { await navigator.clipboard.writeText(invite.data?.url ?? ""); toast.success("Invitation copied"); } catch { toast.error("Copy the invitation link above"); } }}><Copy /> Copy link</Button>
      </div>
    </div>}
    {invite.isError && <p role="alert" className="text-sm text-destructive">Could not load the invitation.</p>}
    <Button variant="secondary" size="sm" disabled={busy || invite.isLoading} onClick={generate}>{invite.data ? <RefreshCw /> : <Link2 />}{invite.data ? "Replace invitation" : "Create invitation"}</Button>
    {invite.data && <p className="text-xs text-muted-foreground">Replacing the invitation disables the previous link and QR code.</p>}
  </section>;
}