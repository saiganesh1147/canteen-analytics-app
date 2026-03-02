import React, { useEffect, useState } from 'react';
import { Tabs } from 'expo-router';
import { theme } from '../components/Theme';
import { Text, View, ActivityIndicator } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { supabase } from '../supabase/client';
import { Stack } from 'expo-router';
import SignIn from './auth/index';

export default function Layout() {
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
        headerStyle: { backgroundColor: theme.surface },
        headerTintColor: theme.white,
        tabBarStyle: { backgroundColor: theme.surface, borderTopColor: '#1f242f' },
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.muted,
        sceneStyle: { backgroundColor: theme.background },
        headerRight: () => (
          <Text
            onPress={async () => { try { await supabase.auth.signOut(); } catch {} }}
            style={{ color: theme.accent, fontWeight: '700', marginRight: 12 }}
          >
            Logout
          </Text>
        ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialCommunityIcons name={focused ? 'view-dashboard' : 'view-dashboard-outline'} color={color} size={20} />
          ),
        }}
      />
      <Tabs.Screen
        name="items"
        options={{
          title: 'Items',
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="food" color={color} size={20} />
          ),
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: 'Orders',
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="clipboard-text" color={color} size={20} />
          ),
        }}
      />
      <Tabs.Screen
        name="customers"
        options={{
          title: 'Customers',
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="account-group" color={color} size={20} />
          ),
        }}
      />
      <Tabs.Screen
        name="reports"
        options={{
          title: 'Reports',
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="file-chart" color={color} size={20} />
          ),
        }}
      />
    </Tabs>
  );
}