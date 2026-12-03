// EduClass final polish v1
import { ScreenSkeleton, ScreenStatus } from '../../components/FinalPolishUI';
import UnreadBadge from '../../components/UnreadBadge';
import { useUnread } from '../../context/UnreadContext';
import { FloatingSafeAreaView } from '../../components/FloatingTabBar';
import { useAppTheme } from '../../context/ThemeContext';
import AppBackdrop from '../../components/AppBackdrop';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';

function formatTime(ts) {
  if (!ts?.toDate) return '';
  try {
    const d = ts.toDate();
    return new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' }).format(d);
  } catch {
    return '';
  }
}

export default function ChatInboxScreen({ navigation }) {
  const { colors } = useAppTheme();
  const s = makeStyles(colors);
  const { user } = useAuth();
  const { rows, loading, error } = useUnread();

  const sorted = [...rows].sort(
    (a, b) => (b.latest?.created_at?.toMillis?.() || 0) - (a.latest?.created_at?.toMillis?.() || 0)
  );

  return (
    <FloatingSafeAreaView style={s.safe}>
      <AppBackdrop />

      <View style={s.header}>
        <Pressable onPress={() => navigation.goBack()} style={s.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.primary} />
        </Pressable>
        <Text style={s.title}>Chat pribadi</Text>
      </View>

      <ScreenStatus />
      {error ? <Text style={s.error}>{error}</Text> : null}

      {loading ? (
        <View style={{padding:16}}><ScreenSkeleton variant="inbox" /></View>
      ) : (
        <FlatList
          data={sorted}
          keyExtractor={(x) => x.id}
          contentContainerStyle={s.listContent}
          ListEmptyComponent={<Text style={s.empty}>Belum ada kontak kelas.</Text>}
          renderItem={({ item }) => {
            const preview = item.latest ? `${item.latest.sender_id === user?.uid ? 'Kamu: ' : ''}${item.latest.isi}` : 'Belum ada pesan';
            const time = formatTime(item.latest?.created_at);

            return (
              <Pressable
                style={s.card}
                onPress={() => navigation.navigate('ChatLangsung', { classId: item.classId, studentId: item.studentId })}
              >
                <View style={s.avatarWrap}>
                  <Ionicons name="person-circle-outline" size={42} color={colors.primary} />
                </View>

                <View style={s.mainContent}>
                  <View style={s.topRow}>
                    <View style={s.textBlock}>
                      <Text style={s.name} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={s.meta} numberOfLines={1}>
                        {item.label}
                      </Text>
                    </View>

                    <View style={s.rightCol}>
                      {time ? <Text style={s.time}>{time}</Text> : null}
                      {item.unread ? <UnreadBadge count={item.unread} variant="list" /> : null}
                    </View>
                  </View>

                  <View style={s.bottomRow}>
                    <Text numberOfLines={1} style={[s.preview, item.unread ? s.previewUnread : null]}>
                      {preview}
                    </Text>
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                  </View>
                </View>
              </Pressable>
            );
          }}
        />
      )}
    </FloatingSafeAreaView>
  );
}

const makeStyles = (colors) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    header: {
      paddingHorizontal: 16,
      paddingTop: 16,
      paddingBottom: 8,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    backBtn: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: { fontSize: 22, fontWeight: '800', color: colors.text },
    listContent: { padding: 16, gap: 12 },
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 14,
      borderRadius: 18,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
    },
    avatarWrap: {
      width: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
    mainContent: {
      flex: 1,
      minWidth: 0,
      gap: 8,
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
    },
    textBlock: { flex: 1, minWidth: 0 },
    rightCol: {
      alignItems: 'flex-end',
      justifyContent: 'flex-start',
      gap: 6,
      minWidth: 40,
    },
    bottomRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    name: { fontSize: 16, fontWeight: '700', color: colors.text },
    meta: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
    preview: {
      flex: 1,
      fontSize: 13,
      color: colors.textMuted,
    },
    previewUnread: {
      color: colors.text,
      fontWeight: '600',
    },
    time: {
      fontSize: 11,
      color: colors.textMuted,
      fontWeight: '600',
    },
    empty: {
      fontSize: 14,
      color: colors.textMuted,
      textAlign: 'center',
      marginTop: 28,
    },
    error: { color: colors.danger, paddingHorizontal: 16 },
  });
