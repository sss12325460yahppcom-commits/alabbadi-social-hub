import { useEffect, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import * as Store from 'expo-secure-store';
import * as Picker from 'expo-image-picker';

const SB = process.env.EXPO_PUBLIC_SUPABASE_URL!, KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!, API = process.env.EXPO_PUBLIC_API_URL!;
const blue = '#0A2E73', red = '#8E0E1A';
const states: Record<string, string> = { pending: 'مجدول', sending: 'قيد الإرسال', sent: 'تم النشر', failed: 'فشل النشر', cancelled: 'ملغى' };

export default function App() {
  const [token, setToken] = useState(''), [uid, setUid] = useState('');
  const [email, setEmail] = useState(''), [password, setPassword] = useState('');
  const [body, setBody] = useState(''), [when, setWhen] = useState(''), [media, setMedia] = useState<Picker.ImagePickerAsset | null>(null);
  const [chats, setChats] = useState<string[]>([]), [picked, setPicked] = useState<string[]>([]);
  const [posts, setPosts] = useState<any[]>([]), [busy, setBusy] = useState(false);

  async function api(path: string, data?: object) {
    const r = await fetch(API + path, { method: data ? 'POST' : 'GET', body: data && JSON.stringify(data), headers: { Authorization: `Bearer ${token}` } });
    if (r.status === 401) await logout();
    const j = await r.json(); if (!r.ok) throw new Error(j.error); return j;
  }
  async function run(fn: () => Promise<void>) {
    setBusy(true); try { await fn(); } catch (e: any) { Alert.alert('تعذر التنفيذ', e.message); } finally { setBusy(false); }
  }
  async function auth(grant: string, data: object) {
    const r = await fetch(`${SB}/auth/v1/token?grant_type=${grant}`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    const j = await r.json(); if (!r.ok) throw new Error('بيانات الدخول غير صحيحة أو انتهت الجلسة');
    await Store.setItemAsync('refresh', j.refresh_token); setToken(j.access_token); setUid(j.user.id);
  }
  async function logout() { await Store.deleteItemAsync('refresh'); setToken(''); }
  const refresh = () => run(async () => { setChats(await api('/channels')); setPosts(await api('/posts')); });

  useEffect(() => { run(async () => { const t = await Store.getItemAsync('refresh'); if (t) await auth('refresh_token', { refresh_token: t }); }); }, []);
  useEffect(() => { if (token) refresh(); }, [token]);

  const publish = () => run(async () => {
    let scheduled_at: string | undefined;
    if (when) {
      const d = new Date(when.trim().replace(' ', 'T'));
      if (isNaN(+d) || +d < Date.now()) throw new Error('اكتب موعداً قادماً بالصيغة 2027-01-15 18:30');
      scheduled_at = d.toISOString();
    }
    let media_url: string | undefined;
    if (media) {
      const video = media.type === 'video', type = media.mimeType ?? (video ? '' : 'image/jpeg');
      if (video && type !== 'video/mp4') throw new Error('الفيديو يجب أن يكون بصيغة MP4');
      const file = await (await fetch(media.uri)).arrayBuffer();
      if (file.byteLength > (video ? 20 : 5) * 1024 * 1024) throw new Error(video ? 'حجم الفيديو أكبر من 20 ميجابايت' : 'حجم الصورة أكبر من 5 ميجابايت');
      const path = `media/${uid}/${Date.now()}.${video ? 'mp4' : type.split('/')[1]}`;
      const r = await fetch(`${SB}/storage/v1/object/${path}`, { method: 'POST', body: file, headers: { apikey: KEY, Authorization: `Bearer ${token}`, 'Content-Type': type } });
      if (!r.ok) throw new Error('فشل رفع الصورة');
      media_url = `${SB}/storage/v1/object/public/${path}`;
    }
    await api('/posts', { body, media_url, scheduled_at, destinations: picked });
    setBody(''); setMedia(null); setWhen(''); setPosts(await api('/posts'));
  });
  const act = (id: string, action: string) => run(async () => { await api(`/targets/${id}/${action}`, {}); setPosts(await api('/posts')); });
  const retry = (id: string) => Alert.alert('إعادة المحاولة', 'تأكد أولاً أن المنشور لم يظهر في القناة حتى لا يتكرر.',
    [{ text: 'رجوع' }, { text: 'إعادة النشر', onPress: () => act(id, 'retry') }]);
  const pick = async () => { const r = await Picker.launchImageLibraryAsync({ mediaTypes: ['images', 'videos'], quality: 0.7 }); if (!r.canceled) setMedia(r.assets[0]); };

  const input = { borderWidth: 1, borderColor: '#C9D1E3', borderRadius: 8, padding: 12, textAlign: 'right' as const, backgroundColor: '#fff', color: '#111' };
  const Btn = ({ title, onPress, color = blue }: any) => (
    <Pressable disabled={busy} onPress={onPress} style={{ backgroundColor: color, padding: 14, borderRadius: 8, opacity: busy ? 0.5 : 1 }}>
      <Text style={{ color: '#fff', textAlign: 'center', fontWeight: '700' }}>{title}</Text></Pressable>);

  return (
    <View style={{ flex: 1, backgroundColor: '#F5F7FB', direction: 'rtl' }}>
      <View style={{ backgroundColor: blue, padding: 20, paddingTop: 48, borderBottomWidth: 4, borderColor: red }}>
        <Text style={{ color: '#fff', fontSize: 22, fontWeight: '800', textAlign: 'center' }}>مطابع العبادي للإعلان والديكور</Text></View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
        {!token ? <>
          {/* call directly, not <Btn/>, so inputs keep focus */}
          <TextInput style={input} placeholder="البريد الإلكتروني" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
          <TextInput style={input} placeholder="كلمة المرور" secureTextEntry value={password} onChangeText={setPassword} />
          {Btn({ title: 'تسجيل الدخول', onPress: () => run(() => auth('password', { email, password })) })}
        </> : <>
          <TextInput style={[input, { minHeight: 120, textAlignVertical: 'top' }]} multiline placeholder="نص المنشور" value={body} onChangeText={setBody} />
          {media?.type === 'video' ? <Text style={input}>تم اختيار فيديو</Text> : media ? <Image source={{ uri: media.uri }} style={{ height: 220, borderRadius: 8 }} resizeMode="contain" /> : null}
          {Btn({ title: media ? 'تغيير الملف' : 'إضافة صورة أو فيديو', onPress: pick })}
          {chats.map(c => <Pressable key={c} onPress={() => setPicked(p => p.includes(c) ? p.filter(x => x !== c) : [...p, c])}
            style={[input, picked.includes(c) && { borderColor: blue, borderWidth: 2 }]}><Text>{picked.includes(c) ? '☑' : '☐'} Telegram {c}</Text></Pressable>)}
          <TextInput style={input} placeholder="موعد الجدولة (اتركه فارغاً للنشر الآن): 2027-01-15 18:30" value={when} onChangeText={setWhen} />
          {Btn({ title: when ? 'جدولة المنشور' : 'نشر على الحسابات المحددة', onPress: publish, color: red })}
          {Btn({ title: 'تحديث الحالة', onPress: refresh })}
          {posts.map(p => <View key={p.id} style={input}><Text numberOfLines={2}>{p.body}</Text>
            {p.post_targets.map((t: any) => <View key={t.id} style={{ gap: 6, marginTop: 6 }}>
              <Text style={{ color: t.status === 'failed' ? red : blue }}>{t.destination}: {states[t.status]} {t.error ?? ''}</Text>
              {t.status === 'failed' && Btn({ title: 'إعادة المحاولة', onPress: () => retry(t.id) })}
              {t.status === 'pending' && Btn({ title: 'إلغاء الجدولة', onPress: () => act(t.id, 'cancel'), color: red })}
            </View>)}</View>)}
          {Btn({ title: 'تسجيل الخروج', onPress: logout })}
        </>}
      </ScrollView>
    </View>);
}
