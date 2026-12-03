import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Check, CheckSquare, Pin, Plus, Square, Trash2, X } from 'lucide-react-native';
import { useTheme } from '../src/theme/ThemeContext';
import { useLanguage } from '../src/i18n/LanguageContext';
import { useSair } from '../src/contexts/SairContext';
import { FONTS, RADII, SPACING } from '../src/theme/tokens';
import {
  DEFAULT_NOTE_COLOR,
  STICKY_NOTE_COLORS,
  getNoteColorMeta,
} from '../src/utils/noteColors';
import { isSubtask, isTaskCompleted } from '../src/utils/taskHierarchy';
import { NoteChecklistItem } from '../src/types/models';

export default function NoteFormModal() {
  const { colors } = useTheme();
  const { language, isRTL, writingDirection, textAlign, t } = useLanguage();
  const { tasks, addNote, showToast, triggerHaptic } = useSair();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [noteType, setNoteType] = useState<'text' | 'list'>('text');
  const [items, setItems] = useState<NoteChecklistItem[]>([]);
  const [newItemText, setNewItemText] = useState('');
  const [color, setColor] = useState(DEFAULT_NOTE_COLOR);
  const [category, setCategory] = useState(language === 'ar' ? 'عام' : 'General');
  const [pinned, setPinned] = useState(false);
  const [linkedTaskId, setLinkedTaskId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const colorMeta = getNoteColorMeta(color);
  const paperBg = colors.isDark ? colorMeta.darkHex : colorMeta.hex;
  const paperBorder = colors.isDark ? colorMeta.darkBorderHex : colorMeta.borderHex;

  const pendingTasks = useMemo(
    () => tasks.filter((item) => !isSubtask(item) && !isTaskCompleted(item)).slice(0, 15),
    [tasks]
  );

  const handleAddChecklistItem = () => {
    const clean = newItemText.trim();
    if (!clean) return;
    setItems((prev) => [
      ...prev,
      { id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, text: clean, completed: false },
    ]);
    setNewItemText('');
  };

  const handleSave = async () => {
    setError('');
    const hasBody =
      title.trim().length > 0 ||
      content.trim().length > 0 ||
      (noteType === 'list' && items.length > 0);
    if (!hasBody) {
      setError(t('notes.editor.contentRequired'));
      return;
    }

    setSaving(true);
    try {
      await addNote({
        title: title.trim(),
        content: content.trim(),
        type: noteType,
        items: noteType === 'list' ? items : [],
        color,
        category: category.trim() || (language === 'ar' ? 'عام' : 'General'),
        pinned,
        linkedTaskId,
      });
      triggerHaptic('success');
      showToast(t('notes.editor.savedToast'), 'success');
      router.back();
    } catch {
      setError(t('common.error'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        {/* Header */}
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
            {t('notes.editor.newTitle')}
          </Text>
          <Pressable
            disabled={saving}
            onPress={handleSave}
            style={({ pressed }) => [
              styles.savePill,
              { backgroundColor: pressed ? colors.accentPressed : colors.accent },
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

          {/* Toolbar: Colors, Pin, Mode */}
          <View
            style={[
              styles.toolbar,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <View
              style={[
                styles.colorsRow,
                { flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              {STICKY_NOTE_COLORS.map((c) => {
                const active = color === c.hex;
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => {
                      triggerHaptic('light');
                      setColor(c.hex);
                    }}
                    style={[
                      styles.colorCircle,
                      {
                        backgroundColor: colors.isDark ? c.darkHex : c.hex,
                        borderColor: active ? colors.accent : c.borderHex,
                        borderWidth: active ? 2.5 : 1,
                      },
                    ]}
                  >
                    {active ? <Check size={14} color={colors.accent} strokeWidth={2.6} /> : null}
                  </Pressable>
                );
              })}
            </View>

            <View
              style={[
                styles.toolActions,
                { flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              <Pressable
                onPress={() => {
                  triggerHaptic('light');
                  setNoteType((prev) => (prev === 'text' ? 'list' : 'text'));
                }}
                style={[
                  styles.toolBtn,
                  {
                    backgroundColor:
                      noteType === 'list' ? colors.accentSoft : colors.canvasElevated,
                    borderColor: noteType === 'list' ? colors.accentBorder : colors.border,
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                  },
                ]}
              >
                <CheckSquare
                  size={15}
                  color={noteType === 'list' ? colors.accent : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.toolBtnText,
                    { color: noteType === 'list' ? colors.accent : colors.textSecondary },
                  ]}
                >
                  {noteType === 'list'
                    ? t('notes.editor.checklistMode')
                    : t('notes.editor.textMode')}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  triggerHaptic('light');
                  setPinned((v) => !v);
                }}
                style={[
                  styles.pinBtn,
                  {
                    backgroundColor: pinned ? colors.accentSoft : colors.canvasElevated,
                    borderColor: pinned ? colors.accentBorder : colors.border,
                  },
                ]}
              >
                <Pin size={16} color={pinned ? colors.accent : colors.textSecondary} />
              </Pressable>
            </View>
          </View>

          {/* Paper Canvas */}
          <View
            style={[
              styles.paperCard,
              { backgroundColor: paperBg, borderColor: paperBorder },
            ]}
          >
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder={t('notes.editor.titlePlaceholder')}
              placeholderTextColor={colors.textTertiary}
              style={[
                styles.titleInput,
                { color: colors.textPrimary, textAlign, writingDirection },
              ]}
            />
            <View style={[styles.sep, { backgroundColor: paperBorder }]} />

            {noteType === 'text' ? (
              <TextInput
                value={content}
                onChangeText={setContent}
                placeholder={t('notes.editor.contentPlaceholder')}
                placeholderTextColor={colors.textTertiary}
                multiline
                style={[
                  styles.bodyInput,
                  { color: colors.textPrimary, textAlign, writingDirection },
                ]}
              />
            ) : (
              <View style={styles.checklistWrap}>
                {items.map((item) => (
                  <View
                    key={item.id}
                    style={[
                      styles.checkRow,
                      { flexDirection: isRTL ? 'row-reverse' : 'row' },
                    ]}
                  >
                    <Pressable
                      onPress={() =>
                        setItems((prev) =>
                          prev.map((it) =>
                            it.id === item.id ? { ...it, completed: !it.completed } : it
                          )
                        )
                      }
                    >
                      {item.completed ? (
                        <CheckSquare size={18} color={colors.sage} />
                      ) : (
                        <Square size={18} color={colors.textSecondary} />
                      )}
                    </Pressable>
                    <Text
                      style={[
                        styles.checkText,
                        {
                          color: item.completed ? colors.textTertiary : colors.textPrimary,
                          textDecorationLine: item.completed ? 'line-through' : 'none',
                          textAlign,
                          writingDirection,
                        },
                      ]}
                    >
                      {item.text}
                    </Text>
                    <Pressable
                      onPress={() =>
                        setItems((prev) => prev.filter((it) => it.id !== item.id))
                      }
                    >
                      <Trash2 size={15} color={colors.danger} />
                    </Pressable>
                  </View>
                ))}

                <View
                  style={[
                    styles.addCheckRow,
                    { flexDirection: isRTL ? 'row-reverse' : 'row' },
                  ]}
                >
                  <TextInput
                    value={newItemText}
                    onChangeText={setNewItemText}
                    placeholder={t('notes.editor.addChecklistItem')}
                    placeholderTextColor={colors.textTertiary}
                    onSubmitEditing={handleAddChecklistItem}
                    returnKeyType="done"
                    style={[
                      styles.addCheckInput,
                      {
                        borderColor: paperBorder,
                        color: colors.textPrimary,
                        textAlign,
                      },
                    ]}
                  />
                  <Pressable
                    onPress={handleAddChecklistItem}
                    style={[styles.addCheckBtn, { backgroundColor: colors.accent }]}
                  >
                    <Plus size={18} color="#FFFFFF" />
                  </Pressable>
                </View>
              </View>
            )}
          </View>

          {/* Category */}
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: colors.textSecondary, textAlign }]}>
              {t('notes.editor.categoryLabel')}
            </Text>
            <TextInput
              value={category}
              onChangeText={setCategory}
              placeholder={t('notes.editor.categoryPlaceholder')}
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

          {/* Link to Task */}
          {pendingTasks.length > 0 ? (
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.textSecondary, textAlign }]}>
                {t('notes.editor.linkTaskLabel')}
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={[
                  styles.chipsRow,
                  { flexDirection: isRTL ? 'row-reverse' : 'row' },
                ]}
              >
                <Pressable
                  onPress={() => setLinkedTaskId(null)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: !linkedTaskId ? colors.accentSoft : colors.canvasElevated,
                      borderColor: !linkedTaskId ? colors.accentBorder : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: !linkedTaskId ? colors.accent : colors.textSecondary,
                      fontFamily: FONTS.medium,
                      fontSize: 12.5,
                    }}
                  >
                    {t('notes.editor.noTaskLinked')}
                  </Text>
                </Pressable>
                {pendingTasks.map((tk) => {
                  const active = linkedTaskId === tk.id;
                  return (
                    <Pressable
                      key={tk.id}
                      onPress={() => setLinkedTaskId(tk.id)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? colors.accentSoft : colors.canvasElevated,
                          borderColor: active ? colors.accentBorder : colors.border,
                        },
                      ]}
                    >
                      <Text
                        numberOfLines={1}
                        style={{
                          color: active ? colors.accent : colors.textSecondary,
                          fontFamily: FONTS.medium,
                          fontSize: 12.5,
                        }}
                      >
                        {tk.title}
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
  toolbar: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  colorsRow: {
    alignItems: 'center',
    gap: 10,
  },
  colorCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolActions: {
    alignItems: 'center',
    gap: 8,
  },
  toolBtn: {
    borderRadius: RADII.pill,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
    alignItems: 'center',
    gap: 6,
  },
  toolBtnText: {
    fontFamily: FONTS.medium,
    fontSize: 12.5,
  },
  pinBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paperCard: {
    borderRadius: RADII.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    gap: SPACING.sm,
    minHeight: 260,
  },
  titleInput: {
    fontFamily: FONTS.displayBold,
    fontSize: 20,
    paddingVertical: 4,
  },
  sep: {
    height: StyleSheet.hairlineWidth,
  },
  bodyInput: {
    fontFamily: FONTS.regular,
    fontSize: 15.5,
    lineHeight: 24,
    minHeight: 190,
    textAlignVertical: 'top',
    paddingTop: 6,
  },
  checklistWrap: {
    gap: 10,
    paddingTop: 6,
  },
  checkRow: {
    alignItems: 'center',
    gap: 10,
  },
  checkText: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 15,
  },
  addCheckRow: {
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  addCheckInput: {
    flex: 1,
    borderRadius: RADII.md,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 40,
    fontFamily: FONTS.regular,
    fontSize: 14,
  },
  addCheckBtn: {
    width: 40,
    height: 40,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    gap: 8,
  },
  sectionLabel: {
    fontFamily: FONTS.medium,
    fontSize: 13,
  },
  catInput: {
    borderRadius: RADII.md,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 46,
    fontFamily: FONTS.regular,
    fontSize: 15,
  },
  chipsRow: {
    gap: 8,
  },
  chip: {
    borderRadius: RADII.pill,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
    maxWidth: 190,
  },
});
