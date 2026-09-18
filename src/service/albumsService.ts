import { supabase } from '@/service/supabase';
import { Album, AlbumPage, AlbumCategory } from '@/types/database';

function decodeBase64ToUint8Array(base64: string): Uint8Array {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const lookup = new Uint8Array(256);
  for (let i = 0; i < chars.length; i++) {
    lookup[chars.charCodeAt(i)] = i;
  }

  let bufferLength = base64.length * 0.75;
  if (base64.endsWith('==')) bufferLength -= 2;
  else if (base64.endsWith('=')) bufferLength -= 1;

  const bytes = new Uint8Array(Math.max(0, Math.floor(bufferLength)));
  let p = 0;
  for (let i = 0; i < base64.length; i += 4) {
    const encoded1 = lookup[base64.charCodeAt(i)];
    const encoded2 = lookup[base64.charCodeAt(i + 1)];
    const encoded3 = lookup[base64.charCodeAt(i + 2)];
    const encoded4 = lookup[base64.charCodeAt(i + 3)];

    bytes[p++] = (encoded1 << 2) | (encoded2 >> 4);
    if (base64[i + 2] !== '=' && p < bytes.length) {
      bytes[p++] = ((encoded2 & 15) << 4) | (encoded3 >> 2);
    }
    if (base64[i + 3] !== '=' && p < bytes.length) {
      bytes[p++] = ((encoded3 & 3) << 6) | (encoded4 & 63);
    }
  }
  return bytes;
}

