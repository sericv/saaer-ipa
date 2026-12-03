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
import { router } from 'expo-router';
import { ArrowLeft, ArrowRight, CheckCircle2, Mail } from 'lucide-react-native';
import { useTheme } from '../../src/theme/ThemeContext';
import { useLanguage } from '../../src/i18n/LanguageContext';
import { getLocalizedAuthError, sendPasswordReset } from '../../src/services/authService';
import { FONTS, RADII, SPACING, cardShadow } from '../../src/theme/tokens';

export default function ForgotPasswordScreen() {
  const { colors } = useTheme();
  const { language, isRTL, writingDirection, textAlign, t } = useLanguage();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    setError('');
    if (!email.trim()) {
      setError(t('auth.validationEmailRequired'));
      return;
    }

    setLoading(true);
    try {
      await sendPasswordReset(email);
      setSent(true);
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
            {sent ? (
              <View style={styles.sentBox}>
                <View style={[styles.iconCircle, { backgroundColor: colors.sageSoft }]}>
                  <CheckCircle2 size={28} color={colors.sage} />
                </View>
                <Text style={[styles.cardTitle, { color: colors.textPrimary, textAlign: 'center' }]}>
                  {t('auth.resetSentTitle')}
                </Text>
                <Text
                  style={[
                    styles.cardSubtitle,
                    { color: colors.textSecondary, textAlign: 'center', marginTop: 4 },
                  ]}
                >
                  {t('auth.resetSentDesc')}
                </Text>
                <Pressable
                  onPress={() => router.replace('/(auth)/login')}
                  style={[styles.submitBtn, { backgroundColor: colors.accent, width: '100%' }]}
                >
                  <Text style={styles.submitText}>{t('auth.signInLink')}</Text>
                </Pressable>
              </View>
            ) : (
              <>
                <Text
                  style={[
                    styles.cardTitle,
                    { color: colors.textPrimary, textAlign, writingDirection },
                  ]}
                >
                  {t('auth.forgotTitle')}
                </Text>
                <Text
                  style={[
                    styles.cardSubtitle,
                    { color: colors.textSecondary, textAlign, writingDirection },
                  ]}
                >
                  {t('auth.forgotSubtitle')}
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
                      style={[styles.input, { color: colors.textPrimary, textAlign }]}
                    />
                  </View>
                </View>

                <Pressable
                  disabled={loading}
                  onPress={handleSubmit}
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
                    <Text style={styles.submitText}>{t('auth.sendResetButton')}</Text>
                  )}
                </Pressable>
              </>
            )}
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
    lineHeight: 20,
    marginTop: -4,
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
  sentBox: {
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: SPACING.md,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
