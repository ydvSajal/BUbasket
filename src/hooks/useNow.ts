import { useEffect, useState } from "react";

/** Current time, refreshed every minute so countdowns stay honest. */
export const useNow = () => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  return now;
};
