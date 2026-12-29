import * as Notifications from "expo-notifications";
import * as Speech from "expo-speech";

export async function requestNotificationPermission(): Promise<boolean> {
  const { status } = await Notifications.requestPermissionsAsync();
  return status === "granted";
}

export function speakGuidance(text: string, language: "en" | "ta") {
  Speech.speak(text, {
    language: language === "ta" ? "ta-IN" : "en-IN",
    rate: 0.92,
  });
}

export function stopGuidance() {
  Speech.stop();
}
