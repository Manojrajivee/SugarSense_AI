import { useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router } from "expo-router";
import { useMobileAuth } from "../src/contexts/MobileAuthContext";

export default function LoginScreen() {
  const { login, continueGuest } = useMobileAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleLogin() {
    setError(null);
    setBusy(true);
    try {
      await login(email.trim(), password);
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to connect to backend.");
    } finally {
      setBusy(false);
    }
  }

  async function handleGuest() {
    setError(null);
    setBusy(true);
    try {
      await continueGuest();
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to start guest session.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Log in to SugarSense AI</Text>
      {error && <Text style={styles.error}>{error}</Text>}

      <TextInput
        style={styles.input}
        placeholder="Email address"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <Pressable style={styles.primaryBtn} disabled={busy} onPress={() => void handleLogin()}>
        <Text style={styles.primaryText}>{busy ? "Signing in..." : "Log in"}</Text>
      </Pressable>

      <Pressable style={styles.guestBtn} disabled={busy} onPress={() => void handleGuest()}>
        <Text style={styles.guestText}>Continue as Guest</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 14, backgroundColor: "#f8fafc", justifyContent: "center" },
  title: { fontSize: 22, fontWeight: "800", color: "#0f172a", marginBottom: 6 },
  error: { color: "#be123c", backgroundColor: "#ffe4e6", padding: 10, borderRadius: 10 },
  input: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 48,
  },
  primaryBtn: {
    backgroundColor: "#0d9488",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    minHeight: 48,
  },
  primaryText: { color: "#ffffff", fontWeight: "700", fontSize: 15 },
  guestBtn: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    backgroundColor: "#ffffff",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    minHeight: 48,
  },
  guestText: { color: "#0f172a", fontWeight: "600" },
});
