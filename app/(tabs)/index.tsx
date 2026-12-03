import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Plus,
  Sparkles,
} from 'lucide-react-native';
import { useTheme } from '../../src/theme/ThemeContext';
import { useLanguage } from '../../src/i18n/LanguageContext';
import { useSair } from '../../src/contexts/SairContext';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { TaskRow } from '../../src/components/TaskRow';
import { NoteCard } from '../../src/components/NoteCard';
import { EmptyState } from '../../src/components/EmptyState';
import { FONTS, RADII, SPACING, cardShadow } from '../../src/theme/tokens';
import { isSubtask, isTaskCompleted } from '../../src/utils/taskHierarchy';
import { isOverdueDate } from '../../src/utils/dateUtils';

export default function HomeScreen() {
  const { colors } = useTheme();
  const { isRTL, writingDirection, textAlign, t, formatDate } = useLanguage();
  const {
    currentUser,
    userProfile,
    tasks,
    notes,
    stats,
    isLoading,
    toggleTaskComplete,
    triggerHaptic,
  } = useSair();

  const displayName =
    userProfile?.displayName ||
    currentUser?.displayName ||
    (currentUser?.email ? currentUser.email.split('@')[0] : t('home.defaultFriend'));

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return t('home.greetingMorning');
    if (hour < 18) return t('home.greetingAfternoon');
    return t('home.greetingEvening');
  }, [t]);

  const todayFormatted = useMemo(
    () =>
      formatDate(new Date(), {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      }),
    [formatDate]
  );

  const pendingTopTasks = useMemo(() => {
    return tasks
      .filter((item) => !isSubtask(item) && !isTaskCompleted(item))
      .sort((a, b) => {
        if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        if (a.dueDate && !b.dueDate) return -1;
        if (!a.dueDate && b.dueDate) return 1;
        return (b.createdAt || '').localeCompare(a.createdAt || '');
      });
  }, [tasks]);

  const overdueTasks = useMemo(
    () => pendingTopTasks.filter((item) => isOverdueDate(item.dueDate)),
    [pendingTopTasks]
  );

  const upcomingTasks = useMemo(
    () => pendingTopTasks.filter((item) => !isOverdueDate(item.dueDate)),
    [pendingTopTasks]
  );

  const activeNotes = useMemo(
    () =>
      notes
        .filter((n) => !n.deleted && !n.archived)
        .sort((a, b) => (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || '')),
    [notes]
  );

  const hasTasks = pendingTopTasks.length > 0 || stats.totalTopLevel > 0;
  const hasPendingTasks = pendingTopTasks.length > 0;
  const hasNotes = activeNotes.length > 0;

  const isEmptyAll = !hasTasks && !hasNotes;
  const isTasksOnly = hasPendingTasks && !hasNotes;
  const isNotesOnly = !hasPendingTasks && hasNotes;

  const visibleUpcoming = upcomingTasks.slice(0, isTasksOnly ? 8 : 4);
  const visibleOverdue = overdueTasks.slice(0, isTasksOnly ? 5 : 3);
  const visibleNotes = activeNotes.slice(0, isNotesOnly ? 8 : 4);

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: colors.canvas }]}>
      <ScreenHeader
        title={`${greeting}، ${displayName}`}
        subtitle={todayFormatted}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {isLoading ? (
          <View style={styles.loaderBox}>
            <ActivityIndicator color={colors.accent} />
          </View>
        ) : isEmptyAll ? (
          <View style={styles.emptyWrap}>
            <EmptyState
              icon={<Sparkles size={26} color={colors.accent} strokeWidth={1.8} />}
              title={t('home.emptyTitle')}
              description={t('home.emptyDesc')}
              primaryAction={{
                label: t('home.emptyAddTask'),
                icon: <Plus size={16} color="#FFFFFF" />,
                onPress: () => {
                  triggerHaptic('light');
                  router.push('/task-form');
                },
              }}
              secondaryAction={{
                label: t('home.emptyAddNote'),
                icon: <FileText size={16} color={colors.textPrimary} />,
                onPress: () => {
                  triggerHaptic('light');
                  router.push('/note-form');
                },
              }}
            />
          </View>
        ) : (
          <>
            {/* Summary & Completion Card */}
            <View
              style={[
                styles.summaryCard,
                cardShadow(colors),
                {
                  backgroundColor: colors.canvasElevated,
                  borderColor: colors.border,
                },
              ]}
            >
              <View
                style={[
                  styles.summaryTop,
                  { flexDirection: isRTL ? 'row-reverse' : 'row' },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.summaryLabel,
                      { color: colors.textSecondary, textAlign, writingDirection },
                    ]}
                  >
                    {t('home.completionRateLabel')}
                  </Text>
                  <Text
                    style={[
                      styles.summaryValue,
                      { color: colors.textPrimary, textAlign, writingDirection },
                    ]}
                  >
                    {t('home.completedOfTotal', {
                      completed: stats.completedTopLevel,
                      total: stats.totalTopLevel,
                    })}
                  </Text>
                </View>

                <View
                  style={[
                    styles.percentPill,
                    { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder },
                  ]}
                >
                  <Text style={[styles.percentText, { color: colors.accent }]}>
                    {stats.completionRate}%
                  </Text>
                </View>
              </View>

              <View style={[styles.progressTrack, { backgroundColor: colors.canvasMuted }]}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      backgroundColor:
                        stats.completionRate === 100 && stats.totalTopLevel > 0
                          ? colors.sage
                          : colors.accent,
                      width: `${stats.completionRate}%`,
                      alignSelf: isRTL ? 'flex-end' : 'flex-start',
                    },
                  ]}
                />
              </View>

              <View
                style={[
                  styles.metricsRow,
                  { flexDirection: isRTL ? 'row-reverse' : 'row' },
                ]}
              >
                <View style={[styles.metricCell, { backgroundColor: colors.canvasSubtle }]}>
                  <Text style={[styles.metricNum, { color: colors.textPrimary }]}>
                    {stats.pendingTopLevel}
                  </Text>
                  <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
                    {t('home.pendingLabel')}
                  </Text>
                </View>

                <View
                  style={[
                    styles.metricCell,
                    {
                      backgroundColor:
                        overdueTasks.length > 0 ? colors.dangerSoft : colors.canvasSubtle,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.metricNum,
                      { color: overdueTasks.length > 0 ? colors.danger : colors.textPrimary },
                    ]}
                  >
                    {overdueTasks.length}
                  </Text>
                  <Text
                    style={[
                      styles.metricLabel,
                      { color: overdueTasks.length > 0 ? colors.danger : colors.textSecondary },
                    ]}
                  >
                    {t('home.overdueLabel')}
                  </Text>
                </View>

                <View style={[styles.metricCell, { backgroundColor: colors.canvasSubtle }]}>
                  <Text style={[styles.metricNum, { color: colors.textPrimary }]}>
                    {activeNotes.length}
                  </Text>
                  <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
                    {t('home.notesLabel')}
                  </Text>
                </View>
              </View>
            </View>

            {/* Quick Add Shortcuts */}
            <View
              style={[
                styles.quickActionsRow,
                { flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              <Pressable
                onPress={() => {
                  triggerHaptic('light');
                  router.push('/task-form');
                }}
                style={({ pressed }) => [
                  styles.quickBtn,
                  {
                    backgroundColor: pressed ? colors.accentPressed : colors.accent,
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                  },
                ]}
              >
                <Plus size={16} color="#FFFFFF" strokeWidth={2.2} />
                <Text style={styles.quickBtnPrimaryText}>{t('home.quickAddTask')}</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  triggerHaptic('light');
                  router.push('/note-form');
                }}
                style={({ pressed }) => [
                  styles.quickBtn,
                  {
                    backgroundColor: colors.canvasElevated,
                    borderColor: colors.borderStrong,
                    borderWidth: 1,
                    opacity: pressed ? 0.78 : 1,
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                  },
                ]}
              >
                <FileText size={16} color={colors.accent} strokeWidth={2} />
                <Text style={[styles.quickBtnSecondaryText, { color: colors.textPrimary }]}>
                  {t('home.quickAddNote')}
                </Text>
              </Pressable>
            </View>

            {/* Overdue Tasks */}
            {visibleOverdue.length > 0 ? (
              <View style={styles.section}>
                <View
                  style={[
                    styles.sectionHeader,
                    { flexDirection: isRTL ? 'row-reverse' : 'row' },
                  ]}
                >
                  <View
                    style={[
                      styles.sectionTitleWrap,
                      { flexDirection: isRTL ? 'row-reverse' : 'row' },
                    ]}
                  >
                    <AlertCircle size={16} color={colors.danger} strokeWidth={2} />
                    <Text
                      style={[
                        styles.sectionTitle,
                        { color: colors.danger, writingDirection },
                      ]}
                    >
                      {t('home.overdueSection')} ({overdueTasks.length})
                    </Text>
                  </View>
                  <Pressable onPress={() => router.push('/(tabs)/tasks')}>
                    <Text style={[styles.seeAllText, { color: colors.accent }]}>
                      {t('home.viewAllTasks')}
                    </Text>
                  </Pressable>
                </View>

                <View style={styles.listGap}>
                  {visibleOverdue.map((task) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      allTasks={tasks}
                      compact
                      onPress={() =>
                        router.push({ pathname: '/task/[id]', params: { id: task.id } })
                      }
                      onToggleComplete={() => toggleTaskComplete(task.id)}
                    />
                  ))}
                </View>
              </View>
            ) : null}

            {/* Upcoming Tasks */}
            {visibleUpcoming.length > 0 ? (
              <View style={styles.section}>
                <View
                  style={[
                    styles.sectionHeader,
                    { flexDirection: isRTL ? 'row-reverse' : 'row' },
                  ]}
                >
                  <View
                    style={[
                      styles.sectionTitleWrap,
                      { flexDirection: isRTL ? 'row-reverse' : 'row' },
                    ]}
                  >
                    <CheckCircle2 size={16} color={colors.accent} strokeWidth={2} />
                    <Text
                      style={[
                        styles.sectionTitle,
                        { color: colors.textPrimary, writingDirection },
                      ]}
                    >
                      {t('home.upcomingSection')}
                    </Text>
                  </View>
                  <Pressable onPress={() => router.push('/(tabs)/tasks')}>
                    <Text style={[styles.seeAllText, { color: colors.accent }]}>
                      {t('home.viewAllTasks')}
                    </Text>
                  </Pressable>
                </View>

                <View style={styles.listGap}>
                  {visibleUpcoming.map((task) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      allTasks={tasks}
                      compact={!isTasksOnly}
                      onPress={() =>
                        router.push({ pathname: '/task/[id]', params: { id: task.id } })
                      }
                      onToggleComplete={() => toggleTaskComplete(task.id)}
                    />
                  ))}
                </View>
              </View>
            ) : null}

            {/* Recent Notes */}
            {visibleNotes.length > 0 ? (
              <View style={styles.section}>
                <View
                  style={[
                    styles.sectionHeader,
                    { flexDirection: isRTL ? 'row-reverse' : 'row' },
                  ]}
                >
                  <View
                    style={[
                      styles.sectionTitleWrap,
                      { flexDirection: isRTL ? 'row-reverse' : 'row' },
                    ]}
                  >
                    <FileText size={16} color={colors.accent} strokeWidth={2} />
                    <Text
                      style={[
                        styles.sectionTitle,
                        { color: colors.textPrimary, writingDirection },
                      ]}
                    >
                      {t('home.recentNotesSection')}
                    </Text>
                  </View>
                  <Pressable onPress={() => router.push('/(tabs)/notes')}>
                    <Text style={[styles.seeAllText, { color: colors.accent }]}>
                      {t('home.viewAllNotes')}
                    </Text>
                  </Pressable>
                </View>

                <View style={styles.listGap}>
                  {visibleNotes.map((note) => (
                    <NoteCard
                      key={note.id}
                      note={note}
                      compact={!isNotesOnly}
                      onPress={() =>
                        router.push({ pathname: '/note/[id]', params: { id: note.id } })
                      }
                    />
                  ))}
                </View>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: 110,
    gap: SPACING.lg,
  },
  loaderBox: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  emptyWrap: {
    marginTop: SPACING.lg,
  },
  summaryCard: {
    borderRadius: RADII.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  summaryTop: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  summaryLabel: {
    fontFamily: FONTS.medium,
    fontSize: 12.5,
  },
  summaryValue: {
    fontFamily: FONTS.displaySemibold,
    fontSize: 18,
    marginTop: 2,
  },
  percentPill: {
    borderRadius: RADII.pill,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  percentText: {
    fontFamily: FONTS.displayBold,
    fontSize: 15,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  metricsRow: {
    gap: SPACING.sm,
  },
  metricCell: {
    flex: 1,
    borderRadius: RADII.md,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  metricNum: {
    fontFamily: FONTS.displayBold,
    fontSize: 18,
  },
  metricLabel: {
    fontFamily: FONTS.regular,
    fontSize: 11.5,
    marginTop: 1,
  },
  quickActionsRow: {
    gap: SPACING.sm,
  },
  quickBtn: {
    flex: 1,
    borderRadius: RADII.pill,
    paddingVertical: 12,
    paddingHorizontal: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  quickBtnPrimaryText: {
    color: '#FFFFFF',
    fontFamily: FONTS.semibold,
    fontSize: 14,
  },
  quickBtnSecondaryText: {
    fontFamily: FONTS.semibold,
    fontSize: 14,
  },
  section: {
    gap: SPACING.sm,
  },
  sectionHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitleWrap: {
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontFamily: FONTS.displaySemibold,
    fontSize: 16,
  },
  seeAllText: {
    fontFamily: FONTS.medium,
    fontSize: 13,
  },
  listGap: {
    gap: SPACING.sm,
  },
});
