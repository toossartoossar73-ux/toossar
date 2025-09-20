import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

interface YearSession {
  id: string;        // e.g., "2025"
  name: string;      // e.g., "Session 2025"
  startDate: string; // ISO date
  endDate: string;   // ISO date
  createdAt: string; // ISO date
}

interface YearSessionContextValue {
  session: YearSession | null;
  setSession: (s: YearSession) => void;
  clearSession: () => void;
}

const YearSessionContext = createContext<YearSessionContextValue | null>(null);
const STORAGE_KEY = 'year_session_active';

export const YearSessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSessionState] = useState<YearSession | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    return null;
  });

  useEffect(() => {
    try {
      if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {}
  }, [session]);

  const value = useMemo<YearSessionContextValue>(() => ({
    session,
    setSession: (s) => setSessionState(s),
    clearSession: () => setSessionState(null),
  }), [session]);

  return <YearSessionContext.Provider value={value}>{children}</YearSessionContext.Provider>;
};

export const useYearSession = () => {
  const ctx = useContext(YearSessionContext);
  if (!ctx) throw new Error('useYearSession must be used within YearSessionProvider');
  return ctx;
};