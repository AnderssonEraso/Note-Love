import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { useThemedStyles } from '@/hooks/use-theme';
import { BorderRadius, Shadows, ThemeColors } from '@/constants/theme';

export const AuthScreen: React.FC = () => {
  const { signIn, signUp } = useAuth();
  const styles = useThemedStyles(getStyles);

  const [isRegistering, setIsRegistering] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!email || !password) {
      const msg = 'Por favor ingresa tu correo y contraseña';
      if (Platform.OS === 'web') window.alert(msg);
      else Alert.alert('Campos requeridos', msg);
      return;
    }

    if (password.length < 6) {
      const msg = 'La contraseña debe tener al menos 6 caracteres';
      if (Platform.OS === 'web') window.alert(msg);
      else Alert.alert('Contraseña corta', msg);
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      if (isRegistering) {
        const { error } = await signUp(email, password, name);
        if (error) {
          setErrorMessage(error.message);
        } else {
          const successMsg = '¡Cuenta creada! Si el correo requiere confirmación, revisa tu bandeja de entrada.';
          if (Platform.OS === 'web') window.alert(successMsg);
          else Alert.alert('Registro exitoso', successMsg);
        }
      } else {
        const { error } = await signIn(email, password);
        if (error) {
          setErrorMessage(error.message);
        }
      }
    } catch (e: any) {
      setErrorMessage(e?.message || 'Ocurrió un error inesperado');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Branding */}
        <View style={styles.header}>
          <View style={styles.heartBadge}>
            <Text style={styles.heartIcon}>💌</Text>
          </View>
          <Text style={styles.brandTitle}>NoteLove</Text>
          <Text style={styles.brandSubtitle}>
            Tu espacio íntimo para compartir dibujos, notas y recuerdos con tu pareja
          </Text>
        </View>

        {/* Card Form */}
        <View style={styles.card}>
          <View style={styles.tabHeader}>
            <TouchableOpacity
              style={[styles.tabBtn, !isRegistering && styles.activeTabBtn]}
              onPress={() => {
                setIsRegistering(false);
                setErrorMessage(null);
              }}
            >
              <Text style={[styles.tabText, !isRegistering && styles.activeTabText]}>
                Iniciar Sesión
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tabBtn, isRegistering && styles.activeTabBtn]}
              onPress={() => {
                setIsRegistering(true);
                setErrorMessage(null);
              }}
            >
              <Text style={[styles.tabText, isRegistering && styles.activeTabText]}>
                Registrarse
              </Text>
            </TouchableOpacity>
          </View>

          {errorMessage && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>⚠️ {errorMessage}</Text>
            </View>
          )}

          {isRegistering && (
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Tu Nombre o Apodo</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej. Mi Amor, Alex..."
                placeholderTextColor={styles.inputPlaceholderColor.color}
                value={name}
                onChangeText={setName}
              />
            </View>
          )}

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Correo Electrónico</Text>
            <TextInput
              style={styles.input}
              placeholder="tu@correo.com"
              placeholderTextColor={styles.inputPlaceholderColor.color}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Contraseña</Text>
            <TextInput
              style={styles.input}
              placeholder="••••••••"
              placeholderTextColor={styles.inputPlaceholderColor.color}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </View>

          <TouchableOpacity
            style={[styles.submitBtn, loading && styles.disabledBtn]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitBtnText}>
                {isRegistering ? 'Crear mi cuenta 💕' : 'Entrar a NoteLove ✨'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const getStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center' as const,
    padding: 24,
  },
  header: {
    alignItems: 'center' as const,
    marginBottom: 32,
  },
  heartBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: isDark ? '#1E1420' : '#FFE8EE',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.primary,
    ...Shadows.glow(colors.primary),
  },
  heartIcon: {
    fontSize: 32,
  },
  brandTitle: {
    fontSize: 32,
    fontWeight: '800' as const,
    color: colors.text,
    letterSpacing: -0.5,
  },
  brandSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center' as const,
    marginTop: 8,
    maxWidth: 280,
    lineHeight: 20,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: BorderRadius.xxl,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    gap: 16,
    ...(isDark ? Shadows.medium : Shadows.subtle),
  },
  tabHeader: {
    flexDirection: 'row' as const,
    backgroundColor: colors.backgroundElement,
    borderRadius: BorderRadius.lg,
    padding: 4,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center' as const,
    borderRadius: BorderRadius.md,
  },
  activeTabBtn: {
    backgroundColor: colors.primary,
  },
  tabText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600' as const,
  },
  activeTabText: {
    color: '#FFFFFF',
    fontWeight: '700' as const,
  },
  errorBox: {
    backgroundColor: isDark ? 'rgba(239, 68, 68, 0.15)' : '#FEE2E2',
    padding: 12,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: colors.error,
  },
  errorText: {
    color: colors.error,
    fontSize: 13,
    lineHeight: 18,
  },
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600' as const,
  },
  input: {
    backgroundColor: colors.inputBackground,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: BorderRadius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: colors.text,
    fontSize: 15,
  },
  inputPlaceholderColor: {
    color: colors.inputPlaceholder,
  },
  submitBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: BorderRadius.lg,
    alignItems: 'center' as const,
    marginTop: 8,
    ...Shadows.glow(colors.primary),
  },
  disabledBtn: {
    opacity: 0.5,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700' as const,
  },
});
