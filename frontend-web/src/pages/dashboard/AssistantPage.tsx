import { useRef, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { usePreferences } from "../../contexts/PreferencesContext";
import { advancedService } from "../../services/advanced.service";
import { trackingService } from "../../services/tracking.service";
import { matchVoiceCommand } from "../../utils/voiceCommands";

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  action?: { route: string; label: string };
}

interface SpeechRecInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

export function AssistantPage() {
  const { t, language } = usePreferences();
  const navigate = useNavigate();
  const recRef = useRef<SpeechRecInstance | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);

  async function ask(prompt: string) {
    const trimmed = prompt.trim();
    if (!trimmed) return;
    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    setInput("");
    setBusy(true);

    try {
      const cmd = matchVoiceCommand(trimmed);
      const lower = trimmed.toLowerCase();
      let reply = "";
      let action: { route: string; label: string } | undefined;

      if (lower.includes("week") || trimmed.includes("வாரம்") || trimmed.includes("வாராந்திர")) {
        const w = await trackingService.getWeeklyReport();
        if (w.data) {
          reply =
            language === "ta"
              ? `கடந்த 7 நாட்களில் (${w.data.startDate} முதல் ${w.data.endDate}): மொத்த சர்க்கரை ${Number(w.data.totalSugarG).toFixed(1)} கி (சராசரி ${Number(w.data.averageDailyTotalSugarG).toFixed(1)} கி/நாள்). தெரியாத மதிப்புள்ள பதிவுகள்: ${w.data.unknownSugarItems}.`
              : `Last 7 days (${w.data.startDate} to ${w.data.endDate}): Total Sugar ${Number(w.data.totalSugarG).toFixed(1)} g (avg ${Number(w.data.averageDailyTotalSugarG).toFixed(1)} g/day). Unknown-sugar items: ${w.data.unknownSugarItems}. Missing days are never guessed.`;
          action = {
            route: "/history",
            label: language === "ta" ? "வாராந்திர அறிக்கையைப் பார்" : "View Weekly Report",
          };
        }
      } else if (lower.includes("added") || trimmed.includes("சேர்க்கப்பட்ட")) {
        reply =
          language === "ta"
            ? "சேர்க்கப்பட்ட சர்க்கரை என்பது உணவு தயாரிப்பின்போது சேர்க்கப்படும் சர்க்கரை அல்லது சிரப் ஆகும். லேபிளில் இல்லையெனில் SugarSense AI அதை 'Unknown' என்றே காட்டும்."
            : "Added sugar refers to sugars and syrups added during processing or preparation. When omitted from a package label, SugarSense AI strictly keeps it Unknown rather than 0 g.";
      } else if (lower.includes("free") || trimmed.includes("தனியான")) {
        reply =
          language === "ta"
            ? "தனியான சர்க்கரையில் (Free sugar) சேர்க்கப்பட்ட சர்க்கரையும், தேன், சிரப் மற்றும் பழச்சாறுகளில் இயற்கையாக உள்ள சர்க்கரையும் அடங்கும்."
            : "Free sugar includes all added sugars plus sugars naturally present in honey, syrups, and fruit juices — distinct from sugars inside whole fruits and plain milk.";
      } else if (lower.includes("who") || lower.includes("fssai") || trimmed.includes("வழிகாட்டுதல்")) {
        reply =
          language === "ta"
            ? "WHO (2015) வழிகாட்டுதல் தனியான சர்க்கரையை மொத்த ஆற்றலில் 10%-க்கு கீழ் (மேலும் 5%-க்கு கீழ்) குறைக்கப் பரிந்துரைக்கிறது. இது கல்வி விழிப்புணர்வுக்காக மட்டுமே; மருத்துவ ஆலோசனை அல்ல."
            : "WHO (2015) recommends reducing free sugars to less than 10% of total energy intake (conditional: below 5%). SugarSense AI presents these as educational references — not medical prescriptions.";
      } else if (cmd) {
        reply = language === "ta" ? `சரி — ${cmd.labelTa}.` : `Sure — ${cmd.labelEn}.`;
        action = { route: cmd.route, label: language === "ta" ? cmd.labelTa : cmd.labelEn };
      } else {
        const res = await advancedService.explainDaily(language);
        reply = res.data?.explanation ?? t.auth.backendRequired;
      }

      setMessages((prev) => [...prev, { role: "assistant", text: reply, action }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: t.auth.backendRequired },
      ]);
    } finally {
      setBusy(false);
    }
  }

  function startVoiceInput() {
    setVoiceNote(null);
    const SpeechRecognitionCtor =
      (window as unknown as Record<string, new () => SpeechRecInstance>).SpeechRecognition ||
      (window as unknown as Record<string, new () => SpeechRecInstance>).webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      setVoiceNote(
        language === "ta"
          ? "இந்த உலாவியில் குரல் உள்ளீடு ஆதரிக்கப்படவில்லை. கீழே உள்ள பொத்தான்களைப் பயன்படுத்தவும்."
          : "Voice input isn't supported in this browser. Use the quick buttons or text box below."
      );
      return;
    }

    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }

    const rec = new SpeechRecognitionCtor();
    rec.lang = language === "ta" ? "ta-IN" : "en-IN";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (ev) => {
      const spoken = ev.results[0]?.[0]?.transcript;
      if (spoken) {
        setInput(spoken);
        void ask(spoken);
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  }

  function speak(text: string) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === "ta" ? "ta-IN" : "en-IN";
    window.speechSynthesis.speak(utterance);
  }

  function stopSpeaking() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }

  const quickCommands = [
    ...t.appShell.assistantPrompts,
    language === "ta" ? "வாராந்திர சுருக்கம்" : "Weekly summary",
    language === "ta" ? "உணவை ஸ்கேன் செய்" : "Scan food",
    language === "ta" ? "தயாரிப்புகளை ஒப்பிடு" : "Compare products",
  ];

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-8 sm:px-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
            <Sparkles className="h-6 w-6 text-teal-600" aria-hidden="true" />
            {t.appShell.assistantTitle}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {t.appShell.assistantSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={stopSpeaking}
          className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
        >
          <VolumeX className="h-4 w-4" aria-hidden="true" />
          Stop audio
        </button>
      </header>

      <div className="flex flex-wrap gap-2">
        {quickCommands.map((p) => (
          <button
            key={p}
            type="button"
            disabled={busy}
            onClick={() => void ask(p)}
            className="tap-target rounded-full border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100 dark:border-teal-900 dark:bg-teal-950/70 dark:text-teal-300"
          >
            {p}
          </button>
        ))}
      </div>

      {voiceNote && (
        <p className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
          {voiceNote}
        </p>
      )}

      <div className="min-h-[260px] space-y-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {messages.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
            {t.appShell.assistantPlaceholder}
          </p>
        ) : (
          messages.map((m, idx) => (
            <div
              key={idx}
              className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                m.role === "user"
                  ? "ml-auto max-w-[85%] bg-teal-600 text-white"
                  : "mr-auto max-w-[90%] border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              }`}
            >
              <p>{m.text}</p>
              {m.action && (
                <div className="mt-2.5">
                  <Link
                    to={m.action.route}
                    onClick={() => navigate(m.action!.route)}
                    className="tap-target inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                  >
                    {m.action.label}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              )}
              {m.role === "assistant" && (
                <button
                  type="button"
                  onClick={() => speak(m.text)}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
                >
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.appShell.assistantSpeak}
                </button>
              )}
            </div>
          ))
        )}
      </div>

      <form
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          void ask(input);
        }}
        className="flex gap-2"
      >
        <button
          type="button"
          onClick={startVoiceInput}
          aria-pressed={listening}
          aria-label={listening ? "Stop voice input" : "Start voice input"}
          className={`tap-target inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition ${
            listening
              ? "border-rose-500 bg-rose-500 text-white"
              : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          }`}
        >
          {listening ? (
            <MicOff className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Mic className="h-5 w-5" aria-hidden="true" />
          )}
        </button>

        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t.appShell.assistantPlaceholder}
          className="tap-target flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="tap-target inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">{t.appShell.assistantSend}</span>
        </button>
      </form>
    </div>
  );
}
