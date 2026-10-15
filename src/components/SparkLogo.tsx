/** Spark AI mark: a four-point study star inside a soft orb. */
export function SparkLogo({ className = "size-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden fill="none">
      <circle cx="16" cy="16" r="14" stroke="currentColor" strokeOpacity=".35" strokeWidth="2" />
      <path
        d="M16 5c.9 5.6 3.4 8.1 9 9-5.6.9-8.1 3.4-9 9-.9-5.6-3.4-8.1-9-9 5.6-.9 8.1-3.4 9-9Z"
        fill="currentColor"
      />
      <circle cx="24" cy="8" r="1.8" fill="currentColor" />
    </svg>
  );
}
