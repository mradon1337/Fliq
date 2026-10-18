/* Wymowa przez Web Speech API — syntezę mowy wbudowaną w przeglądarkę, z głosami systemu. */

export type Accent = 'en-GB' | 'en-US';

export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

/** Lekko zwolnione tempo — łatwiej się osłuchać z pojedynczym słowem. */
const RATE = 0.9;

/**
 * Neuronowe głosy Edge („… Online (Natural)”) brzmią najlepiej, potem głosy Google z Chrome, na końcu systemowe.
 * Głosy „Multilingual” same zgadują język, co przy pojedynczym słowie potrafi się pomylić — są niżej od zwykłych.
 */
function voiceQuality(voice: SpeechSynthesisVoice): number {
  const multilingual = /multilingual/i.test(voice.name) ? -0.5 : 0;
  if (/natural/i.test(voice.name)) return 3 + multilingual;
  if (/google/i.test(voice.name)) return 2;
  if (/online/i.test(voice.name)) return 1 + multilingual;
  return 0;
}

/** Android podaje języki jako „en_GB”, reszta jako „en-GB”. */
const voiceLang = (voice: SpeechSynthesisVoice) => voice.lang.replace('_', '-').toLowerCase();

const best = (voices: SpeechSynthesisVoice[]) => voices.sort((a, b) => voiceQuality(b) - voiceQuality(a))[0];

/**
 * Najlepszy głos dla akcentu. Gdy system go nie ma (np. Chrome jeszcze nie doczytał głosów Google),
 * bierze najlepszy inny angielski — inaczej przeglądarka mogłaby przeczytać słowo domyślnym, np. polskim głosem.
 */
export function pickVoice(accent: Accent): SpeechSynthesisVoice | undefined {
  if (!canSpeak) return undefined;
  const voices = window.speechSynthesis.getVoices();
  return (
    best(voices.filter((voice) => voiceLang(voice) === accent.toLowerCase())) ??
    best(voices.filter((voice) => voiceLang(voice).startsWith('en')))
  );
}

/** Czy system ma głos dokładnie dla tego akcentu (bez zastępowania innym angielskim). */
export function hasVoiceFor(accent: Accent): boolean {
  return canSpeak && window.speechSynthesis.getVoices().some((voice) => voiceLang(voice) === accent.toLowerCase());
}

export function speak(text: string, accent: Accent) {
  if (!canSpeak) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = accent;
  utterance.rate = RATE;
  // Bez żadnego angielskiego głosu przeglądarka dobierze go sama według `lang`
  const voice = pickVoice(accent);
  if (voice) utterance.voice = voice;
  // Szybkie klikanie przerywa poprzednie słowo zamiast ustawiać kolejkę
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}
