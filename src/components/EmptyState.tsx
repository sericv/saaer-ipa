import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { useLanguage } from '../i18n/LanguageContext';
import { FONTS, RADII, SPACING } from '../theme/tokens';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  primaryAction?: {
    label: string;
    onPress: () => void;
    icon?: React.ReactNode;
  };
  secondaryAction?: {
    label: string;
    onPress: () => void;
    icon?: React.ReactNode;
  };
}

export function EmptyState({
  icon,
  title,
  description,
  primaryAction,
  secondaryAction,
}: EmptyStateProps) {
  const { colors } = useTheme();
  const { isRTL, writingDirection } = useLanguage();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.canvasElevated,
          borderColor: colors.border,
        },
      ]}
    >
      <View
        style={[
          styles.iconCircle,
          {
            backgroundColor: colors.accentSoft,
            borderColor: colors.accentBorder,
          },
        ]}
      >
        {icon}
      </View>

      <Text style={[styles.title, { color: colors.textPrimary, writingDirection }]}>
        {title}
      </Text>
      <Text style={[styles.desc, { color: colors.textSecondary, writingDirection }]}>
        {description}
      </Text>

      {(primaryAction || secondaryAction) ? (
        <View
          style={[
            styles.actionsRow,
            { flexDirection: isRTL ? 'row-reverse' : 'row' },
          ]}
        >
          {primaryAction ? (
            <Pressable
              onPress={primaryAction.onPress}
              style={({ pressed }) => [
                styles.primaryBtn,
                {
                  backgroundColor: pressed ? colors.accentPressed : colors.accent,
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                },
              ]}
            >
              {primaryAction.icon}
              <Text style={styles.primaryBtnText}>{primaryAction.label}</Text>
            </Pressable>
          ) : null}

          {secondaryAction ? (
            <Pressable
              onPress={secondaryAction.onPress}
              style={({ pressed }) => [
                styles.secondaryBtn,
                {
                  backgroundColor: colors.canvasSubtle,
                  borderColor: colors.borderStrong,
                  opacity: pressed ? 0.75 : 1,
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                },
              ]}
            >
              {secondaryAction.icon}
              <Text style={[styles.secondaryBtnText, { color: colors.textPrimary }]}>
                {secondaryAction.label}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: RADII.lg,
    borderWidth: 1,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.xxxl,
    alignItems: 'center',
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  title: {
    fontFamily: FONTS.displaySemibold,
    fontSize: 18,
    textAlign: 'center',
    marginBottom: SPACING.xs,
  },
  desc: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 300,
    marginBottom: SPACING.xl,
  },
  actionsRow: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    flexWrap: 'wrap',
  },
  primaryBtn: {
    borderRadius: RADII.pill,
    paddingHorizontal: SPACING.xl,
    paddingVertical: 11,
    alignItems: 'center',
    gap: SPACING.xs,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontFamily: FONTS.semibold,
    fontSize: 14,
  },
  secondaryBtn: {
    borderRadius: RADII.pill,
    borderWidth: 1,
    paddingHorizontal: SPACING.xl,
    paddingVertical: 11,
    alignItems: 'center',
    gap: SPACING.xs,
  },
  secondaryBtnText: {
    fontFamily: FONTS.medium,
    fontSize: 14,
  },
});
