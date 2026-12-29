import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { MobileAuthProvider } from "../src/contexts/MobileAuthContext";

export default function RootLayout() {
  return (
    <MobileAuthProvider>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: "#0d9488" },
          headerTintColor: "#ffffff",
          headerTitleStyle: { fontWeight: "700" },
        }}
      >
        <Stack.Screen name="index" options={{ title: "SugarSense AI" }} />
        <Stack.Screen name="login" options={{ title: "Sign In" }} />
        <Stack.Screen name="scanner" options={{ title: "Food Scanner" }} />
      </Stack>
    </MobileAuthProvider>
  );
}
