import { useCallback, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { COLORS } from '../../components/Theme';
import { mobileApi } from '../../services/api';
import { formatINR } from '../../services/whatsapp';

export default function BookingsScreen() {
  const [refInput, setRefInput] = useState('');
  const [tracked, setTracked] = useState(null);
  const [trackErr, setTrackErr] = useState('');
  const [history, setHistory] = useState([]);

  useFocusEffect(
    useCallback(() => {
      mobileApi
        .getMyBookings()
        .then((res) => setHistory(res.bookings || []))
        .catch(() => setHistory([]));
    }, [])
  );

  const handleTrack = async () => {
    setTrackErr('');
    setTracked(null);
    if (!refInput.trim()) return;
    try {
      const res = await mobileApi.trackBooking(refInput.trim());
      setTracked(res.booking);
    } catch (err) {
      setTrackErr(err.message);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <View style={styles.card}>
        <Text style={styles.title}>Track by Reference Number</Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder="LT-20261229-XXXX"
            autoCapitalize="characters"
            value={refInput}
            onChangeText={setRefInput}
          />
          <TouchableOpacity style={styles.trackBtn} onPress={handleTrack}>
            <Text style={styles.trackBtnText}>Track</Text>
          </TouchableOpacity>
        </View>
        {trackErr ? <Text style={styles.err}>{trackErr}</Text> : null}
        {tracked && (
          <View style={styles.item}>
            <Text style={styles.ref}>{tracked.booking_reference} • {tracked.booking_status.toUpperCase()}</Text>
            <Text style={styles.route}>{tracked.pickup_location} → {tracked.destination}</Text>
            <Text style={styles.meta}>
              {tracked.travel_date} • {tracked.vehicle_type} • Est: {tracked.estimated_fare ? formatINR(tracked.estimated_fare) : 'Manual'}
            </Text>
          </View>
        )}
      </View>

      <Text style={[styles.title, { marginTop: 18, marginBottom: 10 }]}>Your Booking History</Text>
      {history.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.meta}>Sign in under the Profile tab to see your saved booking history.</Text>
        </View>
      ) : (
        history.map((b) => (
          <View key={b.id} style={styles.itemCard}>
            <Text style={styles.ref}>{b.booking_reference} • {b.booking_status.toUpperCase()}</Text>
            <Text style={styles.route}>{b.pickup_location} → {b.destination}</Text>
            <Text style={styles.meta}>
              {b.travel_date} • {b.vehicle_type} • Est: {b.estimated_fare ? formatINR(b.estimated_fare) : 'Pending'}
            </Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.slate50 },
  card: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: COLORS.slate200 },
  title: { fontSize: 16, fontWeight: '800', color: COLORS.navy900 },
  input: { borderWidth: 1, borderColor: COLORS.slate200, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13 },
  trackBtn: { backgroundColor: COLORS.navy900, paddingHorizontal: 18, borderRadius: 10, justifyContent: 'center' },
  trackBtnText: { color: COLORS.gold400, fontWeight: '800' },
  err: { color: COLORS.red600, fontSize: 12, marginTop: 8 },
  item: { marginTop: 12, padding: 12, borderRadius: 10, backgroundColor: COLORS.slate50, borderWidth: 1, borderColor: COLORS.slate200 },
  itemCard: { backgroundColor: COLORS.white, padding: 14, borderRadius: 14, marginBottom: 10, borderWidth: 1, borderColor: COLORS.slate200 },
  ref: { fontSize: 12, fontWeight: '800', color: COLORS.gold500 },
  route: { fontSize: 15, fontWeight: '800', color: COLORS.navy900, marginTop: 2 },
  meta: { fontSize: 12, color: COLORS.slate500, marginTop: 4 },
});
