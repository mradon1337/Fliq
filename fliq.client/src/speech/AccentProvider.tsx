import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { canSpeak, hasVoiceFor, speak, type Accent } from '@/lib/speech';
import { ACCENT_STORAGE_KEY, AccentContext } from './accentContext';

function readStoredAccent(): Accent {
  try {
    return localStorage.getItem(ACCENT_STORAGE_KEY) === 'en-US' ? 'en-US' : 'en-GB';
  } catch {
    return 'en-GB';
  }
}

export function AccentProvider({ children }: { children: ReactNode }) {
  const [accent, setStored] = useState<Accent>(readStoredAccent);
  const [, setVoicesVersion] = useState(0);

  // Chrome wczytuje głosy asynchronicznie (Google — z sieci); po każdej zmianie listy odśwież, czy akcent jest dostępny
  useEffect(() => {
    if (!canSpeak) return;
    const onVoicesChanged = () => setVoicesVersion((v) => v + 1);
    window.speechSynthesis.addEventListener('voiceschanged', onVoicesChanged);
    window.speechSynthesis.getVoices();
    // Edge i Chrome potrafią doczytać głosy w kilka ms, zanim ten efekt podepnie nasłuch — sprawdź raz od razu
    onVoicesChanged();
    return () => window.speechSynthesis.removeEventListener('voiceschanged', onVoicesChanged);
  }, []);

  const accentAvailable = hasVoiceFor(accent);

  const setAccent = useCallback((next: Accent) => {
    setStored(next);
    try {
      localStorage.setItem(ACCENT_STORAGE_KEY, next);
    } catch {
      // Brak dostępu do localStorage — wybór działa do odświeżenia strony.
    }
  }, []);

  const say = useCallback((text: string) => speak(text, accent), [accent]);

  const value = useMemo(() => ({ accent, accentAvailable, setAccent, say }), [accent, accentAvailable, setAccent, say]);

  return <AccentContext.Provider value={value}>{children}</AccentContext.Provider>;
}
