import { ScrollView, View, Text, Pressable, ActivityIndicator, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { rtlRow } from '@/lib/rtl';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useAdminAnalyses } from '@/hooks/useAdmin';
import { openExternalUrl } from '@/lib/openExternal';
import { config } from '@/lib/config';
import { AdminHeader } from '@/design-system/AdminHeader';
import { Card } from '@/design-system/Card';
import { Section } from '@/design-system/Section';
import { theme } from '@/design-system/theme';
import type { AdminAnalysisItem } from '@shared/types/mobile-api';

const dateHe = (iso: string) => {
  const d = new Date(iso);
  return `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`;
};

function AnalysisRow({ a, last }: { a: AdminAnalysisItem; last: boolean }) {
  const router = useRouter();
  const { brand } = useTheme();
  const warn = a.unknownNumbers.length > 0 || a.scoreChanged || !a.bodyHe;
  return (
    <Pressable
      onPress={() => router.push(`/admin/analysis/${a.editorGameId}` as any)}
      style={{ paddingVertical: 12, paddingHorizontal: 14, borderBottomWidth: last ? 0 : 1, borderBottomColor: theme.ink[100] }}
    >
      <View style={{ flexDirection: rtlRow(), alignItems: 'center', gap: 8 }}>
        <View style={{ backgroundColor: a.kind === 'POST' ? brand.accent : theme.ink[700], borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 }}>
          <Text style={{ color: 'white', fontSize: 11, fontWeight: '800' }}>{a.kind === 'POST' ? 'אחרי' : 'לקראת'}</Text>
        </View>
        <Text style={{ flex: 1, color: theme.ink[900], fontSize: 14, fontWeight: '700', textAlign: 'right' }} numberOfLines={1}>{a.headline}</Text>
        <Text style={{ color: theme.ink[500], fontSize: 12 }}>{dateHe(a.gameDate)}</Text>
      </View>
      <Text style={{ color: theme.ink[500], fontSize: 12, marginTop: 4, textAlign: 'right' }} numberOfLines={2}>
        {a.titleHe || (a.bodyHe ? a.bodyHe.slice(0, 90) : `${a.facts.filter((f) => !f.removed).length} עובדות, אין עדיין טקסט`)}
      </Text>
      {warn ? (
        <Text style={{ color: '#B45309', fontSize: 12, marginTop: 4, textAlign: 'right' }}>
          {[!a.bodyHe ? 'אין טקסט' : null, a.scoreChanged ? 'התוצאה השתנתה מאז החישוב' : null, a.unknownNumbers.length ? `מספרים לא מגובים: ${a.unknownNumbers.join(', ')}` : null].filter(Boolean).join(' · ')}
        </Text>
      ) : null}
    </Pressable>
  );
}

export default function AdminScreen() {
  const { user } = useAuth();
  const { brand } = useTheme();
  const isAdmin = user?.role === 'ADMIN';
  const { data, isLoading, isError, refetch, isRefetching } = useAdminAnalyses(isAdmin);

  return (
    <View style={{ flex: 1, backgroundColor: theme.canvas.start }}>
      <AdminHeader title="ניהול" subtitle={user ? user.email : undefined} />
      {!isAdmin ? (
        <View style={{ marginTop: 20 }}>
          <Card>
            <Text style={{ textAlign: 'center', color: theme.ink[500], padding: 12 }}>האזור הזה פתוח למנהלים בלבד.</Text>
          </Card>
        </View>
      ) : isLoading && !data ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={brand.accent} /></View>
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingTop: 16, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => refetch()} tintColor={brand.accent} />}
        >
          {isError ? (
            <View style={{ marginBottom: 16 }}>
              <Card>
                <Text style={{ textAlign: 'center', color: theme.ink[500] }}>הטעינה נכשלה. משכו למטה לנסות שוב.</Text>
              </Card>
            </View>
          ) : null}

          <Section title={`ניתוחי משחק ממתינים לאישור${data ? ` (${data.counts.DRAFT})` : ''}`}>
            <Card pad={false}>
              {data && data.drafts.length ? (
                data.drafts.map((a, i) => <AnalysisRow key={a.id} a={a} last={i === data.drafts.length - 1} />)
              ) : (
                <Text style={{ textAlign: 'center', color: theme.ink[500], padding: 16 }}>אין ניתוחים שממתינים לאישור.</Text>
              )}
            </Card>
          </Section>

          <Section title={`פורסמו לאחרונה${data ? ` (${data.counts.PUBLISHED} סה"כ)` : ''}`}>
            <Card pad={false}>
              {data && data.published.length ? (
                data.published.map((a, i) => <AnalysisRow key={a.id} a={a} last={i === data.published.length - 1} />)
              ) : (
                <Text style={{ textAlign: 'center', color: theme.ink[500], padding: 16 }}>עוד לא פורסמו ניתוחים.</Text>
              )}
            </Card>
          </Section>

          <Section title="כלים נוספים">
            <Card>
              <Text style={{ color: theme.ink[700], fontSize: 13, textAlign: 'right', marginBottom: 10 }}>
                שאר כלי הניהול (משחקים, שחקנים, סריקות, תוכן) זמינים בממשק המלא באתר.
              </Text>
              <Pressable
                onPress={() => openExternalUrl(`${config.apiBaseUrl.replace(/\/$/, '')}/admin`)}
                style={{ backgroundColor: brand.accent, borderRadius: 10, paddingVertical: 11, alignItems: 'center' }}
              >
                <Text style={{ color: 'white', fontWeight: '800' }}>פתח את ממשק הניהול באתר</Text>
              </Pressable>
            </Card>
          </Section>
        </ScrollView>
      )}
    </View>
  );
}
