'use client';

import React, { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, KeyboardAvoidingView, Platform, Pressable, ScrollView, StatusBar, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';

// ─── Config ───────────────────────────────────────────────────────────────────

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8080/api';

// ─── Icons (Feather) ─────────────────────────────────────────────────────────

const IconUser = () => <Feather name="user" size={18} color="#f9a8d4" />;
const IconMail = () => <Feather name="mail" size={18} color="#f9a8d4" />;
const IconLock = () => <Feather name="lock" size={18} color="#f9a8d4" />;

// ─── InputField ───────────────────────────────────────────────────────────────

interface InputFieldProps {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (v: string) => void;
  icon: React.ReactNode;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address';
  autoComplete?: 'username' | 'email' | 'new-password' | 'password';
  textContentType?: 'username' | 'emailAddress' | 'newPassword' | 'password';
}

function InputField({ label, placeholder, value, onChangeText, icon, secureTextEntry = false, keyboardType = 'default', autoComplete, textContentType }: InputFieldProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View className="gap-1.5">
      <Text className="text-[10px] font-bold text-pink-400 uppercase tracking-wider mb-1.5">{label}</Text>
      <View className={['flex-row items-center gap-2 border-[1.5px] rounded-xl px-3', Platform.OS === 'ios' ? 'py-3' : 'py-2.5', focused ? 'border-pink-400 bg-white' : 'border-pink-100 bg-pink-50'].join(' ')}>
        {icon}
        <TextInput
          className="flex-1 text-sm text-slate-700"
          placeholder={placeholder}
          placeholderTextColor="#fbcfe8"
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete={autoComplete}
          textContentType={textContentType}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
      </View>
    </View>
  );
}

// ─── RegisterScreen ───────────────────────────────────────────────────────────

export default function RegisterScreen({ navigation }: { navigation?: any }) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // Button press scale animation
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const animPress = () => {
    Animated.sequence([Animated.timing(scaleAnim, { toValue: 0.97, duration: 80, useNativeDriver: false }), Animated.timing(scaleAnim, { toValue: 1, duration: 80, useNativeDriver: false })]).start();
  };

  async function handleRegister() {
    if (!username || !email || !password) {
      Alert.alert('Peringatan', 'Semua field harus diisi.');
      return;
    }
    animPress();
    setLoading(true);
    try {
      const res = await fetch(`${BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || 'Register gagal');
      Alert.alert('Berhasil', 'Register berhasil, silakan login!', [{ text: 'OK', onPress: () => navigation?.navigate('Login') }]);
    } catch (err: any) {
      Alert.alert('Gagal', err.message || 'Register gagal');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-pink-50" edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" backgroundColor="#fce7f3" />

      {/* Decorative blobs */}
      <View className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-pink-200 opacity-40" />
      <View className="absolute -bottom-16 -left-16 w-56 h-56 rounded-full bg-pink-100 opacity-40" />

      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }} className="px-5 py-8" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {/* Card */}
          <View className="bg-white rounded-3xl border border-pink-100 px-7 py-9 shadow-lg shadow-pink-100/30">
            {/* Header */}
            <View className="items-center mb-6">
              <View className="w-16 h-16 bg-gradient-to-br from-pink-400 to-pink-500 rounded-2xl items-center justify-center mb-3 shadow-md shadow-pink-200">
                <Feather name="user-plus" size={28} color="#ffffff" />
              </View>
              <Text className="text-2xl font-bold text-slate-800 tracking-tight">Buat Akun Baru</Text>
              <Text className="text-sm text-pink-400 mt-1">Daftar untuk mulai menggunakan layanan kami</Text>
            </View>

            {/* Form fields */}
            <View className="gap-4">
              <InputField label="USERNAME" placeholder="nama pengguna" value={username} onChangeText={setUsername} icon={<IconUser />} autoComplete="username" textContentType="username" />

              <InputField label="EMAIL" placeholder="nama@email.com" value={email} onChangeText={setEmail} icon={<IconMail />} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" />

              <InputField label="PASSWORD" placeholder="buat password" value={password} onChangeText={setPassword} icon={<IconLock />} secureTextEntry autoComplete="new-password" textContentType="newPassword" />

              {/* Submit */}
              <Animated.View style={{ transform: [{ scale: scaleAnim }] }} className="mt-2">
                <Pressable className={['bg-pink-500 rounded-xl py-3.5 items-center flex-row justify-center gap-2', 'shadow-md shadow-pink-200', loading ? 'opacity-60' : ''].join(' ')} onPress={handleRegister} disabled={loading}>
                  {loading ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <>
                      <Feather name="arrow-right" size={16} color="#ffffff" />
                      <Text className="text-white text-sm font-bold tracking-wide">Daftar</Text>
                    </>
                  )}
                </Pressable>
              </Animated.View>
            </View>

            {/* Login link */}
            <View className="flex-row justify-center mt-6 pt-2">
              <Text className="text-xs text-pink-400">Sudah punya akun? </Text>
              <Pressable onPress={() => navigation?.navigate('Login')}>
                <Text className="text-xs font-bold text-pink-500">Masuk sekarang</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
