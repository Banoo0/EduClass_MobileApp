import UnreadBadge from './UnreadBadge';
import { useUnread } from '../context/UnreadContext';
import { useAppTheme } from '../context/ThemeContext';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import ProfileAvatar from './ProfileAvatar';
import NotificationPanel from './NotificationPanel';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { radius, spacing } from '../core/theme';

const makeVariants = (colors) => ({
  siswa: { logoBg: colors.primary, logoIcon: 'school', logoColor: colors.onAccent, avatar: colors.siswa },
  guru: { logoBg: colors.primarySoft, logoIcon: 'school-outline', logoColor: colors.accentText, avatar: colors.guru },
});

export default function DashboardHeader({ variant = 'siswa', title, onAvatarPress }) {
  const { colors } = useAppTheme();
  const variants = makeVariants(colors);
  const styles = makeStyles(colors);

  const { profile } = useAuth();
  const { total } = useUnread();
  const [notificationOpen, setNotificationOpen] = useState(false);
  const v = variants[variant] ?? variants.siswa;

  return (
    <View style={styles.header}>
      <View style={[styles.logo, { backgroundColor: v.logoBg }]}>
        <Ionicons name={v.logoIcon} size={22} color={v.logoColor} />
      </View>

      <View style={styles.titleWrap}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
      </View>

      <Pressable
        style={styles.iconButton}
        accessibilityLabel="Notifikasi"
        accessibilityRole="button"
        onPress={() => setNotificationOpen(true)}
      >
        <Ionicons name="notifications-outline" size={22} color={colors.text} />
        {total ? <UnreadBadge count={total} floating variant="icon" style={styles.headerBadge} /> : null}
      </Pressable>

      <NotificationPanel visible={notificationOpen} onClose={() => setNotificationOpen(false)} />

      <Pressable
        onPress={onAvatarPress}
        disabled={!onAvatarPress}
        accessibilityRole="button"
        accessibilityLabel="Buka profil"
        style={[styles.avatar, { backgroundColor: v.avatar }]}
      >
        <ProfileAvatar avatar={profile?.avatar} photo={profile?.photo_base64} size={44} color={v.avatar} />
      </Pressable>
    </View>
  );
}

const makeStyles = (colors) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingHorizontal: spacing.md + spacing.xs,
      paddingVertical: spacing.sm,
    },
    logo: {
      width: 42,
      height: 42,
      borderRadius: radius.sm,
      alignItems: 'center',
      justifyContent: 'center',
    },
    titleWrap: { flex: 1 },
    title: { color: colors.text, fontSize: 32 / 1.333, fontWeight: '800' },
    iconButton: {
      width: 44,
      height: 44,
      borderRadius: radius.md,
      backgroundColor: colors.card,
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
    },
    headerBadge: {
      top: -5,
      right: -6,
      borderColor: colors.card,
    },
    avatar: {
      width: 44,
      height: 44,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
