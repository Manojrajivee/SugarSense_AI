import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Link } from "expo-router";
import { useMobileAuth } from "../src/contexts/MobileAuthContext";
import { mobileAuthApi, type MobileDailySummary } from "../src/services/api";
import {
  requestNotificationPermission,
  speakGuidance,
} from "../src/services/device.service";

export default function DashboardScreen() {
  const { user, initializing, logout } = useMobileAuth();
  const [summary, setSummary] = useState<MobileDailySummary | null>(null);
  const [notifStatus, setNotifStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    mobileAuthApi
      .getSummary()
      .then((res) => setSummary(res.data))
      .catch(() => setSummary(null));
  }, [user]);

  if (initializing) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0d9488" />
      </View>
    );
  }

  if (!user) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>SugarSense AI</Text>
        <Text style={styles.subtitle}>
          Track Total & Added/Free sugars with WHO & FSSAI guidance.
        </Text>
        <Link href="/login" asChild>
          <Pressable style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>Sign in or continue as Guest</Text>
          </Pressable>
        </Link>
      </View>
    );
  }

  const totalDisplay =
    summary && summary.loggedItemsCount > 0
      ? `${summary.totalSugarG} g`
      : "Unknown";
  const addedDisplay =
    summary &&
    summary.loggedItemsCount > 0 &&
    summary.unknownSugarItems < summary.loggedItemsCount
      ? `${summary.freeSugarG > 0 ? summary.freeSugarG : summary.addedSugarG} g`
      : "Unknown";

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.greeting}>
        Hello, {user.isGuest ? "Guest" : (user.email ?? user.phoneNumber)}
      </Text>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Total Sugar</Text>
        <Text style={styles.cardValue}>{totalDisplay}</Text>
      </View>

      <View style={[styles.card, styles.cardAmber]}>
        <Text style={styles.cardLabel}>Added / Free Sugar</Text>
        <Text style={[styles.cardValue, { color: "#b45309" }]}>{addedDisplay}</Text>
        {summary && summary.unknownSugarItems > 0 && (
          <Text style={styles.note}>
            {summary.unknownSugarItems} item(s) have Unknown sugar values.
          </Text>
        )}
      </View>

      <Link href="/scanner" asChild>
        <Pressable style={styles.primaryBtn}>
          <Text style={styles.primaryBtnText}>Open Barcode Scanner</Text>
        </Pressable>
      </Link>

      <Pressable
        style={styles.secondaryBtn}
        onPress={() =>
          speakGuidance(
            `Total sugar today is ${totalDisplay}. Added sugar is ${addedDisplay}.`,
            "en"
          )
        }
      >
        <Text style={styles.secondaryBtnText}>Read Summary Aloud</Text>
      </Pressable>

      <Pressable
        style={styles.secondaryBtn}
        onPress={async () => {
          const granted = await requestNotificationPermission();
          setNotifStatus(granted ? "Notifications enabled" : "Permission denied");
        }}
      >
        <Text style={styles.secondaryBtnText}>
          {notifStatus ?? "Enable Daily Reminders"}
        </Text>
      </Pressable>

      <Pressable style={styles.logoutBtn} onPress={() => void logout()}>
        <Text style={styles.logoutText}>Log out</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: "#f8fafc",
    gap: 12,
  },
  container: { padding: 20, gap: 14, backgroundColor: "#f8fafc", flexGrow: 1 },
  title: { fontSize: 28, fontWeight: "800", color: "#0f172a" },
  subtitle: { fontSize: 15, color: "#475569", textAlign: "center" },
  greeting: { fontSize: 22, fontWeight: "700", color: "#0f172a" },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: "#cbd5e1",
  },
  cardAmber: { borderColor: "#fcd34d", backgroundColor: "#fffbeb" },
  cardLabel: { fontSize: 14, fontWeight: "600", color: "#475569" },
  cardValue: { fontSize: 28, fontWeight: "800", color: "#0d9488", marginTop: 4 },
  note: { fontSize: 12, color: "#92400e", marginTop: 6 },
  primaryBtn: {
    backgroundColor: "#0d9488",
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 14,
    alignItems: "center",
    minHeight: 48,
  },
  primaryBtnText: { color: "#ffffff", fontWeight: "700", fontSize: 15 },
  secondaryBtn: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: "center",
    minHeight: 48,
  },
  secondaryBtnText: { color: "#0f172a", fontWeight: "600", fontSize: 14 },
  logoutBtn: { paddingVertical: 12, alignItems: "center", marginTop: 8 },
  logoutText: { color: "#be123c", fontWeight: "600" },
});
