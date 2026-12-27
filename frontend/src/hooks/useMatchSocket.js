import { useEffect, useRef, useState } from 'react';

function buildWsUrl(matchId, since) {
  const explicit = import.meta.env.VITE_WS_URL;
  if (explicit) {
    return `${explicit.replace(/\/$/, '')}/ws?matchId=${encodeURIComponent(matchId)}&since=${since}`;
  }

  const apiBase = import.meta.env.VITE_API_BASE_URL;
  if (apiBase && /^https?:\/\//i.test(apiBase)) {
    const parsed = new URL(apiBase);
    const protocol = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${parsed.host}/ws?matchId=${encodeURIComponent(matchId)}&since=${since}`;
  }

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws?matchId=${encodeURIComponent(matchId)}&since=${since}`;
}

export default function useMatchSocket({
  matchId,
  enabled = true,
  initialSequence = 0,
  onBallEvent,
}) {
  const [status, setStatus] = useState('disconnected');
  const lastSequenceRef = useRef(initialSequence);
  const onBallEventRef = useRef(onBallEvent);
  const reconnectTimerRef = useRef(null);
  const wsRef = useRef(null);

  useEffect(() => {
    onBallEventRef.current = onBallEvent;
  }, [onBallEvent]);

  useEffect(() => {
    if (initialSequence > lastSequenceRef.current) {
      lastSequenceRef.current = initialSequence;
    }
  }, [initialSequence]);

  useEffect(() => {
    if (!enabled || !matchId) {
      setStatus('disconnected');
      return undefined;
    }

    let unmounted = false;
    let attempt = 0;

    function connect() {
      if (unmounted) return;
      setStatus(attempt === 0 ? 'connecting' : 'reconnecting');

      const url = buildWsUrl(matchId, lastSequenceRef.current);
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        if (unmounted) {
          ws.close();
          return;
        }
        attempt = 0;
        setStatus('connected');
      };

      ws.onmessage = (event) => {
        if (unmounted) return;
        try {
          const msg = JSON.parse(event.data);
          if (msg?.type === 'ball_event' && msg.data) {
            const seq = msg.sequenceId ?? msg.data.sequenceId;
            if (typeof seq === 'number' && seq > lastSequenceRef.current) {
              lastSequenceRef.current = seq;
            }
            onBallEventRef.current?.(msg.data);
          } else if (
            msg?.type === 'replay_complete' &&
            typeof msg.lastSequence === 'number' &&
            msg.lastSequence > lastSequenceRef.current
          ) {
            lastSequenceRef.current = msg.lastSequence;
          }
        } catch {
          // Ignore malformed payloads safely
        }
      };

      ws.onerror = () => {
        if (!unmounted) {
          setStatus('error');
        }
      };

      ws.onclose = () => {
        if (unmounted) return;
        setStatus('reconnecting');
        attempt += 1;
        const delay = Math.min(10000, 1000 * Math.pow(1.5, Math.min(attempt, 5)));
        reconnectTimerRef.current = setTimeout(connect, delay);
      };
    }

    connect();

    return () => {
      unmounted = true;
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      setStatus('disconnected');
    };
  }, [matchId, enabled]);

  return { status, lastSequenceRef };
}
