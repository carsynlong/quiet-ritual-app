import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { toDay } from './dates.mjs';

// Today's calendar date ('YYYY-MM-DD'), kept fresh when the app comes back to
// the front and when midnight passes while it is open.
export default function useToday() {
  const [today, setToday] = useState(toDay);

  useEffect(() => {
    let timer;
    const refresh = () => {
      setToday(toDay());
      clearTimeout(timer);
      const now = new Date();
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
      timer = setTimeout(refresh, midnight - now);
    };
    refresh();
    const sub = AppState.addEventListener('change', (state) => state === 'active' && refresh());
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, []);

  return today;
}
