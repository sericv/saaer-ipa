import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  EyeOff,
  LayoutGrid,
  Palette,
  RefreshCw,
  Smartphone,
} from 'lucide-react-native';
import { useTheme } from '../src/theme/ThemeContext';
import { useLanguage } from '../src/i18n/LanguageContext';
import { useSair } from '../src/contexts/SairContext';
import { isWidgetBridgeAvailable } from '../modules/sair-widget-bridge/src';
import { FONTS, RADII, SPACING, cardShadow } from '../src/theme/tokens';
import type {
  WidgetDataMode,
  WidgetTaskScope,
  WidgetThemeChoice,
} from '../src/types/models';

const DATA_MODES: WidgetDataMode[] = [
  'today',
  'upcoming',
  'high_priority',
  'pinned_note',
  'summary',
];

const TASK_SCOPES: WidgetTaskScope[] = ['today', 'all_pending', 'high_priority'];

const WIDGET_THEMES: WidgetThemeChoice[] = ['auto', 'classic', 'light', 'dark'];

export default function WidgetSettingsScreen() {
  const { colors } = useTheme();
  const { isRTL, writingDirection, textAlign, t } = useLanguage();
  const { widgetConfig, updateWidgetConfig, syncWidgetsNow, showToast, triggerHaptic } =
    useSair();

  const [syncing, setSyncing] = useState(false);
  const bridgeReady = isWidgetBridgeAvailable();

  const handleSyncNow = async () => {
    setSyncing(true);
    triggerHaptic('light');
    try {
      await syncWidgetsNow();
      showToast(t('widgets.syncedToast'), 'success');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]}>
      <View
        style={[
          styles.topBar,
          {
            borderBottomColor: colors.separator,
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
        <Text style={[styles.topTitle, { color: colors.textPrimary }]}>
          {t('widgets.title')}
        </Text>
        <View style={{ width: 22 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* How to add guide */}
        <View
          style={[
            styles.guideCard,
            cardShadow(colors),
            { backgroundColor: colors.canvasElevated, borderColor: colors.border },
          ]}
        >
          <View
            style={[
              styles.cardHeader,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <View style={[styles.iconBadge, { backgroundColor: colors.accentSoft }]}>
              <Smartphone size={18} color={colors.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.cardTitle,
                  { color: colors.textPrimary, textAlign, writingDirection },
                ]}
              >
                {t('widgets.howToAddTitle')}
              </Text>
              <Text
                style={[
                  styles.statusChip,
                  { color: bridgeReady ? colors.sage : colors.textSecondary, textAlign },
                ]}
              >
                {bridgeReady ? t('widgets.bridgeActive') : t('widgets.bridgeDevBuildNote')}
              </Text>
            </View>
          </View>

          <Text
            style={[
              styles.guideLine,
              { color: colors.textSecondary, textAlign, writingDirection },
            ]}
          >
            {t('widgets.howToAddHome')}
          </Text>
          <Text
            style={[
              styles.guideLine,
              { color: colors.textSecondary, textAlign, writingDirection },
            ]}
          >
            {t('widgets.howToAddLock')}
          </Text>
        </View>

        {/* Displayed Content Mode */}
        <View
          style={[
            styles.groupCard,
            cardShadow(colors),
            { backgroundColor: colors.canvasElevated, borderColor: colors.border },
          ]}
        >
          <View
            style={[
              styles.groupHeader,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <LayoutGrid size={17} color={colors.accent} />
            <Text style={[styles.groupLabel, { color: colors.textPrimary }]}>
              {t('widgets.dataModeLabel')}
            </Text>
          </View>

          <View style={styles.optionsList}>
            {DATA_MODES.map((mode) => {
              const active = widgetConfig.dataMode === mode;
              return (
                <Pressable
                  key={mode}
                  onPress={() => {
                    triggerHaptic('light');
                    updateWidgetConfig({ dataMode: mode });
                  }}
                  style={[
                    styles.optionRow,
                    {
                      backgroundColor: active ? colors.accentSoft : colors.canvasSubtle,
                      borderColor: active ? colors.accentBorder : colors.border,
                      flexDirection: isRTL ? 'row-reverse' : 'row',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.optionText,
                      {
                        color: active ? colors.accent : colors.textPrimary,
                        textAlign,
                        fontFamily: active ? FONTS.semibold : FONTS.medium,
                      },
                    ]}
                  >
                    {t(`widgets.modes.${mode}`)}
                  </Text>
                  {active ? <Check size={16} color={colors.accent} /> : null}
                </Pressable>
              );
            })}
          </View>

          <View style={[styles.sep, { backgroundColor: colors.separator }]} />

          <Text style={[styles.groupLabel, { color: colors.textPrimary, textAlign }]}>
            {t('widgets.taskScopeLabel')}
          </Text>

          <View style={styles.optionsList}>
            {TASK_SCOPES.map((scope) => {
              const active = widgetConfig.taskScope === scope;
              return (
                <Pressable
                  key={scope}
                  onPress={() => {
                    triggerHaptic('light');
                    updateWidgetConfig({ taskScope: scope });
                  }}
                  style={[
                    styles.optionRow,
                    {
                      backgroundColor: active ? colors.accentSoft : colors.canvasSubtle,
                      borderColor: active ? colors.accentBorder : colors.border,
                      flexDirection: isRTL ? 'row-reverse' : 'row',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.optionText,
                      {
                        color: active ? colors.accent : colors.textPrimary,
                        textAlign,
                        fontFamily: active ? FONTS.semibold : FONTS.medium,
                      },
                    ]}
                  >
                    {t(`widgets.scopes.${scope}`)}
                  </Text>
                  {active ? <Check size={16} color={colors.accent} /> : null}
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Pinned Notes & Privacy */}
        <View
          style={[
            styles.groupCard,
            cardShadow(colors),
            { backgroundColor: colors.canvasElevated, borderColor: colors.border },
          ]}
        >
          <View
            style={[
              styles.switchRow,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.switchTitle, { color: colors.textPrimary, textAlign }]}>
                {t('widgets.showPinnedNoteLabel')}
              </Text>
              <Text
                style={[
                  styles.switchSub,
                  { color: colors.textSecondary, textAlign, writingDirection },
                ]}
              >
                {t('widgets.showPinnedNoteDesc')}
              </Text>
            </View>
            <Switch
              value={widgetConfig.showPinnedNote}
              onValueChange={(v) => updateWidgetConfig({ showPinnedNote: v })}
              trackColor={{ false: colors.canvasMuted, true: colors.accent }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={[styles.sep, { backgroundColor: colors.separator }]} />

          <View
            style={[
              styles.switchRow,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <EyeOff size={17} color={colors.accent} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.switchTitle, { color: colors.textPrimary, textAlign }]}>
                {t('widgets.privacyModeLabel')}
              </Text>
              <Text
                style={[
                  styles.switchSub,
                  { color: colors.textSecondary, textAlign, writingDirection },
                ]}
              >
                {t('widgets.privacyModeDesc')}
              </Text>
            </View>
            <Switch
              value={widgetConfig.privacyMode}
              onValueChange={(v) => updateWidgetConfig({ privacyMode: v })}
              trackColor={{ false: colors.canvasMuted, true: colors.accent }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        {/* Widget Theme */}
        <View
          style={[
            styles.groupCard,
            cardShadow(colors),
            { backgroundColor: colors.canvasElevated, borderColor: colors.border },
          ]}
        >
          <View
            style={[
              styles.groupHeader,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <Palette size={17} color={colors.accent} />
            <Text style={[styles.groupLabel, { color: colors.textPrimary }]}>
              {t('widgets.themeLabel')}
            </Text>
          </View>

          <View
            style={[
              styles.themeGrid,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            {WIDGET_THEMES.map((wt) => {
              const active = widgetConfig.widgetTheme === wt;
              return (
                <Pressable
                  key={wt}
                  onPress={() => {
                    triggerHaptic('light');
                    updateWidgetConfig({ widgetTheme: wt });
                  }}
                  style={[
                    styles.themeChip,
                    {
                      backgroundColor: active ? colors.accent : colors.canvasSubtle,
                      borderColor: active ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: active ? '#FFFFFF' : colors.textPrimary,
                      fontFamily: FONTS.medium,
                      fontSize: 12.5,
                    }}
                  >
                    {t(`widgets.themes.${wt}`)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Pressable
          disabled={syncing}
          onPress={handleSyncNow}
          style={({ pressed }) => [
            styles.syncBtn,
            {
              backgroundColor: pressed ? colors.accentPressed : colors.accent,
              opacity: syncing ? 0.7 : 1,
              flexDirection: isRTL ? 'row-reverse' : 'row',
            },
          ]}
        >
          <RefreshCw size={16} color="#FFFFFF" />
          <Text style={styles.syncBtnText}>{t('widgets.syncNow')}</Text>
        </Pressable>
      </ScrollView>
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
    fontFamily: FONTS.displaySemibold,
    fontSize: 18,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: 60,
    gap: SPACING.md,
  },
  guideCard: {
    borderRadius: RADII.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  cardHeader: {
    alignItems: 'center',
    gap: 12,
    marginBottom: 4,
  },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontFamily: FONTS.displaySemibold,
    fontSize: 15.5,
  },
  statusChip: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    marginTop: 2,
  },
  guideLine: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 20,
  },
  groupCard: {
    borderRadius: RADII.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  groupHeader: {
    alignItems: 'center',
    gap: 8,
  },
  groupLabel: {
    fontFamily: FONTS.semibold,
    fontSize: 14.5,
  },
  optionsList: {
    gap: 7,
  },
  optionRow: {
    borderRadius: RADII.md,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  optionText: {
    flex: 1,
    fontSize: 13.5,
  },
  sep: {
    height: StyleSheet.hairlineWidth,
  },
  switchRow: {
    alignItems: 'center',
    gap: 12,
  },
  switchTitle: {
    fontFamily: FONTS.medium,
    fontSize: 14.5,
  },
  switchSub: {
    fontFamily: FONTS.regular,
    fontSize: 12.5,
    marginTop: 2,
  },
  themeGrid: {
    flexWrap: 'wrap',
    gap: 8,
  },
  themeChip: {
    borderRadius: RADII.pill,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  syncBtn: {
    borderRadius: RADII.pill,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  syncBtnText: {
    color: '#FFFFFF',
    fontFamily: FONTS.semibold,
    fontSize: 15,
  },
});
