import React, { useState, useEffect, useRef } from 'react';
import { X, User, Lock, Mail, Phone, ShieldCheck, ArrowRight, ArrowLeft, CheckCircle2, AlertCircle, RefreshCw, Upload, Image as ImageIcon, Trash2 } from 'lucide-react';
import { api, supabase } from '../lib/api';
import ImageCropperModal from './ImageCropperModal';
import { validateImageFile, checkImageCanLoad } from '../lib/imageUtils';

import { fallbackAvatar } from '../lib/avatar';
export default function AuthModal({ initialMode = 'login', onSuccess, onClose }) {
  const [mode, setMode] = useState(initialMode); // 'login' | 'signup' | 'forgot' | 'reset'
  const [step, setStep] = useState(1); // Sign-up wizard step 1, 2

  const fileInputRef = useRef(null);

  // Form States - Step 1: Credentials & Handle
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [username, setUsername] = useState('');
  const [usernameStatus, setUsernameStatus] = useState({ state: 'idle', message: '' }); // idle | checking | available | taken
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Form States - Step 2: Player Profile
  const [name, setName] = useState('');
  const [displayPicture, setDisplayPicture] = useState('');
  const [cropModalSrc, setCropModalSrc] = useState(null);
  const [position, setPosition] = useState('Midfielder');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');

  // UI Status
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [emailExistsPrompt, setEmailExistsPrompt] = useState(false);

  // Debounced Username availability check
  useEffect(() => {
    if (mode !== 'signup' || step !== 1) return;
    const clean = username.trim().replace(/^@/, '');
    if (!clean || clean.length < 3) {
      setUsernameStatus({ state: 'idle', message: clean.length > 0 ? 'Min 3 characters' : '' });
      return;
    }

    setUsernameStatus({ state: 'checking', message: 'Checking availability...' });
    const timer = setTimeout(async () => {
      try {
        const available = await api.checkUsernameAvailable(clean);
        if (available) {
          setUsernameStatus({ state: 'available', message: `✓ @${clean} is available!` });
        } else {
          setUsernameStatus({ state: 'taken', message: `✕ @${clean} is already taken` });
        }
      } catch (err) {
        setUsernameStatus({ state: 'available', message: `✓ @${clean} looks good` });
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [username, mode, step]);

  // Reset errors when mode changes
  const switchMode = (newMode) => {
    setMode(newMode);
    setErrorMsg('');
    setSuccessMsg('');
    setEmailExistsPrompt(false);
    setStep(1);
  };

  // Custom Image File Upload Handler
  const handleImageFileChange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    // Reset value so selecting the same file triggers onChange
    e.target.value = '';

    const validation = validateImageFile(file);
    if (!validation.valid) {
      setErrorMsg(validation.error);
      return;
    }

    setErrorMsg('');
    const reader = new FileReader();
    reader.onload = async (event) => {
      const dataUrl = event.target.result;
      const canLoad = await checkImageCanLoad(dataUrl);
      if (!canLoad.valid) {
        setErrorMsg(canLoad.error);
        return;
      }
      setCropModalSrc(dataUrl);
    };
    reader.onerror = () => {
      setErrorMsg('Failed to read the selected file.');
    };
    reader.readAsDataURL(file);
  };

  // Handle Login Submission
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    try {
      const user = await api.loginUser({
        identifier: loginIdentifier,
        password: loginPassword
      });
      onSuccess(user);
    } catch (err) {
      setErrorMsg(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  // Step 1 -> Step 2 validation
  const handleStep1Next = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setEmailExistsPrompt(false);

    const cleanUser = username.trim().replace(/^@/, '');
    if (!cleanUser || cleanUser.length < 3) {
      setErrorMsg('Please enter a valid handle with at least 3 characters.');
      return;
    }
    if (usernameStatus.state === 'taken') {
      setErrorMsg('Username is already taken. Please choose a different handle.');
      return;
    }
    if (!email || !email.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!phone || !phone.trim()) {
      setErrorMsg('Please enter your phone number.');
      return;
    }
    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length < 7) {
      setErrorMsg('Please enter a valid phone number with at least 7 digits.');
      return;
    }
    if (!password || password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const exists = await api.checkEmailExists(email.trim());
      if (exists) {
        setEmailExistsPrompt(true);
        setErrorMsg(`An account with email address '${email.trim()}' already exists. Please sign in to your account.`);
        return;
      }
      setStep(2);
    } catch (err) {
      console.warn('Backend email check warning:', err);
      setStep(2);
    } finally {
      setLoading(false);
    }
  };

  // Step 2 Sign Up Submit
  const handleSignUpSubmit = async (e) => {
    e.preventDefault();
    if (!name || !name.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const newUser = await api.signUpUser({
        email,
        password,
        username: username.trim().replace(/^@/, ''),
        phone: phone.trim(),
        name: name.trim(),
        display_picture_url: displayPicture || fallbackAvatar(username.trim()),
        position,
        emergency_contact_name: emergencyContactName.trim(),
        emergency_contact_phone: emergencyContactPhone ? emergencyContactPhone.trim() : phone.trim()
      });
      onSuccess(newUser);
    } catch (err) {
      setErrorMsg(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Handle Forgot Password
  const handleForgotPasswordSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await api.resetPassword(loginIdentifier);
      setSuccessMsg(res.message || `Password reset instructions sent to ${res.email}`);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to send password reset instructions.');
    } finally {
      setLoading(false);
    }
  };

  // Handle setting a new password after arriving from the reset email link
  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData?.session) {
        throw new Error('This reset link is invalid or has expired. Please request a new one.');
      }
      const authUser = await api.updatePassword(password);
      setSuccessMsg('Password updated successfully. You are now signed in.');
      const profile = authUser?.id ? await api.getProfile(authUser.id) : null;
      setTimeout(() => {
        if (profile) onSuccess(profile);
        else onClose();
      }, 1200);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div 
        className="modal-content-responsive"
        style={{
          width: '100%',
          maxWidth: '480px',
          maxHeight: '90vh',
          overflowY: 'auto',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-gold)',
          borderRadius: '24px',
          boxShadow: '0 20px 45px -10px rgba(0, 0, 0, 0.45)',
          position: 'relative'
        }}
      >
        {/* Mobile Sheet Grab Handle */}
        <div className="sheet-grab-handle mobile-only" style={{ marginTop: '12px' }} />
        {/* Header Bar */}
        <div style={{
          padding: '20px 24px 16px 24px',
          borderBottom: '1px solid var(--border-glass)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img 
              src="/logo.svg" 
              alt="FuZa" 
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '11px',
                objectFit: 'contain',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
                border: '1px solid rgba(236, 199, 46, 0.35)'
              }}
            />
            <div>
              <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: '1.15rem', color: 'var(--text-primary)' }}>
                {mode === 'login' && 'Welcome Back to FuZa'}
                {mode === 'signup' && 'Create Player Account'}
                {mode === 'forgot' && 'Reset Password'}
                {mode === 'reset' && 'Set a New Password'}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                {mode === 'login' && 'Sign in with your Email or Username'}
                {mode === 'signup' && `Step ${step} of 2 • ${step === 1 ? 'Credentials & Contact' : 'Player Profile'}`}
                {mode === 'forgot' && 'We will send password reset instructions'}
                {mode === 'reset' && 'Choose a new password for your account'}
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              background: 'rgba(255, 255, 255, 0.1)',
              border: 'none',
              color: '#ffffff',
              borderRadius: '50%',
              width: '32px',
              height: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Wizard Progress Bar (Only during Sign Up) */}
        {mode === 'signup' && (
          <div style={{
            padding: '12px 24px',
            background: 'var(--bg-subtle)',
            borderBottom: '1px solid var(--border-glass)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px'
          }}>
            <div style={{ flex: 1, textAlign: 'center' }}>
              <div style={{
                height: '4px',
                borderRadius: '2px',
                background: step >= 1 ? 'var(--accent-gold)' : 'rgba(255, 255, 255, 0.15)',
                transition: 'all 0.3s ease'
              }} />
              <div style={{ fontSize: '0.68rem', fontWeight: 600, marginTop: '4px', color: step === 1 ? 'var(--accent-gold)' : 'var(--text-muted)' }}>
                1. Account
              </div>
            </div>

            <div style={{ flex: 1, textAlign: 'center' }}>
              <div style={{
                height: '4px',
                borderRadius: '2px',
                background: step >= 2 ? 'var(--accent-gold)' : 'rgba(255, 255, 255, 0.15)',
                transition: 'all 0.3s ease'
              }} />
              <div style={{ fontSize: '0.68rem', fontWeight: 600, marginTop: '4px', color: step === 2 ? 'var(--accent-gold)' : 'var(--text-muted)' }}>
                2. Profile
              </div>
            </div>
          </div>
        )}

        {/* Modal Body */}
        <div style={{ padding: '24px' }}>
          {errorMsg && (
            <div style={{
              padding: '12px 14px',
              borderRadius: '10px',
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#f87171',
              fontSize: '0.85rem',
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '16px'
            }}>
              <AlertCircle size={16} />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div style={{
              padding: '12px 14px',
              borderRadius: '10px',
              background: 'rgba(16, 185, 129, 0.15)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              color: 'var(--pitch-neon)',
              fontSize: '0.85rem',
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '16px'
            }}>
              <CheckCircle2 size={16} />
              <span>{successMsg}</span>
            </div>
          )}

          {/* ==================================================== */}
          {/* LOGIN VIEW */}
          {/* ==================================================== */}
          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
                  Email Address or Unique Username
                </label>
                <div style={{ position: 'relative' }}>
                  <User size={16} style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-muted)' }} />
                  <input
                    type="text"
                    placeholder="alex@fuza.com or @alex_striker9"
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    required
                    className="input-field"
                    style={{ paddingLeft: '40px' }}
                  />
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    style={{ background: 'none', border: 'none', color: 'var(--pitch-neon)', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
                  >
                    Forgot Password?
                  </button>
                </div>
                <div style={{ position: 'relative' }}>
                  <Lock size={16} style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-muted)' }} />
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                    className="input-field"
                    style={{ paddingLeft: '40px' }}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary"
                style={{ width: '100%', justifyContent: 'center', padding: '12px', marginTop: '8px', fontSize: '0.95rem' }}
              >
                {loading ? <RefreshCw className="animate-spin" size={18} /> : <>Sign In to FuZa <ArrowRight size={16} /></>}
              </button>

              <div style={{ textAlign: 'center', marginTop: '12px', paddingTop: '16px', borderTop: '1px solid var(--border-glass)' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Don't have an account yet? </span>
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  style={{ background: 'none', border: 'none', color: 'var(--pitch-neon)', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer' }}
                >
                  Create Account →
                </button>
              </div>
            </form>
          )}

          {/* ==================================================== */}
          {/* SIGN UP WIZARD - STEP 1 (Credentials & Handle) */}
          {/* ==================================================== */}
          {mode === 'signup' && step === 1 && (
            <form onSubmit={handleStep1Next} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* Username + Live Availability */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    Unique Username (@handle) *
                  </label>
                  {usernameStatus.message && (
                    <span style={{
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      color: usernameStatus.state === 'available' ? '#34d399' : usernameStatus.state === 'taken' ? '#f87171' : 'var(--text-muted)'
                    }}>
                      {usernameStatus.message}
                    </span>
                  )}
                </div>
                <div style={{ position: 'relative' }}>
                  <span style={{ position: 'absolute', left: '14px', top: '12px', color: 'var(--pitch-neon)', fontWeight: 700 }}>@</span>
                  <input
                    type="text"
                    placeholder="striker9"
                    value={username}
                    onChange={(e) => setUsername(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
                    required
                    className="input-field"
                    style={{
                      paddingLeft: '32px',
                      borderColor: usernameStatus.state === 'available' ? 'rgba(52, 211, 153, 0.5)' : usernameStatus.state === 'taken' ? 'rgba(239, 68, 68, 0.5)' : undefined
                    }}
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
                  Email Address *
                </label>
                <div style={{ position: 'relative' }}>
                  <Mail size={16} style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-muted)' }} />
                  <input
                    type="email"
                    placeholder="player@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="input-field"
                    style={{ paddingLeft: '40px' }}
                  />
                </div>
              </div>

              {/* Phone Number (Mandatory) */}
              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
                  Phone Number *
                </label>
                <div style={{ position: 'relative' }}>
                  <Phone size={16} style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-muted)' }} />
                  <input
                    type="tel"
                    placeholder="e.g. +91 98765 43210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                    className="input-field"
                    style={{ paddingLeft: '40px' }}
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
                  Password * (Min 6 chars)
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock size={16} style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-muted)' }} />
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="input-field"
                    style={{ paddingLeft: '40px' }}
                  />
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
                  Confirm Password *
                </label>
                <div style={{ position: 'relative' }}>
                  <ShieldCheck size={16} style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-muted)' }} />
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    className="input-field"
                    style={{ paddingLeft: '40px' }}
                  />
                </div>
                {confirmPassword && password !== confirmPassword && (
                  <div style={{ fontSize: '0.75rem', color: '#f87171', marginTop: '4px' }}>
                    Passwords do not match
                  </div>
                )}
              </div>

              {emailExistsPrompt && (
                <div style={{
                  padding: '16px',
                  borderRadius: '12px',
                  background: 'rgba(236, 199, 46, 0.12)',
                  border: '1px solid rgba(236, 199, 46, 0.35)',
                  margin: '8px 0 14px 0',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-primary)', fontWeight: 600, marginBottom: '10px' }}>
                    An account for <strong>{email.trim()}</strong> already exists in our database.
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setLoginIdentifier(email.trim());
                      switchMode('login');
                    }}
                    className="btn-primary"
                    style={{ width: '100%', padding: '10px 16px', fontSize: '0.88rem', justifyContent: 'center' }}
                  >
                    Sign In with {email.trim()}
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={usernameStatus.state === 'taken' || loading}
                className="btn-primary"
                style={{ width: '100%', justifyContent: 'center', padding: '12px', marginTop: '8px' }}
              >
                {loading ? 'Checking account...' : <>Next: Player Profile <ArrowRight size={16} /></>}
              </button>

              <div style={{ textAlign: 'center', marginTop: '8px' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Already have an account? </span>
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  style={{ background: 'none', border: 'none', color: 'var(--accent-gold)', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer' }}
                >
                  Sign In
                </button>
              </div>
            </form>
          )}

          {/* ==================================================== */}
          {/* SIGN UP WIZARD - STEP 2 (Player Profile) */}
          {/* ==================================================== */}
          {mode === 'signup' && step === 2 && (
            <form onSubmit={handleSignUpSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
                  Full Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Alex Morgan"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="input-field"
                />
              </div>

              {/* Custom Image Upload */}
              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '8px' }}>
                  Display Picture (Upload Custom Image)
                </label>
                
                <div style={{
                  padding: '16px',
                  background: 'var(--bg-subtle)',
                  border: '1px dashed rgba(236, 199, 46, 0.35)',
                  borderRadius: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px'
                }}>
                  {displayPicture ? (
                    <img
                      src={displayPicture}
                      alt="Custom Upload Preview"
                      style={{
                        width: '64px',
                        height: '64px',
                        borderRadius: '50%',
                        objectFit: 'cover',
                        border: '2px solid var(--accent-gold)',
                        boxShadow: '0 4px 12px var(--accent-gold-glow)'
                      }}
                    />
                  ) : (
                    <div style={{
                      width: '64px',
                      height: '64px',
                      borderRadius: '50%',
                      background: 'var(--bg-input)',
                      border: '2px dashed rgba(255, 255, 255, 0.2)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--text-muted)'
                    }}>
                      <ImageIcon size={26} />
                    </div>
                  )}

                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.avif,image/jpeg,image/png,image/webp,image/avif"
                      onChange={handleImageFileChange}
                      style={{ display: 'none' }}
                    />
                    
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current && fileInputRef.current.click()}
                        className="btn-secondary"
                        style={{ padding: '6px 14px', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                      >
                        <Upload size={14} /> {displayPicture ? 'Change Image' : 'Upload Image'}
                      </button>

                      {displayPicture && (
                        <button
                          type="button"
                          onClick={() => setDisplayPicture('')}
                          style={{
                            padding: '6px 10px',
                            background: 'rgba(239, 68, 68, 0.12)',
                            border: '1px solid rgba(239, 68, 68, 0.3)',
                            color: '#f87171',
                            borderRadius: '8px',
                            fontSize: '0.78rem',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                        >
                          <Trash2 size={13} /> Remove
                        </button>
                      )}
                    </div>

                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      Supports JPG, PNG, WEBP, AVIF (Max 5MB)
                    </div>
                  </div>
                </div>
              </div>

              {/* Preferred Position */}
              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
                  Preferred Football Position
                </label>
                <select
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  className="input-field"
                  style={{ background: 'var(--bg-input)', color: '#ffffff' }}
                >
                  <option value="Goalkeeper">Goalkeeper (GK)</option>
                  <option value="Defender">Defender (DEF)</option>
                  <option value="Midfielder">Midfielder (MID)</option>
                  <option value="Forward">Forward (FWD)</option>
                </select>
              </div>

              {/* Emergency Safety Contact (Optional) */}
              <div style={{
                padding: '14px',
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border-glass)',
                borderRadius: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px'
              }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  Emergency Safety Contact (Optional)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '0.74rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                      Contact Person Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Sarah Connor"
                      value={emergencyContactName}
                      onChange={(e) => setEmergencyContactName(e.target.value)}
                      className="input-field"
                      style={{ fontSize: '0.82rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.74rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                      Contact Phone Number
                    </label>
                    <input
                      type="tel"
                      placeholder="e.g. +44 7911 123456"
                      value={emergencyContactPhone}
                      onChange={(e) => setEmergencyContactPhone(e.target.value)}
                      className="input-field"
                      style={{ fontSize: '0.82rem' }}
                    />
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="btn-secondary"
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  <ArrowLeft size={16} /> Back
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary"
                  style={{ flex: 2, justifyContent: 'center', padding: '12px' }}
                >
                  {loading ? <RefreshCw className="animate-spin" size={18} /> : <><CheckCircle2 size={18} /> Complete Registration</>}
                </button>
              </div>
            </form>
          )}

          {/* ==================================================== */}
          {/* FORGOT PASSWORD VIEW */}
          {/* ==================================================== */}
          {mode === 'forgot' && (
            <form onSubmit={handleForgotPasswordSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
                  Enter your Email Address or Unique Username
                </label>
                <div style={{ position: 'relative' }}>
                  <User size={16} style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-muted)' }} />
                  <input
                    type="text"
                    placeholder="email@example.com or @username"
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    required
                    className="input-field"
                    style={{ paddingLeft: '40px' }}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary"
                style={{ width: '100%', justifyContent: 'center', padding: '12px' }}
              >
                {loading ? <RefreshCw className="animate-spin" size={18} /> : <><Mail size={16} /> Send Reset Link</>}
              </button>

              <div style={{ textAlign: 'center', marginTop: '12px', paddingTop: '16px', borderTop: '1px solid var(--border-glass)' }}>
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  style={{ background: 'none', border: 'none', color: 'var(--pitch-neon)', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer' }}
                >
                  ← Back to Sign In
                </button>
              </div>
            </form>
          )}

          {/* ==================================================== */}
          {/* RESET PASSWORD VIEW (from email link) */}
          {/* ==================================================== */}
          {mode === 'reset' && (
            <form onSubmit={handleResetPasswordSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
                  New Password
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock size={16} style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-muted)' }} />
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    className="input-field"
                    style={{ paddingLeft: '40px' }}
                  />
                </div>
              </div>
              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
                  Confirm New Password
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock size={16} style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-muted)' }} />
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    className="input-field"
                    style={{ paddingLeft: '40px' }}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary"
                style={{ width: '100%', justifyContent: 'center', padding: '12px' }}
              >
                {loading ? <RefreshCw className="animate-spin" size={18} /> : 'Update Password'}
              </button>
            </form>
          )}

        </div>
      </div>

      {cropModalSrc && (
        <ImageCropperModal
          imageSrc={cropModalSrc}
          title="Crop Profile Photo"
          onCropSave={(cropped) => {
            setDisplayPicture(cropped);
            setCropModalSrc(null);
            setErrorMsg('');
          }}
          onClose={() => setCropModalSrc(null)}
        />
      )}
    </div>
  );
}
