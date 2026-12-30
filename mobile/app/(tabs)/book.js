import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { COLORS } from '../../components/Theme';
import { mobileApi } from '../../services/api';
import { formatINR, openPhoneCall, openWhatsApp } from '../../services/whatsapp';

export default function BookScreen() {
  const params = useLocalSearchParams();
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(null);

  const [form, setForm] = useState({
    customer_name: '',
    customer_phone: '',
    customer_email: '',
    pickup_location: params.pickup || 'Cuddalore',
    destination: params.destination || '',
    travel_date: '',
    return_date: '',
    passengers: '12',
    vehicle_type: params.vehicle_type || '17 Seater Tempo Traveller',
    trip_type: params.trip_type || 'round_trip',
    one_way_distance_km: params.one_way_distance_km || '',
    requirements: '',
  });

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      pickup_location: params.pickup ? String(params.pickup) : prev.pickup_location,
      destination: params.destination ? String(params.destination) : prev.destination,
      vehicle_type: params.vehicle_type ? String(params.vehicle_type) : prev.vehicle_type,
      trip_type: params.trip_type ? String(params.trip_type) : prev.trip_type,
      one_way_distance_km: params.one_way_distance_km
        ? String(params.one_way_distance_km)
        : prev.one_way_distance_km,
    }));
  }, [params]);

  const submitBooking = async () => {
    if (!form.customer_name || !form.customer_phone || !form.destination || !form.travel_date) {
      Alert.alert('Missing Details', 'Please fill Name, Mobile, Destination, and Travel Date.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await mobileApi.createBooking(
        {
          ...form,
          passengers: Number(form.passengers) || 1,
          one_way_distance_km: form.one_way_distance_km
            ? Number(form.one_way_distance_km)
            : null,
        },
        true
      );
      setConfirmed(res.booking);
    } catch (err) {
      Alert.alert('Booking Error', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmed) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={{ padding: 20 }}>
        <View style={styles.confirmCard}>
          <Text style={styles.confirmTitle}>Booking Enquiry Submitted!</Text>
          <Text style={styles.refLabel}>Booking Reference</Text>
          <Text style={styles.refCode}>{confirmed.booking_reference}</Text>
          <Text style={styles.confirmMeta}>
            {confirmed.pickup_location} → {confirmed.destination}
          </Text>
          <Text style={styles.confirmMeta}>
            Vehicle: {confirmed.vehicle_type} • Date: {confirmed.travel_date}
          </Text>
          <Text style={styles.confirmMeta}>
            Estimated Fare: {confirmed.estimated_fare ? formatINR(confirmed.estimated_fare) : 'Manual Quote'}
          </Text>

          <TouchableOpacity
            style={[styles.btn, { backgroundColor: COLORS.emerald600 }]}
            onPress={() =>
              openWhatsApp({
                pickup: confirmed.pickup_location,
                destination: confirmed.destination,
                travelDate: confirmed.travel_date,
                passengers: String(confirmed.passengers),
                vehicleType: confirmed.vehicle_type,
                distance: confirmed.distance_km ? `${confirmed.distance_km} KM` : 'Pending',
                estimatedFare: confirmed.estimated_fare ? formatINR(confirmed.estimated_fare) : 'Pending',
                bookingReference: confirmed.booking_reference,
              })
            }
          >
            <Text style={[styles.btnText, { color: COLORS.white }]}>Send on WhatsApp</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.btn, { backgroundColor: COLORS.navy900 }]}
            onPress={openPhoneCall}
          >
            <Text style={[styles.btnText, { color: COLORS.gold400 }]}>Call LEGEND TRAVELS</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setConfirmed(null)} style={{ marginTop: 12 }}>
            <Text style={{ color: COLORS.navy900, fontWeight: '700', textAlign: 'center' }}>
              Create Another Enquiry
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 36 }}>
      <View style={styles.card}>
        <Text style={styles.label}>Customer Name *</Text>
        <TextInput style={styles.input} value={form.customer_name} onChangeText={(v) => setForm({ ...form, customer_name: v })} placeholder="Full name" />

        <Text style={styles.label}>Mobile Number *</Text>
        <TextInput style={styles.input} keyboardType="phone-pad" value={form.customer_phone} onChangeText={(v) => setForm({ ...form, customer_phone: v })} placeholder="10-digit number" />

        <Text style={styles.label}>Pickup Location *</Text>
        <TextInput style={styles.input} value={form.pickup_location} onChangeText={(v) => setForm({ ...form, pickup_location: v })} placeholder="Cuddalore" />

        <Text style={styles.label}>Destination *</Text>
        <TextInput style={styles.input} value={form.destination} onChangeText={(v) => setForm({ ...form, destination: v })} placeholder="Sabarimala / Tirupati / Ooty" />

        <Text style={styles.label}>Travel Date (YYYY-MM-DD) *</Text>
        <TextInput style={styles.input} value={form.travel_date} onChangeText={(v) => setForm({ ...form, travel_date: v })} placeholder="2027-01-15" />

        <Text style={styles.label}>Number of Passengers *</Text>
        <TextInput style={styles.input} keyboardType="number-pad" value={form.passengers} onChangeText={(v) => setForm({ ...form, passengers: v })} />

        <Text style={styles.label}>Vehicle Type</Text>
        <TextInput style={styles.input} value={form.vehicle_type} onChangeText={(v) => setForm({ ...form, vehicle_type: v })} />

        <Text style={styles.label}>Additional Requirements</Text>
        <TextInput
          style={[styles.input, { height: 74, textAlignVertical: 'top' }]}
          multiline
          value={form.requirements}
          onChangeText={(v) => setForm({ ...form, requirements: v })}
          placeholder="Pickup landmark, luggage, night travel..."
        />

        <TouchableOpacity
          style={[styles.btn, { backgroundColor: COLORS.navy900, marginTop: 14 }]}
          onPress={submitBooking}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color={COLORS.gold400} />
          ) : (
            <Text style={[styles.btnText, { color: COLORS.gold400 }]}>Submit Booking Enquiry</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.slate50 },
  card: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: COLORS.slate200 },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.navy900, marginBottom: 4, marginTop: 10 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.slate200,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  btn: { paddingVertical: 14, borderRadius: 12, alignItems: 'center', marginTop: 10 },
  btnText: { fontWeight: '800', fontSize: 14 },
  confirmCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1.5,
    borderColor: COLORS.gold400,
  },
  confirmTitle: { fontSize: 22, fontWeight: '900', color: COLORS.navy900, textAlign: 'center' },
  refLabel: { textAlign: 'center', fontSize: 11, color: COLORS.slate500, marginTop: 12, textTransform: 'uppercase' },
  refCode: { textAlign: 'center', fontSize: 24, fontWeight: '900', color: COLORS.gold500, marginBottom: 12 },
  confirmMeta: { fontSize: 13, color: COLORS.slate700, marginBottom: 4, textAlign: 'center' },
});
