// Minimal, dependency-free Markdown renderer for Claude's advice.
// Supports: #/##/### headings, - and * bullet lists, 1. ordered lists,
// **bold**, *italic*, `code`, and paragraphs.

function renderInline(text, keyPrefix) {
  const nodes = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let last = 0;
  let match;
  let i = 0;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const token = match[0];
    const key = `${keyPrefix}-${i++}`;
    if (token.startsWith('**')) nodes.push(<strong key={key}>{token.slice(2, -2)}</strong>);
    else if (token.startsWith('`')) nodes.push(<code key={key}>{token.slice(1, -1)}</code>);
    else nodes.push(<em key={key}>{token.slice(1, -1)}</em>);
    last = match.index + token.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

export default function Markdown({ text }) {
  if (!text) return null;
  const lines = text.split('\n');
  const blocks = [];
  let list = null; // { type: 'ul'|'ol', items: [] }
  let para = [];

  const flushPara = () => {
    if (para.length) {
      blocks.push({ type: 'p', text: para.join(' ') });
      para = [];
    }
  };
  const flushList = () => {
    if (list) {
      blocks.push(list);
      list = null;
    }
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      flushPara();
      flushList();
      continue;
    }
    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    const bullet = line.match(/^\s*[-*]\s+(.*)$/);
    const ordered = line.match(/^\s*\d+\.\s+(.*)$/);
    if (heading) {
      flushPara();
      flushList();
      blocks.push({ type: `h${heading[1].length}`, text: heading[2] });
    } else if (bullet) {
      flushPara();
      if (!list || list.type !== 'ul') {
        flushList();
        list = { type: 'ul', items: [] };
      }
      list.items.push(bullet[1]);
    } else if (ordered) {
      flushPara();
      if (!list || list.type !== 'ol') {
        flushList();
        list = { type: 'ol', items: [] };
      }
      list.items.push(ordered[1]);
    } else {
      flushList();
      para.push(line.trim());
    }
  }
  flushPara();
  flushList();

  return (
    <div className="markdown">
      {blocks.map((b, idx) => {
        if (b.type === 'h1') return <h2 key={idx}>{renderInline(b.text, `h${idx}`)}</h2>;
        if (b.type === 'h2') return <h3 key={idx}>{renderInline(b.text, `h${idx}`)}</h3>;
        if (b.type === 'h3') return <h4 key={idx}>{renderInline(b.text, `h${idx}`)}</h4>;
        if (b.type === 'p') return <p key={idx}>{renderInline(b.text, `p${idx}`)}</p>;
        const Tag = b.type === 'ol' ? 'ol' : 'ul';
        return (
          <Tag key={idx}>
            {b.items.map((it, j) => (
              <li key={j}>{renderInline(it, `li${idx}-${j}`)}</li>
            ))}
          </Tag>
        );
      })}
    </div>
  );
}
