import { useState, useRef } from 'react';
import { View, Text, TextInput, ScrollView, Image, Alert, ActivityIndicator, Platform, KeyboardAvoidingView, Animated, TouchableOpacity, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import api from '@/lib/api';
import { kategoriList } from '@/lib/kategori';

// ─── Icons ────────────────────────────────────────────────────────────────────
const IconEdit = () => <Feather name="edit-2" size={16} color="#f9a8d4" />;
const IconLocation = () => <Feather name="map-pin" size={16} color="#f9a8d4" />;
const IconTag = () => <Feather name="tag" size={16} color="#f9a8d4" />;
const IconBack = () => <Feather name="chevron-left" size={16} color="#ec4899" />;
const IconSend = () => <Feather name="send" size={14} color="#ffffff" />;
const IconDesc = () => <Feather name="file-text" size={16} color="#f9a8d4" />;
const IconChevronDown = () => <Feather name="chevron-down" size={12} color="#f9a8d4" />;
const IconChevronUp = () => <Feather name="chevron-up" size={12} color="#f9a8d4" />;
const IconCheck = () => <Feather name="check" size={12} color="#ec4899" />;

// ─── InputField ───────────────────────────────────────────────────────────────
interface InputFieldProps {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (v: string) => void;
  icon: React.ReactNode;
  required?: boolean;
  keyboardType?: 'default' | 'email-address';
  multiline?: boolean;
  rows?: number;
}

function InputField({ label, placeholder, value, onChangeText, icon, required = false, keyboardType = 'default', multiline = false, rows = 1 }: InputFieldProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View className="gap-1.5">
      <Text className="text-[10px] font-bold text-pink-400 uppercase tracking-widest">
        {label} {required && <Text className="text-pink-400">*</Text>}
      </Text>
      <View className={['flex-row items-start gap-2 border-[1.5px] rounded-xl px-3', multiline ? 'py-3' : 'py-2.5', focused ? 'border-pink-400 bg-white' : 'border-pink-100 bg-pink-50'].join(' ')}>
        <View className="pt-0.5">{icon}</View>
        <TextInput
          className="flex-1 text-sm text-slate-700"
          placeholder={placeholder}
          placeholderTextColor="#fbcfe8"
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          autoCapitalize="none"
          autoCorrect={false}
          multiline={multiline}
          numberOfLines={multiline ? rows : 1}
          textAlignVertical={multiline ? 'top' : 'center'}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={multiline ? { minHeight: rows * 24 } : undefined}
        />
      </View>
    </View>
  );
}

// ─── CategoryPicker ──────────────────────────────────────────────────────────
interface CategoryPickerProps {
  value: string;
  onChange: (v: string) => void;
}

