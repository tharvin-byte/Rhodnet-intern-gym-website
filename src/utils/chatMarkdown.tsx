import React from 'react';

interface ChatMarkdownProps {
  content: string;
  compact?: boolean;
  isStreaming?: boolean;
}

const renderInline = (text: string, keyPrefix: string): React.ReactNode[] => {
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={key} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={key} className="italic text-zinc-200">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={key}
          className="px-1.5 py-0.5 mx-0.5 rounded-md bg-white/[0.08] border border-white/10 text-[#fb923c] font-mono text-[0.85em]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
};

export const ChatMarkdown: React.FC<ChatMarkdownProps> = ({
  content,
  compact = false,
  isStreaming = false,
}) => {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      blocks.push(
        <pre
          key={`code-${blocks.length}`}
          className="my-2 p-3 rounded-xl bg-[#09090d] border border-white/10 overflow-x-auto text-xs font-mono text-zinc-200 leading-relaxed"
        >
          <code>{codeLines.join('\n')}</code>
        </pre>
      );
      continue;
    }

    // Horizontal divider
    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      blocks.push(<hr key={`hr-${blocks.length}`} className="my-2.5 border-white/10" />);
      i += 1;
      continue;
    }

    // Headings (#, ##, ###)
    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const headingText = headingMatch[2];
      blocks.push(
        <h4
          key={`h-${blocks.length}`}
          className={
            compact
              ? 'font-bold text-white text-xs sm:text-sm tracking-tight pt-1'
              : level === 1
              ? 'font-bold text-white text-base sm:text-lg tracking-tight pt-1.5'
              : level === 2
              ? 'font-bold text-white text-[15px] tracking-tight pt-1.5'
              : 'font-semibold text-[#fb923c] text-xs uppercase tracking-wider pt-1.5'
          }
        >
          {renderInline(headingText, `h-${blocks.length}`)}
        </h4>
      );
      i += 1;
      continue;
    }

    // Blockquote (> )
    if (trimmed.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={`q-${blocks.length}`}
          className="pl-3 py-1 border-l-2 border-[#f97316]/70 bg-[#f97316]/[0.05] rounded-r-lg text-zinc-300 text-xs sm:text-sm leading-relaxed"
        >
          {renderInline(quoteLines.join(' '), `q-${blocks.length}`)}
        </blockquote>
      );
      continue;
    }

    // Unordered list (- , * , • )
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ul key={`ul-${blocks.length}`} className={compact ? 'space-y-1 my-1' : 'space-y-1.5 my-1'}>
          {items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
              <span
                className="w-1.5 h-1.5 rounded-full bg-[#f97316] shrink-0 mt-[0.55em]"
                aria-hidden="true"
              />
              <span className="flex-1 min-w-0">{renderInline(item, `ul-${blocks.length}-${idx}`)}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list (1. , 2. )
    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: { num: string; text: string }[] = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        const m = lines[i].trim().match(/^(\d+)[.)]\s+(.+)$/);
        if (m) items.push({ num: m[1], text: m[2] });
        i += 1;
      }
      blocks.push(
        <ol key={`ol-${blocks.length}`} className={compact ? 'space-y-1.5 my-1' : 'space-y-2 my-1'}>
          {items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
              <span className="w-5 h-5 rounded-md bg-white/[0.07] border border-white/10 text-[#fb923c] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                {item.num}
              </span>
              <span className="flex-1 min-w-0">
                {renderInline(item.text, `ol-${blocks.length}-${idx}`)}
              </span>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Regular paragraph (group contiguous non-structural lines)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i].trim();
      if (
        !cur ||
        cur.startsWith('```') ||
        cur.startsWith('> ') ||
        /^(#{1,3})\s+/.test(cur) ||
        /^[-*•]\s+/.test(cur) ||
        /^\d+[.)]\s+/.test(cur) ||
        /^(-{3,}|\*{3,})$/.test(cur)
      ) {
        break;
      }
      paraLines.push(cur);
      i += 1;
    }

    blocks.push(
      <p key={`p-${blocks.length}`} className={compact ? 'leading-relaxed' : 'leading-[1.7]'}>
        {renderInline(paraLines.join(' '), `p-${blocks.length}`)}
      </p>
    );
  }

  return (
    <div className={compact ? 'space-y-1.5 text-xs sm:text-[13px]' : 'space-y-2.5 text-[14px] sm:text-[15px] text-zinc-200'}>
      {blocks}
      {isStreaming && (
        <span
          className="inline-block w-2 h-4 ml-1 align-middle bg-[#f97316] rounded-[2px] animate-pulse"
          aria-hidden="true"
        />
      )}
    </div>
  );
};
