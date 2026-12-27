import React, { useEffect, useState } from 'react';
import { X, Smartphone, ShieldCheck, ArrowRight, RotateCcw, AlertTriangle, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { missingFirebaseKeys } from '../../services/firebase';

const COUNTRY_CODES = [
  { code: '+91', label: 'India (+91)' },
  { code: '+1', label: 'USA/Canada (+1)' },
  { code: '+44', label: 'UK (+44)' },
  { code: '+61', label: 'Australia (+61)' },
  { code: '+971', label: 'UAE (+971)' },
  { code: '+65', label: 'Singapore (+65)' },
];

const RECAPTCHA_CONTAINER_ID = 'fittrack-recaptcha-container';

function formatAuthError(err: unknown): string {
  if (!err || typeof err !== 'object') return 'Something went wrong. Please try again.';
  const code = 'code' in err ? String((err as { code?: string }).code || '') : '';
  const message = 'message' in err ? String((err as { message?: string }).message || '') : '';

  switch (code) {
    case 'auth/invalid-phone-number':
      return 'Invalid phone number. Please check the country code and digits.';
    case 'auth/missing-phone-number':
      return 'Please enter your mobile number.';
    case 'auth/too-many-requests':
      return 'Too many OTP attempts. Please wait a few minutes before trying again.';
    case 'auth/invalid-verification-code':
      return 'Incorrect OTP code. Please double-check the 6-digit SMS code.';
    case 'auth/code-expired':
      return 'This OTP has expired. Request a new code.';
    case 'auth/captcha-check-failed':
      return 'Security check failed. Please refresh and try again.';
    case 'auth/operation-not-allowed':
      return 'Phone Sign-In is not enabled in Firebase Console. Enable it under Authentication > Sign-in method > Phone.';
    case 'auth/billing-not-enabled':
      return 'Firebase Blaze billing is required to send real SMS OTPs. Upgrade in Firebase Console or add a Test Phone Number under Authentication → Sign-in method → Phone.';
    case 'auth/invalid-app-credential':
      return 'Invalid app credential / reCAPTCHA check. Check Authorized domains in Firebase Console and disable ad-blockers for this site.';
    case 'auth/network-request-failed':
      return 'Network error while contacting Firebase. Check your internet connection or disable ad-blockers blocking reCAPTCHA.';
    case 'auth/quota-exceeded':
      return 'Daily SMS quota exceeded in Firebase. Wait or use a Test Phone Number in Firebase Console.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized in Firebase Console → Authentication → Settings → Authorized domains.';
    default:
      return message ? `${code ? `[${code}] ` : ''}${message}` : 'Authentication failed. Please try again.';
  }
}

export const PhoneAuthModal: React.FC = () => {
  const { authModalOpen, closeAuthModal, sendOtp, verifyOtp, resetOtpFlow, firebaseReady } = useAuth();

  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [countryCode, setCountryCode] = useState('+91');
  const [localPhone, setLocalPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (!authModalOpen) {
      setError(null);
      setOtp('');
      setStep('phone');
      setResendCooldown(0);
      resetOtpFlow();
    }
  }, [authModalOpen, resetOtpFlow]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  if (!authModalOpen) return null;

  const normalizedDigits = localPhone.replace(/\D/g, '');
  const fullPhone = `${countryCode}${normalizedDigits}`;

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (normalizedDigits.length < 7 || normalizedDigits.length > 15) {
      setError('Please enter a valid mobile number (7–15 digits).');
      return;
    }

    setLoading(true);
    try {
      await sendOtp(fullPhone, RECAPTCHA_CONTAINER_ID);
      setStep('otp');
      setResendCooldown(30);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanedOtp = otp.replace(/\D/g, '');
    if (cleanedOtp.length !== 6) {
      setError('Enter the 6-digit OTP code sent to your mobile.');
      return;
    }

    setLoading(true);
    try {
      await verifyOtp(cleanedOtp);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0 || loading) return;
    setError(null);
    setLoading(true);
    try {
      resetOtpFlow();
      await sendOtp(fullPhone, RECAPTCHA_CONTAINER_ID);
      setResendCooldown(30);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={closeAuthModal}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-charcoal-900/95 backdrop-blur-xl border border-slate-700/60 shadow-2xl overflow-hidden animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-charcoal-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
              <Smartphone className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {step === 'phone' ? 'Sign In with Mobile OTP' : 'Verify OTP Code'}
              </h2>
              <p className="text-[11px] text-slate-400">
                {step === 'phone'
                  ? 'Verify your phone to sync & control notifications'
                  : `Code sent to ${fullPhone}`}
              </p>
            </div>
          </div>
          <button
            onClick={closeAuthModal}
            aria-label="Close"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-charcoal-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {!firebaseReady && (
            <div className="p-3 rounded-xl bg-amber-950/60 border border-amber-700/60 text-amber-200 text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">Firebase keys not configured yet</p>
                <p className="text-amber-200/80 leading-relaxed">
                  Missing at build time:{' '}
                  <code className="font-mono text-[11px] text-amber-100">
                    {missingFirebaseKeys.join(', ') || 'VITE_FIREBASE_*'}
                  </code>
                  . Add them in Netlify Environment Variables (with Builds scope) or{' '}
                  <code className="font-mono text-[11px]">.env</code> and redeploy.
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-red-950/60 border border-red-800/70 text-red-200 text-xs">
              {error}
            </div>
          )}

          {step === 'phone' ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Mobile Number
                </label>
                <div className="flex gap-2">
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    aria-label="Country code"
                    className="bg-charcoal-850 border border-charcoal-800 rounded-xl px-2.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="tel"
                    inputMode="numeric"
                    autoFocus
                    placeholder="98765 43210"
                    value={localPhone}
                    onChange={(e) => setLocalPhone(e.target.value)}
                    className="flex-1 bg-charcoal-850 border border-charcoal-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !firebaseReady}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-sm flex items-center justify-center gap-2 transition"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sending OTP...</span>
                  </>
                ) : (
                  <>
                    <span>Send OTP</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                Protected by Firebase Phone Auth & invisible reCAPTCHA.
              </p>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  6-Digit OTP Code
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  autoFocus
                  maxLength={6}
                  placeholder="• • • • • •"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="w-full bg-charcoal-850 border border-charcoal-800 rounded-xl px-4 py-3 text-center text-xl font-mono tracking-[0.45em] text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-sm flex items-center justify-center gap-2 transition"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifying...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Verify & Sign In</span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setStep('phone');
                    setOtp('');
                    setError(null);
                    resetOtpFlow();
                  }}
                  className="text-slate-400 hover:text-white transition"
                >
                  Change number
                </button>
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resendCooldown > 0 || loading}
                  className="text-emerald-400 hover:text-emerald-300 disabled:text-slate-500 disabled:cursor-not-allowed flex items-center gap-1 transition"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}</span>
                </button>
              </div>
            </form>
          )}

          {/* Mount point for Firebase invisible reCAPTCHA */}
          <div id={RECAPTCHA_CONTAINER_ID} />
        </div>
      </div>
    </div>
  );
};
