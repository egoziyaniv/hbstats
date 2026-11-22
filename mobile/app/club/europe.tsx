import { ScrollView, View, Text, Pressable, ActivityIndicator, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { rtlRow } from '@/lib/rtl';
import { useClubEurope } from '@/hooks/useClubHistory';
import { useTheme } from '@/contexts/ThemeContext';
import { Header } from '@/design-system/Header';
import { Card } from '@/design-system/Card';
import { BottomNav } from '@/design-system/BottomNav';
import { theme } from '@/design-system/theme';

const RESULT_BG = { W: '#059669', D: '#f59e0b', L: '#dc2626' } as const;
const RESULT_HE = { W: 'נ', D: 'ת', L: 'ה' } as const;
const fmt = (iso: string) => new Date(iso).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'Asia/Jerusalem' });

export default function ClubEuropeScreen() {
  const router = useRouter();
  const { brand } = useTheme();
  const { data, isLoading, refetch, isRefetching } = useClubEurope();
  const goBack = () => { if (router.canGoBack()) router.back(); else router.replace('/club' as any); };
  const campaigns = data?.campaigns ?? [];
  const t = campaigns.reduce((a, c) => ({ p: a.p + c.record.played, w: a.w + c.record.w, d: a.d + c.record.d, l: a.l + c.record.l, gf: a.gf + c.record.gf, ga: a.ga + c.record.ga }), { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 });
  const stats = [
    { v: String(campaigns.length), l: 'עונות' },
    { v: String(t.p), l: 'משחקים' },
    { v: `${t.w}-${t.d}-${t.l}`, l: 'נ-ת-ה' },
    { v: `${t.gf}:${t.ga}`, l: 'שערים' },
  ];
  return (
    <View style={{ flex: 1, backgroundColor: theme.canvas.start }}>
      <Header title="באר שבע באירופה" onBack={goBack} showBack />
      <ScrollView
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => refetch()} tintColor={brand.accent} />}
        contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 14 }}
      >
        {isLoading && !data ? (
          <View style={{ paddingVertical: 40, alignItems: 'center' }}><ActivityIndicator color={brand.accent} /></View>
        ) : (
          <>
            <View style={{ flexDirection: rtlRow(), gap: 8 }}>
              {stats.map((s) => (
                <View key={s.l} style={{ flex: 1, backgroundColor: brand.accent, borderRadius: 14, paddingVertical: 10, alignItems: 'center' }}>
                  <Text style={{ color: '#fff', fontSize: 17, fontWeight: '900' }}>{s.v}</Text>
                  <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 11, fontWeight: '700' }}>{s.l}</Text>
                </View>
              ))}
            </View>
            {campaigns.map((c) => (
              <Card key={c.season} pad={false}>
                <View style={{ paddingHorizontal: 14, paddingTop: 12, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: theme.ink[100], gap: 2 }}>
                  <Text style={{ color: theme.ink[900], fontSize: 16, fontWeight: '900', textAlign: 'right', writingDirection: 'rtl' }}>{c.season}</Text>
                  <Text style={{ color: theme.ink[500], fontSize: 12, fontWeight: '700', textAlign: 'right', writingDirection: 'rtl' }}>
                    {c.competitions.join(' · ')}{c.record.played ? ` · ${c.record.w}-${c.record.d}-${c.record.l}` : ''}
                  </Text>
                </View>
                {c.games.map((g, i) => (
                  <Pressable key={g.id} onPress={() => router.push(`/games/${g.id}` as any)}>
                    <View style={{ flexDirection: rtlRow(), alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 14, borderBottomWidth: i === c.games.length - 1 ? 0 : 1, borderBottomColor: theme.ink[100] }}>
                      <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: g.result ? RESULT_BG[g.result] : theme.ink[300] }}>
                        <Text style={{ color: '#fff', fontSize: 11.5, fontWeight: '900' }}>{g.result ? RESULT_HE[g.result] : '·'}</Text>
                      </View>
                      <View style={{ flex: 1, alignItems: 'flex-start' }}>
                        <Text style={{ color: theme.ink[900], fontSize: 14, fontWeight: '800', textAlign: 'right', writingDirection: 'rtl' }} numberOfLines={1}>{g.home ? 'נגד' : 'ב'} {g.opponent}</Text>
                        <Text style={{ color: theme.ink[500], fontSize: 11.5, textAlign: 'right', writingDirection: 'rtl' }} numberOfLines={1}>
                          {fmt(g.date)}{g.round ? ` · ${g.round}` : ''}{c.competitions.length > 1 ? ` · ${g.competition}` : ''}
                        </Text>
                      </View>
                      <Text style={{ color: theme.ink[900], fontSize: 16, fontWeight: '900' }}>
                        {g.goalsFor != null ? `${g.goalsFor}:${g.goalsAgainst}` : 'טרם'}{g.penalties ? ` (פנ׳ ${g.penalties})` : ''}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </Card>
            ))}
          </>
        )}
      </ScrollView>
      <BottomNav />
    </View>
  );
}
