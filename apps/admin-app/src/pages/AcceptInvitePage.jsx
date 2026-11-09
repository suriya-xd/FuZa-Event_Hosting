import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import LoginPage from './LoginPage';
import { adminApi } from '../lib/api';

const ROLE_LABELS = { media_manager: 'Media Manager', organizer: 'Organizer', super_admin: 'Super Admin' };

/** /accept-invite?token=… — sign in (or create an account) with the invited email, then accept. */
export default function AcceptInvitePage({ session, token, onAccepted, onSignOut }) {
  const [status, setStatus] = useState('idle'); // 'idle' | 'accepting' | 'accepted' | 'error'
  const [message, setMessage] = useState('');
  const attempted = useRef(false);

  useEffect(() => {
    if (!session || !token || attempted.current) return;
    attempted.current = true;
    setStatus('accepting');
    adminApi.acceptAdminInvite(token)
      .then(({ role }) => {
        setStatus('accepted');
        setMessage(`You're now a ${ROLE_LABELS[role] || role}.`);
      })
      .catch((err) => {
        setStatus('error');
        setMessage(err.message);
      });
  }, [session, token]);

  if (!token) {
    return <Shell><Banner kind="error">This invitation link is missing its token.</Banner></Shell>;
  }

  if (!session) {
    return <LoginPage allowSignUp subtitle="Sign in with the email your invitation was sent to" />;
  }

  return (
    <Shell>
      {status === 'accepting' && <p style={{ color: 'var(--text-muted)', textAlign: 'center' }}>Accepting invitation…</p>}
      {status === 'accepted' && (
        <>
          <Banner kind="ok">{message}</Banner>
          <button className="admin-btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={onAccepted}>
            Open the admin portal
          </button>
        </>
      )}
      {status === 'error' && (
        <>
          <Banner kind="error">{message}</Banner>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '14px' }}>
            Signed in as {session.user?.email}.
          </p>
          <button className="admin-btn-secondary" style={{ width: '100%', justifyContent: 'center' }} onClick={onSignOut}>
            Sign in with a different account
          </button>
        </>
      )}
    </Shell>
  );
}

function Shell({ children }) {
  return (
    <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
      <div className="admin-card" style={{ width: '100%', maxWidth: '400px', padding: '28px 24px', border: '1px solid var(--admin-card-border)' }}>
        <h1 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '16px', textAlign: 'center' }}>
          Admin invitation
        </h1>
        {children}
      </div>
    </div>
  );
}

function Banner({ kind, children }) {
  const ok = kind === 'ok';
  const Icon = ok ? CheckCircle2 : AlertCircle;
  return (
    <div style={{
      padding: '10px 14px',
      borderRadius: '8px',
      background: ok ? 'rgba(34, 197, 94, 0.12)' : 'rgba(239, 68, 68, 0.15)',
      border: `1px solid ${ok ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
      color: ok ? '#4ade80' : '#f87171',
      fontSize: '0.85rem',
      marginBottom: '14px',
      display: 'flex',
      alignItems: 'center',
      gap: '8px'
    }}>
      <Icon size={16} style={{ flexShrink: 0 }} /> {children}
    </div>
  );
}
