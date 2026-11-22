import { ScrollView, View, Text, Pressable, ActivityIndicator, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { useClubTimeline } from '@/hooks/useClubHistory';
import { useTheme } from '@/contexts/ThemeContext';
import { Header } from '@/design-system/Header';
import { BottomNav } from '@/design-system/BottomNav';
import { theme } from '@/design-system/theme';
import type { ClubTimelineItem } from '@shared/types/mobile-api';

/** Only game moments open a screen; other site paths (history pages) have no app screen. */
const appRoute = (link: string | null) => (link && /^\/games\/[^/]+$/.test(link) ? link : null);

function MomentCard({ item, onPress }: { item: ClubTimelineItem; onPress?: () => void }) {
  const { brand } = useTheme();
  const body = (
    <View style={{ backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: theme.ink[100], padding: 14, gap: 6 }}>
      <Text style={{ textAlign: 'right', writingDirection: 'rtl' }}>
        <Text style={{ color: brand.accent, fontSize: 20, fontWeight: '900' }}>{item.year}  </Text>
        <Text style={{ color: theme.ink[900], fontSize: 16, fontWeight: '900' }}>{item.title}</Text>
      </Text>
      <Text style={{ color: theme.ink[700], fontSize: 14, lineHeight: 22, textAlign: 'right', writingDirection: 'rtl' }}>{item.text}</Text>
      {item.score ? <Text style={{ color: theme.ink[500], fontSize: 12.5, fontWeight: '700', textAlign: 'right', writingDirection: 'rtl' }}>{item.score}</Text> : null}
      {onPress ? <Text style={{ color: brand.accent, fontSize: 13, fontWeight: '800', textAlign: 'right' }}>למשחק ←</Text> : null}
    </View>
  );
  return onPress ? <Pressable onPress={onPress}>{body}</Pressable> : body;
}

export default function ClubTimelineScreen() {
  const router = useRouter();
  const { brand } = useTheme();
  const { data, isLoading, refetch, isRefetching } = useClubTimeline();
  const goBack = () => { if (router.canGoBack()) router.back(); else router.replace('/club' as any); };
  const items = data?.items ?? [];
  return (
    <View style={{ flex: 1, backgroundColor: theme.canvas.start }}>
      <Header title="רגעים מכוננים" onBack={goBack} showBack />
      <ScrollView
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => refetch()} tintColor={brand.accent} />}
        contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 12 }}
      >
        <Text style={{ color: theme.ink[700], fontSize: 13.5, lineHeight: 21, textAlign: 'right', writingDirection: 'rtl' }}>
          הרגעים שעיצבו את הפועל באר שבע, מ-1949 ועד היום. לחיצה על רגע מובילה למשחק עצמו.
        </Text>
        {isLoading && !data ? (
          <View style={{ paddingVertical: 40, alignItems: 'center' }}><ActivityIndicator color={brand.accent} /></View>
        ) : (
          items.map((item, i) => {
            const route = appRoute(item.link);
            return <MomentCard key={`${item.year}-${i}`} item={item} onPress={route ? () => router.push(route as any) : undefined} />;
          })
        )}
      </ScrollView>
      <BottomNav />
    </View>
  );
}
