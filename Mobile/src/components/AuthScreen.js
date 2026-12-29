import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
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
import { loginUser, registerUser } from '../api/auth';
import { getPasswordChecks } from '../utils/format';

export default function AuthScreen({
  colors,
  onToggleTheme,
  onAuthenticated,
  initialMessage = '',
}) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(initialMessage);

  const checks = getPasswordChecks(password);
  const passwordValid =
    checks.minLength && checks.hasLetter && checks.hasNumber && checks.hasSymbol;

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
    setPassword('');
    setConfirmPassword('');
  }

  async function handleSubmit() {
    setError('');
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      setError('Please enter your email address.');
      return;
    }

    if (mode === 'register') {
      const trimmedName = name.trim();
      if (trimmedName.length < 2) {
        setError('Please enter your full name (at least 2 characters).');
        return;
      }
      if (!passwordValid) {
        setError(
          'Password must be at least 6 characters and include a letter, a number, and a symbol (e.g. @, #, !).'
        );
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    } else if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const data =
        mode === 'register'
          ? await registerUser({ name: name.trim(), email: trimmedEmail, password })
          : await loginUser({ email: trimmedEmail, password });
      onAuthenticated(data.user);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Could not connect to server. Please check your internet connection.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.topRow}>
            <Pressable
              onPress={onToggleTheme}
              style={[
                styles.themeBtn,
                { backgroundColor: colors.surface, borderColor: colors.borderStrong },
              ]}
            >
              <Ionicons
                name={colors.mode === 'light' ? 'moon-outline' : 'sunny-outline'}
                size={16}
                color={colors.text}
              />
              <Text style={[styles.themeBtnText, { color: colors.text }]}>
                {colors.mode === 'light' ? 'Dark' : 'Light'}
              </Text>
            </Pressable>
          </View>

          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.brandRow}>
              <View style={[styles.badge, { backgroundColor: colors.accent }]}>
                <Ionicons name="wallet-outline" size={24} color="#ffffff" />
              </View>
              <View style={styles.flex}>
                <Text style={[styles.title, { color: colors.text }]}>
                  Income &amp; Expense
                </Text>
                <Text style={[styles.subtitle, { color: colors.textMuted }]}>
                  Sign in to access your private tracker
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.tabBar,
                { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
              ]}
            >
              <Pressable
                onPress={() => switchMode('login')}
                style={[
                  styles.tab,
                  mode === 'login' && { backgroundColor: colors.accent },
                ]}
              >
                <Text
                  style={[
                    styles.tabText,
                    { color: mode === 'login' ? '#ffffff' : colors.textMuted },
                  ]}
                >
                  Login
                </Text>
              </Pressable>
              <Pressable
                onPress={() => switchMode('register')}
                style={[
                  styles.tab,
                  mode === 'register' && { backgroundColor: colors.accent },
                ]}
              >
                <Text
                  style={[
                    styles.tabText,
                    { color: mode === 'register' ? '#ffffff' : colors.textMuted },
                  ]}
                >
                  Create Account
                </Text>
              </Pressable>
            </View>

            {Boolean(error) && (
              <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft }]}>
                <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
              </View>
            )}

            {mode === 'register' && (
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textMuted }]}>Full Name</Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.borderStrong,
                      color: colors.text,
                    },
                  ]}
                  placeholder="e.g. Shreyas Anil"
                  placeholderTextColor={colors.textMuted}
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                />
              </View>
            )}

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textMuted }]}>Email ID</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: colors.borderStrong,
                    color: colors.text,
                  },
                ]}
                placeholder="you@example.com"
                placeholderTextColor={colors.textMuted}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textMuted }]}>Password</Text>
              <View style={styles.passwordWrap}>
                <TextInput
                  style={[
                    styles.input,
                    styles.passwordInput,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.borderStrong,
                      color: colors.text,
                    },
                  ]}
                  placeholder={
                    mode === 'register'
                      ? 'Letter + number + symbol (e.g. Pass@12)'
                      : 'Enter your password'
                  }
                  placeholderTextColor={colors.textMuted}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
                <Pressable
                  onPress={() => setShowPassword((prev) => !prev)}
                  style={styles.eyeBtn}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={19}
                    color={colors.textMuted}
                  />
                </Pressable>
              </View>

              {mode === 'register' && (
                <View style={styles.rulesGrid}>
                  <RuleItem label="6+ characters" met={checks.minLength} colors={colors} />
                  <RuleItem label="Letter (A–Z)" met={checks.hasLetter} colors={colors} />
                  <RuleItem label="Number (0–9)" met={checks.hasNumber} colors={colors} />
                  <RuleItem label="Symbol (@, #, !, *)" met={checks.hasSymbol} colors={colors} />
                </View>
              )}
            </View>

            {mode === 'register' && (
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textMuted }]}>
                  Confirm Password
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.borderStrong,
                      color: colors.text,
                    },
                  ]}
                  placeholder="Re-enter password"
                  placeholderTextColor={colors.textMuted}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
              </View>
            )}

            <Pressable
              onPress={handleSubmit}
              disabled={submitting}
              style={[
                styles.submitBtn,
                { backgroundColor: colors.accent, opacity: submitting ? 0.65 : 1 },
              ]}
            >
              {submitting ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.submitText}>
                  {mode === 'register' ? 'Create Account' : 'Login'}
                </Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function RuleItem({ label, met, colors }) {
  return (
    <View style={styles.ruleItem}>
      <Ionicons
        name={met ? 'checkmark-circle' : 'ellipse-outline'}
        size={14}
        color={met ? colors.income : colors.textMuted}
      />
      <Text
        style={[
          styles.ruleText,
          { color: met ? colors.income : colors.textMuted },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: { flexGrow: 1, justifyContent: 'center', padding: 18 },
  topRow: { alignItems: 'flex-end', marginBottom: 14 },
  themeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  themeBtnText: { fontSize: 13, fontWeight: '600' },
  card: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 20,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 18 },
  badge: {
    width: 46,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 20, fontWeight: '800' },
  subtitle: { fontSize: 13, marginTop: 2 },
  tabBar: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
    gap: 4,
  },
  tab: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  tabText: { fontSize: 14, fontWeight: '700' },
  errorBox: { borderRadius: 10, padding: 10, marginBottom: 12 },
  errorText: { fontSize: 13, fontWeight: '600' },
  field: { marginBottom: 13 },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 5 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  passwordWrap: { position: 'relative', justifyContent: 'center' },
  passwordInput: { paddingRight: 42 },
  eyeBtn: { position: 'absolute', right: 12, padding: 4 },
  rulesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  ruleItem: { flexDirection: 'row', alignItems: 'center', gap: 4, width: '47%' },
  ruleText: { fontSize: 12, fontWeight: '600' },
  submitBtn: {
    borderRadius: 11,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 6,
  },
  submitText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
});
