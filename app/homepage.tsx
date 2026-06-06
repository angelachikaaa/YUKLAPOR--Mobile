import React, { useEffect, useState, useCallback } from 'react';
import { ActivityIndicator, Image, ScrollView, StatusBar, Text, TouchableOpacity, View, Alert, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';

// ─── Config ───────────────────────────────────────────────────────────────────
// GANTI DENGAN IP KOMPUTER ANDA!
// Untuk Android Emulator: 10.0.2.2
// Untuk iOS Simulator: localhost
// Untuk device fisik: IP komputer (contoh: 192.168.100.9)
const BASE_URL = 'http://localhost:3000/api';

// ─── fetch helper dengan JWT ──────────────────────────────────────────────────
async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await AsyncStorage.getItem('token');

  const headers: Record<string, string> = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers as Record<string, string>),
  };

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });

  if (res.status === 401) {
    await AsyncStorage.multiRemove(['token', 'user']);
    throw new Error('Sesi Anda telah berakhir. Silakan login kembali.');
  }

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw { status: res.status, message: errBody?.message || res.statusText };
  }

  if (res.status === 204) return null as T;

  return res.json() as Promise<T>;
}

// ─── Laporan API Helpers ──────────────────────────────────────────────────────
export const laporanApi = {
  getAll: () => apiFetch<Laporan[]>('/laporan'),
  getById: (id: string) => apiFetch<Laporan>(`/laporan/${id}`),
  create: (payload: FormData | Record<string, unknown>) =>
    apiFetch<Laporan>('/laporan', {
      method: 'POST',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),
  update: (id: string, payload: Partial<Laporan>) =>
    apiFetch<Laporan>(`/laporan/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  remove: (id: string) => apiFetch<null>(`/laporan/${id}`, { method: 'DELETE' }),
};

// ─── Types ────────────────────────────────────────────────────────────────────
const kategoriList: string[] = ['Infrastruktur', 'Kebersihan', 'Keamanan', 'Pelayanan Publik', 'Lainnya'];

interface Laporan {
  id: string;
  judul: string;
  kategori?: string;
  status: 'pending' | 'diproses' | 'selesai';
  deskripsi?: string;
  image_url?: string;
  username?: string;
  lokasi?: string;
  user_id?: string | number;
  created_at?: string;
}

interface User {
  id: string | number;
  username: string;
  email?: string;
  role?: string;
}

// ─── Status timeline config ───────────────────────────────────────────────────
const STATUS_STEPS = [
  { key: 'pending', label: 'Laporan Dikirim', desc: 'Laporan Anda telah berhasil diterima sistem' },
  { key: 'diproses', label: 'Sedang Diproses', desc: 'Admin sedang meninjau dan menangani laporan Anda' },
  { key: 'selesai', label: 'Selesai', desc: 'Laporan Anda telah berhasil ditangani' },
];

function getStepIndex(status: string) {
  if (status === 'pending') return 0;
  if (status === 'diproses') return 1;
  if (status === 'selesai') return 2;
  return 0;
}

function statusBadgeClass(status: string) {
  if (status === 'selesai') return { bg: 'bg-green-50 border border-green-200', text: 'text-green-700' };
  if (status === 'diproses') return { bg: 'bg-blue-50 border border-blue-200', text: 'text-blue-700' };
  return { bg: 'bg-amber-50 border border-amber-200', text: 'text-amber-700' };
}

function statusDotClass(status: string) {
  if (status === 'selesai') return 'bg-green-400';
  if (status === 'diproses') return 'bg-blue-400';
  return 'bg-amber-400';
}

function statusLabel(status: string) {
  if (status === 'pending') return 'Menunggu';
  if (status === 'diproses') return 'Diproses';
  return 'Selesai';
}

// ─── LaporanTracking ──────────────────────────────────────────────────────────
function LaporanTracking({ laporan }: { laporan: Laporan[] }) {
  const router = useRouter();
  const [expanded, setExpanded] = useState<string | null>(null);

  if (!laporan.length) {
    return (
      <View className="items-center py-8">
        <View className="w-16 h-16 bg-pink-100 rounded-2xl items-center justify-center mb-3">
          <Feather name="file-text" size={32} color="#f9a8d4" />
        </View>
        <Text className="text-sm font-semibold text-pink-400">Belum ada laporan</Text>
        <TouchableOpacity onPress={() => router.push('/laporan')}>
          <Text className="text-xs font-bold text-pink-500 mt-2">+ Buat laporan pertama</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View className="gap-3">
      {laporan.map((lap) => {
        const stepIndex = getStepIndex(lap.status);
        const isOpen = expanded === lap.id;
        const badge = statusBadgeClass(lap.status);
        const isCompleted = lap.status === 'selesai';

        return (
          <View key={lap.id} className={`border rounded-2xl overflow-hidden bg-white ${isCompleted ? 'border-green-200' : 'border-pink-100'}`}>
            <TouchableOpacity className="flex-row items-center justify-between px-4 py-3" onPress={() => setExpanded(isOpen ? null : lap.id)} activeOpacity={0.7}>
              <View className="flex-row items-center gap-3 flex-1 min-w-0">
                <View className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${statusDotClass(lap.status)}`} />
                <View className="flex-1 min-w-0">
                  <View className="flex-row items-center gap-1">
                    {isCompleted && <Feather name="check-circle" size={14} color="#10b981" />}
                    <Text className="text-sm font-semibold text-pink-800" numberOfLines={1}>
                      {lap.judul}
                    </Text>
                  </View>
                  <Text className="text-xs text-pink-400">{lap.kategori || 'Tanpa Kategori'}</Text>
                </View>
              </View>
              <View className="flex-row items-center gap-2 flex-shrink-0 ml-3">
                <View className={`rounded-full px-2.5 py-1 ${badge.bg}`}>
                  <Text className={`text-xs font-bold ${badge.text}`}>{statusLabel(lap.status)}</Text>
                </View>
                <Feather name={isOpen ? 'chevron-up' : 'chevron-down'} size={14} color="#f9a8d4" />
              </View>
            </TouchableOpacity>

            {isOpen && (
              <View className="px-4 pb-4 border-t border-pink-50">
                <View className="flex-row gap-1 my-4">
                  {STATUS_STEPS.map((step, i) => (
                    <View key={step.key} className={`flex-1 h-1.5 rounded-full ${i <= stepIndex ? 'bg-pink-400' : 'bg-pink-100'}`} />
                  ))}
                </View>
                <View className="gap-3">
                  {STATUS_STEPS.map((step, i) => {
                    const isDone = i < stepIndex;
                    const isCurrent = i === stepIndex;
                    return (
                      <View key={step.key} className="flex-row items-start gap-3">
                        <View className={`w-8 h-8 rounded-full items-center justify-center flex-shrink-0 ${isDone ? 'bg-green-100' : isCurrent ? 'bg-pink-500' : 'bg-pink-50'}`}>
                          {isDone ? <Feather name="check" size={16} color="#10b981" /> : isCurrent ? <View className="w-2 h-2 rounded-full bg-white" /> : <View className="w-2 h-2 rounded-full bg-pink-200" />}
                        </View>
                        <View className="flex-1 pt-0.5">
                          <View className="flex-row items-center gap-2 flex-wrap">
                            <Text className={`text-sm font-semibold ${isDone ? 'text-green-600' : isCurrent ? 'text-pink-700' : 'text-pink-200'}`}>{step.label}</Text>
                            {isCurrent && (
                              <View className="bg-pink-100 rounded-full px-2 py-0.5">
                                <Text className="text-xs font-bold text-pink-500">Saat ini</Text>
                              </View>
                            )}
                          </View>
                          <Text className={`text-xs mt-0.5 ${i > stepIndex ? 'text-pink-200' : 'text-pink-400'}`}>{step.desc}</Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
                <TouchableOpacity className="mt-4 flex-row items-center justify-center gap-2 w-full py-2 rounded-xl border border-pink-200" onPress={() => router.push({ pathname: '/detaillaporan', params: { id: lap.id } })}>
                  <Text className="text-pink-500 text-xs font-semibold">Lihat Detail Laporan</Text>
                  <Feather name="arrow-right" size={12} color="#ec4899" />
                </TouchableOpacity>
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

// ─── Profile Dropdown Component ───────────────────────────────────────────────
function ProfileSection({ user, onLogout }: { user: User | null; onLogout: () => void }) {
  const [showMenu, setShowMenu] = useState(false);

  return (
    <View className="relative">
      <TouchableOpacity className="flex-row items-center gap-2 bg-pink-200 px-3 py-2 rounded-full" onPress={() => setShowMenu(!showMenu)} activeOpacity={0.7}>
        <View className="w-7 h-7 rounded-full bg-pink-500 items-center justify-center">
          <Text className="text-white text-sm font-bold">{user?.username?.[0]?.toUpperCase() || 'U'}</Text>
        </View>
        <Text className="text-pink-700 text-sm font-semibold">{user?.username || 'User'}</Text>
        <Feather name={showMenu ? 'chevron-up' : 'chevron-down'} size={16} color="#ec4899" />
      </TouchableOpacity>

      {showMenu && (
        <>
          <TouchableOpacity
            className="absolute top-12 right-0 bg-white rounded-xl shadow-lg border border-pink-100 w-40 z-10"
            onPress={() => {
              setShowMenu(false);
              onLogout();
            }}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center gap-3 px-4 py-3">
              <Feather name="log-out" size={18} color="#f87171" />
              <Text className="text-red-500 text-sm font-semibold">Logout</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity className="absolute inset-0" onPress={() => setShowMenu(false)} activeOpacity={1} />
        </>
      )}
    </View>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function HomePage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState({ total: 0, proses: 0, selesai: 0 });
  const [myLaporan, setMyLaporan] = useState<Laporan[]>([]);
  const [laporanList, setLaporanList] = useState<Laporan[]>([]);
  const [loadingLaporan, setLoadingLaporan] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedKategori, setSelectedKategori] = useState('Semua');
  const [error, setError] = useState<string | null>(null);

  // Load user data
  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const stored = await AsyncStorage.getItem('user');
      if (stored) {
        setUser(JSON.parse(stored));
      }
      fetchLaporan();
    } catch (error) {
      console.error('Load user error:', error);
    }
  };

  const fetchLaporan = async () => {
    try {
      setLoadingLaporan(true);
      setError(null);

      const allData = await laporanApi.getAll();
      setLaporanList(allData);

      const stored = await AsyncStorage.getItem('user');
      const currentUser = stored ? JSON.parse(stored) : null;

      if (currentUser) {
        const laporanUser = allData.filter((l) => String(l.user_id) === String(currentUser.id));
        setMyLaporan(laporanUser);
        setStats({
          total: laporanUser.length,
          proses: laporanUser.filter((l) => l.status === 'diproses').length,
          selesai: laporanUser.filter((l) => l.status === 'selesai').length,
        });
      }
    } catch (err: any) {
      const msg = err?.message || 'Gagal memuat data. Periksa koneksi Anda.';
      setError(msg);
      console.error('[fetchLaporan]', err);

      if (err?.message?.includes('Sesi Anda telah berakhir')) {
        router.replace('/login');
      }
    } finally {
      setLoadingLaporan(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchLaporan();
  };

  // Refresh data when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      fetchLaporan();
    }, []),
  );

  const handleLogout = async () => {
    Alert.alert('Konfirmasi Logout', 'Apakah Anda yakin ingin keluar?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await AsyncStorage.multiRemove(['token', 'user']);
          router.replace('/login');
        },
      },
    ]);
  };

  const filteredLaporan = selectedKategori === 'Semua' ? laporanList : laporanList.filter((lap) => lap.kategori?.toLowerCase() === selectedKategori.toLowerCase());

  const allKategori = ['Semua', ...kategoriList];

  return (
    <SafeAreaView className="flex-1 bg-pink-50">
      <StatusBar barStyle="dark-content" backgroundColor="#fce7f3" />
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#ec4899']} tintColor="#ec4899" />}>
        <View className="flex-1">
          {/* Hero Section */}
          <View className="bg-pink-100 border-b border-pink-200 px-5 pt-8 pb-7 gap-4">
            <View className="flex-row justify-between items-center">
              <View className="self-start bg-pink-200 rounded-full px-3 py-1">
                <Text className="text-pink-600 text-xs font-bold">Sistem Pelaporan Digital</Text>
              </View>
              <ProfileSection user={user} onLogout={handleLogout} />
            </View>

            <Text className="text-3xl font-extrabold text-pink-800 leading-tight">
              Halo, {user?.username || 'User'}
              {'\n'}
              <Text className="text-pink-500">Laporkan masalah sekarang</Text>
            </Text>

            <Text className="text-pink-500 text-base leading-relaxed">Platform pelaporan yang mudah, cepat, dan transparan. Pantau proses laporan secara real-time.</Text>

            <View className="flex-row gap-3 flex-wrap">
              <TouchableOpacity className="flex-row items-center gap-2 bg-pink-500 px-6 py-3 rounded-xl shadow-sm" onPress={() => router.push('/laporan')} activeOpacity={0.85}>
                <Feather name="plus" size={16} color="#ffffff" />
                <Text className="text-white font-bold text-sm">Tambah Laporan</Text>
              </TouchableOpacity>
            </View>

            {/* Stats card */}
            <View className="bg-white border border-pink-200 rounded-3xl p-5 shadow-sm">
              <Text className="text-pink-400 text-xs font-bold mb-4 uppercase tracking-widest">Laporan Saya</Text>
              <View className="flex-row gap-3">
                {[
                  { label: 'Total', value: stats.total, bg: 'bg-pink-50', text: 'text-pink-700' },
                  { label: 'Proses', value: stats.proses, bg: 'bg-pink-100', text: 'text-pink-600' },
                  { label: 'Selesai', value: stats.selesai, bg: 'bg-pink-200', text: 'text-pink-800' },
                ].map((s) => (
                  <View key={s.label} className={`flex-1 ${s.bg} rounded-2xl p-3 items-center`}>
                    <Text className={`${s.text} text-2xl font-extrabold leading-none`}>{s.value}</Text>
                    <Text className="text-pink-400 text-xs mt-1">{s.label}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>

          {/* Tracking Laporan Saya */}
          <View className="px-4 py-8">
            <View className="flex-row justify-between items-start mb-6">
              <View className="flex-1 mr-3">
                <View className="self-start bg-pink-100 rounded-full px-3 py-1 mb-1">
                  <Text className="text-pink-500 text-xs font-bold uppercase tracking-widest">Tracking</Text>
                </View>
                <Text className="text-2xl font-bold text-pink-800">Status Laporan Saya</Text>
                <Text className="text-sm text-pink-400 mt-1">Pantau proses laporan Anda seperti tracking paket</Text>
              </View>
              <TouchableOpacity className="bg-pink-500 px-4 py-2.5 rounded-xl shadow-sm" onPress={() => router.push('/laporan')}>
                <Feather name="plus" size={14} color="#ffffff" />
              </TouchableOpacity>
            </View>

            <View className="bg-white rounded-3xl border border-pink-100 shadow-sm p-5">{loadingLaporan && !refreshing ? <ActivityIndicator color="#ec4899" className="py-8" /> : <LaporanTracking laporan={myLaporan} />}</View>
          </View>

          {/* Laporan Terbaru */}
          <View className="px-4 pb-8">
            <View className="flex-row justify-between items-start mb-4">
              <View className="flex-1 mr-3">
                <Text className="text-2xl font-bold text-pink-800">Laporan Terbaru</Text>
                <Text className="text-sm text-pink-400">Lihat laporan yang dibuat pengguna lain</Text>
              </View>
              <TouchableOpacity className="bg-pink-500 px-4 py-2.5 rounded-xl shadow-sm" onPress={() => router.push('/laporan')}>
                <Feather name="plus" size={14} color="#ffffff" />
              </TouchableOpacity>
            </View>

            {/* Kategori chips */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 12 }}>
              {allKategori.map((kat) => (
                <TouchableOpacity key={kat} className={`rounded-full px-4 py-1.5 border ${selectedKategori === kat ? 'bg-pink-500 border-pink-500' : 'bg-white border-pink-200'}`} onPress={() => setSelectedKategori(kat)}>
                  <Text className={`text-sm font-semibold ${selectedKategori === kat ? 'text-white' : 'text-pink-600'}`}>{kat}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Error state */}
            {error && (
              <View className="bg-red-50 border border-red-200 rounded-2xl px-4 py-3 mb-4 flex-row items-center justify-between">
                <Text className="text-red-500 text-xs flex-1 mr-2">{error}</Text>
                <TouchableOpacity onPress={fetchLaporan}>
                  <Text className="text-red-600 text-xs font-bold">Coba lagi</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Laporan list */}
            {loadingLaporan && !refreshing ? (
              <ActivityIndicator color="#ec4899" className="mt-6" />
            ) : filteredLaporan.length === 0 ? (
              <View className="items-center py-8">
                <Feather name="file-text" size={40} color="#fbcfe8" />
                <Text className="text-pink-400 text-sm mt-2">Tidak ada laporan pada kategori ini.</Text>
              </View>
            ) : (
              <View className="gap-4 mt-2">
                {filteredLaporan.map((lap) => {
                  const badge = statusBadgeClass(lap.status);
                  return (
                    <TouchableOpacity key={lap.id} className="bg-white rounded-2xl border border-pink-100 shadow-sm overflow-hidden" onPress={() => router.push({ pathname: '/detaillaporan', params: { id: lap.id } })} activeOpacity={0.85}>
                      {lap.image_url ? (
                        <Image source={{ uri: lap.image_url }} className="w-full h-40" resizeMode="cover" />
                      ) : (
                        <View className="w-full h-40 bg-pink-50 items-center justify-center">
                          <Feather name="image" size={40} color="#fbcfe8" />
                          <Text className="text-pink-300 text-sm font-semibold mt-1">Tidak ada foto</Text>
                        </View>
                      )}
                      <View className="p-4 gap-1.5">
                        <View className="flex-row items-center justify-between">
                          <Text className="text-xs font-bold text-pink-500 flex-1 mr-2" numberOfLines={1}>
                            {lap.kategori || 'Tanpa Kategori'}
                          </Text>
                          <View className={`rounded-full px-2 py-0.5 ${badge.bg}`}>
                            <Text className={`text-xs font-bold ${badge.text}`}>{statusLabel(lap.status)}</Text>
                          </View>
                        </View>
                        <View className="flex-row items-center gap-1">
                          {lap.status === 'selesai' && <Feather name="check-circle" size={14} color="#10b981" />}
                          <Text className="text-sm font-bold text-pink-800" numberOfLines={1}>
                            {lap.judul}
                          </Text>
                        </View>
                        <Text className="text-xs text-pink-400 leading-relaxed" numberOfLines={2}>
                          {lap.deskripsi}
                        </Text>
                        <View className="flex-row justify-between mt-2">
                          <View className="flex-row items-center gap-1">
                            <Feather name="user" size={10} color="#f9a8d4" />
                            <Text className="text-xs text-pink-400">{lap.username || 'Anonim'}</Text>
                          </View>
                          <View className="flex-row items-center gap-1">
                            <Feather name="map-pin" size={10} color="#f9a8d4" />
                            <Text className="text-xs text-pink-400">{lap.lokasi || '-'}</Text>
                          </View>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          {/* Cara Kerja */}
          <View className="px-4 pb-8">
            <View className="items-center mb-8">
              <Text className="text-pink-500 text-xs font-bold uppercase tracking-widest mb-1">Cara Kerja</Text>
              <Text className="text-2xl font-bold text-pink-800">3 Langkah Mudah</Text>
              <Text className="text-pink-400 text-sm mt-1">Proses pelaporan yang cepat dan transparan</Text>
              <View className="w-16 h-0.5 bg-pink-300 rounded-full mt-3" />
            </View>
            <View className="gap-4">
              {[
                { num: '1', title: 'Buat Laporan', desc: 'Isi formulir laporan dengan lengkap — judul, kategori, dan deskripsi kejadian.' },
                { num: '2', title: 'Laporan Diproses', desc: 'Tim admin akan meninjau dan memproses laporan Anda secepatnya.' },
                { num: '3', title: 'Pantau Status', desc: 'Lacak perkembangan laporan Anda secara real-time.' },
              ].map((step) => (
                <View key={step.num} className="relative bg-white rounded-2xl border border-pink-100 shadow-sm p-5 flex-row items-start gap-4">
                  <View className="w-11 h-11 rounded-xl bg-pink-400 items-center justify-center">
                    <Text className="text-xl font-bold text-white">{step.num}</Text>
                  </View>
                  <View className="flex-1">
                    <Text className="text-sm font-bold text-pink-800 mb-1">{step.title}</Text>
                    <Text className="text-xs text-pink-400 leading-relaxed">{step.desc}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>

          {/* Features */}
          <View className="bg-white border-y border-pink-100 py-10 px-4">
            <View className="items-center mb-8">
              <Text className="text-pink-500 text-xs font-bold uppercase tracking-widest mb-1">Keunggulan</Text>
              <Text className="text-2xl font-bold text-pink-800">Mengapa Memilih Kami?</Text>
              <View className="w-16 h-0.5 bg-pink-300 rounded-full mt-3" />
            </View>
            <View className="flex-row flex-wrap gap-4">
              {[
                { title: 'Mudah Digunakan', desc: 'Antarmuka yang sederhana dan intuitif untuk semua kalangan.' },
                { title: 'Aman & Terpercaya', desc: 'Data laporan Anda dijaga dengan keamanan tingkat tinggi.' },
                { title: 'Notifikasi Real-time', desc: 'Dapatkan update status laporan langsung ke akun Anda.' },
                { title: 'Lacak Progres', desc: 'Pantau setiap tahapan proses laporan secara transparan.' },
              ].map((f) => (
                <View key={f.title} className="flex-1 min-w-[45%] border border-pink-100 rounded-2xl p-4 gap-2">
                  <Text className="text-sm font-bold text-pink-800">{f.title}</Text>
                  <Text className="text-xs text-pink-400 leading-relaxed">{f.desc}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Footer */}
        <View className="border-t border-pink-100 bg-white px-5 py-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Feather name="file-text" size={16} color="#ec4899" />
              <Text className="text-sm font-bold text-pink-500">YUKLapor!</Text>
            </View>
            <Text className="text-xs text-pink-300">©️ {new Date().getFullYear()} YUKLapor!</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
