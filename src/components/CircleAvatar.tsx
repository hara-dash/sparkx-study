import { Bubble } from "@/components/AppShell";
import { useMediaUrl } from "@/lib/media";

export function CircleAvatar({
  name,
  color,
  path,
  size = "md",
}: {
  name: string;
  color?: string | undefined;
  path?: string | null | undefined;
  size?: "sm" | "md" | "lg";
}) {
  const url = useMediaUrl(path);
  return (
    <Bubble
      label={(name || "··").slice(0, 2).toUpperCase()}
      color={color}
      src={url.data ?? null}
      size={size}
    />
  );
}
