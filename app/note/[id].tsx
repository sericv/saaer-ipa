import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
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
import { router, useLocalSearchParams } from 'expo-router';
import {
  Archive,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckSquare,
  Link2,
  Pin,
  Plus,
  Square,
  Trash2,
} from 'lucide-react-native';
import { useTheme } from '../../src/theme/ThemeContext';
import { useLanguage } from '../../src/i18n/LanguageContext';
import { useSair } from '../../src/contexts/SairContext';
import { FONTS, RADII, SPACING } from '../../src/theme/tokens';
import { STICKY_NOTE_COLORS, getNoteColorMeta, normalizeNoteColor } from '../../src/utils/noteColors';
import { NoteChecklistItem } from '../../src/types/models';

export default function NoteDetailEditorScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { isRTL, writingDirection, textAlign, t, formatDate } = useLanguage();
  const {
    notes,
    tasks,
    updateNote,
    deleteNote,
    togglePinNote,
    toggleArchiveNote,
    convertNoteToTask,
    showToast,
    triggerHaptic,
  } = useSair();

  const note = useMemo(() => notes.find((n) => n.id === id), [notes, id]);

  const [title, setTitle] = useState(note?.title || '');
  const [content, setContent] = useState(note?.content || '');
  const [category, setCategory] = useState(note?.category || '');
  const [color, setColor] = useState(normalizeNoteColor(note?.color));
  const [noteType, setNoteType] = useState<'text' | 'list'>(
    note?.type === 'list' ? 'list' : 'text'
  );
  const [items, setItems] = useState<NoteChecklistItem[]>(note?.items || []);
  const [newItemText, setNewItemText] = useState('');
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (note && !dirty) {
      setTitle(note.title || '');
      setContent(note.content || '');
      setCategory(note.category || '');
      setColor(normalizeNoteColor(note.color));
      setNoteType(note.type === 'list' ? 'list' : 'text');
      setItems(note.items || []);
    }
  }, [note, dirty]);

  if (!note) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]}>
        <View style={[styles.topBar, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <Pressable onPress={() => router.back()} hitSlop={10}>
            {isRTL ? (
              <ArrowRight size={22} color={colors.textPrimary} />
            ) : (
              <ArrowLeft size={22} color={colors.textPrimary} />
            )}
          </Pressable>
        </View>
        <View style={styles.emptyBox}>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            {t('notes.emptyTitle')}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const colorMeta = getNoteColorMeta(color);
  const paperBg = colors.isDark ? colorMeta.darkHex : colorMeta.hex;
  const paperBorder = colors.isDark ? colorMeta.darkBorderHex : colorMeta.borderHex;
  const linkedTask = note.linkedTaskId
    ? tasks.find((tk) => tk.id === note.linkedTaskId)
    : undefined;

  const handleSave = async () => {
    await updateNote(note.id, {
      title: title.trim(),
      content,
      category: category.trim() || t('common.general'),
      color,
      type: noteType,
      items: noteType === 'list' ? items : [],
    });
    setDirty(false);
    triggerHaptic('success');
    showToast(t('notes.editor.savedToast'), 'success');
  };

  const handleDelete = () => {
    Alert.alert(t('notes.deleteConfirmTitle'), t('notes.deleteConfirmMessage'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: async () => {
          await deleteNote(note.id);
          router.back();
        },
      },
    ]);
  };

  const handleConvertToTask = async () => {
    const created = await convertNoteToTask(
      { ...note, title, content, category },
      { title: title.trim() || undefined }
    );
    if (created) {
      triggerHaptic('success');
      showToast(t('notes.editor.convertedToast'), 'success');
    }
  };

  const handleAddItem = () => {
    const clean = newItemText.trim();
    if (!clean) return;
    setDirty(true);
    setItems((prev) => [
      ...prev,
      { id: `item_${Date.now()}`, text: clean, completed: false },
    ]);
    setNewItemText('');
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: paperBg }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        {/* Top Bar */}
        <View
          style={[
            styles.topBar,
            {
              borderBottomColor: paperBorder,
              flexDirection: isRTL ? 'row-reverse' : 'row',
            },
          ]}
        >
          <Pressable onPress={() => router.back()} hitSlop={10}>
            {isRTL ? (
              <ArrowRight size={22} color={colors.textPrimary} />
            ) : (
              <ArrowLeft size={22} color={colors.textPrimary} />
            )}
          </Pressable>

          <View
            style={[
              styles.topActions,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <Pressable onPress={() => togglePinNote(note.id)} hitSlop={8}>
              <Pin
                size={19}
                color={note.pinned ? colors.accent : colors.textSecondary}
              />
            </Pressable>
            <Pressable
              onPress={async () => {
                await toggleArchiveNote(note.id);
                router.back();
              }}
              hitSlop={8}
            >
              <Archive
                size={19}
                color={note.archived ? colors.accent : colors.textSecondary}
              />
            </Pressable>
            <Pressable onPress={handleDelete} hitSlop={8}>
              <Trash2 size={19} color={colors.danger} />
            </Pressable>
            <Pressable
              onPress={handleSave}
              style={[styles.savePill, { backgroundColor: colors.accent }]}
            >
              <Text style={styles.saveText}>{t('common.save')}</Text>
            </Pressable>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Meta & Color Strip */}
          <View
            style={[
              styles.metaBar,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <Text style={[styles.dateText, { color: colors.textTertiary }]}>
              {formatDate(note.updatedAt || note.createdAt, {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </Text>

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
                      setColor(c.hex);
                      setDirty(true);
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
                    {active ? <Check size={12} color={colors.accent} strokeWidth={2.5} /> : null}
                  </Pressable>
                );
              })}
            </View>
          </View>

          {linkedTask ? (
            <Pressable
              onPress={() =>
                router.push({ pathname: '/task/[id]', params: { id: linkedTask.id } })
              }
              style={[
                styles.linkedTaskBanner,
                {
                  backgroundColor: colors.isDark
                    ? 'rgba(255,255,255,0.06)'
                    : 'rgba(255,255,255,0.65)',
                  borderColor: paperBorder,
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                },
              ]}
            >
              <Link2 size={15} color={colors.accent} />
              <Text
                numberOfLines={1}
                style={[styles.linkedTaskText, { color: colors.textPrimary, textAlign }]}
              >
                {linkedTask.title}
              </Text>
              <Text style={[styles.viewTaskText, { color: colors.accent }]}>
                {t('notes.viewLinkedTask')}
              </Text>
            </Pressable>
          ) : null}

          <TextInput
            value={title}
            onChangeText={(val) => {
              setTitle(val);
              setDirty(true);
            }}
            placeholder={t('notes.editor.titlePlaceholder')}
            placeholderTextColor={colors.textTertiary}
            style={[
              styles.titleInput,
              { color: colors.textPrimary, textAlign, writingDirection },
            ]}
          />

          <TextInput
            value={category}
            onChangeText={(val) => {
              setCategory(val);
              setDirty(true);
            }}
            placeholder={t('notes.editor.categoryPlaceholder')}
            placeholderTextColor={colors.textTertiary}
            style={[
              styles.catTagInput,
              {
                color: colors.textSecondary,
                borderColor: paperBorder,
                textAlign,
                writingDirection,
              },
            ]}
          />

          {noteType === 'text' ? (
            <TextInput
              value={content}
              onChangeText={(val) => {
                setContent(val);
                setDirty(true);
              }}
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
                    onPress={() => {
                      setDirty(true);
                      setItems((prev) =>
                        prev.map((it) =>
                          it.id === item.id ? { ...it, completed: !it.completed } : it
                        )
                      );
                    }}
                  >
                    {item.completed ? (
                      <CheckSquare size={19} color={colors.sage} />
                    ) : (
                      <Square size={19} color={colors.textSecondary} />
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
                    onPress={() => {
                      setDirty(true);
                      setItems((prev) => prev.filter((it) => it.id !== item.id));
                    }}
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
                  onSubmitEditing={handleAddItem}
                  returnKeyType="done"
                  style={[
                    styles.addCheckInput,
                    { borderColor: paperBorder, color: colors.textPrimary, textAlign },
                  ]}
                />
                <Pressable
                  onPress={handleAddItem}
                  style={[styles.addCheckBtn, { backgroundColor: colors.accent }]}
                >
                  <Plus size={18} color="#FFFFFF" />
                </Pressable>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Bottom Action Bar */}
        <View
          style={[
            styles.bottomBar,
            {
              borderTopColor: paperBorder,
              flexDirection: isRTL ? 'row-reverse' : 'row',
            },
          ]}
        >
          <Pressable
            onPress={() => {
              setDirty(true);
              setNoteType((prev) => (prev === 'text' ? 'list' : 'text'));
            }}
            style={[
              styles.bottomActionBtn,
              { borderColor: paperBorder, flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <CheckSquare size={15} color={colors.textPrimary} />
            <Text style={[styles.bottomActionText, { color: colors.textPrimary }]}>
              {noteType === 'list'
                ? t('notes.editor.textMode')
                : t('notes.editor.checklistMode')}
            </Text>
          </Pressable>

          <Pressable
            onPress={handleConvertToTask}
            style={[
              styles.bottomActionBtn,
              {
                backgroundColor: colors.accentSoft,
                borderColor: colors.accentBorder,
                flexDirection: isRTL ? 'row-reverse' : 'row',
              },
            ]}
          >
            <Plus size={15} color={colors.accent} />
            <Text style={[styles.bottomActionText, { color: colors.accent }]}>
              {t('notes.convertToTask')}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  topBar: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topActions: {
    alignItems: 'center',
    gap: SPACING.md,
  },
  savePill: {
    borderRadius: RADII.pill,
    paddingHorizontal: 15,
    paddingVertical: 6,
  },
  saveText: {
    color: '#FFFFFF',
    fontFamily: FONTS.semibold,
    fontSize: 13.5,
  },
  emptyBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontFamily: FONTS.medium,
    fontSize: 15,
  },
  content: {
    padding: SPACING.xl,
    gap: SPACING.md,
  },
  metaBar: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateText: {
    fontFamily: FONTS.regular,
    fontSize: 12,
  },
  colorsRow: {
    alignItems: 'center',
    gap: 8,
  },
  colorCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkedTaskBanner: {
    borderRadius: RADII.md,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 8,
  },
  linkedTaskText: {
    flex: 1,
    fontFamily: FONTS.medium,
    fontSize: 13,
  },
  viewTaskText: {
    fontFamily: FONTS.semibold,
    fontSize: 12,
  },
  titleInput: {
    fontFamily: FONTS.displayBold,
    fontSize: 24,
    lineHeight: 32,
  },
  catTagInput: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: 8,
  },
  bodyInput: {
    fontFamily: FONTS.regular,
    fontSize: 16,
    lineHeight: 26,
    minHeight: 280,
    textAlignVertical: 'top',
  },
  checklistWrap: {
    gap: 12,
    paddingTop: 4,
  },
  checkRow: {
    alignItems: 'center',
    gap: 10,
  },
  checkText: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 15.5,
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
    height: 42,
    fontFamily: FONTS.regular,
    fontSize: 14,
  },
  addCheckBtn: {
    width: 42,
    height: 42,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomBar: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: SPACING.sm,
  },
  bottomActionBtn: {
    flex: 1,
    borderRadius: RADII.pill,
    borderWidth: 1,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  bottomActionText: {
    fontFamily: FONTS.medium,
    fontSize: 13,
  },
});
