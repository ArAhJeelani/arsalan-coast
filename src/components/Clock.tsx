import { useEffect, useState } from 'react';

const format = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', hour: 'numeric', minute: '2-digit' }).format(new Date());

export function Clock() {
  const [time, set] = useState('');
  useEffect(() => {
    set(format());
    const id = setInterval(() => set(format()), 5000);
    return () => clearInterval(id);
  }, []);
  return <span className="clock">{time ? <time>{time}</time> : <span className="clock-wait">--:-- --</span>} in Waterloo</span>;
}
