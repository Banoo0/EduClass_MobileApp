// EduClass final polish v1
import { StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../context/ThemeContext';

function normalizeCount(count) {
  if (!count || count < 1) return '';
  if (count > 99) return '99+';
  return String(count);
}

export default function UnreadBadge({
  count,
  floating = false,
  variant = 'icon', // icon | list | chip | dot
  style,
  textStyle,
}) {
  const { colors } = useAppTheme();
  const value = normalizeCount(count);
  if (!value) return null;
  const styles = makeStyles(colors);
  const baseStyle = [styles.base, styles[variant] || styles.icon, floating && styles.floating, style];

  if (variant === 'dot') {
    return <View style={baseStyle} />;
  }

  return (
    <View style={baseStyle}>
      <Text style={[styles.text, styles[`${variant}Text`] || null, textStyle]} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const makeStyles = (colors) =>
  StyleSheet.create({
    base: {
      backgroundColor: '#EF4444',
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: colors.card,
      shadowColor: '#000',
      shadowOpacity: 0.2,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 2 },
      elevation: 5,
      overflow: 'hidden',
    },
    floating: {
      position: 'absolute',
      top: -6,
      right: -8,
      zIndex: 20,
    },
    icon: {
      minWidth: 20,
      height: 20,
      borderRadius: 10,
      paddingHorizontal: 5,
    },
    list: {
      minWidth: 24,
      height: 24,
      borderRadius: 12,
      paddingHorizontal: 7,
      borderColor: colors.cardAlt || colors.card,
    },
    chip: {
      minWidth: 26,
      height: 22,
      borderRadius: 11,
      paddingHorizontal: 8,
      borderColor: colors.bg,
    },
    dot: {
      width: 10,
      height: 10,
      borderRadius: 5,
      minWidth: 10,
      paddingHorizontal: 0,
    },
    text: {
      color: '#fff',
      fontSize: 10,
      fontWeight: '800',
      includeFontPadding: false,
      textAlignVertical: 'center',
    },
    iconText: {
      fontSize: 10,
    },
    listText: {
      fontSize: 11,
    },
    chipText: {
      fontSize: 10,
      letterSpacing: 0.1,
    },
  });
