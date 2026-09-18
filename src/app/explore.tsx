import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/context/AuthContext';
import { useAppTheme } from '@/context/ThemeContext';
import { useThemedStyles } from '@/hooks/use-theme';
import { ThemeColors, Spacing, BorderRadius, Typography, Shadows } from '@/constants/theme';
import { notesService } from '@/service/notesService';
import { CoupleMilestone } from '@/types/database';

const MILESTONE_EMOJIS = ['💖', '💋', '💍', '🏠', '🏖️', '✈️', '🎂', '💌', '🌟'];

export default function CoupleProfileScreen() {
  const insets = useSafeAreaInsets();
  const { profile, partnerProfile, couple, signOut, refreshData } = useAuth();
  const { themeMode, setThemeMode, isDark, colors } = useAppTheme();
  const styles = useThemedStyles(getStyles);

  const [milestones, setMilestones] = useState<CoupleMilestone[]>([]);
  const [loadingMilestones, setLoadingMilestones] = useState(false);
  const [isAddMilestoneOpen, setIsAddMilestoneOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [newEmoji, setNewEmoji] = useState('💖');
  const [submittingMilestone, setSubmittingMilestone] = useState(false);

  const loadMilestones = async () => {
    if (!couple?.id) return;
    setLoadingMilestones(true);
    const { data } = await notesService.getMilestones(couple.id);
    if (data) setMilestones(data);
    setLoadingMilestones(false);
  };

  useEffect(() => {
    if (couple?.id) {
      loadMilestones();
    }
  }, [couple?.id]);

  const handleCreateMilestone = async () => {
    if (!newTitle.trim() || !couple?.id) {
      const msg = 'Por favor escribe el título del hito o recuerdo.';
      if (Platform.OS === 'web') window.alert(msg);
      else Alert.alert('Campos requeridos', msg);
      return;
    }

    setSubmittingMilestone(true);
    const { data, error } = await notesService.createMilestone({
      coupleId: couple.id,
      title: newTitle.trim(),
      eventDate: newDate,
      icon: newEmoji,
    });

    if (error) {
      if (Platform.OS === 'web') window.alert('Error al guardar: ' + error.message);
      else Alert.alert('Error', error.message);
    } else if (data) {
      setNewTitle('');
      setIsAddMilestoneOpen(false);
      loadMilestones();
    }
    setSubmittingMilestone(false);
  };

  const handleCopyCode = () => {
    if (!profile?.pairing_code) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(profile.pairing_code);
      if (Platform.OS === 'web') window.alert('Código copiado al portapapeles: ' + profile.pairing_code);
      else Alert.alert('¡Copiado!', 'Código copiado al portapapeles');
    } else {
      Alert.alert('Código de Pareja', profile.pairing_code);
    }
  };

  const coupleCreatedDate = couple?.created_at
    ? new Date(couple.created_at).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
    : 'Reciente';

  const streakCount = couple?.streak_count || 0;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + Spacing.three, paddingBottom: insets.bottom + 40 },
      ]}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.heartHero}>
          <Text style={styles.heartHeroEmoji}>💖</Text>
        </View>
        <Text style={styles.title}>Nuestra Historia</Text>
        <Text style={styles.subtitle}>Detalles de tu espacio privado en NoteLove</Text>
      </View>

      {/* Racha de Pareja & Vínculo */}
      <View style={styles.card}>
        <Text style={styles.cardLabel}>VÍNCULO DE AMOR</Text>

        <View style={styles.avatarRow}>
          <View style={styles.userBox}>
            <View style={[styles.avatarCircle, styles.myAvatar]}>
              <Text style={styles.avatarEmoji}>💌</Text>
            </View>
            <Text style={styles.userName}>{profile?.display_name || 'Tú'}</Text>
            <Text style={styles.userEmail}>{profile?.email}</Text>
          </View>

          <View style={styles.linkHeart}>
            <Text style={styles.linkHeartText}>💞</Text>
          </View>

          <View style={styles.userBox}>
            <View style={[styles.avatarCircle, styles.partnerAvatar]}>
              <Text style={styles.avatarEmoji}>💖</Text>
            </View>
            <Text style={styles.userName}>{partnerProfile?.display_name || 'Tu Pareja'}</Text>
            <Text style={styles.userEmail}>{partnerProfile?.email || 'Sin vincular'}</Text>
          </View>
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <Text style={styles.statBoxEmoji}>🔥</Text>
            <Text style={styles.statBoxValue}>{streakCount}</Text>
            <Text style={styles.statBoxLabel}>Días de Racha</Text>
          </View>

          <View style={styles.statBox}>
            <Text style={styles.statBoxEmoji}>📅</Text>
            <Text style={styles.statBoxValueSmall}>{coupleCreatedDate}</Text>
            <Text style={styles.statBoxLabel}>Juntos Desde</Text>
          </View>
        </View>
      </View>

      {/* Hitos y Recuerdos de Pareja (Milestones) */}
      <View style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardLabel}>HITOS & RECUERDOS</Text>
          <TouchableOpacity
            style={styles.addMilestoneHeaderBtn}
            onPress={() => setIsAddMilestoneOpen(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.addMilestoneHeaderBtnText}>➕ Nuevo Hito</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.themeDescription}>
          Fechas y momentos inolvidables de su historia juntos.
        </Text>

        {loadingMilestones && milestones.length === 0 ? (
          <ActivityIndicator color={colors.primary} size="small" style={{ marginVertical: 12 }} />
        ) : milestones.length === 0 ? (
          <View style={styles.emptyMilestonesBox}>
            <Text style={styles.emptyMilestonesEmoji}>✨</Text>
            <Text style={styles.emptyMilestonesText}>
              Aún no han añadido hitos. ¡Registren su primer beso, primer viaje o fecha especial!
            </Text>
          </View>
        ) : (
          <View style={styles.milestonesList}>
            {milestones.map((m) => (
              <View key={m.id} style={styles.milestoneItem}>
                <View style={styles.milestoneIconBubble}>
                  <Text style={styles.milestoneIcon}>{m.icon}</Text>
                </View>
                <View style={styles.milestoneInfo}>
                  <Text style={styles.milestoneTitle}>{m.title}</Text>
                  <Text style={styles.milestoneDate}>{m.event_date}</Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Theme Switcher Section */}
      <View style={styles.card}>
        <Text style={styles.cardLabel}>APARIENCIA & TEMA</Text>
        <Text style={styles.themeDescription}>
          Personaliza la experiencia visual de tu app.
        </Text>

        <View style={styles.themeSelector}>
          <TouchableOpacity
            style={[
              styles.themeOption,
              themeMode === 'light' && styles.themeOptionActive,
            ]}
            onPress={() => setThemeMode('light')}
          >
            <Text style={styles.themeOptionIcon}>☀️</Text>
            <Text
              style={[
                styles.themeOptionText,
                themeMode === 'light' && styles.themeOptionTextActive,
              ]}
            >
              Claro
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.themeOption,
              themeMode === 'dark' && styles.themeOptionActive,
            ]}
            onPress={() => setThemeMode('dark')}
          >
            <Text style={styles.themeOptionIcon}>🌙</Text>
            <Text
              style={[
                styles.themeOptionText,
                themeMode === 'dark' && styles.themeOptionTextActive,
              ]}
            >
              Oscuro
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.themeOption,
              themeMode === 'system' && styles.themeOptionActive,
            ]}
            onPress={() => setThemeMode('system')}
          >
            <Text style={styles.themeOptionIcon}>⚙️</Text>
            <Text
              style={[
                styles.themeOptionText,
                themeMode === 'system' && styles.themeOptionTextActive,
              ]}
            >
              Sistema
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* My Pairing Code Card */}
      <View style={styles.card}>
        <Text style={styles.cardLabel}>TU CÓDIGO DE PAREJA</Text>
        <View style={styles.codeContainer}>
          <Text style={styles.codeValue}>{profile?.pairing_code || '------'}</Text>
          <TouchableOpacity style={styles.copyBtn} onPress={handleCopyCode}>
            <Text style={styles.copyBtnText}>Copiar</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* App Actions */}
      <View style={styles.card}>
        <Text style={styles.cardLabel}>ACCIONES</Text>

        <TouchableOpacity style={styles.actionBtn} onPress={refreshData}>
          <Text style={styles.actionBtnIcon}>🔄</Text>
          <Text style={styles.actionBtnText}>Sincronizar Datos</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.actionBtn, styles.logoutAction]} onPress={signOut}>
          <Text style={styles.actionBtnIcon}>🚪</Text>
          <Text style={[styles.actionBtnText, styles.logoutText]}>Cerrar Sesión</Text>
        </TouchableOpacity>
      </View>

      {/* Modal para Crear Hito */}
      <Modal
        visible={isAddMilestoneOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsAddMilestoneOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>✨ Nuevo Hito de Pareja</Text>
              <TouchableOpacity onPress={() => setIsAddMilestoneOpen(false)}>
                <Text style={styles.modalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <Text style={styles.inputLabel}>Título del recuerdo:</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Ej. Primer beso, Nos mudamos..."
                placeholderTextColor={colors.inputPlaceholder}
                value={newTitle}
                onChangeText={setNewTitle}
              />

              <Text style={styles.inputLabel}>Fecha (AAAA-MM-DD):</Text>
              <TextInput
                style={styles.textInput}
                placeholder="2026-09-18"
                placeholderTextColor={colors.inputPlaceholder}
                value={newDate}
                onChangeText={setNewDate}
              />

              <Text style={styles.inputLabel}>Elige un icono:</Text>
              <View style={styles.emojisRow}>
                {MILESTONE_EMOJIS.map((emoji) => (
                  <TouchableOpacity
                    key={emoji}
                    style={[styles.emojiSelectBtn, newEmoji === emoji && styles.emojiSelectBtnActive]}
                    onPress={() => setNewEmoji(emoji)}
                  >
                    <Text style={styles.emojiSelectText}>{emoji}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setIsAddMilestoneOpen(false)}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalSaveBtn, submittingMilestone && { opacity: 0.6 }]}
                onPress={handleCreateMilestone}
                disabled={submittingMilestone}
              >
                {submittingMilestone ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.modalSaveText}>Guardar Hito</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const getStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      paddingHorizontal: 20,
      gap: 16,
    },
    header: {
      alignItems: 'center',
      marginBottom: 8,
      gap: 4,
    },
    heartHero: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: isDark ? '#261320' : '#FFE8EE',
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: colors.primary,
      marginBottom: 8,
      ...Shadows.glow(colors.primary),
    },
    heartHeroEmoji: {
      fontSize: 32,
    },
    title: {
      fontSize: 24,
      fontWeight: '800',
      color: colors.text,
    },
    subtitle: {
      fontSize: 13,
      color: colors.textSecondary,
    },
    card: {
      backgroundColor: colors.card,
      borderRadius: BorderRadius.xl,
      padding: 18,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      gap: 14,
      ...Shadows.medium,
    },
    cardHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    addMilestoneHeaderBtn: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 8,
      backgroundColor: colors.primary,
    },
    addMilestoneHeaderBtnText: {
      color: '#FFFFFF',
      fontSize: 11,
      fontWeight: '700',
    },
    cardLabel: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.primary,
      letterSpacing: 1,
    },
    themeDescription: {
      fontSize: 13,
      color: colors.textSecondary,
      marginTop: -6,
    },
    avatarRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 8,
    },
    userBox: {
      alignItems: 'center',
      flex: 1,
      gap: 4,
    },
    avatarCircle: {
      width: 54,
      height: 54,
      borderRadius: 27,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 4,
    },
    myAvatar: {
      backgroundColor: isDark ? '#381E2E' : '#FFE4EC',
      borderWidth: 2,
      borderColor: colors.primary,
    },
    partnerAvatar: {
      backgroundColor: isDark ? '#1E2338' : '#EDE9FE',
      borderWidth: 2,
      borderColor: colors.secondary,
    },
    avatarEmoji: {
      fontSize: 24,
    },
    userName: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.text,
      textAlign: 'center',
    },
    userEmail: {
      fontSize: 11,
      color: colors.textSecondary,
      textAlign: 'center',
    },
    linkHeart: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.backgroundElement,
      alignItems: 'center',
      justifyContent: 'center',
    },
    linkHeartText: {
      fontSize: 20,
    },
    statsGrid: {
      flexDirection: 'row',
      gap: 10,
      marginTop: 4,
    },
    statBox: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: BorderRadius.md,
      padding: 12,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
      gap: 2,
    },
    statBoxEmoji: {
      fontSize: 20,
      marginBottom: 2,
    },
    statBoxValue: {
      fontSize: 22,
      fontWeight: '800',
      color: colors.primary,
    },
    statBoxValueSmall: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.text,
      textAlign: 'center',
    },
    statBoxLabel: {
      fontSize: 10,
      color: colors.textSecondary,
      fontWeight: '600',
      textTransform: 'uppercase',
    },
    emptyMilestonesBox: {
      backgroundColor: colors.surface,
      borderRadius: BorderRadius.md,
      padding: 16,
      alignItems: 'center',
      gap: 6,
    },
    emptyMilestonesEmoji: {
      fontSize: 24,
    },
    emptyMilestonesText: {
      fontSize: 12,
      color: colors.textSecondary,
      textAlign: 'center',
      lineHeight: 16,
    },
    milestonesList: {
      gap: 8,
    },
    milestoneItem: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      padding: 10,
      borderRadius: BorderRadius.md,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 12,
    },
    milestoneIconBubble: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: colors.backgroundElement,
      alignItems: 'center',
      justifyContent: 'center',
    },
    milestoneIcon: {
      fontSize: 18,
    },
    milestoneInfo: {
      flex: 1,
      gap: 2,
    },
    milestoneTitle: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.text,
    },
    milestoneDate: {
      fontSize: 11,
      color: colors.textSecondary,
    },
    themeSelector: {
      flexDirection: 'row',
      backgroundColor: colors.backgroundElement,
      padding: 4,
      borderRadius: BorderRadius.lg,
      gap: 6,
    },
    themeOption: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 10,
      borderRadius: BorderRadius.md,
      gap: 6,
    },
    themeOptionActive: {
      backgroundColor: colors.card,
      ...Shadows.subtle,
    },
    themeOptionIcon: {
      fontSize: 16,
    },
    themeOptionText: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    themeOptionTextActive: {
      color: colors.text,
      fontWeight: '700',
    },
    codeContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colors.backgroundElement,
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderRadius: BorderRadius.md,
      borderWidth: 1,
      borderColor: colors.border,
    },
    codeValue: {
      fontSize: 22,
      fontWeight: '800',
      color: colors.primary,
      letterSpacing: 4,
    },
    copyBtn: {
      backgroundColor: colors.primary,
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: BorderRadius.sm,
    },
    copyBtnText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '700',
    },
    actionBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.backgroundElement,
      paddingHorizontal: 16,
      paddingVertical: 14,
      borderRadius: BorderRadius.md,
      gap: 12,
    },
    actionBtnIcon: {
      fontSize: 18,
    },
    actionBtnText: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.text,
    },
    logoutAction: {
      backgroundColor: isDark ? '#261215' : '#FFF0F2',
      borderWidth: 1,
      borderColor: isDark ? '#4A1D24' : '#FFE0E5',
    },
    logoutText: {
      color: '#EF4444',
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.6)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20,
    },
    modalCard: {
      width: '100%',
      maxWidth: 380,
      backgroundColor: colors.card,
      borderRadius: BorderRadius.xl,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      padding: 20,
      gap: 16,
      ...Shadows.medium,
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    modalTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: colors.text,
    },
    modalCloseText: {
      color: colors.textSecondary,
      fontSize: 16,
      fontWeight: '700',
    },
    modalBody: {
      gap: 10,
    },
    inputLabel: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.textSecondary,
    },
    textInput: {
      backgroundColor: colors.inputBackground,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      borderRadius: BorderRadius.md,
      paddingHorizontal: 12,
      paddingVertical: 10,
      color: colors.text,
      fontSize: 14,
    },
    emojisRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    emojiSelectBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.backgroundElement,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emojiSelectBtnActive: {
      backgroundColor: isDark ? '#3D1C2F' : '#FFD9E4',
      borderWidth: 1.5,
      borderColor: colors.primary,
      transform: [{ scale: 1.15 }],
    },
    emojiSelectText: {
      fontSize: 16,
    },
    modalFooter: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: 10,
    },
    modalCancelBtn: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: BorderRadius.sm,
      backgroundColor: colors.backgroundElement,
    },
    modalCancelText: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '600',
    },
    modalSaveBtn: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: BorderRadius.sm,
      backgroundColor: colors.primary,
    },
    modalSaveText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '700',
    },
  });
