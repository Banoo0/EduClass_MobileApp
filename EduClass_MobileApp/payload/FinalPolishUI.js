import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNetworkState } from 'expo-network';
import { useAppTheme } from '../context/ThemeContext';

export function useOffline() {
  const state = useNetworkState();
  const [webOffline, setWebOffline] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const update = () => setWebOffline(window.navigator.onLine === false);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  return Platform.OS === 'web' ? webOffline : state.isConnected === false || state.isInternetReachable === false;
}

// An inline status row does not cover the floating dock, pet, or input.
export function ScreenStatus({ onRefresh, refreshing = false }) {
  const offline = useOffline();
  const { colors } = useAppTheme();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const lock = useRef(false);
  const showRefresh = Platform.OS === 'web' && typeof onRefresh === 'function';
  async function refresh() {
    if (lock.current || refreshing || offline) return;
    lock.current = true; setBusy(true); setFailed(false);
    try { await onRefresh(); } catch { setFailed(true); }
    finally { lock.current = false; setBusy(false); }
  }
  if (!offline && !showRefresh && !failed) return null;
  return <View style={{ paddingHorizontal: 16, paddingBottom: 6, gap: 5 }}>
    {offline ? <View accessibilityRole="alert" style={[s.banner, { backgroundColor: colors.cardAlt, borderColor: colors.border }]}>
      <Ionicons name="cloud-offline-outline" size={18} color={colors.warning} />
      <Text style={{ flex: 1, color: colors.text, fontSize: 12, fontWeight: '600' }}>Koneksi terputus. Sebagian data mungkin belum diperbarui.</Text>
    </View> : null}
    {showRefresh ? <Pressable accessibilityRole="button" accessibilityLabel="Muat ulang data" disabled={busy || refreshing || offline} onPress={refresh} style={[s.refresh, { opacity: offline ? 0.5 : 1 }]}>
      {busy || refreshing ? <ActivityIndicator size="small" color={colors.accentText || colors.primary} /> : <Ionicons name="refresh-outline" size={16} color={colors.accentText || colors.primary} />}
      <Text style={{ color: colors.accentText || colors.primary, fontWeight: '700', fontSize: 12 }}>{busy || refreshing ? 'Memperbarui…' : 'Muat ulang'}</Text>
    </Pressable> : null}
    {failed ? <Text accessibilityRole="alert" style={{ color: colors.danger, fontSize: 12 }}>Gagal memperbarui data. Coba lagi.</Text> : null}
  </View>;
}

function Block({ width, height, colors, round = 7 }) {
  return <View style={{ width, height, borderRadius: round, backgroundColor: colors.border }} />;
}
export function ScreenSkeleton({ variant = 'list', count = 3 }) {
  const { colors } = useAppTheme();
  const card = { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: 16, padding: 14, gap: 10 };
  return <View pointerEvents="none" accessibilityLabel="Memuat data" accessibilityState={{ busy: true }} style={{ alignSelf: 'stretch', paddingHorizontal: variant === 'dashboard' ? 16 : 0, paddingVertical: 10, gap: 10 }}>
    {variant === 'dashboard' ? <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Block width={54} height={54} round={27} colors={colors} /><View style={{ flex: 1, gap: 9 }}><Block width="62%" height={18} colors={colors} /><Block width="42%" height={11} colors={colors} /></View></View>
      <View style={[card, { flexDirection: 'row', alignItems: 'center', paddingVertical: 20 }]}><Block width={72} height={72} round={36} colors={colors} /><View style={{ flex: 1, gap: 10 }}><Block width="75%" height={14} colors={colors} /><Block width="54%" height={20} colors={colors} /></View></View>
      {[0,1].map(i => <View key={i} style={{ flexDirection: 'row', gap: 10 }}>{[0,1].map(j => <View key={j} style={[card, { flex: 1 }]}><Block width={26} height={26} colors={colors} /><Block width="40%" height={20} colors={colors} /><Block width="80%" height={10} colors={colors} /></View>)}</View>)}
    </> : null}
    {Array.from({ length: variant === 'dashboard' ? 1 : count }, (_, i) => <View key={i} style={[card, { flexDirection: variant === 'inbox' ? 'row' : 'column', alignItems: variant === 'inbox' ? 'center' : 'stretch' }]}>
      {variant === 'inbox' ? <Block width={44} height={44} round={22} colors={colors} /> : null}
      <View style={{ flex: variant === 'inbox' ? 1 : undefined, gap: 9 }}><Block width={i % 2 ? '54%' : '72%'} height={14} colors={colors} /><Block width="88%" height={11} colors={colors} /><Block width="42%" height={10} colors={colors} /></View>
    </View>)}
  </View>;
}

// Feedback stays in the current screen and never takes over navigation.
export function ActionToast({ message, tone = 'success' }) {
  const { colors } = useAppTheme();
  const [visible, setVisible] = useState(false);
  const text = typeof message === 'string' ? message : message?.text;
  const kind = message?.tone || tone;
  useEffect(() => {
    setVisible(!!text);
    if (!text) return;
    const timeout = setTimeout(() => setVisible(false), 3500);
    return () => clearTimeout(timeout);
  }, [message, text]);
  if (!visible || !text) return null;
  const accent = kind === 'error' ? colors.danger : colors.success;
  return <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={[s.banner, { backgroundColor: colors.cardAlt, borderColor: accent, marginVertical: 4 }]}>
    <Ionicons name={kind === 'error' ? 'alert-circle-outline' : 'checkmark-circle-outline'} size={19} color={accent} />
    <Text style={{ flex: 1, color: colors.text, fontSize: 13, fontWeight: '600' }}>{text}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="Tutup pemberitahuan" onPress={() => setVisible(false)} hitSlop={8}><Ionicons name="close" size={18} color={colors.textMuted} /></Pressable>
  </View>;
}
const s = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', gap: 9, borderWidth: 1, borderRadius: 12, padding: 10 },
  refresh: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', justifyContent: 'center', gap: 6, minHeight: 34, paddingHorizontal: 8 },
});
