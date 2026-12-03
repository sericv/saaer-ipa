import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, Clock, Layers, StickyNote, User } from 'lucide-react-native';
import { Task } from '../types/models';
import { useTheme } from '../theme/ThemeContext';
import { useLanguage } from '../i18n/LanguageContext';
import { FONTS, RADII, SPACING, cardShadow } from '../theme/tokens';
import { getParentProgress, isParentTask, isSubtask, isTaskCompleted } from '../utils/taskHierarchy';
import { getTaskNotes } from '../services/taskService';
import { formatTimeString, isOverdueDate, isTodayDate, parseIsoDate } from '../utils/dateUtils';

interface TaskRowProps {
  task: Task;
  allTasks?: Task[];
  onPress: () => void;
  onToggleComplete: () => void;
  compact?: boolean;
}

export function TaskRow({
  task,
  allTasks = [],
  onPress,
  onToggleComplete,
  compact = false,
}: TaskRowProps) {
  const { colors } = useTheme();
  const { isRTL, writingDirection, textAlign, language, t, formatDate } = useLanguage();

  const completed = isTaskCompleted(task);
  const parent = isParentTask(task);
  const subtask = isSubtask(task);
  const progress = parent ? getParentProgress(allTasks, task.id) : null;
  const stickyCount = getTaskNotes(task).length;

  const overdue = !completed && isOverdueDate(task.dueDate);
  const today = !completed && isTodayDate(task.dueDate);

  const dueLabel = (() => {
    if (!task.dueDate) return null;
    if (today) {
      return task.dueTime
        ? `${t('common.today')} · ${formatTimeString(task.dueTime, language)}`
        : t('common.today');
    }
    const parsed = parseIsoDate(task.dueDate);
    if (!parsed) return task.dueDate;
    const datePart = formatDate(parsed, { month: 'short', day: 'numeric' });
    return task.dueTime
      ? `${datePart} · ${formatTimeString(task.dueTime, language)}`
      : datePart;
  })();

  const checkboxBorderColor = completed
    ? colors.sage
    : task.priority === 'high'
    ? colors.accent
    : colors.borderStrong;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        cardShadow(colors),
        {
          backgroundColor: colors.canvasElevated,
          borderColor: overdue ? colors.accentBorder : colors.border,
          opacity: pressed ? 0.88 : completed ? 0.72 : 1,
          paddingVertical: compact ? 12 : 14,
          flexDirection: isRTL ? 'row-reverse' : 'row',
        },
      ]}
    >
      <Pressable
        onPress={(e) => {
          e.stopPropagation();
          onToggleComplete();
        }}
        hitSlop={10}
        style={[
          styles.checkbox,
          {
            borderColor: checkboxBorderColor,
            backgroundColor: completed ? colors.sage : 'transparent',
          },
        ]}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: completed }}
      >
        {completed ? <Check size={13} color="#FFFFFF" strokeWidth={2.8} /> : null}
      </Pressable>

      <View style={styles.content}>
        <View
          style={[
            styles.topRow,
            { flexDirection: isRTL ? 'row-reverse' : 'row' },
          ]}
        >
          <Text
            numberOfLines={2}
            style={[
              styles.title,
              {
                color: completed ? colors.textTertiary : colors.textPrimary,
                textDecorationLine: completed ? 'line-through' : 'none',
                textAlign,
                writingDirection,
              },
            ]}
          >
            {task.title}
          </Text>
        </View>

        {!compact && (task.description || task.notes) ? (
          <Text
            numberOfLines={1}
            style={[
              styles.description,
              {
                color: colors.textSecondary,
                textAlign,
                writingDirection,
              },
            ]}
          >
            {task.description || task.notes}
          </Text>
        ) : null}

        <View
          style={[
            styles.metaRow,
            { flexDirection: isRTL ? 'row-reverse' : 'row' },
          ]}
        >
          {task.status === 'in_progress' && !completed ? (
            <View style={[styles.pill, { backgroundColor: colors.accentSoft }]}>
              <Text style={[styles.pillText, { color: colors.accent }]}>
                {t('tasks.statuses.in_progress')}
              </Text>
            </View>
          ) : null}

          {parent ? (
            <View
              style={[
                styles.pill,
                {
                  backgroundColor: colors.canvasSubtle,
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                },
              ]}
            >
              <Layers size={11} color={colors.accent} strokeWidth={2} />
              <Text style={[styles.pillText, { color: colors.textSecondary }]}>
                {progress?.hasSubtasks
                  ? t('home.subtasksProgress', {
                      completed: progress.completed,
                      total: progress.total,
                    })
                  : t('tasks.subtasks.parentLabel')}
              </Text>
            </View>
          ) : null}

          {subtask ? (
            <View style={[styles.pill, { backgroundColor: colors.canvasSubtle }]}>
              <Text style={[styles.pillText, { color: colors.textTertiary }]}>
                {t('tasks.subtasks.subtaskLabel')}
              </Text>
            </View>
          ) : null}

          {dueLabel ? (
            <View
              style={[
                styles.pill,
                {
                  backgroundColor: overdue ? colors.dangerSoft : colors.canvasSubtle,
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                },
              ]}
            >
              <Clock
                size={11}
                color={overdue ? colors.danger : colors.textSecondary}
                strokeWidth={2}
              />
              <Text
                style={[
                  styles.pillText,
                  { color: overdue ? colors.danger : colors.textSecondary },
                ]}
              >
                {overdue ? `${t('common.overdue')} · ${dueLabel}` : dueLabel}
              </Text>
            </View>
          ) : null}

          {task.priority === 'high' && !completed ? (
            <View style={[styles.pill, { backgroundColor: colors.accentSoft }]}>
              <Text style={[styles.pillText, { color: colors.accent }]}>
                {t('common.highPriority')}
              </Text>
            </View>
          ) : null}

          {task.category ? (
            <View style={[styles.pill, { backgroundColor: colors.canvasSubtle }]}>
              <Text style={[styles.pillText, { color: colors.textSecondary }]}>
                {task.category}
              </Text>
            </View>
          ) : null}

          {task.assignee ? (
            <View
              style={[
                styles.pill,
                {
                  backgroundColor: colors.canvasSubtle,
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                },
              ]}
            >
              <User size={10} color={colors.textSecondary} strokeWidth={2} />
              <Text style={[styles.pillText, { color: colors.textSecondary }]}>
                {task.assignee}
              </Text>
            </View>
          ) : null}

          {stickyCount > 0 ? (
            <View
              style={[
                styles.pill,
                {
                  backgroundColor: colors.canvasSubtle,
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                },
              ]}
            >
              <StickyNote size={10} color={colors.accent} strokeWidth={2} />
              <Text style={[styles.pillText, { color: colors.textSecondary }]}>
                {stickyCount}
              </Text>
            </View>
          ) : null}
        </View>

        {parent && progress?.hasSubtasks ? (
          <View style={[styles.progressTrack, { backgroundColor: colors.canvasMuted }]}>
            <View
              style={[
                styles.progressFill,
                {
                  backgroundColor:
                    progress.percentage === 100 ? colors.sage : colors.accent,
                  width: `${progress.percentage}%`,
                  alignSelf: isRTL ? 'flex-end' : 'flex-start',
                },
              ]}
            />
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADII.md,
    borderWidth: 1,
    paddingHorizontal: 14,
    alignItems: 'flex-start',
    gap: 12,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  content: {
    flex: 1,
    gap: 6,
  },
  topRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    flex: 1,
    fontFamily: FONTS.semibold,
    fontSize: 15,
    lineHeight: 22,
  },
  description: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  metaRow: {
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  pill: {
    borderRadius: RADII.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignItems: 'center',
    gap: 4,
  },
  pillText: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    lineHeight: 15,
  },
  progressTrack: {
    height: 3.5,
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: 2,
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
});
