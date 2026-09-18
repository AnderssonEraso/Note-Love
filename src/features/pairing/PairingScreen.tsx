import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
  Alert,
  ScrollView,
} from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { useThemedStyles } from '@/hooks/use-theme';
import { Colors, Spacing, BorderRadius, Typography, Shadows, ThemeColors } from '@/constants/theme';

export const PairingScreen: React.FC = () => {
  const { profile, redeemPairingCode, signOut, refreshData } = useAuth();
  const styles = useThemedStyles(getStyles);

  const [partnerCode, setPartnerCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!profile?.pairing_code) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(profile.pairing_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else {
      const msg = `Tu código es: ${profile.pairing_code}`;
      if (Platform.OS === 'web') window.alert(msg);
      else Alert.alert('Código de Pareja', msg);
    }
  };

  const handleRedeem = async () => {
    if (!partnerCode.trim()) {
      const msg = 'Ingresa el código de 6 caracteres de tu pareja';
      if (Platform.OS === 'web') window.alert(msg);
      else Alert.alert('Código requerido', msg);
      return;
    }

    setLoading(true);
    const result = await redeemPairingCode(partnerCode.trim());
    setLoading(false);

    if (result.success) {
      const msg = '¡Felicidades! Se han vinculado correctamente 💕';
      if (Platform.OS === 'web') window.alert(msg);
      else Alert.alert('¡Emparejados!', msg);
      await refreshData();
    } else {
      if (Platform.OS === 'web') window.alert(result.message);
      else Alert.alert('Error de vinculación', result.message);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <View style={styles.ringBadge}>
          <Text style={styles.ringIcon}>💍</Text>
        </View>
        <Text style={styles.title}>Vincula a tu Pareja</Text>
        <Text style={styles.subtitle}>
          NoteLove es un espacio exclusivo para dos. Comparte tu código o ingresa el de tu pareja.
        </Text>
      </View>

      {/* Your Code Card */}
      <View style={styles.card}>
        <Text style={styles.cardLabel}>TU CÓDIGO DE EMPAREJAMIENTO</Text>
        <View style={styles.codeRow}>
          <Text style={styles.codeText}>{profile?.pairing_code || '------'}</Text>
          <TouchableOpacity style={styles.copyBtn} onPress={handleCopy}>
            <Text style={styles.copyBtnText}>{copied ? '✓ Copiado' : '📋 Copiar'}</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.codeHint}>
          Envía este código a tu pareja para que lo ingrese en su app.
        </Text>
      </View>

      <View style={styles.dividerRow}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>O TAMBIÉN</Text>
        <View style={styles.dividerLine} />
      </View>

      {/* Enter Partner's Code Card */}
      <View style={styles.card}>
        <Text style={styles.cardLabel}>INGRESAR CÓDIGO DE TU PAREJA</Text>
        <TextInput
          style={styles.input}
          placeholder="Ej. AB3X9Z"
          placeholderTextColor={styles.inputPlaceholderColor.color}
          value={partnerCode}
          onChangeText={(val) => setPartnerCode(val.toUpperCase())}
          autoCapitalize="characters"
          maxLength={6}
        />

        <TouchableOpacity
          style={[styles.linkBtn, loading && styles.disabledBtn]}
          onPress={handleRedeem}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.linkBtnText}>Vincularnos Ahora 💕</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Sign Out Button */}
      <TouchableOpacity style={styles.logoutBtn} onPress={signOut}>
        <Text style={styles.logoutBtnText}>Cerrar Sesión</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const getStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: colors.background,
    padding: 24,
    justifyContent: 'center' as const,
    gap: 20,
  },
  header: {
    alignItems: 'center' as const,
    gap: 8,
  },
  ringBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: isDark ? '#201524' : '#FFE8EE',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderWidth: 1,
    borderColor: colors.primary,
    ...Shadows.glow(colors.primary),
  },
  ringIcon: {
    fontSize: 28,
  },
  title: {
    fontSize: 26,
    fontWeight: '800' as const,
    color: colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center' as const,
    lineHeight: 20,
    maxWidth: 320,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: BorderRadius.xl,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    gap: 12,
    ...(isDark ? Shadows.medium : Shadows.subtle),
  },
  cardLabel: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: colors.primary,
    letterSpacing: 1,
  },
  codeRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    backgroundColor: colors.backgroundElement,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  codeText: {
    fontSize: 26,
    fontWeight: '800' as const,
    color: colors.text,
    letterSpacing: 4,
  },
  copyBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: BorderRadius.sm,
    ...Shadows.glow(colors.primary),
  },
  copyBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700' as const,
  },
  codeHint: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  dividerRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.separator,
  },
  dividerText: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: colors.textMuted,
    letterSpacing: 1,
  },
  input: {
    backgroundColor: colors.inputBackground,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: BorderRadius.md,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: colors.text,
    fontSize: 20,
    fontWeight: '700' as const,
    letterSpacing: 3,
    textAlign: 'center' as const,
  },
  inputPlaceholderColor: {
    color: colors.inputPlaceholder,
  },
  linkBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: BorderRadius.md,
    alignItems: 'center' as const,
    ...Shadows.glow(colors.primary),
  },
  disabledBtn: {
    opacity: 0.5,
  },
  linkBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700' as const,
  },
  logoutBtn: {
    alignSelf: 'center' as const,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  logoutBtnText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600' as const,
  },
});
