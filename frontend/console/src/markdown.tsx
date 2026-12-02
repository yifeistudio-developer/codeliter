import { Fragment, type ReactNode } from "react";

type Block =
  | { type: "heading"; level: number; text: string }
  | { type: "paragraph"; text: string }
  | { type: "code"; lang: string; code: string }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "quote"; lines: string[] }
  | { type: "rule" };

const BLOCK_START = /^(#{1,6}\s|```|>\s?|[-*+]\s+|\d+[.)]\s+|-{3,}$)/;

export function estimateReading(source: string) {
  const cjk = (source.match(/[㐀-鿿]/g) ?? []).length;
  const latin = (source.replace(/[㐀-鿿]/g, " ").match(/[A-Za-z0-9]+/g) ?? []).length;
  return {
    minutes: Math.max(1, Math.ceil(cjk / 400 + latin / 200)),
    characters: source.replace(/\s/g, "").length,
  };
}

export function MarkdownPreview({ source }: { source: string }) {
  const blocks = parseBlocks(source);
  if (!blocks.length) {
    return <p className="note-preview-empty">开始写作后，这里会实时显示预览。</p>;
  }
  return (
    <div className="note-preview">
      {blocks.map((block, index) => (
        <Fragment key={index}>{renderBlock(block)}</Fragment>
      ))}
    </div>
  );
}

function parseBlocks(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    const trimmed = line.trim();

    if (!trimmed) {
      index += 1;
      continue;
    }

    if (trimmed.startsWith("```")) {
      const lang = trimmed.slice(3).trim();
      const code: string[] = [];
      index += 1;
      while (index < lines.length && !lines[index].trim().startsWith("```")) {
        code.push(lines[index]);
        index += 1;
      }
      index += 1;
      blocks.push({ type: "code", lang, code: code.join("\n") });
      continue;
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(trimmed);
    if (heading) {
      blocks.push({ type: "heading", level: heading[1].length, text: heading[2].trim() });
      index += 1;
      continue;
    }

    if (/^-{3,}$/.test(trimmed)) {
      blocks.push({ type: "rule" });
      index += 1;
      continue;
    }

    if (/^>\s?/.test(trimmed)) {
      const quote: string[] = [];
      while (index < lines.length && /^>\s?/.test(lines[index].trim())) {
        quote.push(lines[index].trim().replace(/^>\s?/, ""));
        index += 1;
      }
      blocks.push({ type: "quote", lines: quote });
      continue;
    }

    const unordered = /^[-*+]\s+/.exec(trimmed);
    const ordered = /^\d+[.)]\s+/.exec(trimmed);
    if (unordered || ordered) {
      const marker = unordered ? /^[-*+]\s+/ : /^\d+[.)]\s+/;
      const items: string[] = [];
      while (index < lines.length) {
        const item = marker.exec(lines[index].trim());
        if (!item) break;
        items.push(lines[index].trim().slice(item[0].length));
        index += 1;
      }
      blocks.push({ type: "list", ordered: Boolean(ordered), items });
      continue;
    }

    const paragraph: string[] = [];
    while (index < lines.length) {
      const current = lines[index].trim();
      if (!current || BLOCK_START.test(current)) break;
      paragraph.push(current);
      index += 1;
    }
    if (paragraph.length) blocks.push({ type: "paragraph", text: paragraph.join(" ") });
  }

  return blocks;
}

function renderBlock(block: Block): ReactNode {
  switch (block.type) {
    case "heading": {
      const level = Math.min(block.level, 6);
      const Tag = `h${level}` as "h1";
      return <Tag>{renderInline(block.text)}</Tag>;
    }
    case "paragraph":
      return <p>{renderInline(block.text)}</p>;
    case "code":
      return (
        <pre>
          <code data-lang={block.lang || undefined}>{block.code}</code>
        </pre>
      );
    case "list": {
      const Tag = block.ordered ? "ol" : "ul";
      return <Tag>{block.items.map((item, index) => <li key={index}>{renderInline(item)}</li>)}</Tag>;
    }
    case "quote":
      return (
        <blockquote>
          {block.lines.map((line, index) => (
            <p key={index}>{renderInline(line)}</p>
          ))}
        </blockquote>
      );
    case "rule":
      return <hr />;
    default:
      return null;
  }
}

const INLINE_SOURCE = "(`[^`\\n]+`|\\*\\*[^*\\n]+\\*\\*|__[^_\\n]+__|\\*[^*\\n]+\\*|_[^_\\n]+_|\\[[^\\]\\n]+\\]\\([^)\\s]+\\))";

function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const inline = new RegExp(INLINE_SOURCE, "g");
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = inline.exec(text))) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const token = match[0];

    if (token.startsWith("`")) {
      nodes.push(<code key={key++}>{token.slice(1, -1)}</code>);
    } else if (token.startsWith("**") || token.startsWith("__")) {
      nodes.push(<strong key={key++}>{renderInline(token.slice(2, -2))}</strong>);
    } else if (token.startsWith("[")) {
      const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (link) {
        const href = safeHref(link[2]);
        nodes.push(
          href
            ? <a key={key++} href={href} target="_blank" rel="noreferrer">{renderInline(link[1])}</a>
            : <span key={key++}>{renderInline(link[1])}</span>,
        );
      }
    } else {
      nodes.push(<em key={key++}>{renderInline(token.slice(1, -1))}</em>);
    }

    last = match.index + token.length;
  }

  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function safeHref(value: string): string | undefined {
  const href = value.trim();
  return /^(https?:\/\/|mailto:|\/|#)/i.test(href) ? href : undefined;
}
