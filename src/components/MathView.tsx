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

  // 0. Strip leaked <style> blocks and raw CSS rules (e.g. .tg {border-collapse:collapse;...}, table {width:100%;...})
  s = s.replace(/<style[\s\S]*?<\/style>/gi, "");
  s = s.replace(
    /(?:^|[\s:])(?:[.#]?[a-zA-Z0-9_-]+(?:\s+[.#]?[a-zA-Z0-9_-]+)*)\s*\{[^}]*(?:border-collapse|border-spacing|border-color|border-style|border-width|font-family|word-break|vertical-align|text-align|background-color|padding\s*:|margin\s*:|width\s*:)[^}]*\}/gi,
    "\n"
  );

  // 1. Convert markdown code blocks with tex/latex to display math $$...$$
  s = s.replace(/```(?:tex|latex)?\s*([\s\S]*?)```/gi, (_m, body) => {
    return "$$\n" + body.trim() + "\n$$";
  });

  // 2. Convert inline backticks containing LaTeX backslashes to inline math $...$
  s = s.replace(/`([^`]*?\\[a-zA-Z]+[^`]*)`/g, (_m, body) => {
    return "$" + body.trim() + "$";
  });

  // 3. Handle raw \begin{array} or \begin{aligned} outside math delimiters (skip already-delimited $$...$$ or \[...\] blocks)
  const parts = s.split(/(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\])/g);
  s = parts
    .map((part, idx) => {
      if (idx % 2 === 1) return part; // Already inside $$...$$ or \[...\]
      return part.replace(
        /\\begin\{(array|aligned|matrix|pmatrix|bmatrix)\}([\s\S]*?)\\end\{\1\}/g,
        (match) => "\n$$\n" + match + "\n$$\n"
      );
    })
    .join("");

  // 4. Normalize common HTML entities (preserve <mjx-container> and <img> for MathJax SVG / diagram questions)
  s = s
    .replace(/<\/?p>/gi, "")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");

  // Replace literal \& outside math delimiters with plain &
  s = s
    .split(/(\$\$[\s\S]*?\$\$|\$[^\$]+?\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\))/g)
    .map((seg, i) => (i % 2 === 1 ? seg : seg.replace(/(?<!\\)\\&/g, "&")))
    .join("");

  // 5. Collapse newlines inside math delimiters so line-splitting in MathView never tears a math block apart
  s = s.replace(/(\$\$[\s\S]*?\$\$|\$[^\$]+?\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\))/g, (m) => m.replace(/\r?\n+/g, " "));

  return s;
}

/**
 * Converts plain TeX \matrix{ ... \cr ... } or \eqalign{ ... \cr ... } (including nested braces)
 * into \begin{env} ... \end{env}.
 */
function convertPlainTexEnv(input: string, cmd: string, envName: string): string {
  let out = input;
  const token = `\\${cmd}{`;
  let idx = out.indexOf(token);
  while (idx !== -1) {
    let depth = 0;
    const start = idx + token.length;
    let end = -1;
    for (let i = start - 1; i < out.length; i++) {
      if (out[i] === "{") depth++;
      else if (out[i] === "}") {
        depth--;
        if (depth === 0) {
          end = i;
          break;
        }
      }
    }
    if (end === -1) break;
    const inner = out.slice(start, end).replace(/\\cr\s*/g, "\\\\ ");
    const replacement = `\\begin{${envName}}${inner}\\end{${envName}}`;
    out = out.slice(0, idx) + replacement + out.slice(end + 1);
    idx = out.indexOf(token, idx + replacement.length);
  }
  return out;
}

/**
 * Converts plain TeX \buildrel <top> \over \longrightarrow (or \rightarrow) with nested braces
 * into KaTeX \xrightarrow{<top>} (or \longrightarrow).
 */
