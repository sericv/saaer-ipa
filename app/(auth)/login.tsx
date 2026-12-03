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
import { Link } from 'expo-router';
import { Eye, EyeOff, Globe, Lock, Mail } from 'lucide-react-native';
import { useTheme } from '../../src/theme/ThemeContext';
import { useLanguage } from '../../src/i18n/LanguageContext';
import {
  loginWithEmail,
  loginWithGoogle,
  getLocalizedAuthError,
} from '../../src/services/authService';
import { SairLogo } from '../../src/components/SairLogo';
import { GoogleLogo } from '../../src/components/GoogleLogo';
import { FONTS, RADII, SPACING, cardShadow } from '../../src/theme/tokens';

export default function LoginScreen() {
  const { colors } = useTheme();
  const { language, setLanguage, isRTL, writingDirection, textAlign, t } = useLanguage();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleLogin = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      setError(getLocalizedAuthError(err, language));
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleLogin = async () => {
    setError('');
    if (!email.trim()) {
      setError(t('auth.validationEmailRequired'));
      return;
    }
    if (!password) {
      setError(t('auth.validationPasswordRequired'));
      return;
    }

    setLoading(true);
    try {
      await loginWithEmail(email, password);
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
              styles.topBar,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <Pressable
              onPress={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
              style={[
                styles.langPill,
                {
                  backgroundColor: colors.canvasElevated,
                  borderColor: colors.border,
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                },
              ]}
            >
              <Globe size={15} color={colors.accent} />
              <Text style={[styles.langPillText, { color: colors.textPrimary }]}>
                {language === 'ar' ? 'English' : 'العربية'}
              </Text>
            </Pressable>
          </View>

          <View style={styles.brandBlock}>
            <SairLogo size={64} />
            <Text style={[styles.brandName, { color: colors.textPrimary }]}>
              {t('common.appName')}
            </Text>
            <Text style={[styles.brandTagline, { color: colors.textSecondary, writingDirection }]}>
              {t('auth.brandTagline')}
            </Text>
          </View>

          <View
            style={[
              styles.card,
              cardShadow(colors),
              {
                backgroundColor: colors.canvasElevated,
                borderColor: colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.cardTitle,
                { color: colors.textPrimary, textAlign, writingDirection },
              ]}
            >
              {t('auth.loginTitle')}
            </Text>
            <Text
              style={[
                styles.cardSubtitle,
                { color: colors.textSecondary, textAlign, writingDirection },
              ]}
            >
              {t('auth.loginSubtitle')}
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

            <Pressable
              disabled={googleLoading || loading}
              onPress={handleGoogleLogin}
              style={({ pressed }) => [
                styles.googleBtn,
                {
                  backgroundColor: pressed ? colors.canvasSubtle : colors.canvas,
                  borderColor: colors.borderStrong,
                  opacity: googleLoading ? 0.7 : 1,
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel={t('auth.continueWithGoogle')}
            >
              {googleLoading ? (
                <ActivityIndicator color={colors.accent} size="small" />
              ) : (
                <>
                  <GoogleLogo size={20} />
                  <Text style={[styles.googleBtnText, { color: colors.textPrimary }]}>
                    {t('auth.continueWithGoogle')}
                  </Text>
                </>
              )}
            </Pressable>

            <View
              style={[
                styles.dividerRow,
                { flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              <View style={[styles.dividerLine, { backgroundColor: colors.separator }]} />
              <Text style={[styles.dividerText, { color: colors.textTertiary }]}>
                {t('auth.orDivider')}
              </Text>
              <View style={[styles.dividerLine, { backgroundColor: colors.separator }]} />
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
                  style={[
                    styles.input,
                    { color: colors.textPrimary, textAlign },
                  ]}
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
                  textContentType="password"
                  style={[
                    styles.input,
                    { color: colors.textPrimary, textAlign },
                  ]}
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

            <View style={{ alignItems: isRTL ? 'flex-start' : 'flex-end' }}>
              <Link href="/(auth)/forgot-password" asChild>
                <Pressable hitSlop={8}>
                  <Text style={[styles.linkText, { color: colors.accent }]}>
                    {t('auth.forgotPasswordLink')}
                  </Text>
                </Pressable>
              </Link>
            </View>

            <Pressable
              disabled={loading}
              onPress={handleLogin}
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
                <Text style={styles.submitText}>{t('auth.loginButton')}</Text>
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
              {t('auth.noAccount')}
            </Text>
            <Link href="/(auth)/register" asChild>
              <Pressable hitSlop={8}>
                <Text style={[styles.footerLink, { color: colors.accent }]}>
                  {t('auth.createAccountLink')}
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
    justifyContent: 'center',
  },
  topBar: {
    position: 'absolute',
    top: SPACING.md,
    left: SPACING.xl,
    right: SPACING.xl,
    justifyContent: 'flex-end',
  },
  langPill: {
    borderWidth: 1,
    borderRadius: RADII.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
    alignItems: 'center',
    gap: 6,
  },
  langPillText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
  },
  brandBlock: {
    alignItems: 'center',
    marginBottom: SPACING.xxl,
    marginTop: SPACING.xxxl,
    gap: 6,
  },
  brandName: {
    fontFamily: FONTS.displayBold,
    fontSize: 30,
    marginTop: 6,
  },
  brandTagline: {
    fontFamily: FONTS.regular,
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
  linkText: {
    fontFamily: FONTS.medium,
    fontSize: 13,
  },
  submitBtn: {
    borderRadius: RADII.pill,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  submitText: {
    color: '#FFFFFF',
    fontFamily: FONTS.semibold,
    fontSize: 16,
  },
  googleBtn: {
    borderRadius: RADII.pill,
    borderWidth: 1,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 2,
  },
  googleBtnText: {
    fontFamily: FONTS.semibold,
    fontSize: 15,
  },
  dividerRow: {
    alignItems: 'center',
    gap: 10,
    marginVertical: 2,
  },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  dividerText: {
    fontFamily: FONTS.regular,
    fontSize: 12.5,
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
