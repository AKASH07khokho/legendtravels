import { useEffect, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BUSINESS, COLORS } from '../../components/Theme';
import { mobileApi } from '../../services/api';
import { openPhoneCall, openWhatsApp } from '../../services/whatsapp';

const HERO_IMG = require('../../assets/hero-bus.jpg');

const POPULAR_ROUTES = [
  'Chennai',
  'Pondicherry',
  'Tirupati',
  'Rameswaram',
  'Madurai',
  'Kodaikanal',
  'Ooty',
  'Sabarimala',
  'Bangalore',
  'Kerala',
];

export default function HomeScreen() {
  const router = useRouter();
  const [vehicles, setVehicles] = useState([]);
  const [rate, setRate] = useState(16);

  useEffect(() => {
    mobileApi
      .getVehicles()
      .then((res) => setVehicles(res.vehicles || []))
      .catch(() => {});
    mobileApi
      .getPricing()
      .then((res) => setRate(res.pricing?.default_rate_per_km || 16))
      .catch(() => {});
  }, []);

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Hero Banner */}
      <View style={styles.heroWrap}>
        <Image source={HERO_IMG} style={styles.heroImg} resizeMode="cover" />
        <View style={styles.heroOverlay}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>CUDDALORE • ₹{rate}/KM</Text>
          </View>
          <Text style={styles.heroTitle}>WELCOME TO{'\n'}LEGEND TRAVELS</Text>
          <Text style={styles.heroTagline}>&ldquo;Travel Together, Explore Together!&rdquo;</Text>
          <Text style={styles.heroSub}>{BUSINESS.tagline}</Text>
          <View style={styles.heroButtons}>
            <TouchableOpacity
              style={styles.btnGold}
              onPress={() => router.push('/book')}
            >
              <Text style={styles.btnGoldText}>Book Vehicle</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.btnOutline}
              onPress={() => router.push('/calculator')}
            >
              <Text style={styles.btnOutlineText}>Calculate Fare</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Quick Contact Bar */}
      <View style={styles.quickRow}>
        <TouchableOpacity style={styles.callBtn} onPress={openPhoneCall}>
          <Ionicons name="call" size={18} color={COLORS.gold400} />
          <Text style={styles.callBtnText}>Call {BUSINESS.phone}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.waBtn}
          onPress={() => openWhatsApp({ pickup: 'Cuddalore' })}
        >
          <Ionicons name="logo-whatsapp" size={18} color={COLORS.white} />
          <Text style={styles.waBtnText}>WhatsApp Booking</Text>
        </TouchableOpacity>
      </View>

      {/* Popular Destinations */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Popular Routes From Cuddalore</Text>
        <View style={styles.chipWrap}>
          {POPULAR_ROUTES.map((dest) => (
            <TouchableOpacity
              key={dest}
              style={styles.chip}
              onPress={() =>
                router.push({
                  pathname: '/calculator',
                  params: { pickup: 'Cuddalore', destination: dest },
                })
              }
            >
              <Ionicons name="location" size={14} color={COLORS.gold500} />
              <Text style={styles.chipText}>{dest}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Fleet Categories */}
      <View style={[styles.section, { paddingBottom: 32 }]}>
        <Text style={styles.sectionTitle}>Our Tourist Fleet</Text>
        {vehicles.map((v) => (
          <View key={v.id} style={styles.vehicleCard}>
            <Image source={HERO_IMG} style={styles.vehicleThumb} resizeMode="cover" />
            <View style={{ flex: 1 }}>
              <Text style={styles.vehicleType}>{v.vehicle_type}</Text>
              <Text style={styles.vehicleName}>{v.vehicle_name}</Text>
              <Text style={styles.vehicleMeta}>
                {v.seating_capacity} Seats • {v.ac_type} • ₹{v.rate_per_km}/km
              </Text>
              <View style={styles.cardActions}>
                <TouchableOpacity
                  style={styles.smallBtnOutline}
                  onPress={() =>
                    router.push({
                      pathname: '/calculator',
                      params: { vehicle_id: String(v.id) },
                    })
                  }
                >
                  <Text style={styles.smallBtnOutlineText}>Estimate</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.smallBtnDark}
                  onPress={() =>
                    router.push({
                      pathname: '/book',
                      params: {
                        vehicle_id: String(v.id),
                        vehicle_type: v.vehicle_type,
                      },
                    })
                  }
                >
                  <Text style={styles.smallBtnDarkText}>Book Now</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.slate50 },
  heroWrap: { height: 320, position: 'relative', backgroundColor: COLORS.navy950 },
  heroImg: { width: '100%', height: '100%' },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(6,19,37,0.72)',
    justifyContent: 'center',
    padding: 20,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(212,160,23,0.25)',
    borderColor: COLORS.gold400,
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 10,
  },
  badgeText: { color: COLORS.gold400, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  heroTitle: { color: COLORS.white, fontSize: 28, fontWeight: '900', lineHeight: 34 },
  heroTagline: { color: COLORS.gold100, fontSize: 15, fontWeight: '700', marginTop: 6 },
  heroSub: { color: '#CBD5E1', fontSize: 13, marginTop: 2 },
  heroButtons: { flexDirection: 'row', gap: 10, marginTop: 18 },
  btnGold: {
    backgroundColor: COLORS.gold400,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 10,
  },
  btnGoldText: { color: COLORS.navy950, fontWeight: '800', fontSize: 13 },
  btnOutline: {
    borderWidth: 1.5,
    borderColor: COLORS.white,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 10,
  },
  btnOutlineText: { color: COLORS.white, fontWeight: '700', fontSize: 13 },
  quickRow: { flexDirection: 'row', gap: 10, padding: 14 },
  callBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.navy900,
    paddingVertical: 12,
    borderRadius: 12,
  },
  callBtnText: { color: COLORS.gold400, fontWeight: '800', fontSize: 12 },
  waBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.emerald600,
    paddingVertical: 12,
    borderRadius: 12,
  },
  waBtnText: { color: COLORS.white, fontWeight: '800', fontSize: 12 },
  section: { paddingHorizontal: 16, paddingTop: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: COLORS.navy900, marginBottom: 12 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 99,
  },
  chipText: { fontSize: 12, fontWeight: '700', color: COLORS.navy900 },
  vehicleCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.slate200,
  },
  vehicleThumb: { width: 92, height: 92, borderRadius: 12 },
  vehicleType: { fontSize: 10, fontWeight: '800', color: COLORS.gold500, textTransform: 'uppercase' },
  vehicleName: { fontSize: 14, fontWeight: '800', color: COLORS.navy900, marginTop: 1 },
  vehicleMeta: { fontSize: 12, color: COLORS.slate500, marginTop: 2 },
  cardActions: { flexDirection: 'row', gap: 8, marginTop: 8 },
  smallBtnOutline: {
    borderWidth: 1,
    borderColor: COLORS.slate200,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  smallBtnOutlineText: { fontSize: 11, fontWeight: '700', color: COLORS.navy900 },
  smallBtnDark: {
    backgroundColor: COLORS.navy900,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
  },
  smallBtnDarkText: { fontSize: 11, fontWeight: '800', color: COLORS.gold400 },
});
