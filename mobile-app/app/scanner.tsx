import { useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { mobileAuthApi } from "../src/services/api";

export default function ScannerScreen() {
  const [barcode, setBarcode] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleLookup() {
    if (!barcode.trim()) return;
    setBusy(true);
    setResult(null);
    try {
      const res = await mobileAuthApi.lookupBarcode(barcode);
      if (res.data?.product) {
        const nf = res.data.product.nutrition;
        const total = nf?.totalSugarG != null ? `${nf.totalSugarG} g` : "Unknown";
        const added = nf?.addedSugarG != null ? `${nf.addedSugarG} g` : "Unknown";
        setResult(
          `${res.data.product.productName}\nTotal Sugar: ${total}\nAdded Sugar: ${added}\n(Scan only — not auto-logged.)`
        );
      } else {
        setResult(res.data?.message ?? "Product not found.");
      }
    } catch (err) {
      setResult(err instanceof Error ? err.message : "Lookup failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Barcode Lookup</Text>
      <Text style={styles.hint}>
        Scanning never adds sugar to your daily log automatically.
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Enter barcode (e.g. 8901058852421)"
        value={barcode}
        onChangeText={setBarcode}
      />

      <Pressable style={styles.primaryBtn} disabled={busy} onPress={() => void handleLookup()}>
        <Text style={styles.primaryText}>{busy ? "Searching..." : "Look up product"}</Text>
      </Pressable>

      {result && (
        <View style={styles.resultCard}>
          <Text style={styles.resultText}>{result}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, gap: 12, backgroundColor: "#f8fafc" },
  title: { fontSize: 22, fontWeight: "700", color: "#0f172a" },
  hint: { fontSize: 13, color: "#475569" },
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
  primaryText: { color: "#ffffff", fontWeight: "700" },
  resultCard: {
    backgroundColor: "#ffffff",
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: "#cbd5e1",
  },
  resultText: { fontSize: 14, color: "#0f172a", lineHeight: 22 },
});
