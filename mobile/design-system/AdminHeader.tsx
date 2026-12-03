import { View, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { rtlRow } from '@/lib/rtl';
import { useTheme } from '@/contexts/ThemeContext';
import { BackButton } from './BackButton';

/** The admin screens' top bar: back, title, optional subtitle. */
export function AdminHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { brand } = useTheme();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/' as any));
  return (
    <LinearGradient colors={[brand.accent, brand.accentDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingTop: insets.top + 8 }}>
      <View style={{ paddingHorizontal: 20, paddingVertical: 14 }}>
        <View style={{ flexDirection: rtlRow(), alignItems: 'center', justifyContent: 'space-between' }}>
          <BackButton onPress={goBack} />
          <View style={{ alignItems: 'center', flex: 1 }}>
            <Text style={{ color: 'white', fontSize: 20, fontWeight: '800' }} numberOfLines={1}>{title}</Text>
            {subtitle ? <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12, marginTop: 2 }} numberOfLines={1}>{subtitle}</Text> : null}
          </View>
          <View style={{ width: 40 }} />
        </View>
      </View>
    </LinearGradient>
  );
}
