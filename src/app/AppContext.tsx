import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { useI18n } from '../i18n';
import { Voice } from '../lib/audio/voice';
import { CoachEngine, type CoachState } from '../lib/coach/coachEngine';
import type { EmergencyContact } from '../lib/platform/emergency';
import { storage } from '../lib/platform/storage';
import { reportFromLocation } from '../lib/session/reportCodec';
import type { Mode, SessionSummary } from '../lib/session/session';

export type Screen =
  | 'contacts'
  | 'home'
  | 'call'
  | 'breathing'
  | 'place'
  | 'coach'
  | 'swap'
  | 'report'
  | 'result';

interface AppValue {
  screen: Screen;
  go: (s: Screen) => void;
  mode: Mode;
  setMode: (m: Mode) => void;
  /** وقت ضغط المستخدم على زر الاتصال (null = لم يتصل بعد). */
  callStartedAt: number | null;
  markCalled: () => void;
  contacts: EmergencyContact[];
  saveContacts: (c: EmergencyContact[]) => void;
  summary: SessionSummary | null;
  setSummary: (s: SessionSummary | null) => void;
  /** تقرير فُتح من رمز QR على جوال المسعف. */
  receivedReport: boolean;
  engine: CoachEngine;
  toast: (msg: string) => void;
  toastMsg: string | null;
  resetEmergency: () => void;
}

const AppContext = createContext<AppValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const { lang, t } = useI18n();

  const voiceRef = useRef<Voice>(null);
  voiceRef.current ??= new Voice(lang, t.voice);
  const engineRef = useRef<CoachEngine>(null);
  engineRef.current ??= new CoachEngine(voiceRef.current);
  const engine = engineRef.current;

  useEffect(() => voiceRef.current?.setLanguage(lang, t.voice), [lang, t]);

  const initialReport = useMemo(reportFromLocation, []);
  const [summary, setSummary] = useState<SessionSummary | null>(initialReport);
  const [receivedReport, setReceivedReport] = useState(initialReport !== null);
  const [contacts, setContacts] = useState<EmergencyContact[]>(() => storage.get('contacts', []));
  const [screen, setScreen] = useState<Screen>(() =>
    initialReport ? 'report' : storage.get('onboarded', false) ? 'home' : 'contacts',
  );
  const [mode, setMode] = useState<Mode>('emergency');
  const [callStartedAt, setCallStartedAt] = useState<number | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef(0);

  const go = useCallback((s: Screen) => {
    setScreen(s);
    window.scrollTo(0, 0);
  }, []);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 2200);
  }, []);

  const saveContacts = useCallback((c: EmergencyContact[]) => {
    setContacts(c);
    storage.set('contacts', c);
  }, []);

  const resetEmergency = useCallback(() => {
    engine.stopSession();
    setCallStartedAt(null);
    setMode('emergency');
    setReceivedReport(false);
    if (location.hash) history.replaceState(null, '', location.pathname);
  }, [engine]);

  const value: AppValue = {
    screen,
    go,
    mode,
    setMode,
    callStartedAt,
    markCalled: () => setCallStartedAt((v) => v ?? Date.now()),
    contacts,
    saveContacts,
    summary,
    setSummary,
    receivedReport,
    engine,
    toast,
    toastMsg,
    resetEmergency,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>');
  return ctx;
}

/** حالة المدرّب الحيّة (تتحدث مع كل إطار/ضغطة). */
export function useCoach(): CoachState {
  const { engine } = useApp();
  return useSyncExternalStore(engine.subscribe, engine.getSnapshot);
}

/** ساعة تتحدث كل ثانية — للمؤقتات المعروضة. */
export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}
