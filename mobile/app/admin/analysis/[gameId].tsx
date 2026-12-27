import { ScrollView, View, Text, Pressable, ActivityIndicator, TextInput, Switch, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { rtlRow } from '@/lib/rtl';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useAdminGameAnalyses, useGenerateAnalysis, useSaveAnalysis } from '@/hooks/useAdmin';
import { AdminHeader } from '@/design-system/AdminHeader';
import { Card } from '@/design-system/Card';
import { theme } from '@/design-system/theme';
import type { AdminAnalysisItem } from '@shared/types/mobile-api';

const errorText = (e: unknown) => {
  const body = (e as { body?: { error?: string } } | null)?.body;
  return body?.error || 'הפעולה נכשלה. נסו שוב.';
};

function Button({ label, onPress, kind = 'primary', busy, disabled }: { label: string; onPress: () => void; kind?: 'primary' | 'ghost' | 'danger'; busy?: boolean; disabled?: boolean }) {
  const { brand } = useTheme();
  const bg = kind === 'primary' ? brand.accent : kind === 'danger' ? '#7F1D1D' : 'white';
  const fg = kind === 'ghost' ? theme.ink[900] : 'white';
  return (
    <Pressable
      onPress={onPress}
      disabled={busy || disabled}
      style={{ flexGrow: 1, flexBasis: '45%', backgroundColor: bg, borderWidth: kind === 'ghost' ? 1 : 0, borderColor: theme.ink[200], borderRadius: 10, paddingVertical: 11, alignItems: 'center', opacity: disabled ? 0.5 : 1 }}
    >
      {busy ? <ActivityIndicator color={fg} /> : <Text style={{ color: fg, fontWeight: '800' }}>{label}</Text>}
    </Pressable>
  );
}

