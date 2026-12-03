import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bell,
  Calendar,
  Check,
  Edit3,
  Layers,
  Link2,
  Plus,
  StickyNote,
  Trash2,
  User,
  X,
} from 'lucide-react-native';
import { useTheme } from '../../src/theme/ThemeContext';
import { useLanguage } from '../../src/i18n/LanguageContext';
import { useSair } from '../../src/contexts/SairContext';
import { ReminderPickerSheet } from '../../src/components/ReminderPickerSheet';
import { FONTS, RADII, SPACING, cardShadow } from '../../src/theme/tokens';
import {
  getParentProgress,
  getParentTask,
  getSubtasksForParent,
  isParentTask,
  isSubtask,
  isTaskCompleted,
  normalizeTaskStatus,
} from '../../src/utils/taskHierarchy';
import { getTaskNotes } from '../../src/services/taskService';
import { formatReminderDateTime } from '../../src/services/reminderService';
import { formatTimeString, parseIsoDate } from '../../src/utils/dateUtils';
import { Reminder, Task, TaskPriority, TaskStatus } from '../../src/types/models';

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { language, isRTL, writingDirection, textAlign, t, formatDate } = useLanguage();
  const {
    tasks,
    notes,
    reminders,
    addTask,
    updateTask,
    deleteTask,
    toggleTaskComplete,
    reorderSubtasks,
    addTaskNote,
    deleteTaskNote,
    scheduleReminder,
    cancelReminder,
    showToast,
    triggerHaptic,
  } = useSair();

  const task = useMemo(() => tasks.find((item) => item.id === id), [tasks, id]);

  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [newTaskNote, setNewTaskNote] = useState('');
  const [editingSubtask, setEditingSubtask] = useState<Task | null>(null);
  const [subTitle, setSubTitle] = useState('');
  const [subDesc, setSubDesc] = useState('');
  const [subAssignee, setSubAssignee] = useState('');
  const [subPriority, setSubPriority] = useState<TaskPriority>('medium');

  if (!task) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]}>
        <View
          style={[
            styles.topBar,
            { flexDirection: isRTL ? 'row-reverse' : 'row' },
          ]}
        >
          <Pressable onPress={() => router.back()} hitSlop={10}>
            {isRTL ? (
              <ArrowRight size={22} color={colors.textPrimary} />
            ) : (
              <ArrowLeft size={22} color={colors.textPrimary} />
            )}
          </Pressable>
        </View>
        <View style={styles.notFound}>
          <Text style={[styles.notFoundText, { color: colors.textSecondary }]}>
            {t('tasks.emptyTitle')}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const parentTask = isSubtask(task) ? getParentTask(tasks, task) : null;
  const isParent = isParentTask(task);
  const subtasks = isParent ? getSubtasksForParent(tasks, task.id) : [];
  const progress = isParent ? getParentProgress(tasks, task.id) : null;
  const currentStatus = normalizeTaskStatus(task);
  const taskStickyNotes = getTaskNotes(task);
  const linkedNote = task.sourceNoteId
    ? notes.find((n) => n.id === task.sourceNoteId)
    : undefined;
  const scheduledReminders = reminders.filter(
    (r) => r.targetId === task.id && r.status === 'scheduled'
  );

  const handleStatusChange = async (next: 'pending' | 'in_progress' | 'completed') => {
    const isComplete = next === 'completed';
    const res = await updateTask(task.id, {
      status: next,
      completed: isComplete,
      completedAt: isComplete ? task.completedAt || new Date().toISOString() : null,
    });
    if (!res.blocked) {
      triggerHaptic(isComplete ? 'success' : 'light');
    }
  };

  const handleDelete = () => {
    const message =
      isParent && subtasks.length > 0
        ? t('tasks.deleteParentConfirmMessage', { count: subtasks.length })
        : t('tasks.deleteConfirmMessage');

    Alert.alert(t('tasks.deleteConfirmTitle'), message, [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: async () => {
          await deleteTask(task.id);
          router.back();
        },
      },
    ]);
  };

  const handleAddSubtask = async () => {
    const clean = newSubtaskTitle.trim();
    if (!clean) return;
    setNewSubtaskTitle('');
    await addTask({
      title: clean,
      parentId: task.id,
      taskType: 'subtask',
      category: task.category,
      priority: 'medium',
      status: 'todo',
    });
  };

  const openEditSubtask = (sub: Task) => {
    setEditingSubtask(sub);
    setSubTitle(sub.title);
    setSubDesc(sub.description || sub.notes || '');
    setSubAssignee(sub.assignee || '');
    setSubPriority(sub.priority || 'medium');
  };

  const handleSaveSubtask = async () => {
    if (!editingSubtask || !subTitle.trim()) return;
    await updateTask(editingSubtask.id, {
      title: subTitle.trim(),
      description: subDesc.trim(),
      notes: subDesc.trim(),
      assignee: subAssignee.trim() || null,
      priority: subPriority,
    });
    setEditingSubtask(null);
    triggerHaptic('success');
  };

  const handleMoveSubtask = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= subtasks.length) return;
    const ids = subtasks.map((s) => s.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(targetIdx, 0, moved);
    triggerHaptic('light');
    await reorderSubtasks(task.id, ids);
  };

  const handleAddStickyNote = async () => {
    if (!newTaskNote.trim()) return;
    const text = newTaskNote.trim();
    setNewTaskNote('');
    await addTaskNote(task.id, text);
    triggerHaptic('light');
  };

  const handleScheduleReminder = async (iso: string, preset: Reminder['preset']) => {
    await scheduleReminder({
      targetType: 'task',
      targetId: task.id,
      title: task.title,
      body: task.description || t('notifications.title'),
      dueAt: iso,
      preset,
    });
    showToast(t('common.success'), 'success');
  };

  const dueFormatted = (() => {
    if (!task.dueDate) return t('home.noDueDate');
    const parsed = parseIsoDate(task.dueDate);
    const dateStr = parsed
      ? formatDate(parsed, { weekday: 'short', day: 'numeric', month: 'short' })
      : task.dueDate;
    return task.dueTime
      ? `${dateStr} · ${formatTimeString(task.dueTime, language)}`
      : dateStr;
  })();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]}>
      {/* Top Bar */}
      <View
        style={[
          styles.topBar,
          {
            borderBottomColor: colors.separator,
            flexDirection: isRTL ? 'row-reverse' : 'row',
          },
        ]}
      >
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.iconAction}>
          {isRTL ? (
            <ArrowRight size={22} color={colors.textPrimary} />
          ) : (
            <ArrowLeft size={22} color={colors.textPrimary} />
          )}
        </Pressable>

        <Text style={[styles.topTitle, { color: colors.textSecondary }]}>
          {isSubtask(task) ? t('tasks.detail.subtaskTitle') : t('tasks.detail.title')}
        </Text>

        <View
          style={[
            styles.topActions,
            { flexDirection: isRTL ? 'row-reverse' : 'row' },
          ]}
        >
          <Pressable
            onPress={() =>
              router.push({ pathname: '/task-form', params: { taskId: task.id } })
            }
            hitSlop={10}
            style={styles.iconAction}
          >
            <Edit3 size={19} color={colors.textPrimary} />
          </Pressable>
          <Pressable onPress={handleDelete} hitSlop={10} style={styles.iconAction}>
            <Trash2 size={19} color={colors.danger} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Linked Parent Banner for Subtasks */}
        {parentTask ? (
          <Pressable
            onPress={() =>
              router.replace({ pathname: '/task/[id]', params: { id: parentTask.id } })
            }
            style={[
              styles.parentBanner,
              {
                backgroundColor: colors.accentSoft,
                borderColor: colors.accentBorder,
                flexDirection: isRTL ? 'row-reverse' : 'row',
              },
            ]}
          >
            <Layers size={16} color={colors.accent} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.parentBannerLabel, { color: colors.accent, textAlign }]}>
                {t('tasks.subtasks.linkedParent')}
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.parentBannerTitle, { color: colors.textPrimary, textAlign }]}
              >
                {parentTask.title}
              </Text>
            </View>
            <Text style={[styles.openParentLink, { color: colors.accent }]}>
              {t('tasks.subtasks.openParent')}
            </Text>
          </Pressable>
        ) : null}

        {/* Main Card */}
        <View
          style={[
            styles.card,
            cardShadow(colors),
            { backgroundColor: colors.canvasElevated, borderColor: colors.border },
          ]}
        >
          <Text
            style={[
              styles.title,
              {
                color: colors.textPrimary,
                textAlign,
                writingDirection,
                textDecorationLine: isTaskCompleted(task) ? 'line-through' : 'none',
              },
            ]}
          >
            {task.title}
          </Text>

          {task.description || task.notes ? (
            <Text
              style={[
                styles.description,
                { color: colors.textSecondary, textAlign, writingDirection },
              ]}
            >
              {task.description || task.notes}
            </Text>
          ) : null}

          <View style={[styles.sep, { backgroundColor: colors.separator }]} />

          <View
            style={[
              styles.metaGrid,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <View
              style={[
                styles.metaItem,
                { flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              <Calendar size={14} color={colors.accent} />
              <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                {dueFormatted}
              </Text>
            </View>
            <View style={[styles.metaPill, { backgroundColor: colors.canvasSubtle }]}>
              <Text style={[styles.metaText, { color: colors.textPrimary }]}>
                {t(`common.${task.priority}Priority`)}
              </Text>
            </View>
            {task.category ? (
              <View style={[styles.metaPill, { backgroundColor: colors.canvasSubtle }]}>
                <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                  {task.category}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Status Segmented Control */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary, textAlign }]}>
            {t('tasks.detail.statusSection')}
          </Text>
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
            {(['pending', 'in_progress', 'completed'] as const).map((st) => {
              const active = currentStatus === st;
              return (
                <Pressable
                  key={st}
                  onPress={() => handleStatusChange(st)}
                  style={[
                    styles.segmentBtn,
                    active && {
                      backgroundColor: st === 'completed' ? colors.sage : colors.accent,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      {
                        color: active ? '#FFFFFF' : colors.textSecondary,
                        fontFamily: active ? FONTS.semibold : FONTS.medium,
                      },
                    ]}
                  >
                    {t(`tasks.statuses.${st}`)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Subtasks Section (for Parent Tasks) */}
        {isParent ? (
          <View
            style={[
              styles.card,
              cardShadow(colors),
              { backgroundColor: colors.canvasElevated, borderColor: colors.border },
            ]}
          >
            <View
              style={[
                styles.sectionHeaderRow,
                { flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              <View
                style={[
                  styles.titleWithIcon,
                  { flexDirection: isRTL ? 'row-reverse' : 'row' },
                ]}
              >
                <Layers size={17} color={colors.accent} />
                <Text style={[styles.cardSectionTitle, { color: colors.textPrimary }]}>
                  {t('tasks.subtasks.sectionTitle')}
                </Text>
              </View>
              {progress?.hasSubtasks ? (
                <Text style={[styles.progressLabel, { color: colors.accent }]}>
                  {t('tasks.subtasks.progressText', {
                    completed: progress.completed,
                    total: progress.total,
                    percent: progress.percentage,
                  })}
                </Text>
              ) : null}
            </View>

            {progress?.hasSubtasks ? (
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

            <Text style={[styles.hintText, { color: colors.textTertiary, textAlign }]}>
              {t('tasks.subtasks.autoCompleteHint')}
            </Text>

            {subtasks.length === 0 ? (
              <View style={styles.emptySubBox}>
                <Text style={[styles.emptySubTitle, { color: colors.textSecondary }]}>
                  {t('tasks.subtasks.emptyTitle')}
                </Text>
                <Text style={[styles.emptySubHint, { color: colors.textTertiary }]}>
                  {t('tasks.subtasks.emptyHint')}
                </Text>
              </View>
            ) : (
              <View style={styles.subtasksList}>
                {subtasks.map((sub, idx) => {
                  const subDone = isTaskCompleted(sub);
                  return (
                    <View
                      key={sub.id}
                      style={[
                        styles.subtaskRow,
                        {
                          backgroundColor: colors.canvasSubtle,
                          borderColor: colors.border,
                          flexDirection: isRTL ? 'row-reverse' : 'row',
                        },
                      ]}
                    >
                      <Pressable
                        onPress={() => toggleTaskComplete(sub.id)}
                        hitSlop={8}
                        style={[
                          styles.subCheckbox,
                          {
                            borderColor: subDone ? colors.sage : colors.borderStrong,
                            backgroundColor: subDone ? colors.sage : 'transparent',
                          },
                        ]}
                      >
                        {subDone ? <Check size={12} color="#FFFFFF" strokeWidth={2.8} /> : null}
                      </Pressable>

                      <Pressable
                        onPress={() => openEditSubtask(sub)}
                        style={styles.subContent}
                      >
                        <Text
                          style={[
                            styles.subTitle,
                            {
                              color: subDone ? colors.textTertiary : colors.textPrimary,
                              textDecorationLine: subDone ? 'line-through' : 'none',
                              textAlign,
                              writingDirection,
                            },
                          ]}
                        >
                          {sub.title}
                        </Text>
                        {sub.assignee ? (
                          <View
                            style={[
                              styles.subMeta,
                              { flexDirection: isRTL ? 'row-reverse' : 'row' },
                            ]}
                          >
                            <User size={11} color={colors.textTertiary} />
                            <Text style={[styles.subMetaText, { color: colors.textTertiary }]}>
                              {sub.assignee}
                            </Text>
                          </View>
                        ) : null}
                      </Pressable>

                      <View
                        style={[
                          styles.subControls,
                          { flexDirection: isRTL ? 'row-reverse' : 'row' },
                        ]}
                      >
                        <Pressable
                          disabled={idx === 0}
                          onPress={() => handleMoveSubtask(idx, -1)}
                          hitSlop={6}
                          style={{ opacity: idx === 0 ? 0.25 : 1 }}
                        >
                          <ArrowUp size={15} color={colors.textSecondary} />
                        </Pressable>
                        <Pressable
                          disabled={idx === subtasks.length - 1}
                          onPress={() => handleMoveSubtask(idx, 1)}
                          hitSlop={6}
                          style={{ opacity: idx === subtasks.length - 1 ? 0.25 : 1 }}
                        >
                          <ArrowDown size={15} color={colors.textSecondary} />
                        </Pressable>
                        <Pressable
                          onPress={() =>
                            Alert.alert(
                              t('common.delete'),
                              t('tasks.subtasks.deleteSubtaskConfirm'),
                              [
                                { text: t('common.cancel'), style: 'cancel' },
                                {
                                  text: t('common.delete'),
                                  style: 'destructive',
                                  onPress: () => deleteTask(sub.id),
                                },
                              ]
                            )
                          }
                          hitSlop={6}
                        >
                          <Trash2 size={15} color={colors.danger} />
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}

            {/* Quick Inline Subtask Add */}
            <View
              style={[
                styles.inlineAddRow,
                { flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              <TextInput
                value={newSubtaskTitle}
                onChangeText={setNewSubtaskTitle}
                placeholder={t('tasks.subtasks.addPlaceholder')}
                placeholderTextColor={colors.textTertiary}
                onSubmitEditing={handleAddSubtask}
                returnKeyType="done"
                style={[
                  styles.inlineInput,
                  {
                    backgroundColor: colors.canvasSubtle,
                    borderColor: colors.border,
                    color: colors.textPrimary,
                    textAlign,
                  },
                ]}
              />
              <Pressable
                onPress={handleAddSubtask}
                style={[styles.inlineAddBtn, { backgroundColor: colors.accent }]}
              >
                <Plus size={18} color="#FFFFFF" />
              </Pressable>
            </View>
          </View>
        ) : null}

        {/* Linked Note */}
        {linkedNote ? (
          <Pressable
            onPress={() =>
              router.push({ pathname: '/note/[id]', params: { id: linkedNote.id } })
            }
            style={[
              styles.card,
              {
                backgroundColor: colors.canvasElevated,
                borderColor: colors.border,
                flexDirection: isRTL ? 'row-reverse' : 'row',
                alignItems: 'center',
              },
            ]}
          >
            <Link2 size={17} color={colors.accent} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.hintText, { color: colors.textTertiary, textAlign }]}>
                {t('tasks.detail.sourceNoteLabel')}
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.cardSectionTitle, { color: colors.textPrimary, textAlign }]}
              >
                {linkedNote.title || t('home.untitledNote')}
              </Text>
            </View>
          </Pressable>
        ) : null}

        {/* Reminders Section */}
        <View
          style={[
            styles.card,
            cardShadow(colors),
            { backgroundColor: colors.canvasElevated, borderColor: colors.border },
          ]}
        >
          <View
            style={[
              styles.sectionHeaderRow,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <View
              style={[
                styles.titleWithIcon,
                { flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              <Bell size={17} color={colors.accent} />
              <Text style={[styles.cardSectionTitle, { color: colors.textPrimary }]}>
                {t('tasks.detail.remindersSection')}
              </Text>
            </View>
            <Pressable
              onPress={() => setReminderModalOpen(true)}
              style={[styles.smallPillBtn, { backgroundColor: colors.accentSoft }]}
            >
              <Text style={[styles.smallPillText, { color: colors.accent }]}>
                + {t('tasks.detail.addReminder')}
              </Text>
            </Pressable>
          </View>

          {scheduledReminders.map((rem) => (
            <View
              key={rem.id}
              style={[
                styles.reminderRow,
                {
                  backgroundColor: colors.canvasSubtle,
                  borderColor: colors.border,
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                },
              ]}
            >
              <Text
                style={[
                  styles.reminderText,
                  { color: colors.textPrimary, textAlign, writingDirection },
                ]}
              >
                {formatReminderDateTime(rem.dueAt, language)}
              </Text>
              <Pressable onPress={() => cancelReminder(rem.id)} hitSlop={8}>
                <X size={16} color={colors.danger} />
              </Pressable>
            </View>
          ))}
        </View>

        {/* Task Sticky Notes */}
        <View
          style={[
            styles.card,
            cardShadow(colors),
            { backgroundColor: colors.canvasElevated, borderColor: colors.border },
          ]}
        >
          <View
            style={[
              styles.titleWithIcon,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <StickyNote size={17} color={colors.accent} />
            <Text style={[styles.cardSectionTitle, { color: colors.textPrimary }]}>
              {t('tasks.detail.notesSection')}
            </Text>
          </View>

          {taskStickyNotes.length === 0 ? (
            <Text style={[styles.hintText, { color: colors.textTertiary, textAlign }]}>
              {t('tasks.detail.noTaskNotes')}
            </Text>
          ) : (
            taskStickyNotes.map((tn) => (
              <View
                key={tn.id}
                style={[
                  styles.reminderRow,
                  {
                    backgroundColor: colors.canvasSubtle,
                    borderColor: colors.border,
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.reminderText,
                    { color: colors.textPrimary, textAlign, writingDirection },
                  ]}
                >
                  {tn.content}
                </Text>
                <Pressable onPress={() => deleteTaskNote(task.id, tn.id)} hitSlop={8}>
                  <Trash2 size={15} color={colors.danger} />
                </Pressable>
              </View>
            ))
          )}

          <View
            style={[
              styles.inlineAddRow,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <TextInput
              value={newTaskNote}
              onChangeText={setNewTaskNote}
              placeholder={t('tasks.detail.addNotePlaceholder')}
              placeholderTextColor={colors.textTertiary}
              onSubmitEditing={handleAddStickyNote}
              returnKeyType="done"
              style={[
                styles.inlineInput,
                {
                  backgroundColor: colors.canvasSubtle,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                  textAlign,
                },
              ]}
            />
            <Pressable
              onPress={handleAddStickyNote}
              style={[styles.inlineAddBtn, { backgroundColor: colors.accent }]}
            >
              <Plus size={18} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <ReminderPickerSheet
        visible={reminderModalOpen}
        onClose={() => setReminderModalOpen(false)}
        dueDate={task.dueDate}
        dueTime={task.dueTime}
        onSelect={handleScheduleReminder}
      />

      {/* Edit Subtask Modal */}
      <Modal
        visible={Boolean(editingSubtask)}
        transparent
        animationType="slide"
        onRequestClose={() => setEditingSubtask(null)}
      >
        <Pressable style={styles.backdrop} onPress={() => setEditingSubtask(null)}>
          <Pressable
            style={[
              styles.modalSheet,
              { backgroundColor: colors.canvasElevated, borderColor: colors.border },
            ]}
            onPress={(e) => e.stopPropagation()}
          >
            <View
              style={[
                styles.modalHeader,
                { flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                {t('tasks.subtasks.editTitle')}
              </Text>
              <Pressable onPress={() => setEditingSubtask(null)}>
                <X size={20} color={colors.textSecondary} />
              </Pressable>
            </View>

            <TextInput
              value={subTitle}
              onChangeText={setSubTitle}
              placeholder={t('tasks.form.titlePlaceholder')}
              placeholderTextColor={colors.textTertiary}
              style={[
                styles.modalInput,
                {
                  backgroundColor: colors.canvasSubtle,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                  textAlign,
                },
              ]}
            />

            <TextInput
              value={subDesc}
              onChangeText={setSubDesc}
              placeholder={t('tasks.form.descPlaceholder')}
              placeholderTextColor={colors.textTertiary}
              multiline
              style={[
                styles.modalInput,
                {
                  height: 76,
                  paddingTop: 10,
                  textAlignVertical: 'top',
                  backgroundColor: colors.canvasSubtle,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                  textAlign,
                },
              ]}
            />

            <TextInput
              value={subAssignee}
              onChangeText={setSubAssignee}
              placeholder={t('tasks.subtasks.assigneePlaceholder')}
              placeholderTextColor={colors.textTertiary}
              style={[
                styles.modalInput,
                {
                  backgroundColor: colors.canvasSubtle,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                  textAlign,
                },
              ]}
            />

            <View
              style={[
                styles.prioRow,
                { flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              {(['high', 'medium', 'low'] as TaskPriority[]).map((p) => {
                const active = subPriority === p;
                return (
                  <Pressable
                    key={p}
                    onPress={() => setSubPriority(p)}
                    style={[
                      styles.prioChip,
                      {
                        backgroundColor: active ? colors.accent : colors.canvasSubtle,
                        borderColor: active ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: active ? '#FFFFFF' : colors.textSecondary,
                        fontFamily: FONTS.medium,
                        fontSize: 13,
                      }}
                    >
                      {t(`common.${p}Priority`)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              onPress={handleSaveSubtask}
              style={[styles.modalSaveBtn, { backgroundColor: colors.accent }]}
            >
              <Text style={styles.modalSaveText}>{t('common.save')}</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topTitle: {
    fontFamily: FONTS.medium,
    fontSize: 14,
  },
  topActions: {
    alignItems: 'center',
    gap: SPACING.md,
  },
  iconAction: {
    padding: 4,
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notFoundText: {
    fontFamily: FONTS.medium,
    fontSize: 15,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: 60,
    gap: SPACING.lg,
  },
  parentBanner: {
    borderRadius: RADII.md,
    borderWidth: 1,
    padding: 12,
    alignItems: 'center',
    gap: 10,
  },
  parentBannerLabel: {
    fontFamily: FONTS.medium,
    fontSize: 11,
  },
  parentBannerTitle: {
    fontFamily: FONTS.semibold,
    fontSize: 14,
  },
  openParentLink: {
    fontFamily: FONTS.semibold,
    fontSize: 12.5,
  },
  card: {
    borderRadius: RADII.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  title: {
    fontFamily: FONTS.displayBold,
    fontSize: 21,
    lineHeight: 29,
  },
  description: {
    fontFamily: FONTS.regular,
    fontSize: 14.5,
    lineHeight: 22,
  },
  sep: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 4,
  },
  metaGrid: {
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  metaItem: {
    alignItems: 'center',
    gap: 5,
  },
  metaPill: {
    borderRadius: RADII.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  metaText: {
    fontFamily: FONTS.medium,
    fontSize: 12.5,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontFamily: FONTS.medium,
    fontSize: 13,
  },
  segmented: {
    borderRadius: RADII.md,
    borderWidth: 1,
    padding: 3,
    gap: 3,
  },
  segmentBtn: {
    flex: 1,
    borderRadius: RADII.sm,
    paddingVertical: 9,
    alignItems: 'center',
  },
  segmentText: {
    fontSize: 13,
  },
  sectionHeaderRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleWithIcon: {
    alignItems: 'center',
    gap: 7,
  },
  cardSectionTitle: {
    fontFamily: FONTS.displaySemibold,
    fontSize: 15.5,
  },
  progressLabel: {
    fontFamily: FONTS.semibold,
    fontSize: 12.5,
  },
  progressTrack: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  hintText: {
    fontFamily: FONTS.regular,
    fontSize: 12,
  },
  emptySubBox: {
    paddingVertical: 12,
    alignItems: 'center',
    gap: 3,
  },
  emptySubTitle: {
    fontFamily: FONTS.medium,
    fontSize: 13.5,
  },
  emptySubHint: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    textAlign: 'center',
  },
  subtasksList: {
    gap: 8,
  },
  subtaskRow: {
    borderRadius: RADII.md,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 10,
  },
  subCheckbox: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subContent: {
    flex: 1,
    gap: 2,
  },
  subTitle: {
    fontFamily: FONTS.medium,
    fontSize: 14,
  },
  subMeta: {
    alignItems: 'center',
    gap: 4,
  },
  subMetaText: {
    fontFamily: FONTS.regular,
    fontSize: 11.5,
  },
  subControls: {
    alignItems: 'center',
    gap: 10,
  },
  inlineAddRow: {
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  inlineInput: {
    flex: 1,
    borderRadius: RADII.md,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 42,
    fontFamily: FONTS.regular,
    fontSize: 14,
  },
  inlineAddBtn: {
    width: 42,
    height: 42,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallPillBtn: {
    borderRadius: RADII.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  smallPillText: {
    fontFamily: FONTS.semibold,
    fontSize: 12,
  },
  reminderRow: {
    borderRadius: RADII.md,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  reminderText: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 13.5,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.38)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: RADII.xl,
    borderTopRightRadius: RADII.xl,
    borderTopWidth: 1,
    padding: SPACING.xl,
    paddingBottom: 38,
    gap: SPACING.md,
  },
  modalHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontFamily: FONTS.displaySemibold,
    fontSize: 17,
  },
  modalInput: {
    borderRadius: RADII.md,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 46,
    fontFamily: FONTS.regular,
    fontSize: 14.5,
  },
  prioRow: {
    gap: 8,
  },
  prioChip: {
    flex: 1,
    borderRadius: RADII.pill,
    borderWidth: 1,
    paddingVertical: 8,
    alignItems: 'center',
  },
  modalSaveBtn: {
    borderRadius: RADII.pill,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSaveText: {
    color: '#FFFFFF',
    fontFamily: FONTS.semibold,
    fontSize: 15,
  },
});
