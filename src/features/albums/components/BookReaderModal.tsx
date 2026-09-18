import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Platform,
  Alert,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { Image } from 'expo-image';
import Svg, { SvgXml } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { supabase } from '@/service/supabase';
import { Album, AlbumPage } from '@/types/database';
import { albumsService } from '@/service/albumsService';
import { useThemedStyles } from '@/hooks/use-theme';
import { BorderRadius, Shadows, ThemeColors } from '@/constants/theme';
import { AddPageModal } from './AddPageModal';

interface BookReaderModalProps {
  album: Album | null;
  visible: boolean;
  onClose: () => void;
  onAddPage?: () => void;
  onOpenAddPage?: (albumId: string) => void;
}

export const BookReaderModal: React.FC<BookReaderModalProps> = ({
  album,
  visible,
  onClose,
  onAddPage,
  onOpenAddPage,
}) => {
  const styles = useThemedStyles(getStyles);
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  const [pages, setPages] = useState<AlbumPage[]>([]);
  const [currentPageIndex, setCurrentPageIndex] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [addPageVisible, setAddPageVisible] = useState<boolean>(false);

  // Animación de rotación de pase de página
  const flipRotation = useSharedValue(0);
  const pageOpacity = useSharedValue(1);

  const loadPages = async (albumId: string) => {
    setLoading(true);
    const { data } = await albumsService.getAlbumPages(albumId);
    if (data) {
      setPages(data);
      if (currentPageIndex >= data.length && data.length > 0) {
        setCurrentPageIndex(data.length - 1);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    if (album?.id && visible) {
      loadPages(album.id);

      const channel = supabase
        .channel(`album_pages_sync_${album.id}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'album_pages',
            filter: `album_id=eq.${album.id}`,
          },
          () => {
            loadPages(album.id);
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [album?.id, visible]);

  const animateToPage = (newIndex: number) => {
    flipRotation.value = withTiming(-15, { duration: 150 }, () => {
      flipRotation.value = withSpring(0, { damping: 14, stiffness: 120 });
    });
    pageOpacity.value = withTiming(0.4, { duration: 120 }, () => {
      pageOpacity.value = withTiming(1, { duration: 150 });
    });
    setCurrentPageIndex(newIndex);
  };

  const handleNextPage = () => {
    if (currentPageIndex < pages.length - 1) {
      animateToPage(currentPageIndex + 1);
    }
  };

  const handlePrevPage = () => {
    if (currentPageIndex > 0) {
      animateToPage(currentPageIndex - 1);
    }
  };

  const handleDeleteCurrentPage = () => {
    const currentPage = pages[currentPageIndex];
    if (!currentPage) return;

    const confirmDelete = async () => {
      await albumsService.deleteAlbumPage(currentPage.id);
      if (album) loadPages(album.id);
    };

    if (Platform.OS === 'web') {
      if (window.confirm('¿Deseas eliminar esta foto del libro?')) confirmDelete();
    } else {
      Alert.alert('Eliminar Foto', '¿Deseas eliminar esta página del álbum?', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: confirmDelete },
      ]);
    }
  };

  const animatedPageStyle = useAnimatedStyle(() => {
    return {
      opacity: pageOpacity.value,
      transform: [
        { perspective: 1000 },
        { rotateY: `${flipRotation.value}deg` },
      ],
    };
  });

  if (!album) return null;

  const handleAddPagePress = () => {
    setAddPageVisible(true);
  };

  const currentPage = pages[currentPageIndex];
  const hasPages = pages.length > 0;
  const isCover = !hasPages;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Top Header Bar */}
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.7}>
            <Text style={styles.closeBtnText}>✕ Cerrar Libro</Text>
          </TouchableOpacity>

          <View style={styles.headerInfo}>
            <Text style={styles.albumHeaderTitle} numberOfLines={1}>
              {album.icon} {album.title}
            </Text>
            {hasPages && (
              <Text style={styles.pageIndicatorText}>
                Página {currentPageIndex + 1} de {pages.length}
              </Text>
            )}
          </View>

          <TouchableOpacity
            style={styles.addPageBtn}
            onPress={handleAddPagePress}
            activeOpacity={0.7}
          >
            <Text style={styles.addPageBtnText}>➕ Foto</Text>
          </TouchableOpacity>
        </View>

        {/* Center Open Book Area */}
        <View style={styles.bookWrapper}>
          {/* Hardcover Outer Frame */}
          <View style={[styles.bookHardcover, { borderColor: album.theme_color }]}>
            {/* Center Book Spine Line / Crease */}
            <View style={styles.centerSpineGutter} />

            {loading ? (
              <View style={styles.centerLoading}>
                <ActivityIndicator size="large" color={album.theme_color} />
                <Text style={styles.loadingText}>Abriendo libro de recuerdos...</Text>
              </View>
            ) : isCover ? (
              /* Portada / Libro Vacío */
              <View style={styles.emptyBookCover}>
                <Text style={styles.emptyBookEmoji}>{album.icon || '📖'}</Text>
                <Text style={styles.emptyBookTitle}>{album.title}</Text>
                <Text style={styles.emptyBookSubtitle}>
                  Este libro aún no tiene páginas. ¡Agrega tu primera foto y dedicatoria!
                </Text>
                <TouchableOpacity
                  style={[styles.firstPhotoBtn, { backgroundColor: album.theme_color }]}
                  onPress={handleAddPagePress}
                  activeOpacity={0.8}
                >
                  <Text style={styles.firstPhotoBtnText}>📸 Agregar Primera Foto</Text>
                </TouchableOpacity>
              </View>
            ) : (
              /* Página Actual Animada */
              <Animated.View style={[styles.pageContent, animatedPageStyle]}>
                {/* Washi Tape / Cinta Adhesiva decorativa superior */}
                <View style={styles.washiTape} />

                {/* Polaroid Frame */}
                <View style={styles.polaroidFrame}>
                  <View style={styles.photoBox}>
                    <Image
                      source={{ uri: currentPage.image_url }}
                      style={styles.photoImage}
                      contentFit="cover"
                    />

                    {/* Mini dibujo o garabato SVG o Sticker decorativo */}
                    {currentPage.mini_drawing_svg ? (
                      currentPage.mini_drawing_svg.trim().startsWith('<svg') ||
                      currentPage.mini_drawing_svg.trim().startsWith('<SVG') ? (
                        <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}>
                          <SvgXml
                            xml={currentPage.mini_drawing_svg}
                            width="100%"
                            height="100%"
                          />
                        </View>
                      ) : (
                        <View style={[styles.stickerBadge, { pointerEvents: 'none' }]}>
                          <Text style={styles.stickerEmoji}>
                            {currentPage.mini_drawing_svg}
                          </Text>
                        </View>
                      )
                    ) : null}
                  </View>

                  {/* Título & Pie de Foto / Notas */}
                  <View style={styles.captionContainer}>
                    {currentPage.title ? (
                      <Text style={styles.photoTitle}>{currentPage.title}</Text>
                    ) : null}

                    {currentPage.caption ? (
                      <Text style={styles.photoCaption}>{currentPage.caption}</Text>
                    ) : null}

                    {/* Meta: Ubicación & Fecha */}
                    <View style={styles.photoMetaRow}>
                      {currentPage.location && (
                        <Text style={styles.metaText}>📍 {currentPage.location}</Text>
                      )}
                      {currentPage.date_taken && (
                        <Text style={styles.metaText}>📅 {currentPage.date_taken}</Text>
                      )}
                    </View>
                  </View>
                </View>

                {/* Botón para eliminar esta página */}
                <TouchableOpacity
                  style={styles.deletePageBtn}
                  onPress={handleDeleteCurrentPage}
                  activeOpacity={0.7}
                >
                  <Text style={styles.deletePageBtnText}>🗑️ Eliminar foto</Text>
                </TouchableOpacity>
              </Animated.View>
            )}
          </View>
        </View>

        {/* Bottom Navigation & Controls */}
        {hasPages && (
          <View style={styles.bottomNav}>
            <TouchableOpacity
              style={[styles.navPageBtn, currentPageIndex === 0 && styles.navPageBtnDisabled]}
              onPress={handlePrevPage}
              disabled={currentPageIndex === 0}
              activeOpacity={0.7}
            >
              <Text style={styles.navPageBtnText}>⬅ Anterior</Text>
            </TouchableOpacity>

            {/* Dots / Page slider */}
            <View style={styles.dotsRow}>
              {pages.map((_, idx) => (
                <TouchableOpacity
                  key={`dot_${idx}`}
                  style={[
                    styles.pageDot,
                    idx === currentPageIndex && [
                      styles.pageDotActive,
                      { backgroundColor: album.theme_color },
                    ],
                  ]}
                  onPress={() => animateToPage(idx)}
                />
              ))}
            </View>

            <TouchableOpacity
              style={[
                styles.navPageBtn,
                currentPageIndex === pages.length - 1 && styles.navPageBtnDisabled,
              ]}
              onPress={handleNextPage}
              disabled={currentPageIndex === pages.length - 1}
              activeOpacity={0.7}
            >
              <Text style={styles.navPageBtnText}>Siguiente ➡</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Add Page Modal Embedded */}
        <AddPageModal
          visible={addPageVisible}
          album={album}
          pageNumber={pages.length + 1}
          onClose={() => setAddPageVisible(false)}
          onPageAdded={() => {
            setAddPageVisible(false);
            if (album) loadPages(album.id);
            if (onAddPage) onAddPage();
          }}
        />
      </View>
    </Modal>
  );
};

const getStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDark ? '#0B0A0F' : '#F2EFEB',
    },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingTop: Platform.OS === 'ios' ? 54 : 36,
      paddingBottom: 14,
      backgroundColor: colors.card,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    closeBtn: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: BorderRadius.sm,
      backgroundColor: colors.backgroundElement,
    },
    closeBtnText: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '600',
    },
    headerInfo: {
      alignItems: 'center',
      gap: 2,
    },
    albumHeaderTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '800',
      maxWidth: 180,
    },
    pageIndicatorText: {
      color: colors.textSecondary,
      fontSize: 11,
      fontWeight: '600',
    },
    addPageBtn: {
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: BorderRadius.sm,
      backgroundColor: colors.primary,
    },
    addPageBtnText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '700',
    },
    bookWrapper: {
      flex: 1,
      padding: 16,
      justifyContent: 'center',
      alignItems: 'center',
    },
    bookHardcover: {
      width: '100%',
      maxWidth: 400,
      flex: 1,
      maxHeight: 560,
      backgroundColor: isDark ? '#1C1924' : '#FFFDF9',
      borderRadius: 18,
      borderWidth: 3,
      position: 'relative',
      padding: 16,
      justifyContent: 'center',
      alignItems: 'center',
      ...Platform.select({
        ios: {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: isDark ? 0.6 : 0.2,
          shadowRadius: 16,
        },
        android: {
          elevation: 10,
        },
      }),
    },
    centerSpineGutter: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      left: '50%',
      width: 1,
      backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)',
      zIndex: 1,
    },
    centerLoading: {
      alignItems: 'center',
      gap: 10,
    },
    loadingText: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '600',
    },
    emptyBookCover: {
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
      gap: 12,
    },
    emptyBookEmoji: {
      fontSize: 54,
    },
    emptyBookTitle: {
      fontSize: 20,
      fontWeight: '800',
      color: colors.text,
      textAlign: 'center',
    },
    emptyBookSubtitle: {
      fontSize: 13,
      color: colors.textSecondary,
      textAlign: 'center',
      lineHeight: 18,
      maxWidth: 260,
    },
    firstPhotoBtn: {
      paddingHorizontal: 20,
      paddingVertical: 12,
      borderRadius: BorderRadius.md,
      marginTop: 8,
      ...Shadows.glow(colors.primary),
    },
    firstPhotoBtnText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '700',
    },
    pageContent: {
      width: '100%',
      height: '100%',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    washiTape: {
      width: 68,
      height: 18,
      backgroundColor: isDark ? 'rgba(255, 235, 170, 0.25)' : 'rgba(255, 225, 130, 0.75)',
      borderRadius: 2,
      transform: [{ rotate: '-3deg' }],
      zIndex: 3,
      marginBottom: -10,
    },
    polaroidFrame: {
      width: '100%',
      backgroundColor: isDark ? '#262232' : '#FFFFFF',
      borderRadius: 12,
      padding: 12,
      paddingBottom: 16,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 12,
      ...Shadows.medium,
    },
    photoBox: {
      width: '100%',
      aspectRatio: 1,
      borderRadius: 8,
      overflow: 'hidden',
      backgroundColor: isDark ? '#14121A' : '#F2F2F6',
      position: 'relative',
    },
    photoImage: {
      width: '100%',
      height: '100%',
    },
    captionContainer: {
      gap: 4,
      paddingHorizontal: 4,
    },
    photoTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: colors.text,
    },
    photoCaption: {
      fontSize: 13,
      color: colors.textSecondary,
      lineHeight: 18,
    },
    photoMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      marginTop: 4,
    },
    metaText: {
      fontSize: 11,
      color: colors.textMuted,
      fontWeight: '600',
    },
    deletePageBtn: {
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: 8,
      backgroundColor: colors.backgroundElement,
    },
    deletePageBtnText: {
      color: '#EF4444',
      fontSize: 11,
      fontWeight: '600',
    },
    bottomNav: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingVertical: 14,
      backgroundColor: colors.card,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    navPageBtn: {
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: BorderRadius.md,
      backgroundColor: colors.backgroundElement,
    },
    navPageBtnDisabled: {
      opacity: 0.3,
    },
    navPageBtnText: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '700',
    },
    dotsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      maxWidth: 140,
      overflow: 'hidden',
    },
    pageDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.border,
    },
    pageDotActive: {
      width: 14,
      borderRadius: 7,
    },
    stickerBadge: {
      position: 'absolute',
      top: 10,
      right: 10,
      backgroundColor: 'rgba(0,0,0,0.65)',
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 14,
    },
    stickerEmoji: {
      fontSize: 20,
    },
  });
