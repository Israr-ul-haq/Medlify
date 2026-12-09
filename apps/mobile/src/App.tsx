import { getHealth } from "@medlify/api-client";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

export default function App() {
  const [status, setStatus] = useState("Checking connection");
  const apiUrl = process.env.EXPO_PUBLIC_MEDLIFY_API_URL;

  useEffect(() => {
    if (!apiUrl) {
      setStatus("API address required");
      return;
    }

    const controller = new AbortController();
    getHealth(apiUrl, controller.signal).then(
      () => setStatus("Online"),
      () => {
        if (!controller.signal.aborted) setStatus("Unavailable");
      },
    );

    return () => controller.abort();
  }, [apiUrl]);

  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>Medlify</Text>
      <Text accessibilityLiveRegion="polite">API status: {status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  title: { fontSize: 32, fontWeight: "600" },
});