function Piece({ a, gameId }: { a: AdminAnalysisItem; gameId: string }) {
  const { brand } = useTheme();
  const save = useSaveAnalysis(gameId);
  const generate = useGenerateAnalysis(gameId);
  const [title, setTitle] = useState(a.titleHe);
  const [body, setBody] = useState(a.bodyHe);
  const [removed, setRemoved] = useState<Set<string>>(new Set(a.facts.map((f, i) => (f.removed ? `${i}` : '')).filter(Boolean)));

  // A save / rewrite / rebuild returns fresh rows — take them in.
  useEffect(() => {
    setTitle(a.titleHe);
    setBody(a.bodyHe);
    setRemoved(new Set(a.facts.map((f, i) => (f.removed ? `${i}` : '')).filter(Boolean)));
  }, [a.updatedAt, a.titleHe, a.bodyHe, a.facts]);

  const dirty = title !== a.titleHe || body !== a.bodyHe
    || a.facts.some((f, i) => !!f.removed !== removed.has(`${i}`));
  const run = (status?: 'DRAFT' | 'PUBLISHED') =>
    save.mutate(
      { id: a.id, titleHe: title, bodyHe: body, removedKeys: Array.from(removed), status },
      { onError: (e) => Alert.alert('שגיאה', errorText(e)), onSuccess: () => status && Alert.alert(status === 'PUBLISHED' ? 'פורסם' : 'הוחזר לטיוטה') },
    );
  const rewrite = () => {
    const go = () => generate.mutate({ mode: 'rewrite', id: a.id }, { onError: (e) => Alert.alert('שגיאה', errorText(e)) });
    if (!dirty) return go();
    // Rewriting works from the stored fact choices — save the ticks first.
    save.mutate({ id: a.id, removedKeys: Array.from(removed) }, { onSuccess: go, onError: (e) => Alert.alert('שגיאה', errorText(e)) });
  };

  const published = a.status === 'PUBLISHED';
  return (
    <View style={{ marginBottom: 18 }}>
      <Card>
        <View style={{ flexDirection: rtlRow(), alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <View style={{ backgroundColor: a.kind === 'POST' ? brand.accent : theme.ink[700], borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 }}>
            <Text style={{ color: 'white', fontSize: 11, fontWeight: '800' }}>{a.kind === 'POST' ? 'אחרי המשחק' : 'לקראת המשחק'}</Text>
          </View>
          <Text style={{ flex: 1, color: theme.ink[900], fontSize: 15, fontWeight: '800', textAlign: 'right' }} numberOfLines={2}>{a.headline}</Text>
          <View style={{ backgroundColor: published ? '#DCFCE7' : '#FEF3C7', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 }}>
            <Text style={{ color: published ? '#166534' : '#92400E', fontSize: 11, fontWeight: '800' }}>{published ? 'פורסם' : 'טיוטה'}</Text>
          </View>
        </View>

        {a.scoreChanged ? <Text style={{ color: '#B45309', fontSize: 12, textAlign: 'right', marginBottom: 6 }}>התוצאה השתנתה מאז החישוב — {published ? 'כדי לחשב מחדש, בטלו קודם את הפרסום.' : 'כדאי לחשב מחדש.'}</Text> : null}
        {a.unknownNumbers.length ? (
          <Text style={{ color: '#B45309', fontSize: 12, textAlign: 'right', marginBottom: 6 }}>
            מספרים בטקסט שאינם מופיעים בעובדות: {a.unknownNumbers.join(', ')}
          </Text>
        ) : null}

        <Text style={{ color: theme.ink[700], fontSize: 13, fontWeight: '700', textAlign: 'right', marginBottom: 6 }}>כותרת</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="כותרת"
          style={{ borderWidth: 1, borderColor: theme.ink[200], borderRadius: 10, padding: 10, fontSize: 15, color: theme.ink[900], textAlign: 'right', writingDirection: 'rtl', marginBottom: 12 }}
        />
        <Text style={{ color: theme.ink[700], fontSize: 13, fontWeight: '700', textAlign: 'right', marginBottom: 6 }}>טקסט</Text>
        <TextInput
          value={body}
          onChangeText={setBody}
          multiline
          placeholder={a.facts.length ? 'אין עדיין טקסט — לחצו "כתוב מחדש"' : 'אין עובדות'}
          style={{ borderWidth: 1, borderColor: theme.ink[200], borderRadius: 10, padding: 10, minHeight: 180, fontSize: 14, lineHeight: 21, color: theme.ink[900], textAlign: 'right', writingDirection: 'rtl', textAlignVertical: 'top', marginBottom: 14 }}
        />

        <Text style={{ color: theme.ink[700], fontSize: 13, fontWeight: '700', textAlign: 'right', marginBottom: 4 }}>
          עובדות ({a.facts.length - removed.size} מתוך {a.facts.length} נבחרו)
        </Text>
        <Text style={{ color: theme.ink[500], fontSize: 12, textAlign: 'right', marginBottom: 8 }}>
          הורידו סימון מעובדה כדי שלא תיכנס לטקסט, ואז "כתוב מחדש".
        </Text>
        {a.facts.map((f, i) => {
          const on = !removed.has(`${i}`);
          return (
            <View key={`${f.key}-${i}`} style={{ flexDirection: rtlRow(), alignItems: 'flex-start', gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: theme.ink[100] }}>
              <Switch
                value={on}
                onValueChange={(v) => setRemoved((prev) => { const n = new Set(prev); if (v) n.delete(`${i}`); else n.add(`${i}`); return n; })}
                trackColor={{ true: brand.accent, false: theme.ink[200] }}
              />
              <View style={{ flex: 1 }}>
                <Text style={{ color: on ? theme.ink[900] : theme.ink[300], fontSize: 13, lineHeight: 19, textAlign: 'right' }}>{f.textHe}</Text>
                <Text style={{ color: theme.ink[500], fontSize: 11, marginTop: 2, textAlign: 'right' }}>
                  {f.coverageHe} · נדירות {Math.round(f.rarity * 100)}
                </Text>
              </View>
            </View>
          );
        })}

        <View style={{ flexDirection: rtlRow(), flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
          <Button label="שמור" kind="ghost" onPress={() => run()} busy={save.isPending && !save.variables?.status} disabled={!dirty} />
          <Button label="כתוב מחדש" kind="ghost" onPress={rewrite} busy={generate.isPending} />
          {published ? (
            <Button label="בטל פרסום" kind="danger" onPress={() => run('DRAFT')} busy={save.isPending && save.variables?.status === 'DRAFT'} />
          ) : (
            <Button label="אשר ופרסם" onPress={() => run('PUBLISHED')} busy={save.isPending && save.variables?.status === 'PUBLISHED'} disabled={!body.trim()} />
          )}
        </View>
      </Card>
    </View>
  );
}

export default function AdminAnalysisScreen() {
  const { gameId } = useLocalSearchParams<{ gameId: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { brand } = useTheme();
  const { data, isLoading, isError, refetch } = useAdminGameAnalyses(String(gameId));
  const generate = useGenerateAnalysis(String(gameId));

  const rebuild = () =>
    Alert.alert('חישוב מחדש', 'העובדות והטקסט של הטיוטות יחושבו מחדש. ניתוח שכבר פורסם לא ישתנה. להמשיך?', [
      { text: 'ביטול', style: 'cancel' },
      { text: 'חשב מחדש', onPress: () => generate.mutate({ mode: 'rebuild' }, { onSuccess: (r) => r.message && Alert.alert('חישוב מחדש', r.message), onError: (e) => Alert.alert('שגיאה', errorText(e)) }) },
    ]);

  if (user?.role !== 'ADMIN') {
    return (
      <View style={{ flex: 1, backgroundColor: theme.canvas.start }}>
        <AdminHeader title="ניתוח משחק" />
        <Text style={{ textAlign: 'center', color: theme.ink[500], padding: 24 }}>האזור הזה פתוח למנהלים בלבד.</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: theme.canvas.start }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <AdminHeader title="ניתוח משחק" subtitle="אישור, עריכה ופרסום" />
      {isLoading && !data ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={brand.accent} /></View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingTop: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
          {isError ? (
            <Pressable onPress={() => refetch()}><Text style={{ textAlign: 'center', color: theme.ink[500], padding: 16 }}>הטעינה נכשלה — הקישו לנסות שוב.</Text></Pressable>
          ) : null}
          {data?.analyses.length === 0 ? (
            <Text style={{ textAlign: 'center', color: theme.ink[500], padding: 16 }}>אין עדיין ניתוח למשחק הזה.</Text>
          ) : null}
          {data?.analyses.map((a) => <Piece key={a.id} a={a} gameId={String(gameId)} />)}
          <View style={{ paddingHorizontal: 16, gap: 10 }}>
            <Button label={generate.isPending ? 'מחשב…' : 'חשב מחדש את העובדות'} kind="ghost" onPress={rebuild} busy={generate.isPending} />
            <Button label="לדף המשחק" kind="ghost" onPress={() => router.push(`/games/${gameId}` as any)} />
          </View>
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}
