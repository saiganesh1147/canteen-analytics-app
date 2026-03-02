import React, { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { supabase } from '../../supabase/client';

export default function AuthWrapper() {
  const router = useRouter();

  useEffect(() => {
    // Listen for auth changes and navigate accordingly
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log('AuthWrapper: Auth state changed:', event, session?.user?.email || 'No user');
      if (session) {
        console.log('AuthWrapper: Session found, navigating to dashboard');
        router.replace('/');
      }
    });

    return () => subscription.unsubscribe();
  }, [router]);

  return null; // This component just handles navigation
}
