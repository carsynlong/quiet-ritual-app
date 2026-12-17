import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DEFAULT_SETTINGS, HEADS_UP_MESSAGE, LOG_MESSAGE, headsUpDay, markPeriodDay, parseLog, parseSettings, setEntry,
} from './cycle.mjs';
import useReminder from '../reminders/useReminder';
import useToday from '../lib/useToday';

// Saved on this phone only. Nothing is sent anywhere.
export const LOG_KEY = 'quiet-ritual/cycle-log';
export const SETTINGS_KEY = 'quiet-ritual/cycle-settings';

const CycleContext = createContext(null);
export const useCycle = () => useContext(CycleContext);

// Holds the period log for every screen, and keeps the two cycle reminders booked
// (a heads-up before a period, and an optional daily check-in) whichever tab is open.
export function CycleProvider({ children }) {
  const today = useToday();
  const [log, setLog] = useState(null); // null until read
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [saveFailed, setSaveFailed] = useState(false);
  const [logging, setLogging] = useState(null); // the day open in the log sheet

  useEffect(() => {
    AsyncStorage.multiGet([LOG_KEY, SETTINGS_KEY])
      .then(([[, l], [, s]]) => { setLog(parseLog(l)); setSettings(parseSettings(s)); })
      .catch(() => setLog({}));
  }, []);

  const store = (key, value) => AsyncStorage.setItem(key, JSON.stringify(value)).then(() => setSaveFailed(false)).catch(() => setSaveFailed(true));
  const commit = (next) => { setLog(next); store(LOG_KEY, next); };

  const heads = log && headsUpDay(log, settings, today);
  const headsUp = useReminder({ group: 'period', today, skip: log ? (d) => d !== heads : null, message: HEADS_UP_MESSAGE });
  const checkIn = useReminder({ group: 'checkin', today, skip: log ? (d) => !!log[d] : null, message: LOG_MESSAGE });

  const value = useMemo(() => ({
    today, log, settings, saveFailed, logging, headsUp, checkIn,
    saveDay: (day, entry) => commit(setEntry(log, day, entry)),
    markPeriod: (day) => commit(markPeriodDay(log, day)),
    openLog: (day) => setLogging(day),
    closeLog: () => setLogging(null),
    changeSettings: (patch) => { const next = { ...settings, ...patch }; setSettings(next); store(SETTINGS_KEY, next); },
    clearAll: () => {
      setLog({});
      setSettings(DEFAULT_SETTINGS);
      AsyncStorage.multiRemove([LOG_KEY, SETTINGS_KEY]).catch(() => setSaveFailed(true));
    },
  }), [today, log, settings, saveFailed, logging, headsUp, checkIn]);

  return <CycleContext.Provider value={value}>{children}</CycleContext.Provider>;
}