function convertBuildrel(input: string): string {
  let out = input;
  let idx = out.indexOf("\\buildrel");
  while (idx !== -1) {
    let pos = idx + "\\buildrel".length;
    while (pos < out.length && /\s/.test(out[pos])) pos++;
    let label = "";
    if (out[pos] === "{") {
      let depth = 0;
      const start = pos + 1;
      let end = -1;
      for (let i = pos; i < out.length; i++) {
        if (out[i] === "{") depth++;
        else if (out[i] === "}") {
          depth--;
          if (depth === 0) {
            end = i;
            break;
          }
        }
      }
      if (end === -1) break;
      label = out.slice(start, end).trim();
      pos = end + 1;
    } else {
      const m = out.slice(pos).match(/^(\\[a-zA-Z,;:!]+|[^\s\\]+)/);
      if (!m) break;
      label = m[1];
      pos += m[1].length;
    }
    const rest = out.slice(pos);
    const overMatch = rest.match(/^\s*\\over\s*\\(longrightarrow|rightarrow)/);
    if (!overMatch) {
      idx = out.indexOf("\\buildrel", idx + 9);
      continue;
    }
    const endPos = pos + overMatch[0].length;
    const cleanLabel = label.replace(/^\\[,;:!]$/, "").trim();
    const arrow = overMatch[1] === "longrightarrow" ? "\\longrightarrow" : "\\rightarrow";
    const rep = cleanLabel ? `\\xrightarrow{${cleanLabel}}` : arrow;
    out = out.slice(0, idx) + rep + out.slice(endPos);
    idx = out.indexOf("\\buildrel", idx + rep.length);
  }
  return out;
}

/**
 * Sanitizes LaTeX strings to fix common OCR/database quirks before rendering.
 */
