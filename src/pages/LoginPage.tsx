import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  ClipboardCheck,
  CreditCard,
  ExternalLink,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  Mail,
  Moon,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { BrandLogo } from '../components/BrandLogo';

export const LoginPage: React.FC = () => {
  const {
    signInWithPassword,
    signInWithJwt,
    signInWithPkce,
    handlePkceRedirect,
    user,
    sessionNotice,
    clearSessionNotice,
  } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [showAltOptions, setShowAltOptions] = useState(false);
  const [jwtInput, setJwtInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, '');
    const search = window.location.search.replace(/^\?/, '');
    const params = new URLSearchParams(hash || search);
    const code = params.get('code');
    const state = params.get('state');
    if (code && state) {
      setLoading(true);
      handlePkceRedirect(code, state)
        .then(() => navigate('/', { replace: true }))
        .catch((err: unknown) => {
          setError(err instanceof Error ? err.message : 'Sign-in could not be completed.');
        })
        .finally(() => setLoading(false));
    }
  }, [handlePkceRedirect, navigate]);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    clearSessionNotice();
    setLoading(true);
    try {
      await signInWithPassword(username, password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  const handleJwtSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await signInWithJwt(jwtInput);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in with that session token.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen bg-slate-50 text-slate-900 transition-colors duration-200 dark:bg-[#0b0f19] dark:text-slate-100">
      {/* Theme Toggle */}
      <button
        onClick={toggleTheme}
        className="fixed top-4 right-4 z-20 flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white/90 text-slate-600 shadow-xs backdrop-blur-md transition-colors hover:bg-slate-100 active:scale-95 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-200 dark:hover:bg-slate-700"
        title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        aria-label="Toggle theme"
      >
        {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
      </button>

      {/* Left Campus Story Panel */}
      <div className="hidden flex-1 flex-col justify-between bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <BrandLogo size={44} />
          <div>
            <div className="text-lg font-bold tracking-tight">VyasaPulse</div>
            <div className="text-xs text-indigo-200/80">S-VYASA Student Companion</div>
          </div>
        </div>

        <div className="max-w-lg space-y-6 animate-fade-up">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-medium text-indigo-200">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            Designed for students, built for speed
          </div>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
            Your semester at a glance,{' '}
            <span className="bg-gradient-to-r from-indigo-300 to-emerald-300 bg-clip-text text-transparent">
              without the clutter.
            </span>
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            Check today's classes, see exactly how many lectures you can safely miss, track IA &
            university results, and view fee receipts in one clean workspace.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            {[
              {
                icon: ClipboardCheck,
                title: 'Smart Attendance',
                desc: 'Live margin calculator for every subject',
              },
              {
                icon: Calendar,
                title: 'Up Next Schedule',
                desc: 'See your current class & room immediately',
              },
              {
                icon: GraduationCap,
                title: 'Marks & SGPA',
                desc: 'Clear breakdown of IA, Labs & Results',
              },
              {
                icon: CreditCard,
                title: 'Fees & Receipts',
                desc: 'One-click printable payment receipts',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-xs"
                >
                  <Icon className="mb-2 h-5 w-5 text-indigo-300" />
                  <div className="text-sm font-semibold">{item.title}</div>
                  <div className="mt-1 text-xs text-slate-300/80">{item.desc}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="text-xs text-indigo-200/70">S-VYASA Deemed to be University</div>
      </div>

      {/* Right Sign-in Card */}
      <div className="flex w-full items-center justify-center p-6 lg:max-w-xl">
        <div className="w-full max-w-md space-y-6 animate-fade-up">
          <div className="flex items-center gap-3 lg:hidden">
            <BrandLogo size={40} />
            <div>
              <h1 className="text-lg font-bold text-slate-900 dark:text-white">VyasaPulse</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">S-VYASA Student Portal</p>
            </div>
          </div>

          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Welcome back
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Sign in with your university ERP email and password.
            </p>
          </div>

          {(error || sessionNotice) && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs leading-relaxed text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
              {error || sessionNotice}
            </div>
          )}

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-username"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                University Email or User ID
              </label>
              <div className="relative">
                <Mail className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="login-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="student@svyasa.edu.in"
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-4 pl-10 text-base text-slate-900 outline-none transition-colors focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 dark:border-slate-700 dark:bg-[#131926] dark:text-white sm:text-sm"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-11 pl-10 text-base text-slate-900 outline-none transition-colors focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 dark:border-slate-700 dark:bg-[#131926] dark:text-white sm:text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-indigo-700 active:scale-[0.99] disabled:opacity-60"
            >
              {loading ? 'Signing in...' : 'Sign In'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Collapsible Alternative Sign-in */}
          <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setShowAltOptions((v) => !v)}
              className="flex w-full items-center justify-between text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            >
              <span>Other sign-in options (University SSO / Session Token)</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${showAltOptions ? 'rotate-180' : ''}`}
              />
            </button>

            {showAltOptions && (
              <div className="mt-4 space-y-3 animate-fade-in">
                <button
                  type="button"
                  onClick={() => signInWithPkce()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#131926] dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Continue with University SSO
                </button>

                <form onSubmit={handleJwtSubmit} className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#131926]">
                  <label
                    htmlFor="jwt-paste"
                    className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    <KeyRound className="h-3.5 w-3.5 text-indigo-500" />
                    Paste Session Token
                  </label>
                  <textarea
                    id="jwt-paste"
                    rows={3}
                    required
                    value={jwtInput}
                    onChange={(e) => setJwtInput(e.target.value)}
                    placeholder="Paste your active portal token here..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 font-mono text-xs text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-700"
                  >
                    Connect with Token
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
