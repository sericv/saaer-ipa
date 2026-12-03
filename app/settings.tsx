import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Calendar,
  Check,
  Download,
  Globe,
  Info,
  LayoutGrid,
  Lock,
  LogOut,
  Palette,
  SlidersHorizontal,
  Trash2,
  User,
  X,
} from 'lucide-react-native';
import { useTheme } from '../src/theme/ThemeContext';
import { useLanguage } from '../src/i18n/LanguageContext';
import { useSair } from '../src/contexts/SairContext';
import { getLocalizedAuthError } from '../src/services/authService';
import { FONTS, RADII, SPACING, cardShadow } from '../src/theme/tokens';
import { LanguageCode, TaskPriority, ThemeMode, WeekStartDay } from '../src/types/models';

export default function SettingsScreen() {
  const { theme, colors } = useTheme();
  const { language, isRTL, writingDirection, textAlign, t } = useLanguage();
  const {
    currentUser,
    userProfile,
    tasks,
    notes,
    preferences,
    updatePreferences,
    handleSignOut,
    handleUpdateProfile,
    handleChangePassword,
    handleDeleteAccount,
    showToast,
    triggerHaptic,
  } = useSair();

  const displayName =
    userProfile?.displayName ||
    currentUser?.displayName ||
    currentUser?.email?.split('@')[0] ||
    t('home.defaultFriend');
  const email = currentUser?.email || '';

  const [profileModal, setProfileModal] = useState(false);
  const [editName, setEditName] = useState(displayName);
  const [editPhoto, setEditPhoto] = useState(userProfile?.photoURL || '');

  const [passwordModal, setPasswordModal] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [deleteModal, setDeleteModal] = useState(false);
  const [deleteWord, setDeleteWord] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSaveProfile = async () => {
    if (!editName.trim()) return;
    setSaving(true);
    try {
      await handleUpdateProfile(editName.trim(), editPhoto.trim() || null);
      setProfileModal(false);
      showToast(t('common.success'), 'success');
    } catch (err) {
      showToast(getLocalizedAuthError(err, language), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePassword = async () => {
    if (newPassword.length < 6) {
      showToast(t('auth.validationPasswordMin'), 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast(t('auth.validationPasswordMismatch'), 'error');
      return;
    }
    setSaving(true);
    try {
      await handleChangePassword(newPassword);
      setPasswordModal(false);
      setNewPassword('');
      setConfirmPassword('');
      showToast(t('settings.passwordUpdated'), 'success');
    } catch (err) {
      showToast(getLocalizedAuthError(err, language), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDeleteAccount = async () => {
    if (deleteWord.trim() !== t('settings.deleteConfirmWord')) return;
    setSaving(true);
    try {
      await handleDeleteAccount();
      setDeleteModal(false);
    } catch (err) {
      showToast(getLocalizedAuthError(err, language), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleExportJson = async () => {
    const payload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        app: 'SAIR-iOS',
        tasks,
        notes,
      },
      null,
      2
    );
    await Share.share({ message: payload });
  };

  const confirmLogout = () => {
    Alert.alert(t('settings.logoutConfirmTitle'), t('settings.logoutConfirmMessage'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('settings.logout'),
        style: 'destructive',
        onPress: handleSignOut,
      },
    ]);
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
          {t('settings.title')}
        </Text>
        <View style={{ width: 22 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Card */}
        <Pressable
          onPress={() => {
            setEditName(displayName);
            setEditPhoto(userProfile?.photoURL || '');
            setProfileModal(true);
          }}
          style={[
            styles.profileCard,
            cardShadow(colors),
            {
              backgroundColor: colors.canvasElevated,
              borderColor: colors.border,
              flexDirection: isRTL ? 'row-reverse' : 'row',
            },
          ]}
        >
          <View style={[styles.avatar, { backgroundColor: colors.accentSoft }]}>
            <Text style={[styles.avatarText, { color: colors.accent }]}>
              {displayName.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.profileName, { color: colors.textPrimary, textAlign }]}>
              {displayName}
            </Text>
            <Text style={[styles.profileEmail, { color: colors.textSecondary, textAlign }]}>
              {email}
            </Text>
          </View>
          <Text style={[styles.editLink, { color: colors.accent }]}>
            {t('common.edit')}
          </Text>
        </Pressable>

        {/* Appearance: 3 Themes */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary, textAlign }]}>
          {t('settings.appearanceSection')}
        </Text>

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
              {t('settings.themeLabel')}
            </Text>
          </View>

          <View style={styles.themeOptions}>
            {(['classic', 'light', 'dark'] as ThemeMode[]).map((mode) => {
              const active = theme === mode;
              const swatch =
                mode === 'classic' ? '#FAF8F5' : mode === 'light' ? '#FFFFFF' : '#121214';
              return (
                <Pressable
                  key={mode}
                  onPress={() => {
                    triggerHaptic('light');
                    updatePreferences({ theme: mode });
                  }}
                  style={[
                    styles.themeRow,
                    {
                      backgroundColor: active ? colors.accentSoft : colors.canvasSubtle,
                      borderColor: active ? colors.accentBorder : colors.border,
                      flexDirection: isRTL ? 'row-reverse' : 'row',
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.swatch,
                      { backgroundColor: swatch, borderColor: colors.borderStrong },
                    ]}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: colors.textPrimary, textAlign }]}>
                      {t(`settings.themes.${mode}`)}
                    </Text>
                    <Text style={[styles.rowSub, { color: colors.textSecondary, textAlign }]}>
                      {t(`settings.themes.${mode}Desc`)}
                    </Text>
                  </View>
                  {active ? <Check size={17} color={colors.accent} /> : null}
                </Pressable>
              );
            })}
          </View>

          <View style={[styles.sep, { backgroundColor: colors.separator }]} />

          <View
            style={[
              styles.groupHeader,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <Globe size={17} color={colors.accent} />
            <Text style={[styles.groupLabel, { color: colors.textPrimary }]}>
              {t('settings.languageLabel')}
            </Text>
          </View>

          <View
            style={[
              styles.langRow,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            {(['ar', 'en'] as LanguageCode[]).map((lang) => {
              const active = language === lang;
              return (
                <Pressable
                  key={lang}
                  onPress={() => {
                    triggerHaptic('light');
                    updatePreferences({ language: lang });
                  }}
                  style={[
                    styles.langBtn,
                    {
                      backgroundColor: active ? colors.accent : colors.canvasSubtle,
                      borderColor: active ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: active ? '#FFFFFF' : colors.textPrimary,
                      fontFamily: FONTS.semibold,
                      fontSize: 13.5,
                    }}
                  >
                    {t(`settings.languages.${lang}`)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Preferences */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary, textAlign }]}>
          {t('settings.preferencesSection')}
        </Text>

        <View
          style={[
            styles.groupCard,
            cardShadow(colors),
            { backgroundColor: colors.canvasElevated, borderColor: colors.border },
          ]}
        >
          <Pressable
            onPress={() => router.push('/notifications')}
            style={[
              styles.rowItem,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <Bell size={17} color={colors.accent} />
            <Text style={[styles.rowTitle, { flex: 1, color: colors.textPrimary, textAlign }]}>
              {t('settings.notificationsLabel')}
            </Text>
          </Pressable>

          <View style={[styles.sep, { backgroundColor: colors.separator }]} />

          <Pressable
            onPress={() => router.push('/widget-settings')}
            style={[
              styles.rowItem,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <LayoutGrid size={17} color={colors.accent} />
            <Text style={[styles.rowTitle, { flex: 1, color: colors.textPrimary, textAlign }]}>
              {t('settings.widgetsLabel')}
            </Text>
          </Pressable>

          <View style={[styles.sep, { backgroundColor: colors.separator }]} />

          <View style={{ gap: 8 }}>
            <View
              style={[
                styles.groupHeader,
                { flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              <Calendar size={17} color={colors.accent} />
              <Text style={[styles.groupLabel, { color: colors.textPrimary }]}>
                {t('settings.weekStartLabel')}
              </Text>
            </View>
            <View
              style={[
                styles.langRow,
                { flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              {(['saturday', 'sunday', 'monday'] as WeekStartDay[]).map((ws) => {
                const active = (preferences.weekStart || 'saturday') === ws;
                return (
                  <Pressable
                    key={ws}
                    onPress={() => updatePreferences({ weekStart: ws })}
                    style={[
                      styles.langBtn,
                      {
                        backgroundColor: active ? colors.accentSoft : colors.canvasSubtle,
                        borderColor: active ? colors.accentBorder : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: active ? colors.accent : colors.textSecondary,
                        fontFamily: FONTS.medium,
                        fontSize: 12.5,
                      }}
                    >
                      {t(`settings.weekdays.${ws}`)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={[styles.sep, { backgroundColor: colors.separator }]} />

          <View style={{ gap: 8 }}>
            <View
              style={[
                styles.groupHeader,
                { flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              <SlidersHorizontal size={17} color={colors.accent} />
              <Text style={[styles.groupLabel, { color: colors.textPrimary }]}>
                {t('settings.defaultPriorityLabel')}
              </Text>
            </View>
            <View
              style={[
                styles.langRow,
                { flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              {(['high', 'medium', 'low'] as TaskPriority[]).map((p) => {
                const active = (preferences.defaultPriority || 'medium') === p;
                return (
                  <Pressable
                    key={p}
                    onPress={() => updatePreferences({ defaultPriority: p })}
                    style={[
                      styles.langBtn,
                      {
                        backgroundColor: active ? colors.accentSoft : colors.canvasSubtle,
                        borderColor: active ? colors.accentBorder : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: active ? colors.accent : colors.textSecondary,
                        fontFamily: FONTS.medium,
                        fontSize: 12.5,
                      }}
                    >
                      {t(`common.${p}Priority`)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={[styles.sep, { backgroundColor: colors.separator }]} />

          <View
            style={[
              styles.rowItem,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <Text style={[styles.rowTitle, { flex: 1, color: colors.textPrimary, textAlign }]}>
              {t('settings.hapticsLabel')}
            </Text>
            <Switch
              value={preferences.hapticsEnabled !== false}
              onValueChange={(v) => updatePreferences({ hapticsEnabled: v })}
              trackColor={{ false: colors.canvasMuted, true: colors.accent }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        {/* Account Security & Data */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary, textAlign }]}>
          {t('settings.dataSection')}
        </Text>

        <View
          style={[
            styles.groupCard,
            cardShadow(colors),
            { backgroundColor: colors.canvasElevated, borderColor: colors.border },
          ]}
        >
          <Pressable
            onPress={() => setPasswordModal(true)}
            style={[
              styles.rowItem,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <Lock size={17} color={colors.accent} />
            <Text style={[styles.rowTitle, { flex: 1, color: colors.textPrimary, textAlign }]}>
              {t('settings.changePassword')}
            </Text>
          </Pressable>

          <View style={[styles.sep, { backgroundColor: colors.separator }]} />

          <Pressable
            onPress={handleExportJson}
            style={[
              styles.rowItem,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <Download size={17} color={colors.accent} />
            <Text style={[styles.rowTitle, { flex: 1, color: colors.textPrimary, textAlign }]}>
              {t('settings.exportBackup')}
            </Text>
          </Pressable>

          <View style={[styles.sep, { backgroundColor: colors.separator }]} />

          <View
            style={[
              styles.rowItem,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <Info size={17} color={colors.textSecondary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: colors.textPrimary, textAlign }]}>
                {t('settings.aboutTitle')} · {t('settings.aboutVersion')}
              </Text>
              <Text
                style={[
                  styles.rowSub,
                  { color: colors.textSecondary, textAlign, writingDirection },
                ]}
              >
                {t('settings.aboutDesc')}
              </Text>
            </View>
          </View>
        </View>

        {/* Sign Out & Delete */}
        <View style={{ gap: SPACING.sm }}>
          <Pressable
            onPress={confirmLogout}
            style={[
              styles.actionBtn,
              {
                backgroundColor: colors.canvasElevated,
                borderColor: colors.borderStrong,
                flexDirection: isRTL ? 'row-reverse' : 'row',
              },
            ]}
          >
            <LogOut size={17} color={colors.accent} />
            <Text style={[styles.actionBtnText, { color: colors.accent }]}>
              {t('settings.logout')}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setDeleteWord('');
              setDeleteModal(true);
            }}
            style={[
              styles.actionBtn,
              {
                backgroundColor: colors.dangerSoft,
                borderColor: colors.danger,
                flexDirection: isRTL ? 'row-reverse' : 'row',
              },
            ]}
          >
            <Trash2 size={17} color={colors.danger} />
            <Text style={[styles.actionBtnText, { color: colors.danger }]}>
              {t('settings.deleteAccount')}
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal
        visible={profileModal}
        transparent
        animationType="slide"
        onRequestClose={() => setProfileModal(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setProfileModal(false)}>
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
              <User size={18} color={colors.accent} />
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                {t('settings.editProfile')}
              </Text>
              <Pressable onPress={() => setProfileModal(false)}>
                <X size={20} color={colors.textSecondary} />
              </Pressable>
            </View>

            <TextInput
              value={editName}
              onChangeText={setEditName}
              placeholder={t('settings.displayNameLabel')}
              placeholderTextColor={colors.textTertiary}
              style={[
                styles.input,
                {
                  backgroundColor: colors.canvasSubtle,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                  textAlign,
                },
              ]}
            />

            <TextInput
              value={editPhoto}
              onChangeText={setEditPhoto}
              placeholder={t('settings.photoUrlLabel')}
              placeholderTextColor={colors.textTertiary}
              autoCapitalize="none"
              style={[
                styles.input,
                {
                  backgroundColor: colors.canvasSubtle,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                  textAlign,
                },
              ]}
            />

            <Pressable
              disabled={saving}
              onPress={handleSaveProfile}
              style={[styles.submitBtn, { backgroundColor: colors.accent }]}
            >
              {saving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitText}>{t('common.save')}</Text>
              )}
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Change Password Modal */}
      <Modal
        visible={passwordModal}
        transparent
        animationType="slide"
        onRequestClose={() => setPasswordModal(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setPasswordModal(false)}>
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
              <Lock size={18} color={colors.accent} />
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                {t('settings.changePassword')}
              </Text>
              <Pressable onPress={() => setPasswordModal(false)}>
                <X size={20} color={colors.textSecondary} />
              </Pressable>
            </View>

            <TextInput
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder={t('settings.newPasswordLabel')}
              placeholderTextColor={colors.textTertiary}
              secureTextEntry
              style={[
                styles.input,
                {
                  backgroundColor: colors.canvasSubtle,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                  textAlign,
                },
              ]}
            />

            <TextInput
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder={t('settings.confirmPasswordLabel')}
              placeholderTextColor={colors.textTertiary}
              secureTextEntry
              style={[
                styles.input,
                {
                  backgroundColor: colors.canvasSubtle,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                  textAlign,
                },
              ]}
            />

            <Pressable
              disabled={saving}
              onPress={handleSavePassword}
              style={[styles.submitBtn, { backgroundColor: colors.accent }]}
            >
              {saving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitText}>{t('common.save')}</Text>
              )}
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Delete Account Modal */}
      <Modal
        visible={deleteModal}
        transparent
        animationType="slide"
        onRequestClose={() => setDeleteModal(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setDeleteModal(false)}>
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
              <Trash2 size={18} color={colors.danger} />
              <Text style={[styles.modalTitle, { color: colors.danger }]}>
                {t('settings.deleteAccountTitle')}
              </Text>
              <Pressable onPress={() => setDeleteModal(false)}>
                <X size={20} color={colors.textSecondary} />
              </Pressable>
            </View>

            <Text
              style={[
                styles.rowSub,
                { color: colors.textSecondary, textAlign, writingDirection, lineHeight: 20 },
              ]}
            >
              {t('settings.deleteAccountDesc')}
            </Text>

            <TextInput
              value={deleteWord}
              onChangeText={setDeleteWord}
              placeholder={t('settings.deletePlaceholder')}
              placeholderTextColor={colors.textTertiary}
              style={[
                styles.input,
                {
                  backgroundColor: colors.canvasSubtle,
                  borderColor: colors.danger,
                  color: colors.textPrimary,
                  textAlign,
                },
              ]}
            />

            <Pressable
              disabled={saving || deleteWord.trim() !== t('settings.deleteConfirmWord')}
              onPress={handleConfirmDeleteAccount}
              style={[
                styles.submitBtn,
                {
                  backgroundColor: colors.danger,
                  opacity: deleteWord.trim() === t('settings.deleteConfirmWord') ? 1 : 0.45,
                },
              ]}
            >
              {saving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitText}>{t('settings.deleteAccount')}</Text>
              )}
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
    fontFamily: FONTS.displaySemibold,
    fontSize: 18,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: 60,
    gap: SPACING.md,
  },
  profileCard: {
    borderRadius: RADII.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: FONTS.displayBold,
    fontSize: 20,
  },
  profileName: {
    fontFamily: FONTS.displaySemibold,
    fontSize: 17,
  },
  profileEmail: {
    fontFamily: FONTS.regular,
    fontSize: 13,
  },
  editLink: {
    fontFamily: FONTS.semibold,
    fontSize: 13.5,
  },
  sectionTitle: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    marginTop: 6,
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
  themeOptions: {
    gap: 8,
  },
  themeRow: {
    borderRadius: RADII.md,
    borderWidth: 1,
    padding: 11,
    alignItems: 'center',
    gap: 12,
  },
  swatch: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
  },
  rowItem: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 2,
  },
  rowTitle: {
    fontFamily: FONTS.medium,
    fontSize: 14.5,
  },
  rowSub: {
    fontFamily: FONTS.regular,
    fontSize: 12.5,
    marginTop: 1,
  },
  sep: {
    height: StyleSheet.hairlineWidth,
  },
  langRow: {
    gap: 8,
  },
  langBtn: {
    flex: 1,
    borderRadius: RADII.pill,
    borderWidth: 1,
    paddingVertical: 9,
    alignItems: 'center',
  },
  actionBtn: {
    borderRadius: RADII.pill,
    borderWidth: 1,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  actionBtnText: {
    fontFamily: FONTS.semibold,
    fontSize: 15,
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
  input: {
    borderRadius: RADII.md,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 46,
    fontFamily: FONTS.regular,
    fontSize: 15,
  },
  submitBtn: {
    borderRadius: RADII.pill,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: {
    color: '#FFFFFF',
    fontFamily: FONTS.semibold,
    fontSize: 15,
  },
});
