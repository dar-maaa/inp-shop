import { useEffect, useRef } from 'react';

/**
 * Observes Event Timing entries for laboratory diagnostics.
 * These are NOT field INP; they support lab interaction latency analysis.
 */
export function useInteractionMetrics(enabled = true) {
  const logRef = useRef([]);

  useEffect(() => {
    if (!enabled || typeof PerformanceObserver === 'undefined') return undefined;

    let observer;
    try {
      observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.interactionId) continue;
          const inputDelay = entry.processingStart - entry.startTime;
          const processing = entry.processingEnd - entry.processingStart;
          const presentation = Math.max(0, entry.duration - (entry.processingEnd - entry.startTime));
          const record = {
            name: entry.name,
            duration: entry.duration,
            inputDelay,
            processing,
            presentation,
            startTime: entry.startTime,
            ts: Date.now(),
          };
          logRef.current.push(record);
          window.__INP_LAB_LOG__ = logRef.current;
        }
      });
      observer.observe({ type: 'event', buffered: true, durationThreshold: 16 });
    } catch {
      // Event Timing may be unavailable in some environments.
    }

    return () => {
      if (observer) observer.disconnect();
    };
  }, [enabled]);

  return logRef;
}

export function markInteraction(label) {
  if (typeof performance !== 'undefined' && performance.mark) {
    performance.mark(`demo:${label}:start`);
  }
  const t0 = performance.now();
  return () => {
    const ms = performance.now() - t0;
    if (typeof performance !== 'undefined' && performance.measure) {
      try {
        performance.measure(`demo:${label}`, `demo:${label}:start`);
      } catch {
        /* ignore */
      }
    }
    window.__LAST_HANDLER_MS__ = { label, ms, at: Date.now() };
    return ms;
  };
}
