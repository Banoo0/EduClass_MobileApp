import { Text, View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../context/ThemeContext';

export function messageDate(value) {
  try {
    const date = value?.toDate?.() || (value instanceof Date ? value : null);
    return date && !Number.isNaN(date.getTime()) ? date : null;
  } catch { return null; }
}
export function dayKey(date) {
  return date ? `${date.getFullYear()}-${date.getMonth()+1}-${date.getDate()}` : '';
}
export function dateTitle(date, now = new Date()) {
  if (!date) return '';
  const yesterday = new Date(now); yesterday.setDate(now.getDate()-1);
  if (dayKey(date) === dayKey(now)) return 'Hari ini';
  if (dayKey(date) === dayKey(yesterday)) return 'Kemarin';
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', ...(date.getFullYear() !== now.getFullYear() ? {year: 'numeric'} : {}) });
}
export function MessageDivider({ title, unread = false }) {
  const { colors } = useAppTheme();
  const tint = unread ? colors.accentText || colors.primary : colors.textMuted;
  return <View style={s.divider}>
    {unread ? <View style={[s.line, {backgroundColor: colors.border}]} /> : null}
    <View style={{ backgroundColor: unread ? colors.primarySoft : colors.cardAlt, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6 }}>
      <Text style={{ color: tint, fontSize: 11, fontWeight: '700', textAlign: 'center' }}>{title}</Text>
    </View>
    {unread ? <View style={[s.line, {backgroundColor: colors.border}]} /> : null}
  </View>;
}
export function MessageMeta({ date, mine, pending, confirmed }) {
  const { colors } = useAppTheme();
  const time = date ? date.toLocaleTimeString('id-ID', {hour:'2-digit',minute:'2-digit'}) : '';
  const status = pending ? 'Menunggu pengiriman' : confirmed ? 'Tersimpan di server' : 'Status belum dikonfirmasi';
  return <View style={s.meta}>
    <Text style={{color: colors.chatTime || colors.textMuted, fontSize:11}}>{pending && mine ? 'Mengirim…' : time}</Text>
    {mine ? <Ionicons accessibilityLabel={status} name={pending || !confirmed ? 'time-outline' : 'checkmark'} color={colors.chatTime || colors.textMuted} size={14} /> : null}
  </View>;
}
const s=StyleSheet.create({
  divider:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:9,marginVertical:6},
  line:{height:1,flex:1},
  meta:{flexDirection:'row',alignItems:'center',justifyContent:'flex-end',gap:5,marginTop:5},
});
