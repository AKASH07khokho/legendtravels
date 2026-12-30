import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { COLORS } from '../../components/Theme';
import { mobileApi } from '../../services/api';
import { formatINR, openWhatsApp } from '../../services/whatsapp';

export default function CalculatorScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();

  const [pickup, setPickup] = useState(params.pickup || 'Cuddalore');
  const [destination, setDestination] = useState(params.destination || '');
  const [tripType, setTripType] = useState('one_way');
  const [vehicles, setVehicles] = useState([]);
  const [vehicleId, setVehicleId] = useState(params.vehicle_id || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    mobileApi.getVehicles().then((res) => setVehicles(res.vehicles || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (params.destination) setDestination(String(params.destination));
    if (params.pickup) setPickup(String(params.pickup));
    if (params.vehicle_id) setVehicleId(String(params.vehicle_id));
  }, [params.destination, params.pickup, params.vehicle_id]);

  const handleCalculate = async () => {
    if (!pickup.trim() || !destination.trim()) {
      setError('Please enter both Pickup Location and Destination.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await mobileApi.calculateDistance({
        pickup: pickup.trim(),
        destination: destination.trim(),
        trip_type: tripType,
        vehicle_id: vehicleId || null,
      });
      setResult(res);
    } catch (err) {
      setResult(null);
      setError(err.message || 'Unable to calculate live road distance. Please enquire manually.');
    } finally {
      setLoading(false);
    }
  };

  const activeFare =
    result && (tripType === 'round_trip' ? result.round_trip_fare : result.one_way_fare);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 36 }}>
      <View style={styles.card}>
        <Text style={styles.label}>Pickup Location</Text>
        <TextInput
          style={styles.input}
          value={pickup}
          onChangeText={setPickup}
          placeholder="e.g., Cuddalore"
        />

        <Text style={styles.label}>Destination</Text>
        <TextInput
          style={styles.input}
          value={destination}
          onChangeText={setDestination}
          placeholder="e.g., Sabarimala, Tirupati, Ooty"
        />

        <Text style={styles.label}>Trip Type</Text>
        <View style={styles.toggleRow}>
          {[
            { value: 'one_way', label: 'One Way' },
            { value: 'round_trip', label: 'Round Trip' },
          ].map((opt) => (
            <TouchableOpacity
              key={opt.value}
              style={[styles.toggleBtn, tripType === opt.value && styles.toggleActive]}
              onPress={() => setTripType(opt.value)}
            >
              <Text style={[styles.toggleText, tripType === opt.value && styles.toggleTextActive]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Vehicle Category</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
          {vehicles.map((v) => (
            <TouchableOpacity
              key={v.id}
              style={[
                styles.vehChip,
                String(vehicleId) === String(v.id) && styles.vehChipActive,
              ]}
              onPress={() => setVehicleId(String(v.id))}
            >
              <Text
                style={[
                  styles.vehChipText,
                  String(vehicleId) === String(v.id) && { color: COLORS.gold400 },
                ]}
              >
                {v.vehicle_type} (₹{v.rate_per_km}/km)
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <TouchableOpacity style={styles.calcBtn} onPress={handleCalculate} disabled={loading}>
          {loading ? (
            <ActivityIndicator color={COLORS.navy950} />
          ) : (
            <Text style={styles.calcBtnText}>Calculate Road Distance &amp; Fare</Text>
          )}
        </TouchableOpacity>
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity
            style={styles.manualBtn}
            onPress={() =>
              router.push({
                pathname: '/book',
                params: { pickup, destination, trip_type: tripType },
              })
            }
          >
            <Text style={styles.manualBtnText}>Submit Manual Enquiry</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {result && activeFare && (
        <View style={styles.resultCard}>
          <Text style={styles.estimateBadge}>ESTIMATE ONLY • LIVE ROAD DISTANCE</Text>
          <Text style={styles.routeHeading}>
            {pickup} → {destination}
          </Text>
          <Text style={styles.bigFare}>{formatINR(activeFare.estimated_fare)}</Text>

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>One-Way</Text>
              <Text style={styles.statVal}>{result.route.distance_km} KM</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Charged</Text>
              <Text style={styles.statVal}>{activeFare.total_distance_km} KM</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Drive Time</Text>
              <Text style={styles.statVal}>{result.route.duration_text}</Text>
            </View>
          </View>

          <Text style={styles.noteText}>
            Base: {activeFare.total_distance_km} KM × ₹{activeFare.rate_per_km}/km ={' '}
            {formatINR(activeFare.base_fare)}. Driver allowance (
            {formatINR(activeFare.driver_allowance)}), tolls, and parking billed separately.
          </Text>

          <TouchableOpacity
            style={styles.bookNowBtn}
            onPress={() =>
              router.push({
                pathname: '/book',
                params: {
                  pickup,
                  destination,
                  trip_type: tripType,
                  one_way_distance_km: String(result.route.distance_km),
                  estimated_fare: String(activeFare.estimated_fare),
                },
              })
            }
          >
            <Text style={styles.bookNowText}>Book This Journey</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.waBtn}
            onPress={() =>
              openWhatsApp({
                pickup,
                destination,
                distance: `${activeFare.total_distance_km} KM`,
                estimatedFare: formatINR(activeFare.estimated_fare),
              })
            }
          >
            <Text style={styles.waBtnText}>Enquire on WhatsApp</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.slate50 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.slate200,
  },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.navy900, marginBottom: 6, marginTop: 8 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.slate200,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: COLORS.white,
  },
  toggleRow: { flexDirection: 'row', backgroundColor: COLORS.slate100, borderRadius: 10, padding: 4 },
  toggleBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  toggleActive: { backgroundColor: COLORS.navy900 },
  toggleText: { fontWeight: '700', color: COLORS.slate700, fontSize: 13 },
  toggleTextActive: { color: COLORS.gold400 },
  vehChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    marginRight: 8,
    backgroundColor: COLORS.white,
  },
  vehChipActive: { backgroundColor: COLORS.navy900, borderColor: COLORS.navy900 },
  vehChipText: { fontSize: 12, fontWeight: '700', color: COLORS.navy900 },
  calcBtn: {
    backgroundColor: COLORS.gold400,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  calcBtnText: { color: COLORS.navy950, fontWeight: '800', fontSize: 14 },
  errorBox: {
    marginTop: 14,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errorText: { color: '#991B1B', fontSize: 13, marginBottom: 10 },
  manualBtn: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.white,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  manualBtnText: { color: COLORS.navy900, fontWeight: '700', fontSize: 12 },
  resultCard: {
    marginTop: 16,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    borderColor: COLORS.gold400,
  },
  estimateBadge: { fontSize: 10, fontWeight: '800', color: COLORS.gold500, letterSpacing: 1 },
  routeHeading: { fontSize: 18, fontWeight: '800', color: COLORS.navy900, marginTop: 4 },
  bigFare: { fontSize: 34, fontWeight: '900', color: COLORS.navy900, marginVertical: 6 },
  statsRow: { flexDirection: 'row', gap: 8, marginVertical: 10 },
  statBox: {
    flex: 1,
    backgroundColor: COLORS.slate50,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.slate200,
  },
  statLabel: { fontSize: 10, color: COLORS.slate500, fontWeight: '600' },
  statVal: { fontSize: 14, fontWeight: '800', color: COLORS.navy900, marginTop: 2 },
  noteText: { fontSize: 12, color: COLORS.slate500, lineHeight: 18, marginBottom: 12 },
  bookNowBtn: {
    backgroundColor: COLORS.navy900,
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 8,
  },
  bookNowText: { color: COLORS.gold400, fontWeight: '800', fontSize: 14 },
  waBtn: {
    backgroundColor: COLORS.emerald600,
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
  },
  waBtnText: { color: COLORS.white, fontWeight: '800', fontSize: 14 },
});
