import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, Server, Sparkles } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

const WAKE_EVENT = 'vyasa:server-waking';

export function notifyServerWaking() {
  window.dispatchEvent(new CustomEvent(WAKE_EVENT));
}

async function pingHealth(timeoutMs = 2500): Promise<boolean> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch('/health', {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) return false;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return true; // Non-JSON 200 (e.g., static fallback) -> don't trap UI
    const data = (await res.json().catch(() => null)) as { status?: string } | null;
    return data?.status === 'ok';
  } catch {
    return false;
  } finally {
    window.clearTimeout(timer);
  }
}

export const ServerWakeOverlay: React.FC = () => {
  const [waking, setWaking] = useState(false);
  const [justAwoke, setJustAwoke] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [attempts, setAttempts] = useState(0);

  const checkStartupHealth = useCallback(async () => {
    const isTest = new URLSearchParams(window.location.search).get('wakeTest') === '1';
    if (isTest) {
      setWaking(true);
      return;
    }

    // Only show wake overlay if /health takes > 1.8s or fails/returns non-JSON
    const slowTimer = window.setTimeout(() => {
      setWaking(true);
    }, 1800);

    const ok = await pingHealth(4000);
    window.clearTimeout(slowTimer);

    if (!ok) {
      setWaking(true);
    }
  }, []);

  useEffect(() => {
    checkStartupHealth();
  }, [checkStartupHealth]);

  useEffect(() => {
    const onWake = () => {
      setJustAwoke(false);
      setWaking(true);
    };
    window.addEventListener(WAKE_EVENT, onWake);
    return () => window.removeEventListener(WAKE_EVENT, onWake);
  }, []);

  // Poll /health every 2.5s while waking + tick elapsed seconds
  useEffect(() => {
    if (!waking) {
      setElapsedSec(0);
      setAttempts(0);
      return;
    }

    const secTimer = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);

    const isTest = new URLSearchParams(window.location.search).get('wakeTest') === '1';

    const pollTimer = window.setInterval(async () => {
      setAttempts((a) => a + 1);
      if (isTest) {
        // In preview mode, auto-resolve after 6 seconds so user sees full animation + ready transition
        setElapsedSec((current) => {
          if (current >= 6) {
            setJustAwoke(true);
            window.setTimeout(() => setWaking(false), 1100);
          }
          return current;
        });
        return;
      }

      const ok = await pingHealth(3000);
      if (ok) {
        setJustAwoke(true);
        window.setTimeout(() => {
          setWaking(false);
          setJustAwoke(false);
        }, 900);
      }
    }, 2500);

    return () => {
      window.clearInterval(secTimer);
      window.clearInterval(pollTimer);
    };
  }, [waking]);

  if (!waking) return null;

  const stage = justAwoke ? 3 : elapsedSec >= 10 ? 2 : elapsedSec >= 3 ? 1 : 0;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/92 p-4 text-white backdrop-blur-xl animate-fade-in">
      {/* Ambient glowing backdrop blobs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/3 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-600/25 blur-3xl" />
        <div className="absolute right-1/4 bottom-1/4 h-72 w-72 rounded-full bg-cyan-500/20 blur-3xl" />
      </div>

      <div className="relative w-full max-w-md rounded-3xl border border-white/10 bg-slate-900/80 p-6 text-center shadow-2xl sm:p-8">
        {/* Orbital Reactor Animation */}
        <div className="relative mx-auto mb-6 flex h-36 w-36 items-center justify-center">
          {/* Sonar pulse rings */}
          <span className="animate-pulse-ring absolute h-24 w-24 rounded-full border border-indigo-400/50" />
          <span
            className="animate-pulse-ring absolute h-24 w-24 rounded-full border border-cyan-400/40"
            style={{ animationDelay: '0.8s' }}
          />

          {/* Outer orbital ring */}
          <div className="animate-orbit absolute inset-0 rounded-full border border-dashed border-indigo-400/40">
            <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-cyan-400 shadow-[0_0_12px_#22d3ee]" />
            <span className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-violet-400 shadow-[0_0_10px_#a78bfa]" />
          </div>

          {/* Inner counter-rotating orbital ring */}
          <div className="animate-orbit-reverse absolute inset-4 rounded-full border border-indigo-300/30">
            <span className="absolute top-1/2 -right-1.5 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-indigo-400 shadow-[0_0_12px_#818cf8]" />
          </div>

          {/* Center core */}
          <div className="relative flex h-18 w-18 items-center justify-center rounded-2xl bg-slate-950/90 shadow-lg ring-1 ring-white/15">
            {justAwoke ? (
              <CheckCircle2 className="h-9 w-9 text-emerald-400 animate-bounce" />
            ) : (
              <BrandLogo size={52} />
            )}
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 px-3 py-1 text-[11px] font-semibold text-indigo-300 ring-1 ring-indigo-400/25">
          <Sparkles className="h-3 w-3 text-cyan-300" />
          {justAwoke ? 'Connected' : 'Render Cold Start'}
        </div>

        <h2 className="mt-3 text-xl font-bold tracking-tight text-white">
          {justAwoke ? 'Server is Awake!' : 'Turning on Render Server...'}
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
          {justAwoke
            ? 'Connection restored. Loading your portal now.'
            : 'Render free-tier servers sleep after inactivity. Warming up the proxy takes ~15–30 seconds.'}
        </p>

        {/* Live Pulse ECG Line */}
        <div className="my-5 overflow-hidden rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2">
          <svg viewBox="0 0 320 44" className="h-9 w-full">
            <path
              d="M0 24 L65 24 L80 24 L92 8 L104 38 L116 14 L126 28 L138 24 L210 24 L222 10 L234 36 L246 16 L256 26 L268 24 L320 24"
              fill="none"
              stroke={justAwoke ? '#34d399' : '#38bdf8'}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-ekg"
            />
          </svg>
        </div>

        {/* Wake Progress Stages */}
        <div className="space-y-2 text-left text-xs">
          {[
            'Spinning up Render container',
            'Starting Node reverse proxy',
            'Syncing DHI & Keycloak gateway',
          ].map((label, idx) => {
            const done = stage > idx;
            const active = stage === idx;
            return (
              <div
                key={label}
                className={`flex items-center justify-between rounded-xl px-3 py-2 transition-colors ${
                  done
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : active
                      ? 'bg-indigo-500/20 text-white ring-1 ring-indigo-400/30'
                      : 'bg-white/5 text-slate-400'
                }`}
              >
                <span className="flex items-center gap-2 font-medium">
                  <Server className="h-3.5 w-3.5" />
                  {label}
                </span>
                <span className="font-mono text-[10px]">
                  {done ? 'DONE' : active ? 'ACTIVE' : 'WAIT'}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex items-center justify-between text-xs text-slate-400">
          <span className="font-mono">
            Elapsed: <strong className="text-slate-200">{elapsedSec}s</strong> • Check #{attempts + 1}
          </span>
          <button
            type="button"
            onClick={async () => {
              const ok = await pingHealth(2500);
              if (ok) {
                setJustAwoke(true);
                window.setTimeout(() => {
                  setWaking(false);
                  setJustAwoke(false);
                }, 700);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 font-semibold text-white hover:bg-white/20"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry now
          </button>
        </div>
      </div>
    </div>
  );
};
