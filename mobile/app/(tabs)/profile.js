import { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BUSINESS, COLORS } from '../../components/Theme';
import { mobileApi } from '../../services/api';
import { openPhoneCall, openWhatsApp } from '../../services/whatsapp';

export default function ProfileScreen() {
  const [user, setUser] = useState(null);
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', phone: '', email: '', password: '' });

  useEffect(() => {
    mobileApi.getProfile().then((res) => setUser(res.user)).catch(() => {});
  }, []);

  const handleAuth = async () => {
    try {
      const res =
        mode === 'login'
          ? await mobileApi.login({ email: form.email, password: form.password })
          : await mobileApi.register(form);
      await AsyncStorage.setItem('lt_customer_token', res.token);
      setUser(res.user);
    } catch (err) {
      Alert.alert('Authentication Failed', err.message);
    }
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem('lt_customer_token');
    setUser(null);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      {user ? (
        <View style={styles.card}>
          <Text style={styles.title}>{user.name}</Text>
          <Text style={styles.meta}>{user.email}</Text>
          <Text style={styles.meta}>{user.phone}</Text>
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Text style={styles.logoutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.title}>
            {mode === 'login' ? 'Customer Sign In' : 'Create Account'}
          </Text>
          {mode === 'register' && (
            <>
              <TextInput style={styles.input} placeholder="Full Name" value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} />
              <TextInput style={styles.input} placeholder="Mobile Number" keyboardType="phone-pad" value={form.phone} onChangeText={(v) => setForm({ ...form, phone: v })} />
            </>
          )}
          <TextInput style={styles.input} placeholder="Email" autoCapitalize="none" keyboardType="email-address" value={form.email} onChangeText={(v) => setForm({ ...form, email: v })} />
          <TextInput style={styles.input} placeholder="Password" secureTextEntry value={form.password} onChangeText={(v) => setForm({ ...form, password: v })} />
          <TouchableOpacity style={styles.primaryBtn} onPress={handleAuth}>
            <Text style={styles.primaryText}>{mode === 'login' ? 'Sign In' : 'Register'}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setMode(mode === 'login' ? 'register' : 'login')} style={{ marginTop: 12 }}>
            <Text style={{ textAlign: 'center', fontWeight: '700', color: COLORS.navy900, fontSize: 12 }}>
              {mode === 'login' ? 'Need an account? Register' : 'Already have an account? Sign In'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={[styles.card, { marginTop: 16 }]}>
        <Text style={styles.title}>{BUSINESS.name}</Text>
        <Text style={styles.meta}>{BUSINESS.location}</Text>
        <Text style={styles.meta}>{BUSINESS.tagline}</Text>
        <TouchableOpacity style={[styles.primaryBtn, { marginTop: 12 }]} onPress={openPhoneCall}>
          <Text style={styles.primaryText}>Call {BUSINESS.phone}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.waBtn, { marginTop: 8 }]} onPress={() => openWhatsApp()}>
          <Text style={styles.waText}>WhatsApp Enquiry</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.slate50 },
  card: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: COLORS.slate200 },
  title: { fontSize: 18, fontWeight: '800', color: COLORS.navy900, marginBottom: 6 },
  meta: { fontSize: 13, color: COLORS.slate500, marginBottom: 3 },
  input: { borderWidth: 1, borderColor: COLORS.slate200, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, marginTop: 10, fontSize: 14 },
  primaryBtn: { backgroundColor: COLORS.navy900, paddingVertical: 13, borderRadius: 10, alignItems: 'center', marginTop: 14 },
  primaryText: { color: COLORS.gold400, fontWeight: '800' },
  waBtn: { backgroundColor: COLORS.emerald600, paddingVertical: 13, borderRadius: 10, alignItems: 'center' },
  waText: { color: COLORS.white, fontWeight: '800' },
  logoutBtn: { marginTop: 14, borderWidth: 1, borderColor: COLORS.slate200, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  logoutText: { fontWeight: '700', color: COLORS.red600 },
});
