import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Bell, BellRing, CheckCheck, Clock, Trash2, X } from 'lucide-react-native';
import { useTheme } from '../src/theme/ThemeContext';
import { useLanguage } from '../src/i18n/LanguageContext';
import { useSair } from '../src/contexts/SairContext';
import { EmptyState } from '../src/components/EmptyState';
import { formatReminderDateTime } from '../src/services/reminderService';
import { openSystemNotificationSettings } from '../src/services/notificationService';
import { FONTS, RADII, SPACING, cardShadow } from '../src/theme/tokens';

type NotifTab = 'inbox' | 'upcoming' | 'history';

export default function NotificationsModal() {
  const { colors } = useTheme();
  const { language, isRTL, writingDirection, textAlign, t, formatDate } = useLanguage();
  const {
    notifications,
    reminders,
    notificationPermission,
    enableNotifications,
    sendTestNotification,
    markNotificationRead,
    markAllNotificationsRead,
    clearAllNotificationsItems,
    cancelReminder,
  } = useSair();

  const [tab, setTab] = useState<NotifTab>('inbox');

  const upcomingReminders = useMemo(
    () => reminders.filter((r) => r.status === 'scheduled'),
    [reminders]
  );
  const historyReminders = useMemo(
    () => reminders.filter((r) => r.status !== 'scheduled'),
    [reminders]
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]}>
      <View
        style={[
          styles.header,
          {
            borderBottomColor: colors.separator,
            flexDirection: isRTL ? 'row-reverse' : 'row',
          },
        ]}
      >
        <Text style={[styles.title, { color: colors.textPrimary }]}>
          {t('notifications.title')}
        </Text>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <X size={22} color={colors.textSecondary} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Permission Status Card */}
        <View
          style={[
            styles.permCard,
            cardShadow(colors),
            { backgroundColor: colors.canvasElevated, borderColor: colors.border },
          ]}
        >
          <View
            style={[
              styles.permTop,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <View style={[styles.permIcon, { backgroundColor: colors.accentSoft }]}>
              <BellRing size={20} color={colors.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.permTitle, { color: colors.textPrimary, textAlign }]}>
                {notificationPermission === 'granted'
                  ? t('notifications.permissionGranted')
                  : notificationPermission === 'denied'
                  ? t('notifications.permissionDenied')
                  : t('notifications.permissionPromptTitle')}
              </Text>
              <Text
                style={[
                  styles.permDesc,
                  { color: colors.textSecondary, textAlign, writingDirection },
                ]}
              >
                {t('notifications.permissionPromptDesc')}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.permActions,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            {notificationPermission === 'undetermined' ? (
              <Pressable
                onPress={enableNotifications}
                style={[styles.permBtn, { backgroundColor: colors.accent }]}
              >
                <Text style={styles.permBtnText}>{t('notifications.enableButton')}</Text>
              </Pressable>
            ) : null}

            {notificationPermission === 'denied' ? (
              <Pressable
                onPress={openSystemNotificationSettings}
                style={[styles.permBtn, { backgroundColor: colors.accent }]}
              >
                <Text style={styles.permBtnText}>
                  {t('notifications.openSystemSettings')}
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              onPress={sendTestNotification}
              style={[
                styles.permBtnSecondary,
                { backgroundColor: colors.canvasSubtle, borderColor: colors.borderStrong },
              ]}
            >
              <Text style={[styles.permBtnSecText, { color: colors.textPrimary }]}>
                {t('notifications.testNotification')}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Segmented Tabs */}
        <View
          style={[
            styles.segmented,
            {
              backgroundColor: colors.canvasSubtle,
              borderColor: colors.border,
              flexDirection: isRTL ? 'row-reverse' : 'row',
            },
          ]}
        >
          {(['inbox', 'upcoming', 'history'] as NotifTab[]).map((k) => {
            const active = tab === k;
            return (
              <Pressable
                key={k}
                onPress={() => setTab(k)}
                style={[
                  styles.segItem,
                  active && {
                    backgroundColor: colors.canvasElevated,
                    borderColor: colors.border,
                    borderWidth: 1,
                  },
                ]}
              >
                <Text
                  style={{
                    color: active ? colors.textPrimary : colors.textSecondary,
                    fontFamily: active ? FONTS.semibold : FONTS.medium,
                    fontSize: 12.5,
                  }}
                >
                  {t(`notifications.tabs.${k}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {tab === 'inbox' ? (
          <>
            {notifications.length > 0 ? (
              <View
                style={[
                  styles.inboxActions,
                  { flexDirection: isRTL ? 'row-reverse' : 'row' },
                ]}
              >
                <Pressable
                  onPress={markAllNotificationsRead}
                  style={[styles.inlineLink, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}
                >
                  <CheckCheck size={15} color={colors.accent} />
                  <Text style={[styles.inlineLinkText, { color: colors.accent }]}>
                    {t('notifications.markAllRead')}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={clearAllNotificationsItems}
                  style={[styles.inlineLink, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}
                >
                  <Trash2 size={15} color={colors.danger} />
                  <Text style={[styles.inlineLinkText, { color: colors.danger }]}>
                    {t('notifications.clearAll')}
                  </Text>
                </Pressable>
              </View>
            ) : null}

            {notifications.length === 0 ? (
              <EmptyState
                icon={<Bell size={24} color={colors.accent} />}
                title={t('notifications.emptyInbox')}
                description={t('notifications.emptyInboxDesc')}
              />
            ) : (
              notifications.map((n) => (
                <Pressable
                  key={n.id}
                  onPress={async () => {
                    if (!n.read) await markNotificationRead(n.id);
                    if (n.targetType === 'task' && n.targetId) {
                      router.replace({ pathname: '/task/[id]', params: { id: n.targetId } });
                    } else if (n.targetType === 'note' && n.targetId) {
                      router.replace({ pathname: '/note/[id]', params: { id: n.targetId } });
                    }
                  }}
                  style={[
                    styles.rowCard,
                    {
                      backgroundColor: colors.canvasElevated,
                      borderColor: n.read ? colors.border : colors.accentBorder,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.rowTop,
                      { flexDirection: isRTL ? 'row-reverse' : 'row' },
                    ]}
                  >
                    {!n.read ? (
                      <View style={[styles.unreadDot, { backgroundColor: colors.accent }]} />
                    ) : null}
                    <Text
                      style={[
                        styles.rowTitle,
                        { color: colors.textPrimary, textAlign, writingDirection },
                      ]}
                    >
                      {n.title}
                    </Text>
                  </View>
                  {n.body ? (
                    <Text
                      style={[
                        styles.rowBody,
                        { color: colors.textSecondary, textAlign, writingDirection },
                      ]}
                    >
                      {n.body}
                    </Text>
                  ) : null}
                  <Text style={[styles.rowDate, { color: colors.textTertiary, textAlign }]}>
                    {formatDate(n.createdAt, {
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </Text>
                </Pressable>
              ))
            )}
          </>
        ) : null}

        {tab === 'upcoming' ? (
          upcomingReminders.length === 0 ? (
            <EmptyState
              icon={<Clock size={24} color={colors.accent} />}
              title={t('notifications.emptyReminders')}
              description={t('notifications.emptyRemindersDesc')}
            />
          ) : (
            upcomingReminders.map((rem) => (
              <View
                key={rem.id}
                style={[
                  styles.rowCard,
                  {
                    backgroundColor: colors.canvasElevated,
                    borderColor: colors.border,
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                    alignItems: 'center',
                  },
                ]}
              >
                <Pressable
                  style={{ flex: 1, gap: 4 }}
                  onPress={() => {
                    if (rem.targetType === 'task' && rem.targetId) {
                      router.replace({ pathname: '/task/[id]', params: { id: rem.targetId } });
                    }
                  }}
                >
                  <Text style={[styles.rowTitle, { color: colors.textPrimary, textAlign }]}>
                    {rem.title}
                  </Text>
                  <Text style={[styles.rowDate, { color: colors.accent, textAlign }]}>
                    {formatReminderDateTime(rem.dueAt, language)}
                  </Text>
                </Pressable>
                <Pressable onPress={() => cancelReminder(rem.id)} hitSlop={8}>
                  <X size={18} color={colors.danger} />
                </Pressable>
              </View>
            ))
          )
        ) : null}

        {tab === 'history' ? (
          historyReminders.length === 0 ? (
            <EmptyState
              icon={<Clock size={24} color={colors.textTertiary} />}
              title={t('notifications.emptyReminders')}
              description={t('notifications.emptyRemindersDesc')}
            />
          ) : (
            historyReminders.map((rem) => (
              <View
                key={rem.id}
                style={[
                  styles.rowCard,
                  { backgroundColor: colors.canvasElevated, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.rowTitle, { color: colors.textPrimary, textAlign }]}>
                  {rem.title}
                </Text>
                <Text style={[styles.rowDate, { color: colors.textSecondary, textAlign }]}>
                  {formatReminderDateTime(rem.dueAt, language)} ·{' '}
                  {t(`notifications.status.${rem.status}`)}
                </Text>
              </View>
            ))
          )
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: FONTS.displaySemibold,
    fontSize: 18,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: 50,
    gap: SPACING.md,
  },
  permCard: {
    borderRadius: RADII.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  permTop: {
    alignItems: 'flex-start',
    gap: 12,
  },
  permIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permTitle: {
    fontFamily: FONTS.displaySemibold,
    fontSize: 15.5,
  },
  permDesc: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 2,
  },
  permActions: {
    gap: 8,
    flexWrap: 'wrap',
  },
  permBtn: {
    borderRadius: RADII.pill,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  permBtnText: {
    color: '#FFFFFF',
    fontFamily: FONTS.semibold,
    fontSize: 13,
  },
  permBtnSecondary: {
    borderRadius: RADII.pill,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  permBtnSecText: {
    fontFamily: FONTS.medium,
    fontSize: 13,
  },
  segmented: {
    borderRadius: RADII.md,
    borderWidth: 1,
    padding: 3,
    gap: 3,
  },
  segItem: {
    flex: 1,
    borderRadius: RADII.sm,
    paddingVertical: 7,
    alignItems: 'center',
  },
  inboxActions: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  inlineLink: {
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
  },
  inlineLinkText: {
    fontFamily: FONTS.medium,
    fontSize: 13,
  },
  rowCard: {
    borderRadius: RADII.md,
    borderWidth: 1,
    padding: 14,
    gap: 5,
  },
  rowTop: {
    alignItems: 'center',
    gap: 8,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  rowTitle: {
    flex: 1,
    fontFamily: FONTS.semibold,
    fontSize: 14.5,
  },
  rowBody: {
    fontFamily: FONTS.regular,
    fontSize: 13,
  },
  rowDate: {
    fontFamily: FONTS.regular,
    fontSize: 12,
  },
});
