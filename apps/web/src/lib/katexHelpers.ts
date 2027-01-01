/**
 * Ensures inline `\lim_{...}`, `\limsup_{...}`, and `\liminf_{...}` render their
 * subscript directly underneath the operator (Vietnamese textbook convention)
 * unless `\limits` or `\nolimits` is already explicitly specified.
 */
export function normalizeInlineLimitOperators(latex: string, displayMode = false): string {
  if (displayMode || !latex) return latex;
  return latex.replace(/\\(lim|limsup|liminf)(?![a-zA-Z])(?=\s*_)/g, '\\$1\\limits');
}
