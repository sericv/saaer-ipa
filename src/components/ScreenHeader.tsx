import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Bell, Settings, WifiOff } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { useLanguage } from '../i18n/LanguageContext';
import { useSair } from '../contexts/SairContext';
import { FONTS, RADII, SPACING } from '../theme/tokens';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
  showUtilityIcons?: boolean;
}

export function ScreenHeader({
  title,
  subtitle,
  rightSlot,
  showUtilityIcons = true,
}: ScreenHeaderProps) {
  const { colors } = useTheme();
  const { isRTL, writingDirection, textAlign, t } = useLanguage();
  const { unreadNotificationsCount, isOnline, triggerHaptic } = useSair();

  const handleOpenNotifications = () => {
    triggerHaptic('light');
    router.push('/notifications');
  };

  const handleOpenSettings = () => {
    triggerHaptic('light');
    router.push('/settings');
  };

  return (
    <View style={styles.wrapper}>
      <View
        style={[
          styles.row,
          { flexDirection: isRTL ? 'row-reverse' : 'row' },
        ]}
      >
        <View style={[styles.titleBlock, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
          <Text
            numberOfLines={1}
            style={[
              styles.title,
              {
                color: colors.textPrimary,
                textAlign,
                writingDirection,
              },
            ]}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              numberOfLines={1}
              style={[
                styles.subtitle,
                {
                  color: colors.textSecondary,
                  textAlign,
                  writingDirection,
                },
              ]}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>

        <View
          style={[
            styles.actions,
            { flexDirection: isRTL ? 'row-reverse' : 'row' },
          ]}
        >
          {rightSlot}
          {showUtilityIcons ? (
            <>
              <Pressable
                onPress={handleOpenNotifications}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.iconBtn,
                  {
                    backgroundColor: colors.canvasElevated,
                    borderColor: colors.border,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
                accessibilityLabel={t('notifications.title')}
              >
                <Bell size={19} color={colors.textPrimary} strokeWidth={1.8} />
                {unreadNotificationsCount > 0 ? (
                  <View style={[styles.badge, { backgroundColor: colors.accent }]}>
                    <Text style={styles.badgeText}>
                      {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                    </Text>
                  </View>
                ) : null}
              </Pressable>

              <Pressable
                onPress={handleOpenSettings}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.iconBtn,
                  {
                    backgroundColor: colors.canvasElevated,
                    borderColor: colors.border,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
                accessibilityLabel={t('settings.title')}
              >
                <Settings size={19} color={colors.textPrimary} strokeWidth={1.8} />
              </Pressable>
            </>
          ) : null}
        </View>
      </View>

      {!isOnline ? (
        <View
          style={[
            styles.offlineBar,
            {
              backgroundColor: colors.warningSoft,
              borderColor: colors.borderStrong,
              flexDirection: isRTL ? 'row-reverse' : 'row',
            },
          ]}
        >
          <WifiOff size={14} color={colors.warning} strokeWidth={2} />
          <Text
            style={[
              styles.offlineText,
              { color: colors.textPrimary, textAlign, writingDirection },
            ]}
          >
            {t('common.offlineBanner')}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
    gap: SPACING.sm,
  },
  row: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  titleBlock: {
    flex: 1,
  },
  title: {
    fontFamily: FONTS.displayBold,
    fontSize: 28,
    lineHeight: 36,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 2,
  },
  actions: {
    alignItems: 'center',
    gap: SPACING.sm,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: RADII.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 10,
    lineHeight: 12,
  },
  offlineBar: {
    borderWidth: 1,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    gap: SPACING.sm,
  },
  offlineText: {
    flex: 1,
    fontFamily: FONTS.medium,
    fontSize: 12,
    lineHeight: 18,
  },
});
