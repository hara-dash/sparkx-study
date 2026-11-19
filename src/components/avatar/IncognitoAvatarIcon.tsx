import React from "react";

/**
 * Sleek Incognito / Stealth logo with fedora hat & sunglasses.
 * Used for anonymous learners, private profiles, and stealth mode.
 */
export function IncognitoAvatarIcon({
  className = "size-full",
  ...props
}: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-label="Incognito Learner"
      {...props}
    >
      {/* Fedora Hat brim & crown */}
      <path d="M2.5 11.5h19" strokeWidth="2.2" />
      <path d="M6 11.5l1.6-6.2c.2-.7.8-1.3 1.5-1.3h5.8c.7 0 1.3.6 1.5 1.3l1.6 6.2" strokeWidth="1.8" />
      {/* Sunglasses frames & dark lenses */}
      <rect x="4.5" y="13.5" width="6.5" height="5" rx="2" fill="currentColor" fillOpacity="0.85" strokeWidth="1.5" />
      <rect x="13" y="13.5" width="6.5" height="5" rx="2" fill="currentColor" fillOpacity="0.85" strokeWidth="1.5" />
      <path d="M11 15.5h2" strokeWidth="2" />
    </svg>
  );
}

/**
 * Modern default user silhouette (head circle + curved torso shoulders).
 * Standard across modern apps (replacing old-fashioned two-letter text fallbacks).
 */
export function DefaultUserAvatarIcon({
  className = "size-full",
  ...props
}: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-label="User Avatar"
      {...props}
    >
      <circle cx="12" cy="8" r="4.2" opacity="0.95" />
      <path
        d="M4 19.5c0-3.5 3.5-6 8-6s8 2.5 8 6v.5H4v-.5z"
        opacity="0.85"
      />
    </svg>
  );
}
