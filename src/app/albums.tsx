import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Dimensions,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemedStyles } from '@/hooks/use-theme';
import { BorderRadius, Shadows, ThemeColors } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { albumsService } from '@/service/albumsService';
import { Album, AlbumCategory } from '@/types/database';
import { BookCoverCard } from '@/features/albums/components/BookCoverCard';
import { BookReaderModal } from '@/features/albums/components/BookReaderModal';
import { CreateAlbumModal } from '@/features/albums/components/CreateAlbumModal';
import { AddPageModal } from '@/features/albums/components/AddPageModal';

const CATEGORIES: { key: AlbumCategory | 'all'; label: string; icon: string }[] = [
  { key: 'all', label: 'Todos', icon: '📚' },
  { key: 'trips', label: 'Viajes', icon: '✈️' },
  { key: 'dates', label: 'Citas', icon: '🥂' },
  { key: 'anniversary', label: 'Aniversario', icon: '💍' },
  { key: 'special', label: 'Especiales', icon: '✨' },
  { key: 'fun', label: 'Divertidos', icon: '🤪' },
  { key: 'custom', label: 'Otros', icon: '🎨' },
];

export default function AlbumsScreen() {
  const styles = useThemedStyles(getStyles);
  const insets = useSafeAreaInsets();
  const { user, couple } = useAuth();

  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<AlbumCategory | 'all'>('all');

  // Modals state
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [readerModalVisible, setReaderModalVisible] = useState(false);
  const [addPageModalVisible, setAddPageModalVisible] = useState(false);
  const [activeAlbum, setActiveAlbum] = useState<Album | null>(null);

  const fetchAlbums = useCallback(async () => {
    if (!couple?.id) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await albumsService.getAlbums(couple.id);
      if (data) {
        setAlbums(data);
      }
    } catch (err) {
      console.error('Error fetching albums:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [couple?.id]);

  useEffect(() => {
    fetchAlbums();

    if (couple?.id) {
      const unsubscribe = albumsService.subscribeToCoupleAlbums(couple.id, () => {
        fetchAlbums();
      });
      return () => {
        unsubscribe();
      };
    }
  }, [couple?.id, fetchAlbums]);

  const handleCreateAlbum = async (albumData: {
    title: string;
    description: string;
    category: AlbumCategory;
    themeColor: string;
    icon: string;
  }) => {
    if (!couple?.id || !user?.id) {
      const msg = 'No tienes una pareja vinculada activa. Ve a la pestaña "Nosotros" para vincularte.';
      if (Platform.OS === 'web') window.alert(msg);
      else Alert.alert('Sin pareja vinculada', msg);
      return;
    }
    const { data, error } = await albumsService.createAlbum({
      coupleId: couple.id,
      title: albumData.title,
      description: albumData.description,
      category: albumData.category,
      themeColor: albumData.themeColor,
      icon: albumData.icon,
      createdBy: user.id,
    });

    if (error) {
      console.error('Error creating album in Supabase:', error);
      const detailMsg = error.message || error.details || (typeof error === 'string' ? error : JSON.stringify(error));
      throw new Error(detailMsg);
    }

    fetchAlbums();
  };

  const handleOpenAlbum = (album: Album) => {
    setActiveAlbum(album);
    setReaderModalVisible(true);
  };

  const handleRequestAddPage = () => {
    setAddPageModalVisible(true);
  };

  const handleDeleteAlbum = async (album: Album) => {
    const confirmMessage = `¿Estás seguro de eliminar el álbum "${album.title}" y todos sus recuerdos?`;

    const executeDelete = async () => {
      try {
        await albumsService.deleteAlbum(album.id);
        fetchAlbums();
      } catch (err) {
        console.error('Error deleting album:', err);
        Alert.alert('Error', 'No se pudo eliminar el álbum.');
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm(confirmMessage)) {
        await executeDelete();
      }
    } else {
      Alert.alert('Eliminar Álbum', confirmMessage, [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: executeDelete },
      ]);
    }
  };

  const filteredAlbums = albums.filter((alb) => {
    if (selectedCategory === 'all') return true;
    return alb.category === selectedCategory;
  });

  const totalMemoriesCount = albums.reduce((acc, alb) => acc + (alb.pages_count || 0), 0);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.headerTitles}>
          <View style={styles.titleRow}>
            <Text style={styles.headerEmoji}>📖</Text>
            <Text style={styles.headerTitle}>Álbum de Recuerdos</Text>
          </View>
          <Text style={styles.headerSubtitle}>
            {couple
              ? `${albums.length} libros • ${totalMemoriesCount} momentos compartidos`
              : 'Conecta con tu pareja para crear libros de recuerdos'}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.createBtn}
          onPress={() => {
            if (!couple?.id) {
              Alert.alert('Vincular Pareja', 'Primero debes vincularte con tu pareja en la pestaña "Nosotros".');
              return;
            }
            setCreateModalVisible(true);
          }}
          activeOpacity={0.8}
        >
          <Text style={styles.createBtnIcon}>✨</Text>
          <Text style={styles.createBtnText}>Nuevo Libro</Text>
        </TouchableOpacity>
      </View>

      {/* Category Pills */}
      <View style={styles.categoriesWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoriesContent}
        >
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.key;
            return (
              <TouchableOpacity
                key={cat.key}
                style={[
                  styles.categoryPill,
                  isSelected && styles.categoryPillSelected,
                ]}
                onPress={() => setSelectedCategory(cat.key)}
                activeOpacity={0.7}
              >
                <Text style={styles.categoryIcon}>{cat.icon}</Text>
                <Text
                  style={[
                    styles.categoryText,
                    isSelected && styles.categoryTextSelected,
                  ]}
                >
                  {cat.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Content Area */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#FF2E63" />
          <Text style={styles.loadingText}>Cargando estantería de recuerdos...</Text>
        </View>
      ) : filteredAlbums.length === 0 ? (
        <ScrollView
          contentContainerStyle={styles.emptyContainer}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.emptyCard}>
            <Text style={styles.emptyEmoji}>📚✨</Text>
            <Text style={styles.emptyTitle}>
              {selectedCategory === 'all'
                ? 'Tu Estantería de Amor Está Vacía'
                : 'No hay libros en esta categoría'}
            </Text>
            <Text style={styles.emptyDesc}>
              {selectedCategory === 'all'
                ? 'Crea tu primer libro de recuerdos interactivo. Podrán subir fotos, añadir notas de amor, stickers y pasar las páginas como en un libro real.'
                : 'Crea un nuevo libro en esta categoría para coleccionar tus mejores momentos.'}
            </Text>

            <TouchableOpacity
              style={styles.emptyActionBtn}
              onPress={() => {
                if (!couple?.id) {
                  Alert.alert('Vincular Pareja', 'Primero debes vincularte con tu pareja en la pestaña "Nosotros".');
                  return;
                }
                setCreateModalVisible(true);
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.emptyActionBtnText}>📖 Crear Nuestro Primer Libro</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      ) : (
        <ScrollView
          style={styles.shelfScroll}
          contentContainerStyle={styles.shelfContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Bookshelf Grid */}
          <View style={styles.booksGrid}>
            {filteredAlbums.map((album) => (
              <View key={album.id} style={styles.bookWrapper}>
                <BookCoverCard
                  album={album}
                  onPress={() => handleOpenAlbum(album)}
                />
                <TouchableOpacity
                  style={styles.deleteAlbumQuickBtn}
                  onPress={() => handleDeleteAlbum(album)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.deleteAlbumQuickText}>🗑️</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </ScrollView>
      )}

      {/* Create Album Modal */}
      <CreateAlbumModal
        visible={createModalVisible}
        onClose={() => setCreateModalVisible(false)}
        onCreate={handleCreateAlbum}
      />

      {/* Book Reader Modal */}
      <BookReaderModal
        visible={readerModalVisible}
        album={activeAlbum}
        onClose={() => {
          setReaderModalVisible(false);
          setActiveAlbum(null);
          fetchAlbums();
        }}
        onAddPage={handleRequestAddPage}
      />

      {/* Add Page Modal */}
      <AddPageModal
        visible={addPageModalVisible}
        album={activeAlbum}
        pageNumber={(activeAlbum?.pages_count || 0) + 1}
        onClose={() => setAddPageModalVisible(false)}
        onPageAdded={() => {
          fetchAlbums();
        }}
      />
    </View>
  );
}

const getStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 16,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      backgroundColor: colors.surface,
    },
    headerTitles: {
      flex: 1,
      marginRight: 12,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    headerEmoji: {
      fontSize: 22,
    },
    headerTitle: {
      fontSize: 20,
      fontWeight: '800',
      color: colors.text,
      letterSpacing: -0.3,
    },
    headerSubtitle: {
      fontSize: 12,
      color: colors.textSecondary,
      marginTop: 2,
    },
    createBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.primary,
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: BorderRadius.pill,
      ...Shadows.glow(colors.primary),
    },
    createBtnIcon: {
      fontSize: 14,
    },
    createBtnText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '700',
    },
    categoriesWrapper: {
      backgroundColor: colors.surface,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      paddingVertical: 10,
    },
    categoriesContent: {
      paddingHorizontal: 16,
      gap: 8,
    },
    categoryPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: BorderRadius.pill,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
    },
    categoryPillSelected: {
      backgroundColor: isDark ? '#381628' : '#FFE8F0',
      borderColor: colors.primary,
    },
    categoryIcon: {
      fontSize: 14,
    },
    categoryText: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    categoryTextSelected: {
      color: colors.primary,
      fontWeight: '700',
    },
    centerContainer: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 12,
      padding: 24,
    },
    loadingText: {
      fontSize: 13,
      color: colors.textSecondary,
      fontWeight: '500',
    },
    emptyContainer: {
      flexGrow: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
    },
    emptyCard: {
      width: '100%',
      maxWidth: 420,
      backgroundColor: colors.card,
      borderRadius: BorderRadius.xxl,
      padding: 28,
      alignItems: 'center',
      textAlign: 'center',
      borderWidth: 1.5,
      borderColor: colors.cardBorder,
      ...Shadows.medium,
    },
    emptyEmoji: {
      fontSize: 52,
      marginBottom: 16,
    },
    emptyTitle: {
      fontSize: 18,
      fontWeight: '800',
      color: colors.text,
      marginBottom: 8,
      textAlign: 'center',
    },
    emptyDesc: {
      fontSize: 13,
      color: colors.textSecondary,
      textAlign: 'center',
      lineHeight: 20,
      marginBottom: 24,
    },
    emptyActionBtn: {
      backgroundColor: colors.primary,
      paddingHorizontal: 22,
      paddingVertical: 14,
      borderRadius: BorderRadius.pill,
      ...Shadows.glow(colors.primary),
    },
    emptyActionBtnText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '700',
    },
    shelfScroll: {
      flex: 1,
    },
    shelfContent: {
      padding: 20,
      paddingBottom: 40,
    },
    booksGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 20,
      justifyContent: 'center',
    },
    bookWrapper: {
      position: 'relative',
    },
    deleteAlbumQuickBtn: {
      position: 'absolute',
      top: -6,
      right: -6,
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: isDark ? 'rgba(40,15,20,0.9)' : 'rgba(255,255,255,0.9)',
      borderWidth: 1,
      borderColor: '#EF4444',
      alignItems: 'center',
      justifyContent: 'center',
      ...Shadows.small,
    },
    deleteAlbumQuickText: {
      fontSize: 12,
    },
  });