function CategoryPicker({ value, onChange }: CategoryPickerProps) {
  const [open, setOpen] = useState(false);

  return (
    <View className="gap-1.5">
      <Text className="text-[10px] font-bold text-pink-400 uppercase tracking-widest">
        Kategori <Text className="text-pink-400">*</Text>
      </Text>

      <TouchableOpacity activeOpacity={0.7} className={['flex-row items-center gap-2 border-[1.5px] rounded-xl px-3 py-2.5', open ? 'border-pink-400 bg-white' : 'border-pink-100 bg-pink-50'].join(' ')} onPress={() => setOpen(!open)}>
        <IconTag />
        <Text className={['flex-1 text-sm', value ? 'text-slate-700' : 'text-pink-200'].join(' ')}>{value || '-- Pilih Kategori --'}</Text>
        {open ? <IconChevronUp /> : <IconChevronDown />}
      </TouchableOpacity>

      {open && (
        <View className="border border-pink-100 bg-white rounded-xl shadow-sm shadow-pink-100 overflow-hidden">
          {kategoriList.map((k, i) => (
            <TouchableOpacity
              key={k}
              activeOpacity={0.7}
              className={['px-4 py-3 flex-row items-center justify-between', i < kategoriList.length - 1 ? 'border-b border-pink-50' : '', value === k ? 'bg-pink-50' : ''].join(' ')}
              onPress={() => {
                onChange(k);
                setOpen(false);
              }}
            >
              <Text className={['text-sm', value === k ? 'text-pink-500 font-bold' : 'text-slate-600'].join(' ')}>{k}</Text>
              {value === k && <IconCheck />}
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

// ─── ImagePickerModal ─────────────────────────────────────────────────────────
interface ImagePickerModalProps {
  visible: boolean;
  onClose: () => void;
  onCamera: () => void;
  onGallery: () => void;
}

function ImagePickerModal({ visible, onClose, onCamera, onGallery }: ImagePickerModalProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }} activeOpacity={1} onPress={onClose}>
        {/* Wrapper View agar konten tidak ikut close saat diketuk */}
        <TouchableOpacity activeOpacity={1} onPress={() => {}}>
          <View className="bg-white rounded-t-3xl px-6 pt-5 pb-8 gap-3">
            {/* Handle bar */}
            <View className="w-10 h-1 rounded-full bg-pink-100 self-center mb-1" />

            <Text className="text-center text-pink-800 font-bold text-base mb-1">Pilih Foto</Text>

            {/* Kamera */}
            <TouchableOpacity
              className="flex-row items-center gap-3 bg-pink-50 border border-pink-100 rounded-2xl px-4 py-4"
              activeOpacity={0.7}
              onPress={() => {
                onClose();
                // Delay agar modal sempat tertutup sebelum picker terbuka
                setTimeout(onCamera, 350);
              }}
            >
              <View className="w-10 h-10 rounded-xl bg-pink-100 items-center justify-center">
                <Feather name="camera" size={20} color="#ec4899" />
              </View>
              <View>
                <Text className="text-sm font-semibold text-slate-700">Ambil Foto</Text>
                <Text className="text-xs text-slate-400">Gunakan kamera langsung</Text>
              </View>
            </TouchableOpacity>

            {/* Galeri */}
            <TouchableOpacity
              className="flex-row items-center gap-3 bg-pink-50 border border-pink-100 rounded-2xl px-4 py-4"
              activeOpacity={0.7}
              onPress={() => {
                onClose();
                setTimeout(onGallery, 350);
              }}
            >
              <View className="w-10 h-10 rounded-xl bg-pink-100 items-center justify-center">
                <Feather name="image" size={20} color="#ec4899" />
              </View>
              <View>
                <Text className="text-sm font-semibold text-slate-700">Pilih dari Galeri</Text>
                <Text className="text-xs text-slate-400">PNG, JPG, JPEG hingga 5MB</Text>
              </View>
            </TouchableOpacity>

            {/* Batal */}
            <TouchableOpacity className="items-center py-3" activeOpacity={0.7} onPress={onClose}>
              <Text className="text-sm text-slate-400 font-medium">Batal</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

// ─── Type ──────────────────────────────────────────────────────────────────────
type ImageAsset = ImagePicker.ImagePickerAsset;

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function TambahLaporanPage() {
  const [judul, setJudul] = useState<string>('');
  const [deskripsi, setDeskripsi] = useState<string>('');
  const [lokasi, setLokasi] = useState<string>('');
  const [kategori, setKategori] = useState<string>('');
  const [image, setImage] = useState<ImageAsset | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [showImageModal, setShowImageModal] = useState<boolean>(false);

  const router = useRouter();

  // Submit button animation
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const animPress = () => {
    Animated.sequence([Animated.timing(scaleAnim, { toValue: 0.97, duration: 80, useNativeDriver: false }), Animated.timing(scaleAnim, { toValue: 1, duration: 80, useNativeDriver: false })]).start();
  };

  // ── Pick image dari galeri ────────────────────────────────────────────────
  async function handlePickImage(): Promise<void> {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Izin Diperlukan', 'Izinkan akses galeri di Pengaturan > Privasi > Foto.', [{ text: 'OK' }]);
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
        aspect: [4, 3],
      });

      if (!result.canceled && result.assets?.[0]) {
        setImage(result.assets[0]);
      }
    } catch (err) {
      console.error('Gallery error:', err);
      Alert.alert('Error', 'Gagal membuka galeri. Coba lagi.');
    }
  }

  // ── Ambil foto dari kamera ────────────────────────────────────────────────
  async function handleTakePhoto(): Promise<void> {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Izin Diperlukan', 'Izinkan akses kamera di Pengaturan > Privasi > Kamera.', [{ text: 'OK' }]);
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        quality: 0.8,
        aspect: [4, 3],
      });

      if (!result.canceled && result.assets?.[0]) {
        setImage(result.assets[0]);
      }
    } catch (err) {
      console.error('Camera error:', err);
      Alert.alert('Error', 'Gagal membuka kamera. Coba lagi.');
    }
  }

  function removeImage(): void {
    setImage(null);
  }

  // ── Submit laporan ────────────────────────────────────────────────────────
  async function handleSubmit(): Promise<void> {
    if (!judul.trim() || !lokasi.trim() || !kategori || !deskripsi.trim()) {
      Alert.alert('Peringatan', 'Semua field wajib harus diisi.');
      return;
    }

    animPress();
    setLoading(true);

    try {
      const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
      const token = await AsyncStorage.getItem('token');

      const formData = new FormData();
      formData.append('judul', judul);
      formData.append('deskripsi', deskripsi);
      formData.append('lokasi', lokasi);
      formData.append('kategori', kategori);

      if (image) {
        const uri = image.uri;
        const filename = uri.split('/').pop() ?? 'photo.jpg';
        const ext = filename.split('.').pop()?.toLowerCase() ?? 'jpg';

        const mimeMap: Record<string, string> = {
          jpg: 'image/jpeg',
          jpeg: 'image/jpeg',
          png: 'image/png',
          gif: 'image/gif',
          webp: 'image/webp',
        };
        const type = mimeMap[ext] ?? 'image/jpeg';

        formData.append('image', {
          uri: Platform.OS === 'android' ? uri : uri.replace('file://', ''),
          name: filename,
          type,
        } as unknown as Blob);
      }

      const baseURL = api.defaults.baseURL ?? process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8080/api';
      const response = await fetch(`${baseURL}/laporan`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message ?? 'Gagal membuat laporan');
      }

      Alert.alert('Berhasil', 'Laporan berhasil dikirim!', [{ text: 'OK', onPress: () => router.back() }]);
    } catch (err: unknown) {
      const error = err as { message?: string };
      console.error('Submit error:', error.message);
      Alert.alert('Gagal', error.message ?? 'Gagal membuat laporan');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-pink-50" edges={['top', 'bottom']}>
      <StatusBar style="dark" backgroundColor="#fce7f3" />

      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {/* ── Header ──────────────────────────────────────────────────── */}
          <View className="bg-pink-100 border-b border-pink-200 px-6 pt-6 pb-14">
            <TouchableOpacity className="flex-row items-center gap-1 mb-3" activeOpacity={0.7} onPress={() => router.back()}>
              <IconBack />
              <Text className="text-pink-500 text-xs font-semibold">Kembali</Text>
            </TouchableOpacity>

            <Text className="text-pink-800 text-2xl font-bold tracking-tight">Buat Laporan Baru</Text>
            <Text className="text-pink-400 text-sm mt-1">Isi formulir berikut dengan lengkap dan jelas</Text>
          </View>

          {/* ── Card Form ───────────────────────────────────────────────── */}
          <View className="mx-4 -mt-8 mb-8 bg-white rounded-3xl border border-pink-100 p-6 shadow-sm shadow-pink-100">
            <View className="gap-5">
              {/* Judul */}
              <InputField label="Judul Laporan" placeholder="Contoh: Jalan rusak di depan SDN 01" value={judul} onChangeText={setJudul} icon={<IconEdit />} required />

              {/* Lokasi */}
              <InputField label="Lokasi" placeholder="Contoh: Jl. Merdeka No. 12, Jakarta" value={lokasi} onChangeText={setLokasi} icon={<IconLocation />} required />

              {/* Kategori */}
              <CategoryPicker value={kategori} onChange={setKategori} />

              {/* Deskripsi */}
              <View className="gap-1.5">
                <InputField
                  label="Deskripsi"
                  placeholder="Jelaskan masalah secara detail — kapan terjadi, dampaknya, dan informasi penting lainnya..."
                  value={deskripsi}
                  onChangeText={setDeskripsi}
                  icon={<IconDesc />}
                  required
                  multiline
                  rows={5}
                />
                <Text className="text-[11px] text-slate-400 text-right">{deskripsi.length} karakter</Text>
              </View>

              {/* ── Upload Foto ─────────────────────────────────────────── */}
              <View className="gap-1.5">
                <Text className="text-[10px] font-bold text-pink-400 uppercase tracking-widest">
                  Foto Pendukung <Text className="font-normal normal-case text-slate-300">(opsional)</Text>
                </Text>

                {image ? (
                  <View className="rounded-2xl overflow-hidden border-[1.5px] border-pink-200">
                    <Image source={{ uri: image.uri }} className="w-full h-48" resizeMode="cover" />

                    {/* Tombol hapus */}
                    <TouchableOpacity className="absolute top-2 right-2 bg-white/90 rounded-full w-8 h-8 items-center justify-center shadow" activeOpacity={0.8} onPress={removeImage} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                      <Feather name="x" size={14} color="#f87171" />
                    </TouchableOpacity>

                    {/* Tombol ganti foto */}
                    <TouchableOpacity className="absolute bottom-10 right-2 bg-white/90 rounded-xl px-3 py-1.5 flex-row items-center gap-1" activeOpacity={0.8} onPress={() => setShowImageModal(true)}>
                      <Feather name="refresh-cw" size={12} color="#ec4899" />
                      <Text className="text-xs font-semibold text-pink-500">Ganti</Text>
                    </TouchableOpacity>

                    <View className="absolute bottom-0 left-0 right-0 bg-black/40 px-3 py-2">
                      <Text className="text-white text-xs font-medium" numberOfLines={1}>
                        {image.uri.split('/').pop()}
                      </Text>
                    </View>
                  </View>
                ) : (
                  <TouchableOpacity className="items-center justify-center gap-2 border-[1.5px] border-dashed border-pink-200 bg-pink-50 rounded-2xl py-8" activeOpacity={0.6} onPress={() => setShowImageModal(true)}>
                    <View className="w-12 h-12 rounded-xl bg-pink-100 items-center justify-center">
                      <Feather name="camera" size={28} color="#f9a8d4" />
                    </View>
                    <Text className="text-sm font-semibold text-pink-400">Ketuk untuk unggah foto</Text>
                    <Text className="text-xs text-slate-400">PNG, JPG, JPEG hingga 5MB</Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Divider */}
              <View className="h-px bg-pink-100" />

              {/* Actions */}
              <View className="flex-row gap-3 pt-1">
                <TouchableOpacity className="flex-1 items-center justify-center border-[1.5px] border-pink-200 rounded-xl py-3" activeOpacity={0.7} onPress={() => router.back()}>
                  <Text className="text-sm font-semibold text-pink-400">Batal</Text>
                </TouchableOpacity>

                <Animated.View className="flex-1" style={{ transform: [{ scale: scaleAnim }] }}>
                  <TouchableOpacity
                    className={['flex-row items-center justify-center gap-2 bg-pink-500 rounded-xl py-3', 'shadow-md shadow-pink-200', loading ? 'opacity-60' : ''].join(' ')}
                    activeOpacity={0.8}
                    onPress={handleSubmit}
                    disabled={loading}
                  >
                    {loading ? (
                      <ActivityIndicator color="#fff" size="small" />
                    ) : (
                      <>
                        <IconSend />
                        <Text className="text-white text-sm font-bold">Kirim Laporan</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </Animated.View>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* ── Image Picker Modal ───────────────────────────────────────────── */}
      <ImagePickerModal visible={showImageModal} onClose={() => setShowImageModal(false)} onCamera={handleTakePhoto} onGallery={handlePickImage} />
    </SafeAreaView>
  );
}
