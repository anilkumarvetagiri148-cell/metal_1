import React, { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { isFirebaseConfigured } from '../lib/firebase';

export const FirebaseNoticeBanner: React.FC = () => {
  const [dismissed, setDismissed] = useState(false);
  if (isFirebaseConfigured || dismissed) return null;

  return (
    <div className="border-b border-amber-300/60 bg-amber-50 px-4 py-2 text-amber-950">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
          <p>
            <strong>Local preview mode active:</strong> Accounts, cart, and test orders work
            locally in this browser. Add Firebase keys to{' '}
            <code className="rounded bg-amber-100 px-1 py-0.5">.env</code> for cloud sync and live
            production auth.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="rounded p-0.5 text-amber-700 hover:bg-amber-100"
          aria-label="Dismiss banner"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
