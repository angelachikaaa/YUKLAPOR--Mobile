import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import React, { useState, useRef } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, TouchableOpacity, View, Animated } from 'react-native';
import { Feather } from '@expo/vector-icons';

const API_BASE_URL = 'http://localhost:8080/api';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

  // Animasi tombol
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const animPress = () => {
    Animated.sequence([Animated.timing(scaleAnim, { toValue: 0.97, duration: 80, useNativeDriver: false }), Animated.timing(scaleAnim, { toValue: 1, duration: 80, useNativeDriver: false })]).start();
  };

  async function handleLogin() {
    // Validasi input
    if (!email.trim()) {
      Alert.alert('Peringatan', 'Email harus diisi');
      return;
    }
    if (!password.trim()) {
      Alert.alert('Peringatan', 'Password harus diisi');
      return;
    }

    animPress();
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || 'Login gagal');
      }

      // Pastikan data.user ada
      if (!data.user || !data.token) {
        throw new Error('Response tidak valid dari server');
      }

      const token = data.token;
      const role = data.user.role;

      // CEK: HANYA USER BIASA YANG BOLEH LOGIN DI SINI
      if (role === 'admin' || role === 'super_admin') {
        Alert.alert('Akses Ditolak', 'Admin/Super Admin tidak dapat login melalui aplikasi ini. Silakan gunakan web dashboard.');
        setLoading(false);
        return;
      }

      // Pastikan role adalah 'user'
      if (role !== 'user') {
        Alert.alert('Akses Ditolak', 'Akun Anda tidak memiliki akses ke aplikasi ini.');
        setLoading(false);
        return;
      }

      // Simpan ke AsyncStorage
      await AsyncStorage.setItem('token', token);
      await AsyncStorage.setItem('role', role);
      await AsyncStorage.setItem('user', JSON.stringify(data.user));

      console.log('Login berhasil! Role:', role);
      console.log('Token tersimpan:', token.substring(0, 20) + '...');

      // Redirect ke homepage user
      router.replace('/homepage');
    } catch (err: any) {
      console.error('Login error:', err);
      Alert.alert('Login Gagal', err.message || 'Terjadi kesalahan. Periksa koneksi internet Anda.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView className="flex-1 bg-pink-50" behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}>
      {/* Decorative blobs */}
      <View className="absolute -top-16 -right-16 w-60 h-60 rounded-full bg-pink-200 opacity-40" />
      <View className="absolute -bottom-10 -left-10 w-44 h-44 rounded-full bg-pink-100 opacity-40" />

      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center' }} className="px-4 py-10" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {/* Card */}
        <View className="w-full max-w-[420px] bg-white rounded-3xl px-7 py-9 border border-pink-100 shadow-lg shadow-pink-100/30">
          {/* Header */}
          <View className="items-center mb-6">
            <View className="w-16 h-16 bg-gradient-to-br from-pink-400 to-pink-500 rounded-2xl items-center justify-center mb-3 shadow-md shadow-pink-200">
              <Feather name="user" size={28} color="#ffffff" />
            </View>
            <Text className="text-2xl font-bold text-slate-800 tracking-tight">Masuk sebagai User</Text>
            <Text className="text-sm text-pink-400 mt-1">Akses untuk pengguna biasa</Text>
          </View>

          {/* Email Field */}
          <View className="mb-4">
            <Text className="text-[10px] font-bold text-pink-400 uppercase tracking-wider mb-1.5">Email</Text>
            <View className={`flex-row items-center border-[1.5px] rounded-xl px-3 py-3 gap-2 ${emailFocused ? 'border-pink-400 bg-white' : 'border-pink-100 bg-pink-50'}`}>
              <Feather name="mail" size={18} color={emailFocused ? '#ec4899' : '#f9a8d4'} />
              <TextInput
                className="flex-1 text-sm text-slate-700 p-0"
                placeholder="nama@email.com"
                placeholderTextColor="#fbcfe8"
                value={email}
                onChangeText={setEmail}
                onFocus={() => setEmailFocused(true)}
                onBlur={() => setEmailFocused(false)}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                editable={!loading}
              />
            </View>
          </View>

          {/* Password Field */}
          <View className="mb-3">
            <Text className="text-[10px] font-bold text-pink-400 uppercase tracking-wider mb-1.5">Password</Text>
            <View className={`flex-row items-center border-[1.5px] rounded-xl px-3 py-3 gap-2 ${passwordFocused ? 'border-pink-400 bg-white' : 'border-pink-100 bg-pink-50'}`}>
              <Feather name="lock" size={18} color={passwordFocused ? '#ec4899' : '#f9a8d4'} />
              <TextInput
                className="flex-1 text-sm text-slate-700 p-0"
                placeholder="Masukkan password"
                placeholderTextColor="#fbcfe8"
                value={password}
                onChangeText={setPassword}
                onFocus={() => setPasswordFocused(true)}
                onBlur={() => setPasswordFocused(false)}
                secureTextEntry={!showPassword}
                autoComplete="password"
                editable={!loading}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} activeOpacity={0.7} disabled={loading}>
                <Feather name={showPassword ? 'eye-off' : 'eye'} size={18} color="#f9a8d4" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Forgot Password */}
          <TouchableOpacity onPress={() => Alert.alert('Info', 'Fitur lupa password akan segera hadir')} activeOpacity={0.7} className="items-end mb-4" disabled={loading}>
            <Text className="text-xs text-pink-400">Lupa password?</Text>
          </TouchableOpacity>

          {/* Tombol Masuk */}
          <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
            <TouchableOpacity className={`bg-pink-500 rounded-xl py-3.5 items-center shadow-md shadow-pink-200 ${loading ? 'opacity-60' : ''}`} onPress={handleLogin} disabled={loading} activeOpacity={0.85}>
              {loading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <View className="flex-row items-center gap-2">
                  <Feather name="arrow-right" size={16} color="#ffffff" />
                  <Text className="text-white text-sm font-bold tracking-wide">Masuk</Text>
                </View>
              )}
            </TouchableOpacity>
          </Animated.View>

          {/* Daftar */}
          <View className="flex-row justify-center mt-5 pt-2">
            <Text className="text-xs text-pink-400">Belum punya akun? </Text>
            <TouchableOpacity onPress={() => router.push('/register')} activeOpacity={0.7} disabled={loading}>
              <Text className="text-xs font-bold text-pink-500">Daftar sekarang</Text>
            </TouchableOpacity>
          </View>

          {/* Pemisah */}
          <View className="flex-row items-center my-4">
            <View className="flex-1 h-px bg-pink-100" />
            <Text className="text-xs text-pink-300 mx-3">atau</Text>
            <View className="flex-1 h-px bg-pink-100" />
          </View>

          {/* Link untuk Admin Login */}
          <TouchableOpacity onPress={() => Alert.alert('Info', 'Admin harus login melalui web dashboard')} activeOpacity={0.7} className="items-center">
            <Text className="text-xs text-pink-400">
              Login sebagai Admin? <Text className="text-pink-500 font-bold">Klik di sini</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
