import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  Archive,
  CheckSquare,
  FileText,
  Pin,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react-native';
import { useTheme } from '../../src/theme/ThemeContext';
import { useLanguage } from '../../src/i18n/LanguageContext';
import { useSair } from '../../src/contexts/SairContext';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { NoteCard } from '../../src/components/NoteCard';
import { EmptyState } from '../../src/components/EmptyState';
import { FONTS, RADII, SPACING } from '../../src/theme/tokens';
import { STICKY_NOTE_COLORS, normalizeNoteColor } from '../../src/utils/noteColors';
import { Note } from '../../src/types/models';

type NoteFilter = 'all' | 'pinned' | 'archived';

export default function NotesScreen() {
  const { colors } = useTheme();
  const { isRTL, writingDirection, textAlign, t } = useLanguage();
  const {
    notes,
    togglePinNote,
    toggleArchiveNote,
    deleteNote,
    convertNoteToTask,
    showToast,
    triggerHaptic,
  } = useSair();

  const [filter, setFilter] = useState<NoteFilter>('all');
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [menuNote, setMenuNote] = useState<Note | null>(null);

  const filteredNotes = useMemo(() => {
    const query = search.trim().toLowerCase();
    return notes.filter((n) => {
      if (n.deleted) return false;
      if (filter === 'archived') {
        if (!n.archived) return false;
      } else {
        if (n.archived) return false;
        if (filter === 'pinned' && !n.pinned) return false;
      }
      if (selectedColor && normalizeNoteColor(n.color) !== selectedColor) return false;
      if (query) {
        const hay = `${n.title || ''} ${n.content || ''} ${n.category || ''}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [notes, filter, selectedColor, search]);

  const confirmDelete = (note: Note) => {
    setMenuNote(null);
    Alert.alert(t('notes.deleteConfirmTitle'), t('notes.deleteConfirmMessage'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => deleteNote(note.id),
      },
    ]);
  };

  const handleConvert = async (note: Note) => {
    setMenuNote(null);
    await convertNoteToTask(note);
    showToast(t('notes.editor.convertedToast'), 'success');
  };

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: colors.canvas }]}>
      <ScreenHeader
        title={t('notes.title')}
        rightSlot={
          <Pressable
            onPress={() => {
              triggerHaptic('light');
              router.push('/note-form');
            }}
            style={({ pressed }) => [
              styles.addBtn,
              { backgroundColor: pressed ? colors.accentPressed : colors.accent },
            ]}
            accessibilityLabel={t('notes.newNote')}
          >
            <Plus size={19} color="#FFFFFF" strokeWidth={2.4} />
          </Pressable>
        }
      />

      <View style={styles.controlsWrap}>
        <View
          style={[
            styles.searchBox,
            {
              backgroundColor: colors.canvasElevated,
              borderColor: colors.border,
              flexDirection: isRTL ? 'row-reverse' : 'row',
            },
          ]}
        >
          <Search size={16} color={colors.textTertiary} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={t('notes.searchPlaceholder')}
            placeholderTextColor={colors.textTertiary}
            style={[styles.searchInput, { color: colors.textPrimary, textAlign }]}
          />
          {search.length > 0 ? (
            <Pressable onPress={() => setSearch('')} hitSlop={8}>
              <X size={15} color={colors.textTertiary} />
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[
            styles.chipsRow,
            { flexDirection: isRTL ? 'row-reverse' : 'row' },
          ]}
        >
          {(['all', 'pinned', 'archived'] as NoteFilter[]).map((key) => {
            const active = filter === key;
            return (
              <Pressable
                key={key}
                onPress={() => {
                  triggerHaptic('light');
                  setFilter(key);
                }}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.accent : colors.canvasElevated,
                    borderColor: active ? colors.accent : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? '#FFFFFF' : colors.textSecondary },
                  ]}
                >
                  {t(`notes.filters.${key}`)}
                </Text>
              </Pressable>
            );
          })}

          <View style={[styles.divider, { backgroundColor: colors.borderStrong }]} />

          {STICKY_NOTE_COLORS.map((c) => {
            const active = selectedColor === c.hex;
            return (
              <Pressable
                key={c.id}
                onPress={() => {
                  triggerHaptic('light');
                  setSelectedColor((prev) => (prev === c.hex ? null : c.hex));
                }}
                style={[
                  styles.colorChip,
                  {
                    backgroundColor: colors.canvasElevated,
                    borderColor: active ? colors.accent : colors.border,
                    borderWidth: active ? 1.8 : 1,
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                  },
                ]}
              >
                <View style={[styles.colorDot, { backgroundColor: c.dotColor }]} />
                <Text style={[styles.chipText, { color: colors.textSecondary }]}>
                  {t(`notes.colors.${c.labelKey}`)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={filteredNotes}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <NoteCard
            note={item}
            onPress={() => router.push({ pathname: '/note/[id]', params: { id: item.id } })}
            onMenuPress={() => {
              triggerHaptic('light');
              setMenuNote(item);
            }}
          />
        )}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState
            icon={<FileText size={26} color={colors.accent} strokeWidth={1.8} />}
            title={t('notes.emptyTitle')}
            description={t('notes.emptyDesc')}
            primaryAction={{
              label: t('notes.emptyAction'),
              icon: <Plus size={16} color="#FFFFFF" />,
              onPress: () => router.push('/note-form'),
            }}
          />
        }
      />

      {/* Note Quick Action Sheet */}
      <Modal
        visible={Boolean(menuNote)}
        transparent
        animationType="slide"
        onRequestClose={() => setMenuNote(null)}
      >
        <Pressable style={styles.backdrop} onPress={() => setMenuNote(null)}>
          <Pressable
            style={[
              styles.actionSheet,
              { backgroundColor: colors.canvasElevated, borderColor: colors.border },
            ]}
            onPress={(e) => e.stopPropagation()}
          >
            {menuNote ? (
              <>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.sheetTitle,
                    { color: colors.textPrimary, textAlign, writingDirection },
                  ]}
                >
                  {menuNote.title?.trim() || t('home.untitledNote')}
                </Text>

                <Pressable
                  onPress={() => {
                    const id = menuNote.id;
                    setMenuNote(null);
                    togglePinNote(id);
                  }}
                  style={[
                    styles.sheetRow,
                    {
                      borderColor: colors.border,
                      flexDirection: isRTL ? 'row-reverse' : 'row',
                    },
                  ]}
                >
                  <Pin size={18} color={colors.accent} />
                  <Text style={[styles.sheetRowText, { color: colors.textPrimary, textAlign }]}>
                    {menuNote.pinned ? t('notes.unpin') : t('notes.pin')}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    const id = menuNote.id;
                    setMenuNote(null);
                    toggleArchiveNote(id);
                  }}
                  style={[
                    styles.sheetRow,
                    {
                      borderColor: colors.border,
                      flexDirection: isRTL ? 'row-reverse' : 'row',
                    },
                  ]}
                >
                  <Archive size={18} color={colors.textSecondary} />
                  <Text style={[styles.sheetRowText, { color: colors.textPrimary, textAlign }]}>
                    {menuNote.archived ? t('notes.unarchive') : t('notes.archive')}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => handleConvert(menuNote)}
                  style={[
                    styles.sheetRow,
                    {
                      borderColor: colors.border,
                      flexDirection: isRTL ? 'row-reverse' : 'row',
                    },
                  ]}
                >
                  <CheckSquare size={18} color={colors.sage} />
                  <Text style={[styles.sheetRowText, { color: colors.textPrimary, textAlign }]}>
                    {t('notes.convertToTask')}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => confirmDelete(menuNote)}
                  style={[
                    styles.sheetRow,
                    {
                      borderColor: colors.border,
                      flexDirection: isRTL ? 'row-reverse' : 'row',
                    },
                  ]}
                >
                  <Trash2 size={18} color={colors.danger} />
                  <Text style={[styles.sheetRowText, { color: colors.danger, textAlign }]}>
                    {t('common.delete')}
                  </Text>
                </Pressable>
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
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
  controlsWrap: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  searchBox: {
    borderRadius: RADII.md,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 42,
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 14,
    height: '100%',
  },
  chipsRow: {
    gap: 6,
    alignItems: 'center',
    paddingVertical: 2,
  },
  chip: {
    borderRadius: RADII.pill,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  colorChip: {
    borderRadius: RADII.pill,
    paddingHorizontal: 11,
    paddingVertical: 6,
    alignItems: 'center',
    gap: 6,
  },
  colorDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  chipText: {
    fontFamily: FONTS.medium,
    fontSize: 12.5,
  },
  divider: {
    width: 1,
    height: 18,
    marginHorizontal: 2,
  },
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xs,
    paddingBottom: 110,
    gap: SPACING.sm,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
  },
  actionSheet: {
    borderTopLeftRadius: RADII.xl,
    borderTopRightRadius: RADII.xl,
    borderTopWidth: 1,
    padding: SPACING.xl,
    paddingBottom: 38,
    gap: SPACING.sm,
  },
  sheetTitle: {
    fontFamily: FONTS.displaySemibold,
    fontSize: 16,
    marginBottom: SPACING.xs,
  },
  sheetRow: {
    borderRadius: RADII.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 13,
    alignItems: 'center',
    gap: SPACING.md,
  },
  sheetRowText: {
    flex: 1,
    fontFamily: FONTS.medium,
    fontSize: 15,
  },
});
