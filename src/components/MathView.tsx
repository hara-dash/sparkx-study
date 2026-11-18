import React, { useMemo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import "katex/dist/contrib/mhchem.js";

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
  let s = raw
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/_\\limits/g, "\\limits")
    .replace(/~+/g, "\\ ")
    .replace(/\\degree/g, "^\\circ")
    .replace(/\\\\([a-zA-Z]+)/g, "\\$1")
    .replace(/\\begin\{equation\}/g, "\\begin{aligned}")
    .replace(/\\end\{equation\}/g, "\\end{aligned}")
    // TeX arrow with condition: \buildrel {uv} \over \longrightarrow or \buildrel \Delta \over \longrightarrow
    .replace(/\\buildrel\s*(\\\w+|\{[^}]*\})\s*\\over\s*\\longrightarrow/g, (m, label) => {
      const cleanLabel = label.startsWith("{") && label.endsWith("}") ? label.slice(1, -1) : label;
      return cleanLabel ? `\\xrightarrow{${cleanLabel}}` : "\\longrightarrow";
    })
    .replace(/\\buildrel\s*\{\}\s*\\over\s*\\longrightarrow/g, "\\longrightarrow")
    .replace(/\\buildrel\s*(\\\w+|\{[^}]*\})\s*\\over\s*\\rightarrow/g, (m, label) => {
      const cleanLabel = label.startsWith("{") && label.endsWith("}") ? label.slice(1, -1) : label;
      return cleanLabel ? `\\xrightarrow{${cleanLabel}}` : "\\rightarrow";
    })
    // Free radicals \mathop C\limits^\bullet -> C^{\bullet}
    .replace(/\\mathop\s*([a-zA-Z]+)\\limits\^\s*\\bullet/g, "$1^{\\bullet}")
    .replace(/\\mathop\s*([a-zA-Z]+)\\limits\^/g, "$1^");

  // Handle plain TeX \matrix{ ... \cr } -> \begin{matrix} ... \end{matrix}
  s = s.replace(/\\matrix\{([\s\S]*?\\cr\s*)\}/g, (match, body) => {
    const fixedBody = body.replace(/\\cr\s*/g, "\\\\ ");
    return `\\begin{matrix}${fixedBody}\\end{matrix}`;
  });

  // Auto-close unbalanced \left( / \left[ / \left\{ with \right.
  const leftCount = (s.match(/\\left[\(\[\{]/g) || []).length;
  const rightCount = (s.match(/\\right[\)\]\}]/g) || []).length;
  if (leftCount > rightCount) {
    s += "\\right.".repeat(leftCount - rightCount);
  }

  return s;
}

/**
 * Fallback parser when a formula cannot be parsed by KaTeX:
 * Strips raw macro markers so text remains human-readable.
 */
function fallbackHumanReadable(latex: string): string {
  return latex
    .replace(/\\mathrm\{([^}]*)\}/g, "$1")
    .replace(/\\mathbf\{([^}]*)\}/g, "$1")
    .replace(/\\mathit\{([^}]*)\}/g, "$1")
    .replace(/\\text\{([^}]*)\}/g, "$1")
    .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, "($1)/($2)")
    .replace(/\\sqrt\{([^}]*)\}/g, "√($1)")
    .replace(/\\times/g, "×")
    .replace(/\\circ/g, "°")
    .replace(/\\alpha/g, "α")
    .replace(/\\beta/g, "β")
    .replace(/\\gamma/g, "γ")
    .replace(/\\theta/g, "θ")
    .replace(/\\lambda/g, "λ")
    .replace(/\\pi/g, "π")
    .replace(/\\rightarrow/g, "→")
    .replace(/\\longrightarrow/g, "→")
    .replace(/\\pm/g, "±")
    .replace(/\\le/g, "≤")
    .replace(/\\ge/g, "≥")
    .replace(/\\Delta/g, "Δ")
    .replace(/\\sum/g, "Σ")
    .replace(/\\int/g, "∫")
    .replace(/[{}\\]/g, "");
}

/**
 * Converts math delimiters ($...$, $$...$$, \(...\), \[...\]) into KaTeX HTML.
 */
export function renderMathToHtml(text: string): string {
  if (!text) return "";

  // Normalize HTML entities in text and clean stray paragraph tags
  let normalized = text
    .replace(/<\/?m(?:i|o|n|row|text|over|sub|sup|frac|style|space)\b[^>]*>/gi, "")
    .replace(/`([^`\n]*\\[^`\n]*)`/g, "$$$1$$")
    .replace(/&deg;/g, "°").replace(/&rarr;/g, "→").replace(/&minus;/g, "−").replace(/&times;/g, "×").replace(/&plusmn;/g, "±")
    .replace(/```(?:tex|latex)?\n?/g, "")
    .replace(/<\/?p>/gi, "")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");

  // Delimiter regex: $$...$$, $...$, \[...\], \(...\)
  const mathRegex = /(\$\$[\s\S]*?\$\$|\$[^\$]+?\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\))/g;

  return normalized.replace(mathRegex, (match) => {
    let isDisplay = match.startsWith("$$") || match.startsWith("\\[");
    let inner = isDisplay
      ? match.slice(2, -2)
      : match.startsWith("$")
      ? match.slice(1, -1)
      : match.slice(2, -2);

    inner = cleanLatexMath(inner.trim());
    if (inner.includes("\\begin{aligned}") || inner.includes("\\begin{matrix}")) {
      isDisplay = true;
    }

    try {
      return katex.renderToString(inner, {
        displayMode: isDisplay,
        throwOnError: true,
        strict: false,
      });
    } catch {
      const readable = fallbackHumanReadable(inner);
      return `<span class="font-medium text-foreground">${readable}</span>`;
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
