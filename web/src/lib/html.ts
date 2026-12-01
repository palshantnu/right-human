/**
 * Light sanitizer for admin-authored HTML from the CMS tables (about, policies, product
 * descriptions): removes scripts/iframes/styles, event handlers and javascript: URLs.
 */
export function cleanHtml(html?: string | null): string {
  if (!html) return '';
  return html
    .replace(/<\s*(script|style|iframe|object|embed|form|link|meta)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\s*(script|style|iframe|object|embed|form|link|meta)[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1="#"')
    .replace(/\sstyle\s*=\s*("[^"]*"|'[^']*')/gi, '')
    // the page already has its own <h1>; CMS headings start at h2
    .replace(/<(\/?)h1(\s|>)/gi, '<$1h2$2');
}

/** Plain text (for meta descriptions) */
export function textOnly(html?: string | null, max = 160): string {
  const text = (html ?? '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}
