import React, { useMemo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

interface MathViewProps {
  text: string;
  className?: string;
  isOption?: boolean;
}

/**
 * Sanitizes LaTeX strings to fix common OCR/database quirks before rendering.
 */
function cleanLatexMath(raw: string): string {
  if (!raw) return "";
  return raw
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    // Clean \mathrm{~d} or similar tilde-separated symbols
    .replace(/\\mathrm\{~([a-zA-Z0-9]+)\}/g, "\\mathrm{ $1 }")
    .replace(/\\mathrm\{([a-zA-Z0-9]+)~/g, "\\mathrm{ $1 }")
    .replace(/~\s*\\mathrm\{/g, " \\mathrm{")
    .replace(/\\mathrm\{~\s*/g, "\\mathrm{")
    // Fix single backslash vs double backslash for common tags
    .replace(/\\\\([a-zA-Z]+)/g, "\\$1")
    .replace(/\\degree/g, "^\\circ");
}

/**
 * Converts math delimiters ($...$, $$...$$, \(...\), \[...\]) into KaTeX HTML.
 */
export function renderMathToHtml(text: string): string {
  if (!text) return "";

  // Normalize HTML entities in text
  let normalized = text
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");

  // Delimiter regex: $$...$$, $...$, \[...\], \(...\)
  const mathRegex = /(\$\$[\s\S]*?\$\$|\$[^\$]+?\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\))/g;

  return normalized.replace(mathRegex, (match) => {
    const isDisplay = match.startsWith("$$") || match.startsWith("\\[");
    let inner = isDisplay
      ? match.startsWith("$$")
        ? match.slice(2, -2)
        : match.slice(2, -2)
      : match.startsWith("$")
      ? match.slice(1, -1)
      : match.slice(2, -2);

    inner = cleanLatexMath(inner.trim());

    try {
      return katex.renderToString(inner, {
        displayMode: isDisplay,
        throwOnError: false,
        strict: false,
      });
    } catch {
      // Fallback: return escaped inner text
      return `<code class="font-mono text-sm px-1 rounded bg-muted">${inner}</code>`;
    }
  });
}

/**
 * Renders rich educational text containing KaTeX equations, chemical formulas,
 * and structured sub-bullet statements (A., B., C., Statement I, etc.).
 */
export const MathView: React.FC<MathViewProps> = ({ text, className = "", isOption = false }) => {
  const structuredBlocks = useMemo(() => {
    if (!text) return [];

    // If it's a simple single option, don't break into list blocks
    if (isOption) {
      return [{ type: "inline", content: text }];
    }

    // Split text into distinct logical lines/paragraphs
    const rawLines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

    // Split on patterns like " A. ", " B. ", " C. ", " D. ", " E. "
    let lines: string[] = [];
    if (rawLines.length <= 1 && text.length > 80 && /[A-E]\.\s*(\$|\\)/.test(text)) {
      const parts = text.split(/(\s+[A-E]\.\s+)/);
      let current = "";
      for (const p of parts) {
        if (/^\s+[A-E]\.\s+$/.test(p)) {
          if (current.trim()) lines.push(current.trim());
          current = p.trim() + " ";
        } else {
          current += p;
        }
      }
      if (current.trim()) lines.push(current.trim());
    } else {
      lines = rawLines;
    }

    // Separate trailing prompts like "Choose the correct answer from the options given below :"
    const expandedLines: string[] = [];
    for (const line of lines) {
      const match = line.match(/(.*?)\s+(Choose the correct answer.*|Identify the correct.*)$/i);
      if (match && match[1] && match[2]) {
        expandedLines.push(match[1].trim());
        expandedLines.push(match[2].trim());
      } else {
        expandedLines.push(line);
      }
    }

    // Classify lines into preamble, statements/items, and concluding questions
    return expandedLines.map((line, idx) => {
      const isItem = /^[A-E]\.\s+/.test(line) || /^\([A-E1-4]\)\s+/.test(line) || /^Statement\s+[I|V|X]+:/i.test(line);
      const isFinalPrompt = /^Choose the correct/i.test(line) || (/^Identify the correct/i.test(line) && idx > 0);
      return {
        type: isItem ? "item" : isFinalPrompt ? "prompt" : "paragraph",
        content: line,
      };
    });
  }, [text, isOption]);

  if (isOption || structuredBlocks.length <= 1) {
    const html = renderMathToHtml(text || "");
    return (
      <span
        className={`math-content font-sans leading-relaxed ${className}`}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  return (
    <div className={`space-y-3 font-sans leading-relaxed ${className}`}>
      {structuredBlocks.map((block, idx) => {
        const html = renderMathToHtml(block.content);

        if (block.type === "item") {
          return (
            <div
              key={idx}
              className="flex items-start gap-2.5 rounded-xl border border-border/70 bg-card/60 p-3 sm:px-4 sm:py-3 shadow-xs hover:border-brand/30 transition-colors"
            >
              <div
                className="math-content flex-1 text-sm sm:text-base font-medium text-foreground overflow-x-auto"
                dangerouslySetInnerHTML={{ __html: html }}
              />
            </div>
          );
        }

        if (block.type === "prompt") {
          return (
            <p
              key={idx}
              className="text-sm font-semibold text-foreground/90 pt-1"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }

        return (
          <p
            key={idx}
            className="text-sm sm:text-base font-semibold text-foreground"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      })}
    </div>
  );
};

export default MathView;
