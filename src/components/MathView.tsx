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
 * Preprocesses raw text to normalize markdown code blocks, inline backticks,
 * and stray environments containing LaTeX before passing to delimiter matchers.
 */
export function preprocessMathText(raw: string): string {
  if (!raw) return "";
  let s = raw;

  // 1. Convert markdown code blocks with tex/latex to display math $$...$$
  s = s.replace(/```(?:tex|latex)?\s*([\s\S]*?)```/gi, (_m, body) => {
    return "$$\n" + body.trim() + "\n$$";
  });

  // 2. Convert inline backticks containing LaTeX backslashes to inline math $...$
  s = s.replace(/`([^`]*?\\[a-zA-Z]+[^`]*)`/g, (_m, body) => {
    return "$" + body.trim() + "$";
  });

  // 3. Handle raw \begin{array} or \begin{aligned} outside math delimiters
  s = s.replace(/(?<!\$\$|\$)\\begin\{(array|aligned|matrix|pmatrix|bmatrix)\}([\s\S]*?)\\end\{\1\}(?!\$\$|\$)/g, (match) => {
    return "$$\n" + match + "\n$$";
  });

  // 4. Normalize common HTML entities
  s = s
    .replace(/<\/?p>/gi, "")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");

  return s;
}

/**
 * Sanitizes LaTeX strings to fix common OCR/database quirks before rendering.
 */
export function cleanLatexMath(raw: string): string {
  if (!raw) return "";
  let s = raw
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/_\\limits/g, "\\limits")
    .replace(/~+/g, "\\ ")
    .replace(/\\degree/g, "^\\circ")
    .replace(/\\begin\{equation\}/g, "\\begin{aligned}")
    .replace(/\\end\{equation\}/g, "\\end{aligned}")
    // Fix fill-in-the-blank placeholders in math mode
    .replace(/_{2,}/g, "\\underline{\\quad\\quad}")
    // Fix superscript without curly braces like x^\left( ... \right) -> x^{\left( ... \right)}
    .replace(/\^\\left\(([\s\S]*?)\\right\)/g, "^{\\left($1\\right)}")
    .replace(/\^\\left\[([\s\S]*?)\\right\]/g, "^{\\left[$1\\right]}")
    // Replace \ominus symbol
    .replace(/\\ominus/g, "^{\\circ}")
    // Strip stray leading \right
    .replace(/^\s*\\right[)\]}.]\s*/g, "")
    // TeX arrow with condition: \buildrel {uv} \over \longrightarrow
    .replace(/\\buildrel\s*(\\\w+|\{[^}]*\})\s*\\over\s*\\longrightarrow/g, (_m, label) => {
      const cleanLabel = label.startsWith("{") && label.endsWith("}") ? label.slice(1, -1) : label;
      return cleanLabel ? `\\xrightarrow{${cleanLabel}}` : "\\longrightarrow";
    })
    .replace(/\\buildrel\s*\{\}\s*\\over\s*\\longrightarrow/g, "\\longrightarrow")
    .replace(/\\buildrel\s*(\\\w+|\{[^}]*\})\s*\\over\s*\\rightarrow/g, (_m, label) => {
      const cleanLabel = label.startsWith("{") && label.endsWith("}") ? label.slice(1, -1) : label;
      return cleanLabel ? `\\xrightarrow{${cleanLabel}}` : "\\rightarrow";
    })
    // Free radicals \mathop C\limits^\bullet -> C^{\bullet}
    .replace(/\\mathop\s*([a-zA-Z]+)\\limits\^\s*\\bullet/g, "$1^{\\bullet}")
    .replace(/\\mathop\s*([a-zA-Z]+)\\limits\^/g, "$1^");

  // Handle plain TeX \matrix{ ... \cr } -> \begin{matrix} ... \end{matrix}
  s = s.replace(/\\matrix\{([\s\S]*?\\cr\s*)\}/g, (_match, body) => {
    const fixedBody = body.replace(/\\cr\s*/g, "\\\\ ");
    return `\\begin{matrix}${fixedBody}\\end{matrix}`;
  });

  // Balance \left and \right exactly
  const leftMatches = (s.match(/\\left/g) || []).length;
  const rightMatches = (s.match(/\\right/g) || []).length;
  if (leftMatches > rightMatches) {
    s += "\\right.".repeat(leftMatches - rightMatches);
  } else if (rightMatches > leftMatches) {
    let diff = rightMatches - leftMatches;
    while (diff > 0 && s.includes("\\right.")) {
      s = s.replace(/\\right\./, "");
      diff--;
    }
    if (diff > 0) {
      s = s.replace(/\\right([)\]}])/g, "$1");
    }
  }

  return s;
}

