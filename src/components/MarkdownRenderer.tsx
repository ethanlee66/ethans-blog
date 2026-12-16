import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { parseMarkdown, type InlineNode, type MarkdownBlock } from "../utils/markdown";
import { tokenizeCodeLine } from "../utils/syntax";

interface MarkdownRendererProps {
  body: string;
}

function renderInlineNodes(nodes: InlineNode[]) {
  return nodes.map((node, index) => {
    switch (node.type) {
      case "text":
        return <span key={index}>{node.value}</span>;
      case "strong":
        return (
          <strong key={index} className="font-semibold text-ink">
            {node.value}
          </strong>
        );
      case "em":
        return (
          <em key={index} className="italic">
            {node.value}
          </em>
        );
      case "code":
        return (
          <code key={index} className="inline-code">
            {node.value}
          </code>
        );
      case "link":
        return (
          <a
            key={index}
            href={node.href}
            target={node.href.startsWith("http") ? "_blank" : undefined}
            rel={node.href.startsWith("http") ? "noreferrer noopener" : undefined}
          >
            {node.label}
          </a>
        );
      case "image":
        return (
          <img
            key={index}
            src={node.src}
            alt={node.alt}
            title={node.title}
            className="inline-image"
            loading="lazy"
            decoding="async"
          />
        );
    }
  });
}

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard
      .writeText(code)
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => {
        setCopied(false);
      });
  };

  const lines = code.split("\n");

  return (
    <div className="code-surface my-5 overflow-hidden">
      <div className="flex items-center justify-between border-b border-line-subtle px-3.5 py-2">
        <span className="font-mono text-scale-xs font-medium uppercase tracking-wide text-ink-muted">
          {lang}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="复制代码"
          className="ctrl-sm inline-flex items-center gap-1.5 rounded px-2 text-scale-xs font-medium text-ink-secondary transition-colors hover:bg-subtle hover:text-ink cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-ok" aria-hidden="true" />
              <span className="text-ok">已复制</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>复制</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-scale-sm leading-relaxed">
        <code>
          {lines.map((line, lineIdx) => (
            <div key={lineIdx} className="min-h-[1.45em]">
              {tokenizeCodeLine(line, lang).map((tok, tokIdx) =>
                tok.type === "plain" ? (
                  <span key={tokIdx}>{tok.value}</span>
                ) : (
                  <span key={tokIdx} className={`tok-${tok.type}`}>
                    {tok.value}
                  </span>
                )
              )}
            </div>
          ))}
        </code>
      </pre>
    </div>
  );
}

function renderBlock(block: MarkdownBlock, index: number) {
  switch (block.type) {
    case "heading":
      return block.level === 2 ? (
        <h2 key={index} id={block.id}>
          {block.text}
        </h2>
      ) : (
        <h3 key={index} id={block.id}>
          {block.text}
        </h3>
      );
    case "paragraph":
      return <p key={index}>{renderInlineNodes(block.children)}</p>;
    case "image": {
      const caption = block.title?.trim() || block.alt.trim();
      return (
        <figure key={index} className="article-figure">
          <img
            src={block.src}
            alt={block.alt}
            title={block.title}
            loading="lazy"
            decoding="async"
          />
          {caption && <figcaption>{caption}</figcaption>}
        </figure>
      );
    }
    case "blockquote":
      return <blockquote key={index}>{renderInlineNodes(block.children)}</blockquote>;
    case "list":
      return block.ordered ? (
        <ol key={index}>
          {block.items.map((item, idx) => (
            <li key={idx}>{renderInlineNodes(item)}</li>
          ))}
        </ol>
      ) : (
        <ul key={index}>
          {block.items.map((item, idx) => (
            <li key={idx}>{renderInlineNodes(item)}</li>
          ))}
        </ul>
      );
    case "code":
      return <CodeBlock key={index} lang={block.lang} code={block.code} />;
    case "hr":
      return <hr key={index} />;
  }
}

export function MarkdownRenderer({ body }: MarkdownRendererProps) {
  const { blocks } = parseMarkdown(body);
  return <div className="article-prose">{blocks.map(renderBlock)}</div>;
}
