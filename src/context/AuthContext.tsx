import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabaseClient';

export type AppRole = 'customer' | 'merchant' | 'courier' | 'admin';

interface Profile {
    id: string;
    full_name: string;
    role: AppRole;
    [key: string]: any;
}

interface AuthContextType {
    user: User | null;
    session: Session | null;
    profile: Profile | null;
    loading: boolean;
    signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [session, setSession] = useState<Session | null>(null);
    const [profile, setProfile] = useState<Profile | null>(null);
    // loading stays true until BOTH user AND profile are resolved
    const [loading, setLoading] = useState(true);

    const fetchProfile = async (userId: string): Promise<void> => {
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', userId)
                .single();

            if (error && error.code !== 'PGRST116') {
                console.error('[AuthContext] Error fetching profile:', error.message);
            }
            setProfile(data ?? null);
        } catch (err) {
            console.error('[AuthContext] Unexpected profile fetch error:', err);
            setProfile(null);
        }
    };

    useEffect(() => {
        let mounted = true;

        // Initialise from the existing session (page load / refresh)
        const initAuth = async () => {
            const { data: { session } } = await supabase.auth.getSession();
            if (!mounted) return;

            setSession(session);
            setUser(session?.user ?? null);

            if (session?.user) {
                await fetchProfile(session.user.id);
            }

            // Only mark loading done AFTER profile is fetched (or confirmed absent)
            if (mounted) setLoading(false);
        };

        initAuth();

        // Subscribe to future auth changes (login, logout, token refresh)
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            async (_event, session) => {
                if (!mounted) return;
                setSession(session);
                setUser(session?.user ?? null);

                if (session?.user) {
                    // Set loading true while we fetch the new profile
                    setLoading(true);
                    await fetchProfile(session.user.id);
                } else {
                    setProfile(null);
                }

                if (mounted) setLoading(false);
            }
        );

        return () => {
            mounted = false;
            subscription.unsubscribe();
        };
    }, []);

    const signOut = async () => {
        await supabase.auth.signOut();
        setProfile(null);
    };

    return (
        <AuthContext.Provider value={{ user, session, profile, loading, signOut }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
