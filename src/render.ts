import MarkdownIt from 'markdown-it';

// Raw HTML is allowed here, and sanitized in the webview before it is shown.
const md = new MarkdownIt({ html: true, linkify: true });

export function render(source: string): string {
  const body = source.replace(/^\uFEFF?---[ \t]*\r?\n[\s\S]*?\r?\n(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/, '');
  const tokens = md.parse(body, {});
  const used = new Map<string, number>();
  tokens.forEach((token, i) => {
    if (token.type !== 'heading_open') return;
    const text = (tokens[i + 1].children ?? []).filter(t => t.type === 'text' || t.type === 'code_inline').map(t => t.content).join('');
    const slug = text.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
    const n = used.get(slug) ?? 0;
    used.set(slug, n + 1);
    token.attrSet('id', n ? `${slug}-${n}` : slug);
  });
  return md.renderer.render(tokens, md.options, {});
}
