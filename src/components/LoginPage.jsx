import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Lock,
  MapPin,
  Network,
  ShieldCheck,
  User,
} from 'lucide-react';

/**
 * Secure G02 operator login page.
 * Verifies User ID, Password, and authorized City strictly on the backend.
 * No credentials or password hashes are ever stored in frontend code.
 */
export default function LoginPage({ onLoginSuccess }) {
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState('');
  const [cities, setCities] = useState([]);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [citiesError, setCitiesError] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/auth/cities', { credentials: 'same-origin' })
      .then(async (res) => {
        if (!res.ok) throw new Error('Failed to load cities');
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        setCities(Array.isArray(data.cities) ? data.cities : []);
      })
      .catch(() => {
        if (!active) return;
        setCitiesError(
          'Authentication server is unreachable. Start the backend server (npm run server) and refresh.',
        );
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ userId, password, city }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error || 'Authentication failed.');
        return;
      }

      onLoginSuccess?.(data.user);
    } catch {
      setError('Unable to reach authentication server. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#060a12] px-4 py-10 text-slate-100">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0b111c]/95 shadow-2xl shadow-black/50 backdrop-blur">
        {/* Header */}
        <div className="border-b border-slate-800/80 px-6 py-5">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-400/30 bg-sky-500/10 text-sky-300 shadow-inner shadow-sky-400/10">
              <Network className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center rounded-md border border-sky-400/30 bg-sky-500/15 px-2 py-0.5 font-mono text-xs font-semibold tracking-wider text-sky-300">
                  G02
                </span>
                <h1 className="text-base font-semibold tracking-tight text-slate-50 sm:text-lg">
                  Traffic Grid Access
                </h1>
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                Swarm-Coordinated City Traffic Control
              </p>
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-6" noValidate={false}>
          {(error || citiesError) && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-500/45 bg-rose-950/60 px-3.5 py-2.5 text-xs text-rose-100"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
              <span>{error || citiesError}</span>
            </div>
          )}

          {/* User ID */}
          <div className="space-y-1.5">
            <label htmlFor="login-user-id" className="block text-xs font-medium text-slate-300">
              User ID
            </label>
            <div className="relative">
              <User
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500"
                aria-hidden="true"
              />
              <input
                id="login-user-id"
                name="userId"
                type="text"
                required
                autoComplete="username"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                placeholder="Enter User ID"
                className="w-full rounded-lg border border-slate-700/80 bg-[#070c14] py-2.5 pr-3 pl-9 text-sm text-slate-100 placeholder-slate-500 transition focus:border-sky-400/70 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
              />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <label htmlFor="login-password" className="block text-xs font-medium text-slate-300">
              Password
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500"
                aria-hidden="true"
              />
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-lg border border-slate-700/80 bg-[#070c14] py-2.5 pr-10 pl-9 text-sm text-slate-100 placeholder-slate-500 transition focus:border-sky-400/70 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 transition hover:text-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* City Dropdown */}
          <div className="space-y-1.5">
            <label htmlFor="login-city" className="block text-xs font-medium text-slate-300">
              City
            </label>
            <div className="relative">
              <MapPin
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500"
                aria-hidden="true"
              />
              <select
                id="login-city"
                name="city"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full appearance-none rounded-lg border border-slate-700/80 bg-[#070c14] py-2.5 pr-8 pl-9 text-sm text-slate-100 transition focus:border-sky-400/70 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
              >
                <option value="" disabled>
                  Select a city
                </option>
                {cities.map((cityName) => (
                  <option key={cityName} value={cityName}>
                    {cityName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || cities.length === 0}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-sky-400/50 bg-sky-500/20 px-4 py-2.5 text-sm font-semibold text-sky-100 transition hover:bg-sky-500/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <ShieldCheck className="h-4 w-4 text-sky-300" aria-hidden="true" />
            {isSubmitting ? 'Verifying…' : 'Sign In'}
          </button>

          <p className="pt-1 text-center text-[11px] text-slate-500">
            Authorized credentials and city access are verified securely on the backend.
          </p>
        </form>
      </div>
    </div>
  );
}
