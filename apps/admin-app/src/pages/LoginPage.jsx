import React, { useState } from 'react';
import { ArrowRight, AlertCircle, CheckCircle2, User, Mail, Lock } from 'lucide-react';
import { supabase } from '../lib/supabase';

/**
 * Supabase email + password sign-in. App.jsx listens for the session and decides
 * whether the signed-in person has an admin Role, so this page only signs in.
 */
export default function LoginPage({ notice = '', subtitle = 'Sign in with your organizer account', allowSignUp = false }) {
  const [mode, setMode] = useState('sign-in'); // 'sign-in' | 'sign-up'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setIsSubmitting(true);
    try {
      if (mode === 'sign-in') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { name: name.trim() },
            emailRedirectTo: window.location.href,
          },
        });
        if (error) throw error;
        if (!data.session) {
          setInfoMsg('Check your email to confirm your account, then open this invitation link again.');
        }
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Sign-in failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const shownError = errorMsg || notice;

  return (
    <div style={{
      minHeight: '100dvh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px',
      background: 'radial-gradient(circle at 50% 30%, rgba(47, 120, 66, 0.35), transparent 60%)'
    }}>
      <div
        className="admin-card"
        style={{
          width: '100%',
          maxWidth: '400px',
          padding: 'clamp(24px, 5vw, 36px) clamp(18px, 4vw, 30px)',
          border: '1px solid var(--admin-card-border)',
          boxShadow: '0 16px 40px rgba(0, 0, 0, 0.45)'
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <img
            src="/logo.svg"
            alt="FuZa Admin"
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '14px',
              objectFit: 'contain',
              margin: '0 auto 12px auto',
              display: 'block',
              boxShadow: '0 6px 18px rgba(0, 0, 0, 0.35)',
              border: '1px solid rgba(236, 199, 46, 0.4)'
            }}
          />
          <h1 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
            FuZa Admin Portal
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginTop: '4px' }}>
            {mode === 'sign-up' ? 'Create your FuZa account' : subtitle}
          </p>
        </div>

        {shownError && (
          <div style={{
            padding: '10px 14px',
            borderRadius: '8px',
            background: 'rgba(239, 68, 68, 0.15)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            color: '#f87171',
            fontSize: '0.82rem',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <AlertCircle size={16} style={{ flexShrink: 0 }} /> {shownError}
          </div>
        )}

        {infoMsg && (
          <div style={{
            padding: '10px 14px',
            borderRadius: '8px',
            background: 'rgba(34, 197, 94, 0.12)',
            border: '1px solid rgba(34, 197, 94, 0.3)',
            color: '#4ade80',
            fontSize: '0.82rem',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <CheckCircle2 size={16} style={{ flexShrink: 0 }} /> {infoMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {mode === 'sign-up' && (
            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-main)', display: 'block', marginBottom: '6px' }}>
                Full name
              </label>
              <div style={{ position: 'relative' }}>
                <User size={16} style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Alex Morgan"
                  required
                  className="admin-input"
                  style={{ paddingLeft: '40px' }}
                  autoComplete="name"
                />
              </div>
            </div>
          )}

          <div>
            <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-main)', display: 'block', marginBottom: '6px' }}>
              Email
            </label>
            <div style={{ position: 'relative' }}>
              <Mail size={16} style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-muted)' }} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="admin-input"
                style={{ paddingLeft: '40px' }}
                autoComplete="email"
              />
            </div>
          </div>

          <div>
            <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-main)', display: 'block', marginBottom: '6px' }}>
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <Lock size={16} style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-muted)' }} />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={mode === 'sign-up' ? 8 : undefined}
                className="admin-input"
                style={{ paddingLeft: '40px' }}
                autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="admin-btn-primary"
            style={{ width: '100%', justifyContent: 'center', marginTop: '6px' }}
          >
            {isSubmitting ? 'Please wait…' : mode === 'sign-up' ? 'Create account' : 'Sign in'} <ArrowRight size={16} />
          </button>
        </form>

        {allowSignUp && (
          <p style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '16px' }}>
            {mode === 'sign-in' ? 'New to FuZa? ' : 'Already have an account? '}
            <button
              type="button"
              onClick={() => { setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in'); setErrorMsg(''); setInfoMsg(''); }}
              style={{ background: 'none', border: 'none', color: 'var(--accent-gold)', fontWeight: 700, cursor: 'pointer', padding: 0 }}
            >
              {mode === 'sign-in' ? 'Create an account' : 'Sign in'}
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
