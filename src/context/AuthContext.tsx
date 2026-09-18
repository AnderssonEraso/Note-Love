import React, { createContext, useContext, useEffect, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/service/supabase';
import { Couple, Profile } from '@/types/database';

interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  partnerProfile: Profile | null;
  couple: Couple | null;
  loading: boolean;
  signIn: (email: string, pass: string) => Promise<{ error: any }>;
  signUp: (email: string, pass: string, name?: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  redeemPairingCode: (code: string) => Promise<{ success: boolean; message: string }>;
  refreshData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [partnerProfile, setPartnerProfile] = useState<Profile | null>(null);
  const [couple, setCouple] = useState<Couple | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUserData = async (currentUserId: string) => {
    try {
      // 1. Fetch own profile
      const { data: ownProfile, error: profileErr } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', currentUserId)
        .maybeSingle();

      if (profileErr) {
        console.error('Error fetching profile:', profileErr.message);
      } else if (ownProfile) {
        setProfile(ownProfile);

        // 2. If partner exists, fetch partner profile and couple
        if (ownProfile.partner_id) {
          const { data: partnerData } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', ownProfile.partner_id)
            .maybeSingle();

          if (partnerData) {
            setPartnerProfile(partnerData);
          }

          const { data: coupleData } = await supabase
            .from('couples')
            .select('*')
            .or(`user_one.eq.${currentUserId},user_two.eq.${currentUserId}`)
            .maybeSingle();

          if (coupleData) {
            setCouple(coupleData);
          }
        } else {
          setPartnerProfile(null);
          setCouple(null);
        }
      }
    } catch (e) {
      console.error('Error in fetchUserData:', e);
    }
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchUserData(session.user.id).finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        await fetchUserData(session.user.id);
      } else {
        setProfile(null);
        setPartnerProfile(null);
        setCouple(null);
      }
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Suscripción Realtime para presencia de dibujo de la pareja y actualización de rachas
  useEffect(() => {
    if (!profile?.partner_id || !couple?.id) return;

    const partnerChannel = supabase
      .channel(`partner_presence_${profile.partner_id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${profile.partner_id}`,
        },
        (payload) => {
          if (payload.new) {
            setPartnerProfile(payload.new as Profile);
          }
        }
      )
      .subscribe();

    const coupleChannel = supabase
      .channel(`couple_updates_${couple.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'couples',
          filter: `id=eq.${couple.id}`,
        },
        (payload) => {
          if (payload.new) {
            setCouple(payload.new as Couple);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(partnerChannel);
      supabase.removeChannel(coupleChannel);
    };
  }, [profile?.partner_id, couple?.id]);

  const signIn = async (email: string, pass: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: pass,
    });
    return { error };
  };

  const signUp = async (email: string, pass: string, name?: string) => {
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password: pass,
      options: {
        data: {
          full_name: name?.trim() || '',
        },
      },
    });
    return { error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setProfile(null);
    setPartnerProfile(null);
    setCouple(null);
  };

  const redeemPairingCode = async (code: string) => {
    try {
      const { data, error } = await supabase.rpc('redeem_pairing_code', {
        code: code.trim().toUpperCase(),
      });

      if (error) {
        return { success: false, message: error.message };
      }

      if (data && data.success) {
        if (user) {
          await fetchUserData(user.id);
        }
        return { success: true, message: data.message || '¡Emparejamiento exitoso!' };
      }

      return {
        success: false,
        message: data?.message || 'No se pudo completar el emparejamiento.',
      };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Error desconocido' };
    }
  };

  const refreshData = async () => {
    if (user) {
      await fetchUserData(user.id);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        partnerProfile,
        couple,
        loading,
        signIn,
        signUp,
        signOut,
        redeemPairingCode,
        refreshData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