export function cleanLatexMath(raw: string): string {
  if (!raw) return "";
  let s = raw
    .replace(/^\$+|\$+$/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/_\s*\\limits/g, "_")
    .replace(/\^\s*\\limits/g, "^")
    .replace(/\\limits/g, "")
    .replace(/~+/g, "\\ ")
    .replace(/\\degree/g, "^\\circ")
    .replace(/\\Omeg(?![a-zA-Z])/g, "\\Omega")
    .replace(/\\begin\{equation\}/g, "\\begin{aligned}")
    .replace(/\\end\{equation\}/g, "\\end{aligned}")
    // Fix fill-in-the-blank placeholders in math mode (both ____ and \_\_\_\_\)
    .replace(/(?:\\_|_){2,}\\?/g, "\\underline{\\quad\\quad}")
    // Fix trailing dangling ^ or _ at end of math block
    .replace(/[\^_]\s*$/g, "")
    // Fix superscript without curly braces like x^\left( ... \right) -> x^{\left( ... \right)}
    .replace(/\^\\left\(([\s\S]*?)\\right\)/g, "^{\\left($1\\right)}")
    .replace(/\^\\left\[([\s\S]*?)\\right\]/g, "^{\\left[$1\\right]}")
    // Replace \ominus symbol
    .replace(/\\ominus/g, "^{\\circ}")
    // Strip stray leading \right
    .replace(/^\s*\\right[)\]}.]\s*/g, "")
    // Plain TeX \root N \of X -> \sqrt[N]{X}
    .replace(/\\root\s*([a-zA-Z0-9]+|\{[^}]*\})\s*\\of\s*/g, "\\sqrt[$1]")
    // Free radicals \mathop C\limits^\bullet -> C^{\bullet} (note: \limits already stripped above)
    .replace(/\\mathop\s*([a-zA-Z]+)(?:\\limits)?\^\s*\\bullet/g, "$1^{\\bullet}")
    .replace(/\\mathop\s*([a-zA-Z]+)(?:\\limits)?\^/g, "$1^");

  // Handle plain TeX \buildrel ... \over \longrightarrow (including nested braces)
  s = convertBuildrel(s);

  // Handle plain TeX \matrix{ ... \cr } and \eqalign{ ... \cr } (with balanced braces)
  s = convertPlainTexEnv(s, "matrix", "matrix");
  s = convertPlainTexEnv(s, "eqalign", "aligned");

  // If \left and \right are unbalanced, strip \left / \right sizing wrappers so nested { } groups don't fail KaTeX
  const leftMatches = (s.match(/\\left(?![a-zA-Z])/g) || []).length;
  const rightMatches = (s.match(/\\right(?![a-zA-Z])/g) || []).length;
  if (leftMatches !== rightMatches) {
    s = s.replace(/\\(?:left|right)\./g, "").replace(/\\(?:left|right)(?![a-zA-Z])/g, "");
  }

  // 5. Collapse newlines inside math delimiters so line-splitting in MathView never tears a math block apart
  s = s.replace(/(\$\$[\s\S]*?\$\$|\$[^\$]+?\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\))/g, (m) => m.replace(/\r?\n+/g, " "));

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
    .replace(/\\cdot/g, "·")
    .replace(/\\circ/g, "°")
    .replace(/\\alpha/g, "α")
    .replace(/\\beta/g, "β")
    .replace(/\\gamma/g, "γ")
    .replace(/\\theta/g, "θ")
    .replace(/\\lambda/g, "λ")
    .replace(/\\mu/g, "μ")
    .replace(/\\sigma/g, "σ")
    .replace(/\\omega/g, "ω")
    .replace(/\\pi/g, "π")
    .replace(/\\longrightarrow/g, "→")
    .replace(/\\rightarrow/g, "→")
    .replace(/\\to(?![a-zA-Z])/g, "→")
    .replace(/\\pm/g, "±")
    .replace(/\\leq?/g, "≤")
    .replace(/\\geq?/g, "≥")
    .replace(/\\neq/g, "≠")
    .replace(/\\approx/g, "≈")
    .replace(/\\infty/g, "∞")
    .replace(/\\Delta/g, "Δ")
    .replace(/\\sum/g, "Σ")
    .replace(/\\int/g, "∫")
    .replace(/\\Omega/g, "Ω")
    .replace(/\\limits/g, "")
    .replace(/\\left|\\right/g, "")
    .replace(/\\cr/g, " ; ")
    .replace(/[{}]/g, "")
    .replace(/\\/g, " ");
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
        throwOnError: true, // Throw so catch cleanly activates retry / fallbackHumanReadable without raw red text
        strict: false,
      });
    } catch {
      // Retry once after stripping \left/\right sizing wrappers (handles mismatched \left( ... ) inside groups)
      try {
        const stripped = inner
          .replace(/\\(?:left|right)\./g, "")
          .replace(/\\(?:left|right)(?![a-zA-Z])/g, "");
        return katex.renderToString(stripped, {
          displayMode: isDisplay,
          throwOnError: true,
          strict: false,
        });
      } catch {
        const readable = fallbackHumanReadable(inner);
        return `<span class="font-medium text-foreground inline-block px-0.5">${readable}</span>`;
      }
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

    // If it's a simple single option or contains MathJax SVG / HTML diagrams, render as single block
    if (isOption || text.includes("<mjx-container") || text.includes("<svg") || text.includes("<img")) {
      return [{ type: "inline", content: text }];
    }

    // Strip leaked CSS/HTML blocks before splitting into visual lines so no blank paragraphs appear
    const precleaned = preprocessMathText(text);

    // Split text into distinct logical lines/paragraphs
    const rawLines = precleaned.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

    // Split on patterns like " A. ", " B. ", " C. ", " D. ", " E. "
    let lines: string[] = [];
    if (rawLines.length <= 1 && precleaned.length > 80 && /[A-E]\.\s*(\$|\\)/.test(precleaned)) {
      const parts = precleaned.split(/(\s+[A-E]\.\s+)/);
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

  // If text contains raw MathJax SVGs or image diagrams, skip ALL KaTeX processing and pass through directly.
  // This prevents the LaTeX regex from corrupting SVG attributes containing '$' or other special chars.
  if (text && (text.includes("<mjx-container") || text.includes("<svg") || text.includes("<img"))) {
    return (
      <div
        className={`math-content font-sans leading-relaxed overflow-x-auto max-w-full scrollbar-none ${className}`}
        dangerouslySetInnerHTML={{ __html: text }}
      />
    );
  }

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
