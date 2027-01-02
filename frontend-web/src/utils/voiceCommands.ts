export interface VoiceCommandMatch {
  route: string;
  labelEn: string;
  labelTa: string;
}

export function matchVoiceCommand(input: string): VoiceCommandMatch | null {
  const lower = input.toLowerCase();

  if (lower.includes("scan") || input.includes("ஸ்கேன்")) {
    return { route: "/scanner", labelEn: "Open Food Scanner", labelTa: "உணவு ஸ்கேனரைத் திற" };
  }
  if (lower.includes("compare") || input.includes("ஒப்பி")) {
    return { route: "/discover/compare", labelEn: "Open Product Comparison", labelTa: "தயாரிப்பு ஒப்பீட்டைத் திற" };
  }
  if (lower.includes("hidden sugar") || lower.includes("ingredient") || input.includes("மூலப்பொருள்")) {
    return { route: "/discover/ingredients", labelEn: "Open Hidden Sugar Detector", labelTa: "மறைந்த சர்க்கரை கண்டறிதலைத் திற" };
  }
  if (lower.includes("history") || lower.includes("report") || input.includes("வரலாறு") || input.includes("அறிக்கை")) {
    return { route: "/history", labelEn: "Open History & Reports", labelTa: "வரலாறு & அறிக்கைகளைத் திற" };
  }
  if (lower.includes("breakfast") || lower.includes("lunch") || lower.includes("dinner") || lower.includes("snack") || lower.includes("track") || input.includes("காலை") || input.includes("மதிய") || input.includes("இரவு")) {
    return { route: "/track", labelEn: "Open Meal Tracking", labelTa: "உணவுப் பதிவைத் திற" };
  }
  if (lower.includes("gym") || lower.includes("workout") || input.includes("ஜிம்")) {
    return { route: "/gym", labelEn: "Open Gym Mode", labelTa: "ஜிம் முறையைத் திற" };
  }
  if (lower.includes("reminder") || input.includes("நினைவூட்டல்")) {
    return { route: "/reminders", labelEn: "Open Reminders", labelTa: "நினைவூட்டல்களைத் திற" };
  }
  if (lower.includes("profile") || lower.includes("setting") || input.includes("சுயவிவரம்")) {
    return { route: "/profile", labelEn: "Open Profile", labelTa: "சுயவிவரத்தைத் திற" };
  }

  return null;
}
