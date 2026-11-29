'use client';

// Global error boundary — Sentry integration (Item 24)
import * as Sentry from '@sentry/nextjs';
import { useEffect } from 'react';
import { useLanguage } from "@/i18n/LanguageProvider";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t: tr } = useLanguage();
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ fontFamily: 'sans-serif', padding: 40 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700 }}>{tr("px.8d886c0b", "Something went wrong")}</h1>
        <p style={{ color: '#555', marginTop: 8 }}>
          {tr("px.8c129691", "The error has been logged. Reference:")}{" "}{error.digest ?? 'unknown'}
        </p>
        <button
          onClick={reset}
          style={{
            marginTop: 16,
            padding: '8px 16px',
            background: '#2563eb',
            color: 'white',
            border: 0,
            borderRadius: 6,
            cursor: 'pointer',
          }}
        >
          {tr("px.042c862e", "Try again")}
        </button>
      </body>
    </html>
  );
}