/**
 * Fallback parser when a formula cannot be parsed by KaTeX:
 * Strips raw macro markers so text remains human-readable.
 */
function fallbackHumanReadable(latex: string): string {
  return latex
    .replace(/\mathrm{([^}]*)}/g, "$1")
    .replace(/\mathbf{([^}]*)}/g, "$1")
    .replace(/\mathit{([^}]*)}/g, "$1")
    .replace(/\text{([^}]*)}/g, "$1")
    .replace(/\frac{([^}]*)}{([^}]*)}/g, "($1)/($2)")
    .replace(/\sqrt{([^}]*)}/g, "√($1)")
    .replace(/\times/g, "×")
    .replace(/\circ/g, "°")
    .replace(/\alpha/g, "α")
    .replace(/\beta/g, "β")
    .replace(/\gamma/g, "γ")
    .replace(/\theta/g, "θ")
    .replace(/\lambda/g, "λ")
    .replace(/\pi/g, "π")
    .replace(/\rightarrow/g, "→")
    .replace(/\longrightarrow/g, "→")
    .replace(/\pm/g, "±")
    .replace(/\le/g, "≤")
    .replace(/\ge/g, "≥")
    .replace(/\Delta/g, "Δ")
    .replace(/\sum/g, "Σ")
    .replace(/\int/g, "∫")
    .replace(/\Omega/g, "Ω")
    .replace(/[{\\]/g, "");
}

/**
 * Converts math delimiters ($...$, $$...$$, \(...\), \[...\]) into KaTeX HTML.
 */
export function renderMathToHtml(text: string): string {
  if (!text) return "";

  // 1. Run preprocessor first to catch code blocks, inline backtick formulas, and entities
  const normalized = preprocessMathText(text);

  // Delimiter regex: $$...$$, $...$, \[...\] , \(...\)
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
        throwOnError: true, // Throw so catch cleanly activates fallbackHumanReadable without raw red text
        strict: false,
      });
    } catch {
      const readable = fallbackHumanReadable(inner);
      return `<span class="font-medium text-foreground inline-block px-0.5">${readable}</span>`;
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
        className={`math-content font-sans leading-relaxed overflow-x-auto max-w-full inline-block align-middle scrollbar-none ${className}`}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  return (
    <div className={`space-y-3 font-sans leading-relaxed overflow-x-auto max-w-full scrollbar-none ${className}`}>
      {structuredBlocks.map((block, idx) => {
        const html = renderMathToHtml(block.content);

        if (block.type === "item") {
          return (
            <div
              key={idx}
              className="flex items-start gap-2.5 rounded-xl border border-border/70 bg-card/60 p-3 sm:px-4 sm:py-3 shadow-xs hover:border-brand/30 transition-colors"
            >
              <div
                className="math-content flex-1 text-sm sm:text-base font-medium text-foreground overflow-x-auto scrollbar-none"
                dangerouslySetInnerHTML={{ __html: html }}
              />
            </div>
          );
        }

        if (block.type === "prompt") {
          return (
            <p
              key={idx}
              className="text-sm font-semibold text-foreground/90 pt-1 overflow-x-auto scrollbar-none"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }

        return (
          <p
            key={idx}
            className="text-sm sm:text-base font-semibold text-foreground overflow-x-auto scrollbar-none"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      })}
    </div>
  );
};

export default MathView;
