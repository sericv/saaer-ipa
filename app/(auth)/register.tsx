import React, { useState } from 'react';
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
import { Link, router } from 'expo-router';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail, User } from 'lucide-react-native';
import { useTheme } from '../../src/theme/ThemeContext';
import { useLanguage } from '../../src/i18n/LanguageContext';
import { getLocalizedAuthError, registerWithEmail } from '../../src/services/authService';
import { FONTS, RADII, SPACING, cardShadow } from '../../src/theme/tokens';

export default function RegisterScreen() {
  const { colors } = useTheme();
  const { language, isRTL, writingDirection, textAlign, t } = useLanguage();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async () => {
    setError('');
    if (!displayName.trim()) {
      setError(t('auth.validationNameRequired'));
      return;
    }
    if (!email.trim()) {
      setError(t('auth.validationEmailRequired'));
      return;
    }
    if (password.length < 6) {
      setError(t('auth.validationPasswordMin'));
      return;
    }
    if (password !== confirmPassword) {
      setError(t('auth.validationPasswordMismatch'));
      return;
    }

    setLoading(true);
    try {
      await registerWithEmail(email, password, displayName);
    } catch (err) {
      setError(getLocalizedAuthError(err, language));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View
            style={[
              styles.backRow,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <Pressable
              onPress={() => router.back()}
              style={[
                styles.backBtn,
                {
                  backgroundColor: colors.canvasElevated,
                  borderColor: colors.border,
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                },
              ]}
            >
              {isRTL ? (
                <ArrowRight size={17} color={colors.textPrimary} />
              ) : (
                <ArrowLeft size={17} color={colors.textPrimary} />
              )}
              <Text style={[styles.backText, { color: colors.textPrimary }]}>
                {t('common.back')}
              </Text>
            </Pressable>
          </View>

          <View
            style={[
              styles.card,
              cardShadow(colors),
              { backgroundColor: colors.canvasElevated, borderColor: colors.border },
            ]}
          >
            <Text
              style={[
                styles.cardTitle,
                { color: colors.textPrimary, textAlign, writingDirection },
              ]}
            >
              {t('auth.registerTitle')}
            </Text>
            <Text
              style={[
                styles.cardSubtitle,
                { color: colors.textSecondary, textAlign, writingDirection },
              ]}
            >
              {t('auth.registerSubtitle')}
            </Text>

            {error ? (
              <View
                style={[
                  styles.errorBox,
                  { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                ]}
              >
                <Text
                  style={[
                    styles.errorText,
                    { color: colors.danger, textAlign, writingDirection },
                  ]}
                >
                  {error}
                </Text>
              </View>
            ) : null}

            <View style={styles.fieldGroup}>
              <Text
                style={[
                  styles.label,
                  { color: colors.textSecondary, textAlign, writingDirection },
                ]}
              >
                {t('auth.displayNameLabel')}
              </Text>
              <View
                style={[
                  styles.inputWrap,
                  {
                    backgroundColor: colors.canvasSubtle,
                    borderColor: colors.border,
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                  },
                ]}
              >
                <User size={17} color={colors.textTertiary} />
                <TextInput
                  value={displayName}
                  onChangeText={setDisplayName}
                  placeholder={t('auth.displayNamePlaceholder')}
                  placeholderTextColor={colors.textTertiary}
                  textContentType="name"
                  style={[styles.input, { color: colors.textPrimary, textAlign }]}
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text
                style={[
                  styles.label,
                  { color: colors.textSecondary, textAlign, writingDirection },
                ]}
              >
                {t('auth.emailLabel')}
              </Text>
              <View
                style={[
                  styles.inputWrap,
                  {
                    backgroundColor: colors.canvasSubtle,
                    borderColor: colors.border,
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                  },
                ]}
              >
                <Mail size={17} color={colors.textTertiary} />
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder={t('auth.emailPlaceholder')}
                  placeholderTextColor={colors.textTertiary}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="emailAddress"
                  style={[styles.input, { color: colors.textPrimary, textAlign }]}
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text
                style={[
                  styles.label,
                  { color: colors.textSecondary, textAlign, writingDirection },
                ]}
              >
                {t('auth.passwordLabel')}
              </Text>
              <View
                style={[
                  styles.inputWrap,
                  {
                    backgroundColor: colors.canvasSubtle,
                    borderColor: colors.border,
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                  },
                ]}
              >
                <Lock size={17} color={colors.textTertiary} />
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder={t('auth.passwordPlaceholder')}
                  placeholderTextColor={colors.textTertiary}
                  secureTextEntry={!showPassword}
                  textContentType="newPassword"
                  style={[styles.input, { color: colors.textPrimary, textAlign }]}
                />
                <Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={8}>
                  {showPassword ? (
                    <EyeOff size={17} color={colors.textTertiary} />
                  ) : (
                    <Eye size={17} color={colors.textTertiary} />
                  )}
                </Pressable>
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text
                style={[
                  styles.label,
                  { color: colors.textSecondary, textAlign, writingDirection },
                ]}
              >
                {t('auth.confirmPasswordLabel')}
              </Text>
              <View
                style={[
                  styles.inputWrap,
                  {
                    backgroundColor: colors.canvasSubtle,
                    borderColor: colors.border,
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                  },
                ]}
              >
                <Lock size={17} color={colors.textTertiary} />
                <TextInput
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder={t('auth.passwordPlaceholder')}
                  placeholderTextColor={colors.textTertiary}
                  secureTextEntry={!showPassword}
                  style={[styles.input, { color: colors.textPrimary, textAlign }]}
                />
              </View>
            </View>

            <Pressable
              disabled={loading}
              onPress={handleRegister}
              style={({ pressed }) => [
                styles.submitBtn,
                {
                  backgroundColor: pressed ? colors.accentPressed : colors.accent,
                  opacity: loading ? 0.7 : 1,
                },
              ]}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitText}>{t('auth.registerButton')}</Text>
              )}
            </Pressable>
          </View>

          <View
            style={[
              styles.footerRow,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <Text style={[styles.footerText, { color: colors.textSecondary }]}>
              {t('auth.haveAccount')}
            </Text>
            <Link href="/(auth)/login" asChild>
              <Pressable hitSlop={8}>
                <Text style={[styles.footerLink, { color: colors.accent }]}>
                  {t('auth.signInLink')}
                </Text>
              </Pressable>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.lg,
  },
  backRow: {
    marginBottom: SPACING.xl,
  },
  backBtn: {
    borderRadius: RADII.pill,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
    alignItems: 'center',
    gap: 6,
  },
  backText: {
    fontFamily: FONTS.medium,
    fontSize: 13.5,
  },
  card: {
    borderRadius: RADII.xl,
    borderWidth: 1,
    padding: SPACING.xl,
    gap: SPACING.md,
  },
  cardTitle: {
    fontFamily: FONTS.displaySemibold,
    fontSize: 22,
  },
  cardSubtitle: {
    fontFamily: FONTS.regular,
    fontSize: 13.5,
    marginTop: -6,
    marginBottom: 4,
  },
  errorBox: {
    borderWidth: 1,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  errorText: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    lineHeight: 19,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontFamily: FONTS.medium,
    fontSize: 13,
  },
  inputWrap: {
    borderRadius: RADII.md,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 48,
    alignItems: 'center',
    gap: 10,
  },
  input: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 15,
    height: '100%',
  },
  submitBtn: {
    borderRadius: RADII.pill,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  submitText: {
    color: '#FFFFFF',
    fontFamily: FONTS.semibold,
    fontSize: 16,
  },
  footerRow: {
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: SPACING.xl,
  },
  footerText: {
    fontFamily: FONTS.regular,
    fontSize: 14,
  },
  footerLink: {
    fontFamily: FONTS.semibold,
    fontSize: 14,
  },
});
