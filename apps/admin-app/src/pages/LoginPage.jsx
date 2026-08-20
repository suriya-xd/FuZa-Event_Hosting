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
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      background: 'radial-gradient(circle at 50% 30%, rgba(47, 120, 66, 0.35), transparent 60%)'
    }}>
      <div 
        className="admin-card"
        style={{
          width: '100%',
          maxWidth: '420px',
          padding: '36px 32px',
          border: '1px solid var(--admin-card-border)'
        }}
      >
        {/* Logo & Header */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{
            width: '52px',
            height: '52px',
            borderRadius: '14px',
            background: 'linear-gradient(135deg, #2F7842 0%, #1e4d29 100%)',
            border: '1px solid rgba(236, 199, 46, 0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.5rem',
            margin: '0 auto 14px auto',
            boxShadow: '0 4px 14px rgba(0, 0, 0, 0.3)'
          }}>
            🛡️
          </div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)' }}>
            FuZa Admin Portal
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '4px' }}>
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
            fontSize: '0.85rem',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <AlertCircle size={16} /> {errorMsg}
          </div>
        )}

        {/* STEP 1: CREDENTIALS */}
        {step === 'credentials' && (
          <form onSubmit={handleCredentialsSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                Admin Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="admin-input"
              />
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="admin-input"
              />
            </div>

            <button type="submit" className="admin-btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: '6px' }}>
              Proceed to 2FA <ArrowRight size={16} />
            </button>
          </form>
        )}

        {/* STEP 2: 2FA MFA TOTP VERIFICATION */}
        {step === 'mfa' && (
          <form onSubmit={handleTotpSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div style={{
              background: 'rgba(236, 199, 46, 0.12)',
              border: '1px solid rgba(236, 199, 46, 0.3)',
              borderRadius: '10px',
              padding: '12px 14px',
              fontSize: '0.82rem',
              color: 'var(--accent-gold)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <Shield size={16} />
              <span>Enter the 6-digit code from Google Authenticator or your TOTP app.</span>
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                6-Digit Security Code
              </label>
              <input
                type="text"
                placeholder="123456"
                maxLength={6}
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                autoFocus
                className="admin-input"
                style={{
                  fontSize: '1.4rem',
                  letterSpacing: '0.3em',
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
                {isVerifying ? 'Verifying 2FA...' : 'Verify & Enter'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
