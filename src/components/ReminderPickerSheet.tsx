import React, { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Bell, Calendar, Clock, X } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { useLanguage } from '../i18n/LanguageContext';
import { FONTS, RADII, SPACING } from '../theme/tokens';
import { getPresetDateTime } from '../services/reminderService';
import { Reminder } from '../types/models';
import { combineDateAndTime } from '../utils/dateUtils';

interface ReminderPickerSheetProps {
  visible: boolean;
  onClose: () => void;
  dueDate?: string | null;
  dueTime?: string | null;
  onSelect: (isoDateTime: string, preset: Reminder['preset']) => Promise<void> | void;
}

export function ReminderPickerSheet({
  visible,
  onClose,
  dueDate,
  dueTime,
  onSelect,
}: ReminderPickerSheetProps) {
  const { colors } = useTheme();
  const { isRTL, writingDirection, textAlign, t } = useLanguage();

  const [customMode, setCustomMode] = useState(false);
  const [customDate, setCustomDate] = useState<Date>(() => new Date(Date.now() + 3600 * 1000));
  const [submitting, setSubmitting] = useState(false);

  const dueCombined = combineDateAndTime(dueDate, dueTime);
  const canBeforeDue15 =
    dueCombined !== null && dueCombined.getTime() - 15 * 60 * 1000 > Date.now();
  const canBeforeDue60 =
    dueCombined !== null && dueCombined.getTime() - 60 * 60 * 1000 > Date.now();

  const handlePreset = async (preset: 'hour' | 'today_evening' | 'tomorrow_morning') => {
    setSubmitting(true);
    try {
      const iso = getPresetDateTime(preset);
      await onSelect(iso, preset);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const handleBeforeDue = async (minutes: number) => {
    if (!dueCombined) return;
    setSubmitting(true);
    try {
      const target = new Date(dueCombined.getTime() - minutes * 60 * 1000);
      await onSelect(target.toISOString(), 'before_due');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmCustom = async () => {
    if (customDate.getTime() <= Date.now()) return;
    setSubmitting(true);
    try {
      await onSelect(customDate.toISOString(), 'custom');
      setCustomMode(false);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[
            styles.sheet,
            { backgroundColor: colors.canvasElevated, borderColor: colors.border },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <View
            style={[
              styles.sheetHeader,
              {
                borderBottomColor: colors.separator,
                flexDirection: isRTL ? 'row-reverse' : 'row',
              },
            ]}
          >
            <View
              style={[
                styles.titleWrap,
                { flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              <Bell size={18} color={colors.accent} />
              <Text style={[styles.sheetTitle, { color: colors.textPrimary, writingDirection }]}>
                {t('tasks.detail.addReminder')}
              </Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10}>
              <X size={20} color={colors.textSecondary} />
            </Pressable>
          </View>

          {!customMode ? (
            <View style={styles.optionsList}>
              <Pressable
                disabled={submitting}
                onPress={() => handlePreset('hour')}
                style={({ pressed }) => [
                  styles.optionRow,
                  {
                    backgroundColor: pressed ? colors.canvasSubtle : colors.canvas,
                    borderColor: colors.border,
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                  },
                ]}
              >
                <Clock size={17} color={colors.accent} />
                <Text style={[styles.optionText, { color: colors.textPrimary, textAlign }]}>
                  {t('notifications.presets.hour')}
                </Text>
              </Pressable>

              <Pressable
                disabled={submitting}
                onPress={() => handlePreset('today_evening')}
                style={({ pressed }) => [
                  styles.optionRow,
                  {
                    backgroundColor: pressed ? colors.canvasSubtle : colors.canvas,
                    borderColor: colors.border,
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                  },
                ]}
              >
                <Clock size={17} color={colors.accent} />
                <Text style={[styles.optionText, { color: colors.textPrimary, textAlign }]}>
                  {t('notifications.presets.today_evening')}
                </Text>
              </Pressable>

              <Pressable
                disabled={submitting}
                onPress={() => handlePreset('tomorrow_morning')}
                style={({ pressed }) => [
                  styles.optionRow,
                  {
                    backgroundColor: pressed ? colors.canvasSubtle : colors.canvas,
                    borderColor: colors.border,
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                  },
                ]}
              >
                <Calendar size={17} color={colors.accent} />
                <Text style={[styles.optionText, { color: colors.textPrimary, textAlign }]}>
                  {t('notifications.presets.tomorrow_morning')}
                </Text>
              </Pressable>

              {canBeforeDue15 ? (
                <Pressable
                  disabled={submitting}
                  onPress={() => handleBeforeDue(15)}
                  style={({ pressed }) => [
                    styles.optionRow,
                    {
                      backgroundColor: pressed ? colors.canvasSubtle : colors.canvas,
                      borderColor: colors.border,
                      flexDirection: isRTL ? 'row-reverse' : 'row',
                    },
                  ]}
                >
                  <Bell size={17} color={colors.sage} />
                  <Text style={[styles.optionText, { color: colors.textPrimary, textAlign }]}>
                    {t('notifications.presets.before_due_15')}
                  </Text>
                </Pressable>
              ) : null}

              {canBeforeDue60 ? (
                <Pressable
                  disabled={submitting}
                  onPress={() => handleBeforeDue(60)}
                  style={({ pressed }) => [
                    styles.optionRow,
                    {
                      backgroundColor: pressed ? colors.canvasSubtle : colors.canvas,
                      borderColor: colors.border,
                      flexDirection: isRTL ? 'row-reverse' : 'row',
                    },
                  ]}
                >
                  <Bell size={17} color={colors.sage} />
                  <Text style={[styles.optionText, { color: colors.textPrimary, textAlign }]}>
                    {t('notifications.presets.before_due_60')}
                  </Text>
                </Pressable>
              ) : null}

              <Pressable
                onPress={() => setCustomMode(true)}
                style={({ pressed }) => [
                  styles.optionRow,
                  {
                    backgroundColor: pressed ? colors.accentSoft : colors.canvas,
                    borderColor: colors.accentBorder,
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                  },
                ]}
              >
                <Calendar size={17} color={colors.accent} />
                <Text style={[styles.optionText, { color: colors.accent, textAlign }]}>
                  {t('notifications.presets.custom')}
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.customPickerWrap}>
              <DateTimePicker
                value={customDate}
                mode="datetime"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                minimumDate={new Date(Date.now() + 60 * 1000)}
                themeVariant={colors.isDark ? 'dark' : 'light'}
                onChange={(_, selected) => {
                  if (selected) setCustomDate(selected);
                }}
              />
              <View
                style={[
                  styles.customActions,
                  { flexDirection: isRTL ? 'row-reverse' : 'row' },
                ]}
              >
                <Pressable
                  onPress={() => setCustomMode(false)}
                  style={[
                    styles.btnSecondary,
                    { borderColor: colors.borderStrong, backgroundColor: colors.canvasSubtle },
                  ]}
                >
                  <Text style={[styles.btnSecondaryText, { color: colors.textPrimary }]}>
                    {t('common.back')}
                  </Text>
                </Pressable>
                <Pressable
                  disabled={submitting || customDate.getTime() <= Date.now()}
                  onPress={handleConfirmCustom}
                  style={[styles.btnPrimary, { backgroundColor: colors.accent }]}
                >
                  <Text style={styles.btnPrimaryText}>{t('common.confirm')}</Text>
                </Pressable>
              </View>
            </View>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: RADII.xl,
    borderTopRightRadius: RADII.xl,
    borderTopWidth: 1,
    paddingBottom: 34,
  },
  sheetHeader: {
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleWrap: {
    alignItems: 'center',
    gap: SPACING.sm,
  },
  sheetTitle: {
    fontFamily: FONTS.displaySemibold,
    fontSize: 17,
  },
  optionsList: {
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  optionRow: {
    borderRadius: RADII.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 14,
    alignItems: 'center',
    gap: SPACING.md,
  },
  optionText: {
    flex: 1,
    fontFamily: FONTS.medium,
    fontSize: 15,
  },
  customPickerWrap: {
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  customActions: {
    gap: SPACING.sm,
  },
  btnSecondary: {
    flex: 1,
    borderRadius: RADII.pill,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  btnSecondaryText: {
    fontFamily: FONTS.medium,
    fontSize: 14,
  },
  btnPrimary: {
    flex: 1,
    borderRadius: RADII.pill,
    paddingVertical: 12,
    alignItems: 'center',
  },
  btnPrimaryText: {
    color: '#FFFFFF',
    fontFamily: FONTS.semibold,
    fontSize: 14,
  },
});
