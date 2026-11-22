import Link from 'next/link';
import type { ReactNode } from 'react';

// Light prose renderer for editorial text (club history pages): blank-line paragraphs,
// "## " subheadings, **bold**, and [text](/path) links — in-site links only, so editors
// can point a sentence at a game, season or coach page. Anything else renders as text.
const INLINE = /(\*\*[^*]+\*\*|\[[^\]]+\]\(\/[^)\s]*\))/g;

function inline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    const bold = part.match(/^\*\*([^*]+)\*\*$/);
    if (bold) return <strong key={i} className="font-black text-stone-900">{bold[1]}</strong>;
    const link = part.match(/^\[([^\]]+)\]\((\/[^)\s]*)\)$/);
    if (link) {
      return (
        <Link key={i} href={link[2]} className="font-bold text-[var(--accent)] underline decoration-[var(--accent)]/30 underline-offset-4 hover:decoration-[var(--accent)]">
          {link[1]}
        </Link>
      );
    }
    return part;
  });
}

export function RichProse({ text }: { text: string }) {
  const blocks = text.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className="space-y-5 leading-loose text-stone-800">
      {blocks.map((block, i) =>
        block.startsWith('## ') ? (
          <h2 key={i} className="pt-2 text-xl font-black text-stone-900">{inline(block.slice(3))}</h2>
        ) : (
          <p key={i} className="whitespace-pre-line">{inline(block)}</p>
        ),
      )}
    </div>
  );
}
