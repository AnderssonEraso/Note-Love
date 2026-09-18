import 'react-native-url-polyfill/auto';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

const isWeb = Platform.OS === 'web';

const storage = {
  getItem: async (key: string): Promise<string | null> => {
    if (isWeb) {
      return typeof window !== 'undefined' ? window.localStorage.getItem(key) : null;
    }
    return SecureStore.getItemAsync(key);
  },
  setItem: async (key: string, value: string): Promise<void> => {
    if (isWeb) {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(key, value);
      }
      return;
    }
    return SecureStore.setItemAsync(key, value);
  },
  removeItem: async (key: string): Promise<void> => {
    if (isWeb) {
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(key);
      }
      return;
    }
    return SecureStore.deleteItemAsync(key);
  },
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

export async function checkSupabaseConnection(): Promise<{
  success: boolean;
  message: string;
  status?: number;
}> {
  try {
    if (!supabaseUrl || !supabaseAnonKey) {
      return {
        success: false,
        message: 'No se encontraron las variables de entorno EXPO_PUBLIC_SUPABASE_URL o EXPO_PUBLIC_SUPABASE_ANON_KEY en tu archivo .env',
      };
    }

    const response = await fetch(`${supabaseUrl}/rest/v1/`, {
      method: 'GET',
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
      },
    });

    if (response.status === 200) {
      return {
        success: true,
        status: response.status,
        message: '¡Conectado exitosamente a Supabase!',
      };
    } else if (response.status === 401) {
      return {
        success: false,
        status: response.status,
        message: 'Error 401: La Anon Key es inválida o no autorizada.',
      };
    } else {
      return {
        success: true,
        status: response.status,
        message: `Servidor de Supabase alcanzado (Código: ${response.status})`,
      };
    }
  } catch (error: any) {
    return {
      success: false,
      message: `Error al intentar conectar: ${error?.message || error}`,
    };
  }
}