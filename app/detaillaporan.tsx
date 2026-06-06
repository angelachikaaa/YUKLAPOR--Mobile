import React, { useEffect, useState, useRef } from 'react';
import { View, Text, ScrollView, TextInput, Image, ActivityIndicator, StatusBar, KeyboardAvoidingView, Platform, Alert, Animated, Pressable } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Feather } from '@expo/vector-icons';

// ─── Types ────────────────────────────────────────────────────────────────────
type StatusKey = 'pending' | 'diproses' | 'selesai';

type Laporan = {
  id: number;
  judul: string;
  deskripsi: string;
  kategori: string;
  status: StatusKey;
  lokasi: string;
  username: string;
  image_url: string | null;
  created_at: string;
};

type Komentar = {
  id: number;
  laporan_id: number;
  username: string;
  isi: string;
  created_at?: string;
};

// Definisi RootStackParamList untuk navigation
type RootStackParamList = {
  DetailLaporan: { id: number };
  Login: undefined;
  Homepage: undefined;
  Dashboard: undefined;
};

type DetailLaporanRouteProp = RouteProp<RootStackParamList, 'DetailLaporan'>;
type DetailLaporanNavigationProp = NativeStackNavigationProp<RootStackParamList, 'DetailLaporan'>;

// ─── Konfigurasi BASE_URL ─────────────────────────────────────────────────────
const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8080/api';

// ─── Icons (Feather) ─────────────────────────────────────────────────────────
const IconBack = () => <Feather name="chevron-left" size={20} color="#ec4899" />;
const IconTag = () => <Feather name="tag" size={12} color="#f9a8d4" />;
const IconUser = () => <Feather name="user" size={14} color="#f9a8d4" />;
const IconCalendar = () => <Feather name="calendar" size={14} color="#f9a8d4" />;
const IconChat = () => <Feather name="message-circle" size={18} color="#f9a8d4" />;
const IconSend = () => <Feather name="send" size={14} color="#ffffff" />;
const IconCamera = () => <Feather name="camera" size={32} color="#f9a8d4" />;
const IconEdit = () => <Feather name="edit-2" size={16} color="#f9a8d4" />;
const IconMapPin = () => <Feather name="map-pin" size={16} color="#f9a8d4" />;

// ─── Helper getToken dari AsyncStorage ─────────────────────────────────────────
const getToken = async (): Promise<string | null> => {
  try {
    const token = await AsyncStorage.getItem('token');
    return token;
  } catch (error) {
    console.error('Error getting token:', error);
    return null;
  }
};

