import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CheckSquare, Link2, MoreHorizontal, Pin, Square } from 'lucide-react-native';
import { Note } from '../types/models';
import { useTheme } from '../theme/ThemeContext';
import { useLanguage } from '../i18n/LanguageContext';
import { FONTS, RADII, cardShadow } from '../theme/tokens';
import { getNoteColorMeta } from '../utils/noteColors';

interface NoteCardProps {
  note: Note;
  onPress: () => void;
  onMenuPress?: () => void;
  compact?: boolean;
}

export function NoteCard({ note, onPress, onMenuPress, compact = false }: NoteCardProps) {
  const { colors } = useTheme();
  const { isRTL, writingDirection, textAlign, t, formatDate } = useLanguage();

  const meta = getNoteColorMeta(note.color);
  const bg = colors.isDark ? meta.darkHex : meta.hex;
  const border = colors.isDark ? meta.darkBorderHex : meta.borderHex;

  const isChecklist = note.type === 'list' && Array.isArray(note.items) && note.items.length > 0;
  const previewItems = isChecklist ? note.items!.slice(0, compact ? 2 : 4) : [];

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        cardShadow(colors),
        {
          backgroundColor: bg,
          borderColor: border,
          opacity: pressed ? 0.88 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.headerRow,
          { flexDirection: isRTL ? 'row-reverse' : 'row' },
        ]}
      >
        <View
          style={[
            styles.badgesRow,
            { flexDirection: isRTL ? 'row-reverse' : 'row' },
          ]}
        >
          <View style={[styles.colorDot, { backgroundColor: meta.dotColor }]} />
          {note.pinned ? (
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: colors.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.65)',
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                },
              ]}
            >
              <Pin size={11} color={colors.accent} strokeWidth={2} />
            </View>
          ) : null}
          {note.category ? (
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: colors.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.65)',
                },
              ]}
            >
              <Text style={[styles.badgeText, { color: colors.textSecondary }]}>
                {note.category}
              </Text>
            </View>
          ) : null}
        </View>

        {onMenuPress ? (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onMenuPress();
            }}
            hitSlop={10}
            style={styles.menuBtn}
          >
            <MoreHorizontal size={18} color={colors.textSecondary} />
          </Pressable>
        ) : null}
      </View>

      <Text
        numberOfLines={1}
        style={[
          styles.title,
          { color: colors.textPrimary, textAlign, writingDirection },
        ]}
      >
        {note.title?.trim() || t('home.untitledNote')}
      </Text>

      {isChecklist ? (
        <View style={styles.checklist}>
          {previewItems.map((item) => (
            <View
              key={item.id}
              style={[
                styles.checkItem,
                { flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              {item.completed ? (
                <CheckSquare size={14} color={colors.sage} strokeWidth={2} />
              ) : (
                <Square size={14} color={colors.textSecondary} strokeWidth={1.8} />
              )}
              <Text
                numberOfLines={1}
                style={[
                  styles.checkText,
                  {
                    color: item.completed ? colors.textTertiary : colors.textSecondary,
                    textDecorationLine: item.completed ? 'line-through' : 'none',
                    textAlign,
                    writingDirection,
                  },
                ]}
              >
                {item.text}
              </Text>
            </View>
          ))}
        </View>
      ) : note.content ? (
        <Text
          numberOfLines={compact ? 2 : 4}
          style={[
            styles.body,
            { color: colors.textSecondary, textAlign, writingDirection },
          ]}
        >
          {note.content}
        </Text>
      ) : null}

      <View
        style={[
          styles.footerRow,
          { flexDirection: isRTL ? 'row-reverse' : 'row' },
        ]}
      >
        <Text style={[styles.dateText, { color: colors.textTertiary }]}>
          {formatDate(note.updatedAt || note.createdAt, {
            month: 'short',
            day: 'numeric',
          })}
        </Text>

        {note.linkedTaskId ? (
          <View
            style={[
              styles.linkedBadge,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <Link2 size={11} color={colors.accent} />
            <Text style={[styles.linkedText, { color: colors.accent }]}>
              {t('tabs.tasks')}
            </Text>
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
    padding: 14,
    gap: 8,
  },
  headerRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badgesRow: {
    alignItems: 'center',
    gap: 6,
  },
  colorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  badge: {
    borderRadius: RADII.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontFamily: FONTS.medium,
    fontSize: 11,
  },
  menuBtn: {
    padding: 2,
  },
  title: {
    fontFamily: FONTS.displaySemibold,
    fontSize: 16,
    lineHeight: 23,
  },
  body: {
    fontFamily: FONTS.regular,
    fontSize: 13.5,
    lineHeight: 20,
  },
  checklist: {
    gap: 5,
  },
  checkItem: {
    alignItems: 'center',
    gap: 7,
  },
  checkText: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  footerRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  dateText: {
    fontFamily: FONTS.regular,
    fontSize: 11,
  },
  linkedBadge: {
    alignItems: 'center',
    gap: 4,
  },
  linkedText: {
    fontFamily: FONTS.medium,
    fontSize: 11,
  },
});
