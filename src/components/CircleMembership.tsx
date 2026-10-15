import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";

export function CircleMembership({ circleId, name, userId, joined, inviteToken }: { circleId: string; name: string; userId: string; joined: boolean; inviteToken?: string }) {
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const action = useMutation({
    mutationFn: async () => {
      const result = joined
        ? await supabase.from("group_members").delete().eq("group_id", circleId).eq("user_id", userId)
        : inviteToken ? await supabase.rpc("join_circle_invite", { _token: inviteToken })
          : await supabase.from("group_members").insert({ group_id: circleId, user_id: userId });
      if (result.error) throw result.error;
    },
    onSuccess: () => {
      setOpen(false);
      for (const key of ["circles", "my-circles", "circle", "circle-settings", "community-member-ids"]) void qc.invalidateQueries({ queryKey: [key] });
      toast.success(joined ? "You left the circle" : "You joined the circle");
      void navigate(joined ? { to: "/circles" } : { to: "/circles/$circleId", params: { circleId } });
    },
    onError: (error) => toast.error(error.message),
  });
  return <>
    <Button variant={joined ? "outline" : "default"} size="sm" onClick={() => setOpen(true)}>{joined ? "Leave circle" : "Join circle"}</Button>
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogContent>
        <AlertDialogHeader><AlertDialogTitle>{joined ? "Leave" : "Join"} {name}?</AlertDialogTitle><AlertDialogDescription>{joined ? "You will lose access to this circle's chat. Private circles need an invitation to rejoin." : "You will appear in the member list and can take part in the circle's chat."}</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter><AlertDialogCancel disabled={action.isPending}>Cancel</AlertDialogCancel><Button variant={joined ? "destructive" : "default"} disabled={action.isPending} onClick={() => action.mutate()}>{action.isPending ? "Please wait…" : joined ? "Leave circle" : "Confirm join"}</Button></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>;
}