import { Link } from "@tanstack/react-router";

/**
 * Legal footer — shown at the bottom of the app sidebar on desktop
 * and at the bottom of the mobile bottom-nav sheet.
 * Small text links in one line, Study Spark style.
 */
export function LegalFooter() {
  return (
    <div className="px-3 pb-2 pt-1 select-none">
      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[10px] text-ink/35">
        <a
          href="/terms"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-ink/60 transition-colors underline-offset-2 hover:underline"
        >
          Terms
        </a>
        <span>·</span>
        <a
          href="/privacy"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-ink/60 transition-colors underline-offset-2 hover:underline"
        >
          Privacy
        </a>
        <span>·</span>
        <a
          href="/dmca"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-ink/60 transition-colors underline-offset-2 hover:underline"
        >
          DMCA
        </a>
        <span>·</span>
        <a
          href="/support"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-ink/60 transition-colors underline-offset-2 hover:underline"
        >
          Support
        </a>
      </div>
      <p className="mt-0.5 text-[9px] text-ink/25 leading-tight">
        Study SparkX is a study productivity platform. We never sell your data.
      </p>
    </div>
  );
}
