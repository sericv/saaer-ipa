import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react-native';
import { useTheme } from '../../src/theme/ThemeContext';
import { useLanguage } from '../../src/i18n/LanguageContext';
import { useSair } from '../../src/contexts/SairContext';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { TaskRow } from '../../src/components/TaskRow';
import { EmptyState } from '../../src/components/EmptyState';
import { FONTS, RADII, SPACING, cardShadow } from '../../src/theme/tokens';
import {
  getMonthGridDates,
  getTodayIso,
  getWeekDates,
  getWeekdayLabels,
  isSameDay,
  toIsoDateString,
} from '../../src/utils/dateUtils';
import { isTaskCompleted } from '../../src/utils/taskHierarchy';
import { Task } from '../../src/types/models';

type CalendarMode = 'day' | 'week' | 'month';

export default function CalendarScreen() {
  const { colors } = useTheme();
  const { language, isRTL, writingDirection, textAlign, t, formatDate } = useLanguage();
  const { tasks, preferences, toggleTaskComplete, triggerHaptic } = useSair();

  const weekStart = preferences.weekStart || 'saturday';
  const [mode, setMode] = useState<CalendarMode>('month');
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());

  const selectedIso = useMemo(() => toIsoDateString(selectedDate), [selectedDate]);
  const todayIso = getTodayIso();

  // Map YYYY-MM-DD -> tasks[]
  const tasksByDate = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const task of tasks) {
      if (!task.dueDate) continue;
      const key = task.dueDate.split('T')[0];
      const existing = map.get(key) || [];
      existing.push(task);
      map.set(key, existing);
    }
    return map;
  }, [tasks]);

  const weekdayLabels = useMemo(
    () => getWeekdayLabels(language, weekStart),
    [language, weekStart]
  );

  const monthDates = useMemo(
    () => getMonthGridDates(selectedDate.getFullYear(), selectedDate.getMonth(), weekStart),
    [selectedDate, weekStart]
  );

  const weekDates = useMemo(
    () => getWeekDates(selectedDate, weekStart),
    [selectedDate, weekStart]
  );

  const selectedDayTasks = useMemo(() => {
    const list = tasksByDate.get(selectedIso) || [];
    return [...list].sort((a, b) => {
      const aDone = isTaskCompleted(a);
      const bDone = isTaskCompleted(b);
      if (aDone !== bDone) return aDone ? 1 : -1;
      return (a.dueTime || '99:99').localeCompare(b.dueTime || '99:99');
    });
  }, [tasksByDate, selectedIso]);

  const upcomingSchedule = useMemo(() => {
    return tasks
      .filter((item) => {
        if (!item.dueDate || isTaskCompleted(item)) return false;
        const d = item.dueDate.split('T')[0];
        return d > selectedIso;
      })
      .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''))
      .slice(0, 6);
  }, [tasks, selectedIso]);

  const shiftPeriod = (direction: -1 | 1) => {
    triggerHaptic('light');
    setSelectedDate((prev) => {
      const next = new Date(prev);
      if (mode === 'day') {
        next.setDate(next.getDate() + direction);
      } else if (mode === 'week') {
        next.setDate(next.getDate() + direction * 7);
      } else {
        next.setMonth(next.getMonth() + direction);
      }
      return next;
    });
  };

  const goToday = () => {
    triggerHaptic('light');
    setSelectedDate(new Date());
  };

  const periodTitle = useMemo(() => {
    if (mode === 'day') {
      return formatDate(selectedDate, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      });
    }
    return formatDate(selectedDate, { month: 'long', year: 'numeric' });
  }, [mode, selectedDate, formatDate]);

  const renderDayCell = (d: Date, inMonth: boolean) => {
    const iso = toIsoDateString(d);
    const dayTasks = tasksByDate.get(iso) || [];
    const isSelected = isSameDay(d, selectedDate);
    const isToday = iso === todayIso;
    const hasPending = dayTasks.some((item) => !isTaskCompleted(item));
    const hasCompleted = dayTasks.some((item) => isTaskCompleted(item));

    return (
      <Pressable
        key={iso}
        onPress={() => {
          triggerHaptic('light');
          setSelectedDate(d);
        }}
        style={styles.dayCell}
      >
        <View
          style={[
            styles.dayCircle,
            isSelected && { backgroundColor: colors.accent },
            !isSelected &&
              isToday && {
                borderColor: colors.accent,
                borderWidth: 1.5,
                backgroundColor: colors.accentSoft,
              },
          ]}
        >
          <Text
            style={[
              styles.dayNum,
              {
                color: isSelected
                  ? '#FFFFFF'
                  : !inMonth
                  ? colors.textTertiary
                  : isToday
                  ? colors.accent
                  : colors.textPrimary,
                fontFamily: isSelected || isToday ? FONTS.bold : FONTS.medium,
              },
            ]}
          >
            {d.getDate()}
          </Text>
        </View>
        <View style={styles.dotsRow}>
          {hasPending ? (
            <View
              style={[
                styles.dot,
                { backgroundColor: isSelected ? colors.accent : colors.accent },
              ]}
            />
          ) : null}
          {hasCompleted ? (
            <View style={[styles.dot, { backgroundColor: colors.sage }]} />
          ) : null}
        </View>
      </Pressable>
    );
  };

  const monthRows = useMemo(() => {
    const rows: Date[][] = [];
    for (let i = 0; i < monthDates.length; i += 7) {
      rows.push(monthDates.slice(i, i + 7));
    }
    return rows;
  }, [monthDates]);

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: colors.canvas }]}>
      <ScreenHeader
        title={t('calendar.title')}
        rightSlot={
          <Pressable
            onPress={() => {
              triggerHaptic('light');
              router.push({
                pathname: '/task-form',
                params: { defaultDueDate: selectedIso },
              });
            }}
            style={({ pressed }) => [
              styles.addBtn,
              { backgroundColor: pressed ? colors.accentPressed : colors.accent },
            ]}
          >
            <Plus size={19} color="#FFFFFF" strokeWidth={2.4} />
          </Pressable>
        }
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* View Switcher */}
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
          {(['day', 'week', 'month'] as CalendarMode[]).map((m) => {
            const active = mode === m;
            return (
              <Pressable
                key={m}
                onPress={() => {
                  triggerHaptic('light');
                  setMode(m);
                }}
                style={[
                  styles.segmentItem,
                  active && {
                    backgroundColor: colors.canvasElevated,
                    borderColor: colors.border,
                    borderWidth: 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    {
                      color: active ? colors.textPrimary : colors.textSecondary,
                      fontFamily: active ? FONTS.semibold : FONTS.medium,
                    },
                  ]}
                >
                  {t(`calendar.views.${m}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Calendar Card */}
        <View
          style={[
            styles.calendarCard,
            cardShadow(colors),
            { backgroundColor: colors.canvasElevated, borderColor: colors.border },
          ]}
        >
          <View
            style={[
              styles.periodBar,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <View
              style={[
                styles.periodNav,
                { flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              <Pressable onPress={() => shiftPeriod(-1)} hitSlop={10} style={styles.navArrow}>
                {isRTL ? (
                  <ChevronRight size={20} color={colors.textPrimary} />
                ) : (
                  <ChevronLeft size={20} color={colors.textPrimary} />
                )}
              </Pressable>
              <Text style={[styles.periodTitle, { color: colors.textPrimary }]}>
                {periodTitle}
              </Text>
              <Pressable onPress={() => shiftPeriod(1)} hitSlop={10} style={styles.navArrow}>
                {isRTL ? (
                  <ChevronLeft size={20} color={colors.textPrimary} />
                ) : (
                  <ChevronRight size={20} color={colors.textPrimary} />
                )}
              </Pressable>
            </View>

            <Pressable
              onPress={goToday}
              style={[
                styles.todayPill,
                { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder },
              ]}
            >
              <Text style={[styles.todayPillText, { color: colors.accent }]}>
                {t('calendar.todayButton')}
              </Text>
            </Pressable>
          </View>

          {mode !== 'day' ? (
            <>
              <View
                style={[
                  styles.weekRow,
                  { flexDirection: isRTL ? 'row-reverse' : 'row' },
                ]}
              >
                {weekdayLabels.map((lbl, idx) => (
                  <Text
                    key={`${lbl}_${idx}`}
                    style={[styles.weekdayLabel, { color: colors.textTertiary }]}
                  >
                    {lbl}
                  </Text>
                ))}
              </View>

              {mode === 'week' ? (
                <View
                  style={[
                    styles.weekRow,
                    { flexDirection: isRTL ? 'row-reverse' : 'row' },
                  ]}
                >
                  {weekDates.map((d) => renderDayCell(d, true))}
                </View>
              ) : (
                <View style={styles.monthGrid}>
                  {monthRows.map((row, rowIdx) => (
                    <View
                      key={rowIdx}
                      style={[
                        styles.weekRow,
                        { flexDirection: isRTL ? 'row-reverse' : 'row' },
                      ]}
                    >
                      {row.map((d) =>
                        renderDayCell(d, d.getMonth() === selectedDate.getMonth())
                      )}
                    </View>
                  ))}
                </View>
              )}
            </>
          ) : null}
        </View>

        {/* Selected Date Tasks */}
        <View style={styles.section}>
          <View
            style={[
              styles.sectionHeader,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <Text
              style={[
                styles.sectionTitle,
                { color: colors.textPrimary, textAlign, writingDirection },
              ]}
            >
              {t('calendar.tasksForDate', {
                date: formatDate(selectedDate, { day: 'numeric', month: 'short' }),
              })}
            </Text>
            <Pressable
              onPress={() => {
                triggerHaptic('light');
                router.push({
                  pathname: '/task-form',
                  params: { defaultDueDate: selectedIso },
                });
              }}
            >
              <Text style={[styles.addLink, { color: colors.accent }]}>
                + {t('tasks.newTask')}
              </Text>
            </Pressable>
          </View>

          {selectedDayTasks.length === 0 ? (
            <EmptyState
              icon={<CalendarDays size={24} color={colors.accent} strokeWidth={1.8} />}
              title={t('calendar.noTasksForDay')}
              description={t('calendar.noTasksForDayHint')}
              primaryAction={{
                label: t('calendar.addTaskOnDate'),
                icon: <Plus size={15} color="#FFFFFF" />,
                onPress: () =>
                  router.push({
                    pathname: '/task-form',
                    params: { defaultDueDate: selectedIso },
                  }),
              }}
            />
          ) : (
            <View style={styles.listGap}>
              {selectedDayTasks.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  allTasks={tasks}
                  onPress={() =>
                    router.push({ pathname: '/task/[id]', params: { id: task.id } })
                  }
                  onToggleComplete={() => toggleTaskComplete(task.id)}
                />
              ))}
            </View>
          )}
        </View>

        {/* Upcoming Schedule */}
        {upcomingSchedule.length > 0 ? (
          <View style={styles.section}>
            <Text
              style={[
                styles.sectionTitle,
                { color: colors.textPrimary, textAlign, writingDirection },
              ]}
            >
              {t('calendar.upcomingTitle')}
            </Text>
            <View style={styles.listGap}>
              {upcomingSchedule.map((task) => (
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
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: 110,
    gap: SPACING.lg,
  },
  segmented: {
    borderRadius: RADII.md,
    borderWidth: 1,
    padding: 3,
    gap: 3,
  },
  segmentItem: {
    flex: 1,
    borderRadius: RADII.sm,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: {
    fontSize: 13,
  },
  calendarCard: {
    borderRadius: RADII.lg,
    borderWidth: 1,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  periodBar: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    paddingBottom: 4,
  },
  periodNav: {
    alignItems: 'center',
    gap: SPACING.sm,
  },
  navArrow: {
    padding: 4,
  },
  periodTitle: {
    fontFamily: FONTS.displaySemibold,
    fontSize: 16,
  },
  todayPill: {
    borderRadius: RADII.pill,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  todayPillText: {
    fontFamily: FONTS.semibold,
    fontSize: 12,
  },
  weekRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  weekdayLabel: {
    flex: 1,
    textAlign: 'center',
    fontFamily: FONTS.medium,
    fontSize: 11.5,
    paddingVertical: 4,
  },
  monthGrid: {
    gap: 4,
  },
  dayCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 3,
    gap: 3,
  },
  dayCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNum: {
    fontSize: 14,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 3,
    height: 5,
    alignItems: 'center',
  },
  dot: {
    width: 4.5,
    height: 4.5,
    borderRadius: 2.5,
  },
  section: {
    gap: SPACING.sm,
  },
  sectionHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontFamily: FONTS.displaySemibold,
    fontSize: 16,
  },
  addLink: {
    fontFamily: FONTS.semibold,
    fontSize: 13,
  },
  listGap: {
    gap: SPACING.sm,
  },
});
