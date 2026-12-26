/**
 * Lightweight server/client safe sanitizer for inline visual_svg diagrams.
 * Strips dangerous elements, event handlers, and scriptable URI schemes.
 */
export function sanitizeSvg(rawSvg: string): string {
  if (!rawSvg || typeof rawSvg !== 'string') return '';

  let clean = rawSvg.trim();

  // Remove XML declarations, comments, and dangerous container elements
  clean = clean.replace(/<\?xml[\s\S]*?\?>/gi, '');
  clean = clean.replace(/<!--[\s\S]*?-->/g, '');
  clean = clean.replace(
    /<\s*(script|foreignObject|iframe|object|embed|style|link|meta|animate|set)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi,
    ''
  );
  clean = clean.replace(
    /<\s*(script|foreignObject|iframe|object|embed|style|link|meta|animate|set)[^>]*\/?\s*>/gi,
    ''
  );

  // Remove inline event handlers (onClick, onload, onerror, etc.)
  clean = clean.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');

  // Neutralize javascript:/data: URIs inside href or xlink:href
  clean = clean.replace(
    /\s+(?:xlink:)?href\s*=\s*(?:"\s*(?:javascript|data):[^"]*"|'\s*(?:javascript|data):[^']*')/gi,
    ''
  );

  // Ensure the root element is actually an <svg>
  if (!/^<svg[\s>]/i.test(clean)) {
    return '';
  }

  return clean;
}