// ─── Helper fetch dengan token ─────────────────────────────────────────────
async function apiFetch<T = unknown>(path: string, options: RequestInit = {}, retryCount = 0): Promise<{ ok: boolean; status: number; data: T | null }> {
  const token = await getToken();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const headers: Record<string, string> = {
      ...((options.headers as Record<string, string>) ?? {}),
    };

    // Jangan set Content-Type untuk FormData, biar fetch yang handle
    if (!(options.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(`${BASE_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers,
    });

    clearTimeout(timeoutId);

    if (res.status === 401 && retryCount === 0) {
      console.log('Token expired, attempting to refresh...');
      const refreshed = await refreshToken();
      if (refreshed) {
        return apiFetch<T>(path, options, retryCount + 1);
      }
    }

    let data: T | null = null;
    const contentType = res.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      try {
        data = await res.json();
      } catch (e) {
        console.error('JSON parse error:', e);
      }
    }

    return { ok: res.ok, status: res.status, data };
  } catch (error) {
    clearTimeout(timeoutId);
    console.error('Fetch error:', error);
    throw error;
  }
}

// ─── Function refresh token ────────────────────────────────────────────────
async function refreshToken(): Promise<boolean> {
  try {
    const refreshToken = await AsyncStorage.getItem('refreshToken');
    if (!refreshToken) return false;

    const response = await fetch(`${BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });

    if (response.ok) {
      const data = await response.json();
      await AsyncStorage.setItem('token', data.token);
      if (data.refreshToken) {
        await AsyncStorage.setItem('refreshToken', data.refreshToken);
      }
      return true;
    }
    return false;
  } catch (error) {
    console.error('Refresh token error:', error);
    return false;
  }
}

// ─── Status config ──────────────────────────────────────────────────────────────
const STATUS_CONFIG: Record<StatusKey, { label: string; dot: string; badge: string }> = {
  pending: {
    label: 'Pending',
    dot: 'bg-pink-400',
    badge: 'bg-pink-50 text-pink-600 border-pink-200',
  },
  diproses: {
    label: 'Diproses',
    dot: 'bg-pink-500',
    badge: 'bg-pink-100 text-pink-700 border-pink-300',
  },
  selesai: {
    label: 'Selesai',
    dot: 'bg-pink-600',
    badge: 'bg-pink-200 text-pink-800 border-pink-400',
  },
};

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function DetailLaporanScreen() {
  const navigation = useNavigation<DetailLaporanNavigationProp>();
  const route = useRoute<DetailLaporanRouteProp>();

  const id = route?.params?.id;

  const [laporan, setLaporan] = useState<Laporan | null>(null);
  const [komentar, setKomentar] = useState<Komentar[]>([]);
  const [isi, setIsi] = useState('');
  const [loadingKomentar, setLoadingKomentar] = useState(false);
  const [loadingPage, setLoadingPage] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Animasi untuk tombol submit
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const animPress = () => {
    Animated.sequence([Animated.timing(scaleAnim, { toValue: 0.97, duration: 80, useNativeDriver: false }), Animated.timing(scaleAnim, { toValue: 1, duration: 80, useNativeDriver: false })]).start();
  };

  async function fetchDetail(): Promise<void> {
    if (!id) {
      setError('ID laporan tidak valid');
      setLoadingPage(false);
      return;
    }

    try {
      console.log(`Fetching detail for ID: ${id}`);
      const { ok, data, status } = await apiFetch<Laporan>(`/laporan/${id}`);

      if (ok && data) {
        setLaporan(data);
        setError(null);
      } else if (status === 401) {
        setError('Sesi Anda telah berakhir. Silakan login kembali.');
        Alert.alert('Session Expired', 'Silakan login kembali', [{ text: 'Login', onPress: () => navigation.navigate('Login') }]);
      } else if (status === 404) {
        setError('Laporan tidak ditemukan');
      } else {
        setError('Gagal mengambil detail laporan');
      }
    } catch (err) {
      const errorMsg = err instanceof Error && err.name === 'AbortError' ? 'Koneksi timeout, periksa koneksi internet Anda' : 'Terjadi kesalahan jaringan. Pastikan server berjalan.';
      setError(errorMsg);
      Alert.alert('Error', errorMsg);
      console.error('Fetch detail error:', err);
    } finally {
      setLoadingPage(false);
    }
  }

  async function fetchKomentar(): Promise<void> {
    if (!id) return;

    try {
      const { ok, data, status } = await apiFetch<Komentar[]>(`/komentar/laporan/${id}`);
      if (ok && Array.isArray(data)) {
        setKomentar(data);
      } else if (status === 404) {
        setKomentar([]);
      }
    } catch (err) {
      console.error('Fetch komentar error:', err);
    }
  }

  async function handleKomentar(): Promise<void> {
    if (!isi.trim()) return;
    if (!id) {
      Alert.alert('Error', 'ID laporan tidak valid');
      return;
    }

    animPress();
    setLoadingKomentar(true);

    try {
      // Ambil user info untuk username
      const userStr = await AsyncStorage.getItem('user');
      const user = userStr ? JSON.parse(userStr) : null;
      const username = user?.username || 'Anonymous';

      const requestBody = {
        laporan_id: id,
        isi: isi.trim(),
        username: username,
      };

      console.log('Mengirim komentar:', requestBody);

      const { ok, data, status } = await apiFetch<{ message?: string; komentar?: Komentar }>('/komentar', {
        method: 'POST',
        body: JSON.stringify(requestBody),
      });

      if (ok) {
        setIsi('');
        await fetchKomentar();
        Alert.alert('Berhasil', 'Komentar berhasil dikirim');
      } else if (status === 401) {
        Alert.alert('Session Expired', 'Silakan login kembali', [{ text: 'Login', onPress: () => navigation.navigate('Login') }]);
      } else {
        Alert.alert('Error', data?.message ?? 'Gagal kirim komentar');
      }
    } catch (err) {
      console.error('Post komentar error:', err);
      Alert.alert('Error', 'Terjadi kesalahan jaringan');
    } finally {
      setLoadingKomentar(false);
    }
  }

  useEffect(() => {
    if (!id) {
      Alert.alert('Error', 'ID laporan tidak ditemukan', [{ text: 'Kembali', onPress: () => navigation.goBack() }]);
      setLoadingPage(false);
      return;
    }

    fetchDetail();
    fetchKomentar();
  }, [id]);

  // Error state
  if (error) {
    return (
      <View className="flex-1 bg-pink-50">
        <StatusBar barStyle="dark-content" backgroundColor="#fce7f3" />
        <View className="flex-1 items-center justify-center p-6">
          <View className="w-20 h-20 bg-pink-100 rounded-2xl items-center justify-center mb-4">
            <Feather name="alert-triangle" size={40} color="#f9a8d4" />
          </View>
          <Text className="text-base text-pink-600 text-center mb-4">{error}</Text>
          <Pressable
            onPress={() => {
              setError(null);
              setLoadingPage(true);
              fetchDetail();
            }}
            className="bg-pink-500 px-6 py-3 rounded-xl shadow-md shadow-pink-200"
          >
            <Text className="text-white font-semibold">Coba Lagi</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // Loading state
  if (loadingPage || !laporan) {
    return (
      <View className="flex-1 bg-pink-50">
        <StatusBar barStyle="dark-content" backgroundColor="#fce7f3" />
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#ec4899" />
          <Text className="text-xs text-pink-400 mt-3 font-medium">Memuat data...</Text>
        </View>
      </View>
    );
  }

  const formattedDate = new Date(laporan.created_at).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const cfg = STATUS_CONFIG[laporan.status] ?? STATUS_CONFIG.pending;

  return (
    <View className="flex-1 bg-pink-50">
      <StatusBar barStyle="dark-content" backgroundColor="#fce7f3" />

      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {/* ── Header ──────────────────────────────────────────────────── */}
          <View className="bg-pink-100 border-b border-pink-200 px-6 pt-12 pb-14">
            <Pressable className="flex-row items-center gap-1 mb-3" onPress={() => navigation.goBack()}>
              <IconBack />
              <Text className="text-pink-500 text-xs font-semibold">Kembali</Text>
            </Pressable>

            <Text className="text-pink-800 text-2xl font-bold tracking-tight">Detail Laporan</Text>
            <Text className="text-pink-400 text-sm mt-1">Lihat informasi lengkap laporan</Text>
          </View>

          {/* ── Card Form ───────────────────────────────────────────────── */}
          <View className="mx-4 -mt-8 mb-4 bg-white rounded-3xl border border-pink-100 p-6 shadow-sm shadow-pink-100">
            <View className="gap-5">
              {/* Badges */}
              <View className="flex-row flex-wrap gap-2">
                <View className="flex-row items-center gap-1 bg-pink-50 border border-pink-200 rounded-full px-3 py-1.5">
                  <IconTag />
                  <Text className="text-[10px] font-bold text-pink-500 uppercase tracking-wider ml-1">{laporan.kategori}</Text>
                </View>
                <View className={`flex-row items-center gap-1.5 border rounded-full px-3 py-1.5 ${cfg.badge}`}>
                  <View className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
                  <Text className="text-[10px] font-bold uppercase tracking-wider">{cfg.label}</Text>
                </View>
              </View>

              {/* Image */}
              {laporan.image_url ? (
                <View className="rounded-2xl overflow-hidden border-[1.5px] border-pink-200">
                  <Image source={{ uri: laporan.image_url }} className="w-full h-56" resizeMode="cover" />
                  <View className="absolute bottom-0 left-0 right-0 bg-black/40 px-3 py-2">
                    <Text className="text-white text-xs font-medium">Foto Pendukung</Text>
                  </View>
                </View>
              ) : (
                <View className="items-center justify-center border-[1.5px] border-dashed border-pink-200 bg-pink-50 rounded-2xl py-12">
                  <IconCamera />
                  <Text className="text-[11px] text-pink-300 mt-2">Tidak ada foto pendukung</Text>
                </View>
              )}

              {/* Judul */}
              <View>
                <Text className="text-[10px] font-bold text-pink-400 uppercase tracking-widest mb-1.5">Judul Laporan</Text>
                <View className="flex-row items-center gap-2 border-[1.5px] border-pink-100 bg-pink-50 rounded-xl px-3 py-2.5">
                  <IconEdit />
                  <Text className="flex-1 text-sm text-slate-700 font-semibold">{laporan.judul}</Text>
                </View>
              </View>

              {/* Lokasi */}
              <View>
                <Text className="text-[10px] font-bold text-pink-400 uppercase tracking-widest mb-1.5">Lokasi Kejadian</Text>
                <View className="flex-row items-center gap-2 border-[1.5px] border-pink-100 bg-pink-50 rounded-xl px-3 py-2.5">
                  <IconMapPin />
                  <Text className="flex-1 text-sm text-slate-700">{laporan.lokasi}</Text>
                </View>
              </View>

              {/* Pelapor & Tanggal */}
              <View className="flex-row gap-3">
                <View className="flex-1">
                  <Text className="text-[10px] font-bold text-pink-400 uppercase tracking-widest mb-1.5">Dilaporkan Oleh</Text>
                  <View className="flex-row items-center gap-2 border-[1.5px] border-pink-100 bg-pink-50 rounded-xl px-3 py-2.5">
                    <IconUser />
                    <Text className="flex-1 text-sm text-slate-700">{laporan.username}</Text>
                  </View>
                </View>
                <View className="flex-1">
                  <Text className="text-[10px] font-bold text-pink-400 uppercase tracking-widest mb-1.5">Tanggal</Text>
                  <View className="flex-row items-center gap-2 border-[1.5px] border-pink-100 bg-pink-50 rounded-xl px-3 py-2.5">
                    <IconCalendar />
                    <Text className="flex-1 text-sm text-slate-700">{formattedDate}</Text>
                  </View>
                </View>
              </View>

              {/* Deskripsi */}
              <View>
                <Text className="text-[10px] font-bold text-pink-400 uppercase tracking-widest mb-1.5">Deskripsi Laporan</Text>
                <View className="border-[1.5px] border-pink-100 bg-pink-50 rounded-xl px-3 py-2.5">
                  <Text className="text-sm text-slate-700 leading-relaxed">{laporan.deskripsi}</Text>
                </View>
              </View>
            </View>
          </View>

          {/* ── Komentar Card ───────────────────────────────────────────── */}
          <View className="mx-4 mb-8 bg-white rounded-3xl border border-pink-100 p-6 shadow-sm shadow-pink-100">
            <View className="flex-row items-center gap-2 mb-4 pb-2 border-b border-pink-100">
              <IconChat />
              <Text className="text-sm font-bold text-pink-600 uppercase tracking-wider">Komentar</Text>
              <View className="ml-auto bg-pink-50 border border-pink-200 rounded-full px-2 py-0.5">
                <Text className="text-[10px] font-semibold text-pink-500">{komentar.length}</Text>
              </View>
            </View>

            {komentar.length === 0 ? (
              <View className="items-center py-12">
                <View className="w-16 h-16 bg-pink-100 rounded-2xl items-center justify-center mb-3">
                  <Feather name="message-circle" size={32} color="#f9a8d4" />
                </View>
                <Text className="text-sm text-pink-400 font-medium">Belum ada komentar</Text>
                <Text className="text-xs text-pink-300 mt-1">Jadilah yang pertama berkomentar</Text>
              </View>
            ) : (
              <View className="gap-3 mb-5">
                {komentar.map((k) => (
                  <View key={k.id} className="bg-pink-50 border border-pink-100 rounded-xl p-3">
                    <View className="flex-row items-center gap-2 mb-1">
                      <View className="w-6 h-6 rounded-full bg-pink-200 items-center justify-center">
                        <Text className="text-[10px] font-bold text-pink-600">{k.username?.[0]?.toUpperCase() || '?'}</Text>
                      </View>
                      <Text className="text-xs font-semibold text-pink-600">{k.username}</Text>
                    </View>
                    <Text className="text-sm text-slate-600 leading-relaxed ml-8">{k.isi}</Text>
                  </View>
                ))}
              </View>
            )}

            <View className="h-px bg-pink-100 my-4" />

            <View>
              <Text className="text-[10px] font-bold text-pink-400 uppercase tracking-widest mb-1.5">Tambahkan Komentar</Text>
              <View className="border-[1.5px] border-pink-100 bg-pink-50 rounded-xl px-3 py-2.5">
                <TextInput placeholder="Tulis komentar Anda di sini..." placeholderTextColor="#fbcfe8" value={isi} onChangeText={setIsi} multiline numberOfLines={3} textAlignVertical="top" className="text-sm text-slate-700 min-h-[72px]" />
              </View>
              <Text className="text-[10px] text-pink-300 mt-1 text-right">{isi.length} karakter</Text>

              <Animated.View className="mt-3" style={{ transform: [{ scale: scaleAnim }] }}>
                <Pressable
                  onPress={handleKomentar}
                  disabled={loadingKomentar || !isi.trim()}
                  className={`flex-row items-center justify-center gap-2 bg-pink-500 rounded-xl py-3 shadow-md shadow-pink-200 ${loadingKomentar || !isi.trim() ? 'opacity-60' : ''}`}
                >
                  {loadingKomentar ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <>
                      <IconSend />
                      <Text className="text-white text-sm font-bold">Kirim Komentar</Text>
                    </>
                  )}
                </Pressable>
              </Animated.View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