export const albumsService = {
  // ----------------------------------------------------------------------------
  // 1. ÁLBUMES
  // ----------------------------------------------------------------------------
  async getAlbums(coupleId: string): Promise<{ data: Album[] | null; error: any }> {
    try {
      const { data, error } = await supabase
        .from('albums')
        .select(`
          *,
          pages:album_pages(id, image_url, title, page_number)
        `)
        .eq('couple_id', coupleId)
        .order('created_at', { ascending: false });

      if (data) {
        const enriched = data.map((album: any) => ({
          ...album,
          pages_count: album.pages ? album.pages.length : 0,
        }));
        return { data: enriched as Album[], error: null };
      }

      return { data: null, error };
    } catch (e) {
      return { data: null, error: e };
    }
  },

  async createAlbum({
    coupleId,
    title,
    description,
    category,
    themeColor,
    icon,
    coverImageUrl,
    createdBy,
  }: {
    coupleId: string;
    title: string;
    description?: string;
    category: AlbumCategory;
    themeColor: string;
    icon: string;
    coverImageUrl?: string | null;
    createdBy?: string;
  }): Promise<{ data: Album | null; error: any }> {
    try {
      const { data, error } = await supabase
        .from('albums')
        .insert([
          {
            couple_id: coupleId,
            title: title.trim(),
            description: description?.trim() || null,
            category,
            theme_color: themeColor,
            icon,
            cover_image_url: coverImageUrl || null,
            created_by: createdBy || null,
          },
        ])
        .select()
        .single();

      return { data: data as Album, error };
    } catch (e) {
      return { data: null, error: e };
    }
  },

  async deleteAlbum(albumId: string): Promise<{ error: any }> {
    const { error } = await supabase.from('albums').delete().eq('id', albumId);
    return { error };
  },

  // ----------------------------------------------------------------------------
  // 2. PÁGINAS DEL ÁLBUM
  // ----------------------------------------------------------------------------
  async getAlbumPages(albumId: string): Promise<{ data: AlbumPage[] | null; error: any }> {
    try {
      const { data, error } = await supabase
        .from('album_pages')
        .select('*')
        .eq('album_id', albumId)
        .order('page_number', { ascending: true })
        .order('created_at', { ascending: true });

      return { data: data as AlbumPage[], error };
    } catch (e) {
      return { data: null, error: e };
    }
  },

  async addAlbumPage({
    albumId,
    imageUrl,
    title,
    caption,
    miniDrawingSvg,
    pageNumber,
    location,
    dateTaken,
    createdBy,
  }: {
    albumId: string;
    imageUrl: string;
    title?: string;
    caption?: string;
    miniDrawingSvg?: string | null;
    pageNumber?: number;
    location?: string;
    dateTaken?: string;
    createdBy?: string;
  }): Promise<{ data: AlbumPage | null; error: any }> {
    try {
      const { data, error } = await supabase
        .from('album_pages')
        .insert([
          {
            album_id: albumId,
            image_url: imageUrl,
            title: title?.trim() || null,
            caption: caption?.trim() || null,
            mini_drawing_svg: miniDrawingSvg || null,
            page_number: pageNumber || 1,
            location: location?.trim() || null,
            date_taken: dateTaken || null,
            created_by: createdBy || null,
          },
        ])
        .select()
        .single();

      return { data: data as AlbumPage, error };
    } catch (e) {
      return { data: null, error: e };
    }
  },

  async deleteAlbumPage(pageId: string): Promise<{ error: any }> {
    const { error } = await supabase.from('album_pages').delete().eq('id', pageId);
    return { error };
  },

  // ----------------------------------------------------------------------------
  // 3. SUBIDA DE FOTOS PARA EL ÁLBUM
  // ----------------------------------------------------------------------------
  async uploadAlbumPhoto(coupleId: string, inputData: string): Promise<string | null> {
    try {
      if (!inputData) return null;

      const isSvg = inputData.includes('image/svg') || inputData.includes('<svg');
      const ext = isSvg ? 'svg' : 'jpg';
      const contentType = isSvg ? 'image/svg+xml' : 'image/jpeg';
      const filename = `${coupleId}/album_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${ext}`;

      let byteArray: Uint8Array;

      if (inputData.startsWith('data:')) {
        // Base64 string with prefix
        const cleanBase64 = inputData.replace(/^data:[^;]+;base64,/, '').replace(/\s/g, '');
        byteArray = decodeBase64ToUint8Array(cleanBase64);
      } else if (inputData.startsWith('file://') || inputData.startsWith('blob:') || inputData.startsWith('http')) {
        // Fetch URI into ArrayBuffer
        const response = await fetch(inputData);
        const blob = await response.blob();
        const arrayBuffer = await new Response(blob).arrayBuffer();
        byteArray = new Uint8Array(arrayBuffer);
      } else {
        // Raw base64 string
        byteArray = decodeBase64ToUint8Array(inputData.replace(/\s/g, ''));
      }

      // Try uploading to 'album_photos' or fallback to 'drawings'
      const bucketName = 'album_photos';
      let uploadResult = await supabase.storage
        .from(bucketName)
        .upload(filename, byteArray, {
          contentType,
          upsert: true,
        });

      if (uploadResult.error) {
        console.warn(`Upload to ${bucketName} failed (${uploadResult.error.message}), trying 'drawings'...`);
        uploadResult = await supabase.storage
          .from('drawings')
          .upload(filename, byteArray, {
            contentType,
            upsert: true,
          });
      }

      if (uploadResult.error) {
        console.error('Storage upload error for album photo:', uploadResult.error);
        return null;
      }

      const activeBucket = uploadResult.data?.fullPath?.startsWith('drawings') ? 'drawings' : bucketName;
      const { data: publicUrlData } = supabase.storage
        .from(activeBucket)
        .getPublicUrl(uploadResult.data.path);

      if (publicUrlData?.publicUrl) {
        return publicUrlData.publicUrl;
      }

      const { data: signedData } = await supabase.storage
        .from(activeBucket)
        .createSignedUrl(uploadResult.data.path, 60 * 60 * 24 * 365);

      return signedData?.signedUrl || uploadResult.data.path;
    } catch (err) {
      console.error('Error uploading album photo:', err);
      return null;
    }
  },

  // ----------------------------------------------------------------------------
  // 4. SUSCRIPCIÓN REALTIME
  // ----------------------------------------------------------------------------
  subscribeToCoupleAlbums(coupleId: string, onUpdate: () => void) {
    const channel = supabase
      .channel(`albums_channel_${coupleId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'albums',
          filter: `couple_id=eq.${coupleId}`,
        },
        () => {
          onUpdate();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'album_pages',
        },
        () => {
          onUpdate();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },
};
