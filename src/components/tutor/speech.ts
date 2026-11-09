"use client";

/**
 * Read-aloud via the browser's Web Speech API. Prefers Philippine voices:
 * fil-PH (then tl) for Filipino items, en-PH (then any English) otherwise.
 */

export function speechAvailable(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
}

function pickVoice(lang: "en" | "fil"): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  const norm = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().replace("_", "-");
  const prefs = lang === "fil" ? ["fil-ph", "fil", "tl-ph", "tl"] : ["en-ph", "en-us", "en-gb", "en"];
  for (const p of prefs) {
    const v = voices.find((x) => norm(x) === p) ?? voices.find((x) => norm(x).startsWith(p));
    if (v) return v;
  }
  return undefined;
}

export function speak(text: string, lang: "en" | "fil", onStart: () => void, onEnd: () => void): () => void {
  if (!speechAvailable()) {
    onEnd();
    return () => {};
  }
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voice = pickVoice(lang);
  if (voice) u.voice = voice;
  u.lang = voice?.lang ?? (lang === "fil" ? "fil-PH" : "en-PH");
  u.rate = 0.98;
  u.onstart = onStart;
  u.onend = onEnd;
  u.onerror = onEnd;
  synth.speak(u);
  return () => {
    u.onend = null;
    u.onerror = null;
    synth.cancel();
  };
}
