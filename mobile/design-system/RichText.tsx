import { View, Text } from 'react-native';

// In-app link targets (screens that exist in the app). Other paths render as plain text.
const IN_APP = /^\/(games|players|teams|club)\/[^/\s]+$/;
const INLINE = /(\*\*[^*]+\*\*|\[[^\]]+\]\(\/[^)\s]+\))/g;

/** One paragraph: **bold** and [text](/games/<id>) links (tappable when the screen exists). */
export function RichText({ text, color, onLink, size = 15, lineHeight = 22 }: {
  text: string; color: string; onLink: (path: string) => void; size?: number; lineHeight?: number;
}) {
  const parts = text.split(INLINE);
  return (
    <Text style={{ color, fontSize: size, lineHeight, writingDirection: 'rtl', textAlign: 'right' }}>
      {parts.map((part, i) => {
        const bold = part.match(/^\*\*([^*]+)\*\*$/);
        if (bold) return <Text key={i} style={{ fontWeight: '800' }}>{bold[1]}</Text>;
        const link = part.match(/^\[([^\]]+)\]\((\/[^)\s]+)\)$/);
        if (link) {
          return IN_APP.test(link[2])
            ? <Text key={i} style={{ fontWeight: '800', textDecorationLine: 'underline' }} onPress={() => onLink(link[2])}>{link[1]}</Text>
            : <Text key={i}>{link[1]}</Text>;
        }
        return <Text key={i}>{part}</Text>;
      })}
    </Text>
  );
}

/** Editorial prose: blank-line paragraphs and "## " subheadings, each paragraph via RichText. */
export function RichProse({ text, color, headingColor, onLink }: {
  text: string; color: string; headingColor: string; onLink: (path: string) => void;
}) {
  const blocks = text.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  return (
    <View style={{ gap: 14 }}>
      {blocks.map((b, i) =>
        b.startsWith('## ') ? (
          <Text key={i} style={{ color: headingColor, fontSize: 17, fontWeight: '900', textAlign: 'right', writingDirection: 'rtl' }}>{b.slice(3)}</Text>
        ) : (
          <RichText key={i} text={b} color={color} onLink={onLink} lineHeight={26} />
        ),
      )}
    </View>
  );
}
