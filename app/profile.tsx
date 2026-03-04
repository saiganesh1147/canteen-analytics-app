import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, TextInput, Modal, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../components/ThemeContext';
import { supabase } from '../supabase/client';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useFocusEffect } from '@react-navigation/native';
import { ScreenHeader } from '../components/ScreenHeader';
import { AnimatedToggle } from '../components/AnimatedToggle';

export default function Profile() {
  const { theme, themeMode, setThemeMode } = useTheme();
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const scrollViewRef = useRef<ScrollView>(null);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  useFocusEffect(
    React.useCallback(() => {
      scrollViewRef.current?.scrollTo({ y: 0, animated: false });
    }, [])
  );

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUser(user);
        setEmail(user.email || '');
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

  const handleChangePassword = () => {
    Alert.alert(
      'Change Password',
      'Password reset link will be sent to your email',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Send Link', 
          onPress: async () => {
            try {
              await supabase.auth.resetPasswordForEmail(email);
              Alert.alert('Success', 'Password reset link sent to your email');
            } catch (error) {
              console.error('Password reset error:', error);
              Alert.alert('Error', 'Failed to send password reset link');
            }
          }
        }
      ]
    );
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'Are you sure? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            try {
              // Delete user account - this requires admin privileges or custom API
              Alert.alert('Contact Support', 'Please contact support to delete your account');
            } catch (error) {
              console.error('Delete account error:', error);
            }
          }
        }
      ]
    );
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
      <ScrollView ref={scrollViewRef} style={{ backgroundColor: theme.background }} contentContainerStyle={styles.container}>
        <ScreenHeader 
          title={t('headers.profile')} 
          subtitle={t('headers.profileSubtitle')} 
        />
        
        <View style={styles.contentContainer}>
          
          {/* 1️⃣ ACCOUNT SECTION */}
          <View style={styles.sectionHeader}>
            <MaterialCommunityIcons name="account" size={20} color={theme.accent} />
            <Text style={[styles.sectionHeaderText, { color: theme.text }]}>Account</Text>
          </View>

          {/* Profile Avatar */}
          <View style={styles.profileIconContainer}>
            <MaterialCommunityIcons name="account-circle" color={theme.accent} size={100} />
          </View>

          {/* Account Info Cards */}
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.cardRow}>
              <MaterialCommunityIcons name="account-outline" size={20} color={theme.muted} />
              <View style={styles.cardContent}>
                <Text style={[styles.cardLabel, { color: theme.muted }]}>Name</Text>
                <Text style={[styles.cardValue, { color: theme.text }]}>{name || 'Not set'}</Text>
              </View>
            </View>
          </View>

          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.cardRow}>
              <MaterialCommunityIcons name="email-outline" size={20} color={theme.muted} />
              <View style={styles.cardContent}>
                <Text style={[styles.cardLabel, { color: theme.muted }]}>Email</Text>
                <Text style={[styles.cardValue, { color: theme.text }]}>{email}</Text>
              </View>
            </View>
          </View>

          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.cardRow}>
              <MaterialCommunityIcons name="phone-outline" size={20} color={theme.muted} />
              <View style={styles.cardContent}>
                <Text style={[styles.cardLabel, { color: theme.muted }]}>Phone</Text>
                <Text style={[styles.cardValue, { color: theme.text }]}>{phone || 'Not set'}</Text>
              </View>
            </View>
          </View>

          {/* Edit Profile Button */}
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: theme.accent }]}
            onPress={handleEdit}
          >
            <MaterialCommunityIcons name="pencil" size={20} color="#ffffff" />
            <Text style={styles.actionButtonText}>Edit Profile</Text>
          </TouchableOpacity>

          {/* Change Password Option */}
          <TouchableOpacity
            style={[styles.optionRow, { backgroundColor: theme.surface, borderColor: theme.border }]}
            onPress={handleChangePassword}
          >
            <MaterialCommunityIcons name="lock-outline" size={20} color={theme.muted} />
            <Text style={[styles.optionText, { color: theme.text }]}>Change Password</Text>
            <MaterialCommunityIcons name="chevron-right" size={20} color={theme.muted} />
          </TouchableOpacity>

          {/* 2️⃣ APP PREFERENCES SECTION */}
          <View style={[styles.sectionHeader, { marginTop: 32 }]}>
            <MaterialCommunityIcons name="cog-outline" size={20} color={theme.accent} />
            <Text style={[styles.sectionHeaderText, { color: theme.text }]}>App Preferences</Text>
          </View>

          {/* Theme Toggle */}
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.cardLabel, { color: theme.text, marginBottom: 12 }]}>Theme</Text>
            <View style={styles.toggleContainer}>
              <TouchableOpacity
                style={[
                  styles.toggleButton,
                  { backgroundColor: theme.background, borderColor: theme.border },
                  themeMode === 'dark' && { backgroundColor: theme.accent, borderColor: theme.accent }
                ]}
                onPress={() => setThemeMode('dark')}
              >
                <MaterialCommunityIcons 
                  name="weather-night" 
                  size={18} 
                  color={themeMode === 'dark' ? '#ffffff' : theme.muted} 
                />
                <Text style={[
                  styles.toggleButtonText,
                  { color: themeMode === 'dark' ? '#ffffff' : theme.muted }
                ]}>Dark</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.toggleButton,
                  { backgroundColor: theme.background, borderColor: theme.border },
                  themeMode === 'light' && { backgroundColor: theme.accent, borderColor: theme.accent }
                ]}
                onPress={() => setThemeMode('light')}
              >
                <MaterialCommunityIcons 
                  name="weather-sunny" 
                  size={18} 
                  color={themeMode === 'light' ? '#ffffff' : theme.muted} 
                />
                <Text style={[
                  styles.toggleButtonText,
                  { color: themeMode === 'light' ? '#ffffff' : theme.muted }
                ]}>Light</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Language Selection */}
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.cardLabel, { color: theme.text, marginBottom: 12 }]}>Language</Text>
            <View style={styles.toggleContainer}>
              <TouchableOpacity
                style={[
                  styles.toggleButton,
                  { backgroundColor: theme.background, borderColor: theme.border },
                  i18n.language === 'en' && { backgroundColor: theme.accent, borderColor: theme.accent }
                ]}
                onPress={() => i18n.changeLanguage('en')}
              >
                <Text style={[
                  styles.toggleButtonText,
                  { color: i18n.language === 'en' ? '#ffffff' : theme.muted }
                ]}>English</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.toggleButton,
                  { backgroundColor: theme.background, borderColor: theme.border },
                  i18n.language === 'te' && { backgroundColor: theme.accent, borderColor: theme.accent }
                ]}
                onPress={() => i18n.changeLanguage('te')}
              >
                <Text style={[
                  styles.toggleButtonText,
                  { color: i18n.language === 'te' ? '#ffffff' : theme.muted }
                ]}>తెలుగు</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.toggleButton,
                  { backgroundColor: theme.background, borderColor: theme.border },
                  i18n.language === 'hi' && { backgroundColor: theme.accent, borderColor: theme.accent }
                ]}
                onPress={() => i18n.changeLanguage('hi')}
              >
                <Text style={[
                  styles.toggleButtonText,
                  { color: i18n.language === 'hi' ? '#ffffff' : theme.muted }
                ]}>हिंदी</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Order Notifications Toggle */}
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.cardRow}>
              <MaterialCommunityIcons name="bell-outline" size={20} color={theme.muted} />
              <View style={styles.cardContent}>
                <Text style={[styles.cardLabel, { color: theme.text }]}>Order Notifications</Text>
                <Text style={[styles.cardSubtitle, { color: theme.muted }]}>Get notified about new orders</Text>
              </View>
              <AnimatedToggle
                value={notificationsEnabled}
                onToggle={() => setNotificationsEnabled(!notificationsEnabled)}
              />
            </View>
          </View>

          {/* 3️⃣ SECURITY SECTION */}
          <View style={[styles.sectionHeader, { marginTop: 32 }]}>
            <MaterialCommunityIcons name="shield-lock-outline" size={20} color={theme.accent} />
            <Text style={[styles.sectionHeaderText, { color: theme.text }]}>Security</Text>
          </View>

          {/* Logout Button */}
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: '#ef4444' }]}
            onPress={handleLogout}
          >
            <MaterialCommunityIcons name="logout" size={20} color="#ffffff" />
            <Text style={styles.actionButtonText}>Logout</Text>
          </TouchableOpacity>

          {/* Delete Account */}
          <TouchableOpacity
            style={styles.deleteAccountButton}
            onPress={handleDeleteAccount}
          >
            <Text style={styles.deleteAccountText}>Delete Account</Text>
          </TouchableOpacity>

        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: 32,
  },
  contentContainer: {
    padding: 20,
  },
  profileIconContainer: {
    alignItems: 'center',
    marginVertical: 20,
  },
  
  // Section Headers
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  sectionHeaderText: {
    fontSize: 16,
    fontWeight: '700',
  },
  
  // Cards
  card: {
    width: '100%',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardContent: {
    flex: 1,
  },
  cardLabel: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 4,
  },
  cardValue: {
    fontSize: 15,
    fontWeight: '600',
  },
  cardSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  
  // Action Buttons
  actionButton: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
    marginBottom: 12,
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  
  // Option Row (like Change Password)
  optionRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
    marginBottom: 12,
  },
  optionText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
  },
  
  // Toggle Container (Theme & Language)
  toggleContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  toggleButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
  },
  toggleButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  
  // Switch (Notifications Toggle)
  switch: {
    width: 44,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    padding: 3,
  },
  switchThumb: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#ffffff',
  },
  
  // Delete Account
  deleteAccountButton: {
    alignItems: 'center',
    paddingVertical: 16,
    marginTop: 8,
    marginBottom: 24,
  },
  deleteAccountText: {
    color: '#ef4444',
    fontSize: 14,
    fontWeight: '600',
  },
});
