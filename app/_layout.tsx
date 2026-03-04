import React, { useEffect, useState } from 'react';
import { Tabs } from 'expo-router';
import { ThemeProvider, useTheme } from '../components/ThemeContext';
import { Text, View, ActivityIndicator } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { supabase } from '../supabase/client';
import { Stack } from 'expo-router';
import SignIn from './auth/index';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import '../i18n';

function AppContent() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [session, setSession] = useState<any>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    // Simple session check
    const checkSession = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        console.log('Session check result:', data.session ? 'Found session' : 'No session');
        setSession(data.session);
      } catch (error) {
        console.log('Session check error:', error);
        setSession(null);
      } finally {
        setInitializing(false);
      }
    };

    checkSession();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log('Auth state changed:', event, session?.user?.email || 'No user');
      setSession(session);
      setInitializing(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Show loading screen while initializing
  if (initializing) {
    console.log('App is initializing, showing loading screen');
    return (
      <View style={{ flex: 1, backgroundColor: theme.background, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={theme.accent} />
        <Text style={{ color: theme.white, marginTop: 16 }}>Loading...</Text>
      </View>
    );
  }

  // Show auth screen if no session
  if (!session) {
    console.log('No session found, showing auth screen');
    return <SignIn />;
  }

  console.log('Session found, showing main app');

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { 
          backgroundColor: theme.surface, 
          borderTopColor: theme.border,
          borderTopWidth: 1,
          paddingBottom: insets.bottom,
          height: 60 + insets.bottom,
        },
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.muted,
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
        tabBarIconStyle: {
          opacity: 1,
        },
        sceneStyle: { backgroundColor: theme.background },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('navigation.dashboard'),
          tabBarIcon: ({ color, focused }) => (
            <MaterialCommunityIcons 
              name={focused ? 'view-dashboard' : 'view-dashboard-outline'} 
              color={color} 
              size={20}
              style={{ opacity: focused ? 1 : 0.6 }}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="items"
        options={{
          title: t('navigation.items'),
          tabBarIcon: ({ color, focused }) => (
            <MaterialCommunityIcons 
              name="food" 
              color={color} 
              size={20}
              style={{ opacity: focused ? 1 : 0.6 }}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="reports"
        options={{
          title: t('navigation.reports'),
          tabBarIcon: ({ color, focused }) => (
            <MaterialCommunityIcons 
              name="file-chart" 
              color={color} 
              size={20}
              style={{ opacity: focused ? 1 : 0.6 }}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="stock"
        options={{
          title: t('navigation.stock'),
          tabBarIcon: ({ color, focused }) => (
            <MaterialCommunityIcons 
              name="package-variant" 
              color={color} 
              size={20}
              style={{ opacity: focused ? 1 : 0.6 }}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('navigation.profile'),
          tabBarIcon: ({ color, focused }) => (
            <MaterialCommunityIcons 
              name="account-circle" 
              color={color} 
              size={20}
              style={{ opacity: focused ? 1 : 0.6 }}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="customers"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="edit-profile"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="auth"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}

export default function Layout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppContent />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}