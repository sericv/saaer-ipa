import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react-native';
import { useSair } from '../contexts/SairContext';
import { useTheme } from '../theme/ThemeContext';
import { useLanguage } from '../i18n/LanguageContext';
import { FONTS, RADII, SPACING, cardShadow } from '../theme/tokens';

export function ToastBanner() {
  const { toast } = useSair();
  const { colors } = useTheme();
  const { isRTL, textAlign, writingDirection } = useLanguage();
  const insets = useSafeAreaInsets();

  if (!toast) return null;

  const iconColor =
    toast.type === 'error'
      ? colors.danger
      : toast.type === 'success'
      ? colors.sage
      : colors.accent;

  const IconComp =
    toast.type === 'error' ? AlertCircle : toast.type === 'success' ? CheckCircle2 : Info;

  return (
    <View pointerEvents="none" style={[styles.host, { top: insets.top + 8 }]}>
      <Animated.View
        entering={FadeInUp.duration(220)}
        exiting={FadeOutUp.duration(180)}
        style={[
          styles.pill,
          cardShadow(colors),
          {
            backgroundColor: colors.canvasElevated,
            borderColor: colors.borderStrong,
            flexDirection: isRTL ? 'row-reverse' : 'row',
          },
        ]}
      >
        <IconComp size={17} color={iconColor} strokeWidth={2} />
        <Text
          numberOfLines={2}
          style={[
            styles.text,
            { color: colors.textPrimary, textAlign, writingDirection },
          ]}
        >
          {toast.message}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: SPACING.lg,
    right: SPACING.lg,
    zIndex: 999,
    alignItems: 'center',
  },
  pill: {
    maxWidth: 420,
    width: '100%',
    borderRadius: RADII.pill,
    borderWidth: 1,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 11,
    alignItems: 'center',
    gap: SPACING.sm,
  },
  text: {
    flex: 1,
    fontFamily: FONTS.medium,
    fontSize: 13,
    lineHeight: 19,
  },
});
