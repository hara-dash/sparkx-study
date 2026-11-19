import { Bubble } from "@/components/AppShell";
import { useMediaUrl } from "@/lib/media";
import { isAnonymousName } from "@/lib/privacy-identities";

export function CircleAvatar({
  name,
  color,
  path,
  size = "md",
  isPrivate,
}: {
  name: string;
  color?: string | undefined;
  path?: string | null | undefined;
  size?: "sm" | "md" | "lg";
  isPrivate?: boolean;
}) {
  const url = useMediaUrl(path);
  const incognito = isPrivate || isAnonymousName(name);
  return (
    <Bubble
      label={name}
      color={color}
      src={url.data ?? null}
      size={size}
      isIncognito={incognito}
    />
  );
}
