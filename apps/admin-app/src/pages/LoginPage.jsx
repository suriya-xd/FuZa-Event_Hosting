import React, { useState } from 'react';
import { Shield, Key, Lock, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';

export default function LoginPage({ onLoginSuccess }) {
  const [step, setStep] = useState('credentials'); // 'credentials' | 'mfa'
  const [email, setEmail] = useState('admin@fuza.com');
  const [password, setPassword] = useState('••••••••••••');
  const [totpCode, setTotpCode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  const handleCredentialsSubmit = (e) => {
    e.preventDefault();
    if (!email) {
      setErrorMsg('Please enter your admin email');
      return;
    }
    // Proceed to Step 2: 2FA Challenge
    setErrorMsg('');
    setStep('mfa');
  };

  const handleTotpSubmit = (e) => {
    e.preventDefault();
    if (totpCode.length < 6) {
      setErrorMsg('Please enter the full 6-digit TOTP code');
      return;
    }

    setIsVerifying(true);
    setErrorMsg('');

    setTimeout(() => {
      setIsVerifying(false);
      // Validated
      onLoginSuccess({
        id: 'admin_001',
        name: 'Head Organizer',
        email,
        role: 'admin'
      });
    }, 900);
  };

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
        {/* Logo & Header */}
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
            {step === 'credentials' ? 'Sign in with your organizer account' : 'Two-Factor Authentication (2FA) Required'}
          </p>
        </div>

        {errorMsg && (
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
            <AlertCircle size={16} style={{ flexShrink: 0 }} /> {errorMsg}
          </div>
        )}

        {/* STEP 1: CREDENTIALS */}
        {step === 'credentials' && (
          <form onSubmit={handleCredentialsSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '5px' }}>
                Admin Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="admin-input"
                autoComplete="email"
              />
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '5px' }}>
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="admin-input"
                autoComplete="current-password"
              />
            </div>

            <button type="submit" className="admin-btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: '6px' }}>
              Proceed to 2FA <ArrowRight size={16} />
            </button>
          </form>
        )}

        {/* STEP 2: 2FA MFA TOTP VERIFICATION */}
        {step === 'mfa' && (
          <form onSubmit={handleTotpSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{
              background: 'rgba(236, 199, 46, 0.12)',
              border: '1px solid rgba(236, 199, 46, 0.3)',
              borderRadius: '10px',
              padding: '10px 12px',
              fontSize: '0.78rem',
              color: 'var(--accent-gold)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              lineHeight: 1.35
            }}>
              <Shield size={16} style={{ flexShrink: 0 }} />
              <span>Enter the 6-digit code from Google Authenticator or your TOTP app.</span>
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                6-Digit Security Code
              </label>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="123456"
                maxLength={6}
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                autoFocus
                className="admin-input"
                style={{
                  fontSize: '1.4rem',
                  letterSpacing: '0.25em',
                  textAlign: 'center',
                  fontFamily: 'monospace'
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setStep('credentials')}
                className="admin-btn-secondary"
                style={{ flex: 1, justifyContent: 'center' }}
              >
                Back
              </button>
              <button
                type="submit"
                disabled={isVerifying || totpCode.length < 6}
                className="admin-btn-primary"
                style={{ flex: 2, justifyContent: 'center' }}
              >
                {isVerifying ? 'Verifying...' : 'Verify & Enter'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
