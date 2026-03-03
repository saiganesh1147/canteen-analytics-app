import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../components/ThemeContext';
import { supabase } from '../supabase/client';
import { useRouter } from 'expo-router';

export default function Profile() {
  const { theme, themeMode, setThemeMode } = useTheme();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUser(user);
        // Load user metadata
        const userName = user.user_metadata?.name || '';
        const userPhone = user.user_metadata?.phone || '';
        setName(userName);
        setPhone(userPhone);
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = () => {
    router.push('/edit-profile');
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background, flex: 1, justifyContent: 'center', alignItems: 'center' }]} edges={['top']}>
        <ActivityIndicator size="large" color={theme.accent} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#ff6b35' }} edges={['top']}>
      <ScrollView style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.headerContainer}>
          <Text style={styles.pageTitle}>Profile</Text>
        </View>
        
        <View style={styles.contentContainer}>
          {/* Profile Icon */}
          <View style={styles.profileIconContainer}>
          <MaterialCommunityIcons name="account-circle" color={theme.accent} size={100} />
        </View>

        {/* Edit Button */}
        <TouchableOpacity
        style={[styles.editButton, { backgroundColor: theme.surface, borderColor: theme.border }]}
        onPress={handleEdit}
      >
        <MaterialCommunityIcons 
          name="pencil" 
          size={20} 
          color={theme.accent} 
        />
        <Text style={[styles.editButtonText, { color: theme.accent }]}>
          Edit
        </Text>
      </TouchableOpacity>

      {/* Email Display */}
      <View style={[styles.cardContainer, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.sectionLabel, { color: theme.muted }]}>Email</Text>
        <Text style={[styles.sectionValue, { color: theme.white }]}>{user?.email}</Text>
      </View>

      {/* Theme Toggle Section */}
      <View style={[styles.cardContainer, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.sectionLabel, { color: theme.white }]}>Theme</Text>
        <View style={styles.themeToggleContainer}>
          <TouchableOpacity
            style={[
              styles.themeButton,
              { backgroundColor: theme.surface, borderColor: theme.border },
              themeMode === 'dark' && { backgroundColor: theme.accent, borderColor: theme.accent }
            ]}
            onPress={() => setThemeMode('dark')}
          >
            <MaterialCommunityIcons 
              name="weather-night" 
              size={20} 
              color={themeMode === 'dark' ? '#ffffff' : theme.muted} 
            />
            <Text style={[
              styles.themeButtonText,
              { color: themeMode === 'dark' ? '#ffffff' : theme.muted }
            ]}>Dark</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.themeButton,
              { backgroundColor: theme.surface, borderColor: theme.border },
              themeMode === 'light' && { backgroundColor: theme.accent, borderColor: theme.accent }
            ]}
            onPress={() => setThemeMode('light')}
          >
            <MaterialCommunityIcons 
              name="weather-sunny" 
              size={20} 
              color={themeMode === 'light' ? '#ffffff' : theme.muted} 
            />
            <Text style={[
              styles.themeButtonText,
              { color: themeMode === 'light' ? '#ffffff' : theme.muted }
            ]}>Light</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* User Details (View Only) */}
      <View style={[styles.cardContainer, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.sectionLabel, { color: theme.muted }]}>Name</Text>
        <Text style={[styles.sectionValue, { color: theme.white }]}>{name || 'Not set'}</Text>
      </View>

      <View style={[styles.cardContainer, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.sectionLabel, { color: theme.muted }]}>Phone Number</Text>
        <Text style={[styles.sectionValue, { color: theme.white }]}>{phone || 'Not set'}</Text>
      </View>

      {/* Logout Button */}
      <TouchableOpacity
        style={[styles.button, styles.logoutButton]}
        onPress={handleLogout}
      >
        <MaterialCommunityIcons name="logout" color="#ffffff" size={20} />
        <Text style={styles.buttonText}>Logout</Text>
      </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerContainer: {
    backgroundColor: '#ff6b35',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
  },
  pageTitle: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '700',
  },
  contentContainer: {
    padding: 20,
    alignItems: 'center',
  },
  profileIconContainer: {
    marginTop: 8,
    marginBottom: 24,
    alignItems: 'center',
  },
  cardContainer: {
    width: '100%',
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  sectionValue: {
    fontSize: 16,
    fontWeight: '600',
  },
  themeToggleContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  themeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
  },
  themeButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  button: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginTop: 16,
    gap: 8,
  },
  logoutButton: {
    backgroundColor: '#ef4444',
    marginTop: 32,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 32,
    gap: 8,
  },
  editButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
