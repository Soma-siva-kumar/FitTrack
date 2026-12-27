import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { useFitness } from '../../context/FitnessContext';
import {
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  UploadCloud,
  Copy,
  ShieldCheck,
} from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const FIRESTORE_RULES = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}`;

export const CloudSetupModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const { cloudStatus, refreshCloudStatus, syncLocalToCloud, isSaving } = useFitness();
  const [testing, setTesting] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleTestConnection = async () => {
    setTesting(true);
    await refreshCloudStatus();
    setTesting(false);
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Firebase Cloud Firestore Setup"
      subtitle="Private per-user database for FitTrack (replaces single shared Excel/Google Sheet)"
      maxWidth="xl"
    >
      <div className="space-y-5 text-sm">
        {/* Status Box */}
        <div
          className={`p-4 rounded-xl border flex items-start gap-3 ${
            cloudStatus.connected
              ? 'bg-emerald-950/30 border-emerald-800/80 text-emerald-200'
              : 'bg-amber-950/30 border-amber-800/80 text-amber-200'
          }`}
        >
          {cloudStatus.connected ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 mt-0.5 flex-shrink-0" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-amber-400 mt-0.5 flex-shrink-0" />
          )}
          <div className="flex-1">
            <div className="font-semibold text-white">
              {cloudStatus.connected
                ? 'Firebase Cloud Firestore Connected & Active'
                : 'Local Storage Mode Active'}
            </div>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              {cloudStatus.connected
                ? `Synced privately under your account (${cloudStatus.serviceAccountEmail || 'Authenticated'}). All workouts, meals, measurements, daily progress, and settings are isolated per mobile user in Firestore.`
                : 'FitTrack is currently using browser Local Storage. Sign in with mobile OTP after configuring Firebase keys to store each user’s data privately in Cloud Firestore.'}
            </p>
            {cloudStatus.errorMessage && (
              <p className="text-xs text-rose-300 mt-1.5 font-mono bg-charcoal-900/60 p-2 rounded border border-rose-900/50">
                {cloudStatus.errorMessage}
              </p>
            )}
          </div>
        </div>

        {/* Setup Steps */}
        <div className="space-y-3">
          <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400">
            Step-by-Step Firebase Setup
          </h4>

          <div className="space-y-2.5 text-xs text-slate-300">
            <div className="p-3 rounded-xl bg-charcoal-850 border border-charcoal-800 space-y-1">
              <span className="font-semibold text-emerald-400">1. Create Firebase Project & Web App</span>
              <p>
                Open Firebase Console, create a project, register a <strong>Web App</strong>, and enable{' '}
                <strong>Authentication → Phone</strong> and <strong>Firestore Database</strong>.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-charcoal-850 border border-charcoal-800 space-y-2">
              <span className="font-semibold text-emerald-400">2. Add Per-User Security Rules</span>
              <p className="text-slate-300">
                In <strong>Firestore Database → Rules</strong>, restrict every user to their own{' '}
                <code className="font-mono text-emerald-300">users/&#123;uid&#125;</code> data:
              </p>
              <div className="relative">
                <pre className="p-2.5 rounded-lg bg-charcoal-900 border border-charcoal-800 font-mono text-[11px] text-emerald-200 overflow-x-auto">
                  {FIRESTORE_RULES}
                </pre>
                <button
                  type="button"
                  onClick={() => copyToClipboard(FIRESTORE_RULES, 'rules')}
                  className="absolute top-2 right-2 p-1.5 rounded bg-charcoal-800 hover:bg-charcoal-700 text-slate-300"
                  title="Copy Firestore rules"
                >
                  {copiedKey === 'rules' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-charcoal-850 border border-charcoal-800 space-y-2">
              <span className="font-semibold text-emerald-400">3. Add Environment Variables (.env & Netlify)</span>
              <div className="space-y-1.5 font-mono text-[11px]">
                {[
                  { key: 'VITE_FIREBASE_API_KEY', desc: 'Web app API key' },
                  { key: 'VITE_FIREBASE_AUTH_DOMAIN', desc: 'your-project.firebaseapp.com' },
                  { key: 'VITE_FIREBASE_PROJECT_ID', desc: 'your-project-id' },
                  { key: 'VITE_FIREBASE_STORAGE_BUCKET', desc: 'your-project.firebasestorage.app' },
                  { key: 'VITE_FIREBASE_MESSAGING_SENDER_ID', desc: 'Cloud Messaging sender ID' },
                  { key: 'VITE_FIREBASE_APP_ID', desc: 'Web app ID' },
                  { key: 'VITE_FIREBASE_VAPID_KEY', desc: 'Web Push certificate key (for notifications)' },
                ].map(({ key, desc }) => (
                  <div
                    key={key}
                    className="flex items-center justify-between p-2 rounded bg-charcoal-900 border border-charcoal-800"
                  >
                    <div className="min-w-0">
                      <div className="text-emerald-400 font-bold truncate">{key}</div>
                      <div className="text-slate-400 text-[10px] truncate">{desc}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(key, key)}
                      className="p-1 hover:text-white text-slate-400 flex-shrink-0"
                      title="Copy variable name"
                    >
                      {copiedKey === key ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-800/40 text-emerald-200 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
              <span>
                Excel (<code className="font-mono">.xlsx</code>) & CSV downloads remain available anytime
                in Settings for personal offline backups — they are no longer used as the live shared database.
              </span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-charcoal-800">
          <button
            type="button"
            onClick={handleTestConnection}
            disabled={testing}
            className="px-4 py-2 rounded-xl bg-charcoal-850 hover:bg-charcoal-800 border border-charcoal-800 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
            <span>{testing ? 'Checking...' : 'Check Status'}</span>
          </button>

          {cloudStatus.connected && (
            <button
              type="button"
              onClick={syncLocalToCloud}
              disabled={isSaving}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Sync Local Data to Firebase</span>
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
};
