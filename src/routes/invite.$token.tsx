import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useUser } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Brand } from "@/components/Brand";
import { Button } from "@/components/ui/button";
import { CircleMembership } from "@/components/CircleMembership";

export const Route = createFileRoute("/invite/$token")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Circle invitation — Study Spark" },
    { name: "description", content: "Join your friends in a private Study Spark circle." },
    { property: "og:title", content: "Circle invitation — Study Spark" },
    { property: "og:description", content: "Study together with a private circle invitation." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: InvitePage,
});

function InvitePage() {
  const { token } = Route.useParams();
  const { user } = useUser();
  const valid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token);
  const invite = useQuery({ queryKey: ["invite-preview", token, user?.id], enabled: Boolean(user) && valid,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("preview_circle_invite", { _token: token });
      if (error) throw error;
      return data?.[0] ?? null;
    },
  });
  return <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-6 px-6 py-12">
    <Brand /><h1 className="font-display text-3xl">Join a Study Spark circle</h1>
    {!valid ? <p role="alert">This invitation is invalid.</p> : !user ? <>
      <p className="text-muted-foreground">Sign in to view and accept your circle invitation.</p>
      <Button asChild><Link to="/auth" onClick={() => sessionStorage.setItem("spark-invite-return", token)}>Sign in to join</Link></Button>
    </> : invite.isLoading ? <p>Loading invitation…</p> : invite.isError || !invite.data ? <p role="alert">This invitation is unavailable or has been replaced.</p> : <>
      <h2 className="font-display text-2xl">{invite.data.name}</h2>
      <p className="break-words text-muted-foreground">{invite.data.description}</p>
      <CircleMembership circleId={invite.data.id} name={invite.data.name} userId={user.id} joined={false} inviteToken={token} />
    </>}
    <Link to="/circles" className="text-sm font-bold text-primary">Back to circles</Link>
  </main>;
}