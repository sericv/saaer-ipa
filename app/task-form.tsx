import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Calendar, Clock, Layers, Plus, Trash2, X } from 'lucide-react-native';
import { useTheme } from '../src/theme/ThemeContext';
import { useLanguage } from '../src/i18n/LanguageContext';
import { useSair } from '../src/contexts/SairContext';
import { FONTS, RADII, SPACING } from '../src/theme/tokens';
import { SubtaskDraft, TaskPriority, TaskStatus } from '../src/types/models';
import { parseIsoDate, toIsoDateString } from '../src/utils/dateUtils';

export default function TaskFormModal() {
  const params = useLocalSearchParams<{
    taskId?: string;
    defaultDueDate?: string;
    parentId?: string;
  }>();

  const { colors } = useTheme();
  const { language, isRTL, writingDirection, textAlign, t } = useLanguage();
  const { tasks, notes, preferences, addTask, updateTask, showToast, triggerHaptic } = useSair();

  const editingTask = useMemo(
    () => (params.taskId ? tasks.find((item) => item.id === params.taskId) : undefined),
    [params.taskId, tasks]
  );

  const isEditing = Boolean(editingTask);

  const [title, setTitle] = useState(editingTask?.title || '');
  const [description, setDescription] = useState(
    editingTask?.description || editingTask?.notes || ''
  );
  const [taskType, setTaskType] = useState<'regular' | 'parent'>(
    editingTask?.taskType === 'parent' ? 'parent' : 'regular'
  );
  const [priority, setPriority] = useState<TaskPriority>(
    editingTask?.priority || (preferences.defaultPriority as TaskPriority) || 'medium'
  );
  const [status, setStatus] = useState<TaskStatus>(
    editingTask?.completed || editingTask?.status === 'completed'
      ? 'completed'
      : editingTask?.status === 'in_progress'
      ? 'in_progress'
      : 'pending'
  );
  const [category, setCategory] = useState(
    editingTask?.category || (language === 'ar' ? 'عام' : 'General')
  );
  const [dueDate, setDueDate] = useState<string | null>(
    editingTask?.dueDate ?? params.defaultDueDate ?? null
  );
  const [dueTime, setDueTime] = useState<string | null>(editingTask?.dueTime ?? null);
  const [sourceNoteId, setSourceNoteId] = useState<string | null>(
    editingTask?.sourceNoteId ?? null
  );
  const [autoReminder, setAutoReminder] = useState(false);

  const [initialSubtasks, setInitialSubtasks] = useState<SubtaskDraft[]>([]);
  const [subtaskDraft, setSubtaskDraft] = useState('');

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleAddDraftSubtask = () => {
    const clean = subtaskDraft.trim();
    if (!clean) return;
    setInitialSubtasks((prev) => [...prev, { title: clean, status: 'todo' }]);
    setSubtaskDraft('');
  };

  const handleSave = async () => {
    setError('');
    if (!title.trim()) {
      setError(t('tasks.form.titleRequired'));
      return;
    }

    setSaving(true);
    try {
      const linkedNote = sourceNoteId ? notes.find((n) => n.id === sourceNoteId) : null;

      if (isEditing && editingTask) {
        const res = await updateTask(editingTask.id, {
          title: title.trim(),
          description: description.trim(),
          notes: description.trim(),
          priority,
          status,
          completed: status === 'completed',
          completedAt:
            status === 'completed' ? editingTask.completedAt || new Date().toISOString() : null,
          category: category.trim() || (language === 'ar' ? 'عام' : 'General'),
          dueDate,
          dueTime,
          sourceNoteId: linkedNote?.id || null,
          sourceNoteTitle: linkedNote?.title || null,
        });
        if (res.blocked) {
          setSaving(false);
          return;
        }
      } else {
        await addTask({
          title: title.trim(),
          description: description.trim(),
          notes: description.trim(),
          taskType: params.parentId ? 'subtask' : taskType,
          parentId: params.parentId || null,
          priority,
          status,
          completed: status === 'completed',
          category: category.trim() || (language === 'ar' ? 'عام' : 'General'),
          dueDate,
          dueTime,
          bucket: dueDate ? 'today' : 'someday',
          sourceNoteId: linkedNote?.id || null,
          sourceNoteTitle: linkedNote?.title || null,
          initialSubtasks: taskType === 'parent' ? initialSubtasks : undefined,
          autoScheduleReminder: autoReminder && Boolean(dueDate),
        });
      }

      triggerHaptic('success');
      showToast(t('common.success'), 'success');
      router.back();
    } catch {
      setError(t('common.error'));
    } finally {
      setSaving(false);
    }
  };

  const datePickerValue = useMemo(() => {
    return parseIsoDate(dueDate) || new Date();
  }, [dueDate]);

  const timePickerValue = useMemo(() => {
    const d = new Date();
    if (dueTime && /^\d{1,2}:\d{2}$/.test(dueTime)) {
      const [h, m] = dueTime.split(':').map(Number);
      d.setHours(h, m, 0, 0);
    } else {
      d.setHours(9, 0, 0, 0);
    }
    return d;
  }, [dueTime]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        {/* Modal Header */}
        <View
          style={[
            styles.header,
            {
              borderBottomColor: colors.separator,
              flexDirection: isRTL ? 'row-reverse' : 'row',
            },
          ]}
        >
          <Pressable onPress={() => router.back()} hitSlop={10}>
            <X size={22} color={colors.textSecondary} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
            {isEditing ? t('tasks.form.editTitle') : t('tasks.form.newTitle')}
          </Text>
          <Pressable
            disabled={saving}
            onPress={handleSave}
            style={({ pressed }) => [
              styles.savePill,
              {
                backgroundColor: pressed ? colors.accentPressed : colors.accent,
                opacity: saving ? 0.65 : 1,
              },
            ]}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.savePillText}>{t('common.save')}</Text>
            )}
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {error ? (
            <View
              style={[
                styles.errorBox,
                { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
              ]}
            >
              <Text style={[styles.errorText, { color: colors.danger, textAlign }]}>
                {error}
              </Text>
            </View>
          ) : null}

          {/* Title & Description Card */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.canvasElevated, borderColor: colors.border },
            ]}
          >
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder={t('tasks.form.titlePlaceholder')}
              placeholderTextColor={colors.textTertiary}
              style={[
                styles.titleInput,
                { color: colors.textPrimary, textAlign, writingDirection },
              ]}
              autoFocus={!isEditing}
            />
            <View style={[styles.sep, { backgroundColor: colors.separator }]} />
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder={t('tasks.form.descPlaceholder')}
              placeholderTextColor={colors.textTertiary}
              multiline
              style={[
                styles.descInput,
                { color: colors.textPrimary, textAlign, writingDirection },
              ]}
            />
          </View>

          {/* Task Type (only when creating top-level task) */}
          {!isEditing && !params.parentId ? (
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.textSecondary, textAlign }]}>
                {t('tasks.form.typeLabel')}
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
                {(['regular', 'parent'] as const).map((tp) => {
                  const active = taskType === tp;
                  return (
                    <Pressable
                      key={tp}
                      onPress={() => {
                        triggerHaptic('light');
                        setTaskType(tp);
                      }}
                      style={[
                        styles.segmentBtn,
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
                        {t(`tasks.form.${tp}`)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          {/* Initial Subtasks Builder for Parent Task */}
          {!isEditing && !params.parentId && taskType === 'parent' ? (
            <View
              style={[
                styles.card,
                { backgroundColor: colors.canvasElevated, borderColor: colors.border },
              ]}
            >
              <View
                style={[
                  styles.subHeaderRow,
                  { flexDirection: isRTL ? 'row-reverse' : 'row' },
                ]}
              >
                <Layers size={16} color={colors.accent} />
                <Text style={[styles.subHeaderTitle, { color: colors.textPrimary }]}>
                  {t('tasks.form.initialSubtasksLabel')}
                </Text>
              </View>

              {initialSubtasks.map((sub, idx) => (
                <View
                  key={`${sub.title}_${idx}`}
                  style={[
                    styles.draftSubRow,
                    {
                      borderColor: colors.border,
                      flexDirection: isRTL ? 'row-reverse' : 'row',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.draftSubText,
                      { color: colors.textPrimary, textAlign, writingDirection },
                    ]}
                  >
                    {sub.title}
                  </Text>
                  <Pressable
                    onPress={() =>
                      setInitialSubtasks((prev) => prev.filter((_, i) => i !== idx))
                    }
                    hitSlop={8}
                  >
                    <Trash2 size={15} color={colors.danger} />
                  </Pressable>
                </View>
              ))}

              <View
                style={[
                  styles.addSubRow,
                  { flexDirection: isRTL ? 'row-reverse' : 'row' },
                ]}
              >
                <TextInput
                  value={subtaskDraft}
                  onChangeText={setSubtaskDraft}
                  placeholder={t('tasks.form.initialSubtaskPlaceholder')}
                  placeholderTextColor={colors.textTertiary}
                  onSubmitEditing={handleAddDraftSubtask}
                  returnKeyType="done"
                  style={[
                    styles.addSubInput,
                    {
                      backgroundColor: colors.canvasSubtle,
                      borderColor: colors.border,
                      color: colors.textPrimary,
                      textAlign,
                    },
                  ]}
                />
                <Pressable
                  onPress={handleAddDraftSubtask}
                  style={[styles.addSubBtn, { backgroundColor: colors.accent }]}
                >
                  <Plus size={18} color="#FFFFFF" />
                </Pressable>
              </View>
            </View>
          ) : null}

          {/* Priority */}
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: colors.textSecondary, textAlign }]}>
              {t('tasks.form.priorityLabel')}
            </Text>
            <View
              style={[
                styles.pillsRow,
                { flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              {(['high', 'medium', 'low'] as TaskPriority[]).map((p) => {
                const active = priority === p;
                return (
                  <Pressable
                    key={p}
                    onPress={() => {
                      triggerHaptic('light');
                      setPriority(p);
                    }}
                    style={[
                      styles.pillOption,
                      {
                        backgroundColor: active ? colors.accent : colors.canvasElevated,
                        borderColor: active ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.pillOptionText,
                        { color: active ? '#FFFFFF' : colors.textSecondary },
                      ]}
                    >
                      {t(`common.${p}Priority`)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Status */}
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: colors.textSecondary, textAlign }]}>
              {t('tasks.form.statusLabel')}
            </Text>
            <View
              style={[
                styles.pillsRow,
                { flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              {(['pending', 'in_progress', 'completed'] as const).map((st) => {
                const active = status === st;
                return (
                  <Pressable
                    key={st}
                    onPress={() => {
                      triggerHaptic('light');
                      setStatus(st);
                    }}
                    style={[
                      styles.pillOption,
                      {
                        backgroundColor: active ? colors.accent : colors.canvasElevated,
                        borderColor: active ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.pillOptionText,
                        { color: active ? '#FFFFFF' : colors.textSecondary },
                      ]}
                    >
                      {t(`tasks.statuses.${st}`)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Due Date & Time */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.canvasElevated, borderColor: colors.border },
            ]}
          >
            <Pressable
              onPress={() => {
                setShowTimePicker(false);
                setShowDatePicker((v) => !v);
              }}
              style={[
                styles.pickerRow,
                { flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              <Calendar size={18} color={colors.accent} />
              <Text style={[styles.pickerLabel, { color: colors.textPrimary, textAlign }]}>
                {t('tasks.form.dueDateLabel')}
              </Text>
              <Text style={[styles.pickerValue, { color: colors.accent }]}>
                {dueDate || t('tasks.form.setDate')}
              </Text>
              {dueDate ? (
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    setDueDate(null);
                    setDueTime(null);
                    setShowDatePicker(false);
                  }}
                  hitSlop={8}
                >
                  <X size={16} color={colors.textTertiary} />
                </Pressable>
              ) : null}
            </Pressable>

            {showDatePicker ? (
              <DateTimePicker
                value={datePickerValue}
                mode="date"
                display={Platform.OS === 'ios' ? 'inline' : 'default'}
                themeVariant={colors.isDark ? 'dark' : 'light'}
                accentColor={colors.accent}
                onChange={(_, selected) => {
                  if (Platform.OS !== 'ios') setShowDatePicker(false);
                  if (selected) setDueDate(toIsoDateString(selected));
                }}
              />
            ) : null}

            <View style={[styles.sep, { backgroundColor: colors.separator }]} />

            <Pressable
              onPress={() => {
                setShowDatePicker(false);
                setShowTimePicker((v) => !v);
              }}
              style={[
                styles.pickerRow,
                { flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              <Clock size={18} color={colors.accent} />
              <Text style={[styles.pickerLabel, { color: colors.textPrimary, textAlign }]}>
                {t('tasks.form.dueTimeLabel')}
              </Text>
              <Text style={[styles.pickerValue, { color: colors.accent }]}>
                {dueTime || t('tasks.form.setTime')}
              </Text>
              {dueTime ? (
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    setDueTime(null);
                    setShowTimePicker(false);
                  }}
                  hitSlop={8}
                >
                  <X size={16} color={colors.textTertiary} />
                </Pressable>
              ) : null}
            </Pressable>

            {showTimePicker ? (
              <DateTimePicker
                value={timePickerValue}
                mode="time"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                themeVariant={colors.isDark ? 'dark' : 'light'}
                onChange={(_, selected) => {
                  if (Platform.OS !== 'ios') setShowTimePicker(false);
                  if (selected) {
                    const hh = String(selected.getHours()).padStart(2, '0');
                    const mm = String(selected.getMinutes()).padStart(2, '0');
                    setDueTime(`${hh}:${mm}`);
                    if (!dueDate) setDueDate(toIsoDateString(new Date()));
                  }
                }}
              />
            ) : null}

            {!isEditing && dueDate ? (
              <>
                <View style={[styles.sep, { backgroundColor: colors.separator }]} />
                <View
                  style={[
                    styles.pickerRow,
                    { flexDirection: isRTL ? 'row-reverse' : 'row' },
                  ]}
                >
                  <Text style={[styles.pickerLabel, { color: colors.textPrimary, textAlign }]}>
                    {t('tasks.form.enableReminder')}
                  </Text>
                  <Switch
                    value={autoReminder}
                    onValueChange={setAutoReminder}
                    trackColor={{ false: colors.canvasMuted, true: colors.accent }}
                    thumbColor="#FFFFFF"
                  />
                </View>
              </>
            ) : null}
          </View>

          {/* Category */}
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: colors.textSecondary, textAlign }]}>
              {t('tasks.form.categoryLabel')}
            </Text>
            <TextInput
              value={category}
              onChangeText={setCategory}
              placeholder={t('tasks.form.categoryPlaceholder')}
              placeholderTextColor={colors.textTertiary}
              style={[
                styles.catInput,
                {
                  backgroundColor: colors.canvasElevated,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                  textAlign,
                },
              ]}
            />
          </View>

          {/* Link Note */}
          {notes.length > 0 ? (
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.textSecondary, textAlign }]}>
                {t('tasks.form.linkedNoteLabel')}
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={[
                  styles.notesChips,
                  { flexDirection: isRTL ? 'row-reverse' : 'row' },
                ]}
              >
                <Pressable
                  onPress={() => setSourceNoteId(null)}
                  style={[
                    styles.noteChip,
                    {
                      backgroundColor: !sourceNoteId ? colors.accentSoft : colors.canvasElevated,
                      borderColor: !sourceNoteId ? colors.accentBorder : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.noteChipText,
                      { color: !sourceNoteId ? colors.accent : colors.textSecondary },
                    ]}
                  >
                    {t('tasks.form.noLinkedNote')}
                  </Text>
                </Pressable>
                {notes
                  .filter((n) => !n.deleted && !n.archived)
                  .slice(0, 12)
                  .map((n) => {
                    const active = sourceNoteId === n.id;
                    return (
                      <Pressable
                        key={n.id}
                        onPress={() => setSourceNoteId(n.id)}
                        style={[
                          styles.noteChip,
                          {
                            backgroundColor: active ? colors.accentSoft : colors.canvasElevated,
                            borderColor: active ? colors.accentBorder : colors.border,
                          },
                        ]}
                      >
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.noteChipText,
                            { color: active ? colors.accent : colors.textSecondary },
                          ]}
                        >
                          {n.title?.trim() || t('home.untitledNote')}
                        </Text>
                      </Pressable>
                    );
                  })}
              </ScrollView>
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontFamily: FONTS.displaySemibold,
    fontSize: 17,
  },
  savePill: {
    borderRadius: RADII.pill,
    paddingHorizontal: 16,
    paddingVertical: 7,
    minWidth: 64,
    alignItems: 'center',
  },
  savePillText: {
    color: '#FFFFFF',
    fontFamily: FONTS.semibold,
    fontSize: 14,
  },
  content: {
    padding: SPACING.lg,
    paddingBottom: 50,
    gap: SPACING.lg,
  },
  errorBox: {
    borderRadius: RADII.md,
    borderWidth: 1,
    padding: SPACING.md,
  },
  errorText: {
    fontFamily: FONTS.medium,
    fontSize: 13,
  },
  card: {
    borderRadius: RADII.lg,
    borderWidth: 1,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  titleInput: {
    fontFamily: FONTS.displaySemibold,
    fontSize: 18,
    paddingVertical: 6,
  },
  descInput: {
    fontFamily: FONTS.regular,
    fontSize: 14.5,
    minHeight: 72,
    textAlignVertical: 'top',
    paddingVertical: 6,
  },
  sep: {
    height: StyleSheet.hairlineWidth,
  },
  section: {
    gap: 8,
  },
  sectionLabel: {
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
    paddingVertical: 8,
    alignItems: 'center',
  },
  segmentText: {
    fontSize: 13.5,
  },
  subHeaderRow: {
    alignItems: 'center',
    gap: 8,
  },
  subHeaderTitle: {
    fontFamily: FONTS.semibold,
    fontSize: 14.5,
  },
  draftSubRow: {
    borderWidth: 1,
    borderRadius: RADII.sm,
    paddingHorizontal: 12,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  draftSubText: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 14,
  },
  addSubRow: {
    gap: 8,
    alignItems: 'center',
  },
  addSubInput: {
    flex: 1,
    borderRadius: RADII.md,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 42,
    fontFamily: FONTS.regular,
    fontSize: 14,
  },
  addSubBtn: {
    width: 42,
    height: 42,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillsRow: {
    gap: 8,
  },
  pillOption: {
    flex: 1,
    borderRadius: RADII.pill,
    borderWidth: 1,
    paddingVertical: 9,
    alignItems: 'center',
  },
  pillOptionText: {
    fontFamily: FONTS.medium,
    fontSize: 13,
  },
  pickerRow: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  pickerLabel: {
    flex: 1,
    fontFamily: FONTS.medium,
    fontSize: 14.5,
  },
  pickerValue: {
    fontFamily: FONTS.semibold,
    fontSize: 13.5,
  },
  catInput: {
    borderRadius: RADII.md,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 46,
    fontFamily: FONTS.regular,
    fontSize: 15,
  },
  notesChips: {
    gap: 8,
  },
  noteChip: {
    borderRadius: RADII.pill,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
    maxWidth: 180,
  },
  noteChipText: {
    fontFamily: FONTS.medium,
    fontSize: 12.5,
  },
});
