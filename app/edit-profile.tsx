import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../components/ThemeContext';
import { supabase } from '../supabase/client';
import CustomAlert from '../components/CustomAlert';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

export default function EditProfile() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertType, setAlertType] = useState<'success' | 'error'>('success');
  const [alertTitle, setAlertTitle] = useState('');

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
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

  const showAlert = (type: 'success' | 'error', title: string) => {
    setAlertType(type);
    setAlertTitle(title);
    setAlertVisible(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({
        data: { name, phone }
      });
      
      if (error) throw error;
      
      showAlert('success', t('editProfile.success'));
      
      // Navigate back to profile screen after a short delay
      setTimeout(() => {
        router.back();
      }, 1500);
    } catch (error) {
      console.error('Error updating profile:', error);
      showAlert('error', t('editProfile.error'));
      setSaving(false);
    }
  };

  const handleBack = () => {
    router.back();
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
          <TouchableOpacity 
            style={styles.backButton}
            onPress={handleBack}
          >
            <MaterialCommunityIcons name="arrow-left" size={24} color="#ffffff" />
          </TouchableOpacity>
          <Text style={styles.pageTitle}>{t('headers.editProfile')}</Text>
        </View>
        
        <View style={styles.contentContainer}>
          {/* Profile Icon */}
          <View style={styles.profileIconContainer}>
            <MaterialCommunityIcons name="account-circle" color={theme.accent} size={100} />
          </View>

          {/* Editable Fields */}
          <View style={[styles.cardContainer, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.sectionLabel, { color: theme.white }]}>{t('profile.name')}</Text>
            <TextInput
              style={[
                styles.input, 
                { 
                  backgroundColor: theme.background,
                  color: theme.white, 
                  borderColor: theme.border,
                }
              ]}
              value={name}
              onChangeText={setName}
              placeholder={t('editProfile.namePlaceholder')}
              placeholderTextColor={theme.muted}
            />
          </View>

          <View style={[styles.cardContainer, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.sectionLabel, { color: theme.white }]}>{t('profile.phone')}</Text>
            <TextInput
              style={[
                styles.input, 
                { 
                  backgroundColor: theme.background,
                  color: theme.white, 
                  borderColor: theme.border,
                }
              ]}
              value={phone}
              onChangeText={setPhone}
              placeholder={t('editProfile.phonePlaceholder')}
              placeholderTextColor={theme.muted}
              keyboardType="phone-pad"
            />
          </View>

          {/* Save Button */}
          <TouchableOpacity
            style={[styles.button, styles.saveButton, { backgroundColor: theme.accent }]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.buttonText}>{t('buttons.save')}</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Custom Alert Modal */}
      <CustomAlert
        visible={alertVisible}
        type={alertType}
        title={alertTitle}
        onClose={() => setAlertVisible(false)}
      />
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
    paddingBottom: 24,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: 16,
    padding: 4,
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
  input: {
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    borderWidth: 1,
    marginTop: 4,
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
  saveButton: {
    marginTop: 24,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
});
