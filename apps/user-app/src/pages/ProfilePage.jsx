import React, { useState, useRef } from 'react';
import { User, Phone, Shield, Save, CheckCircle2, AlertCircle, Upload, Trash2, Lock, X } from 'lucide-react';
import ImageCropperModal from '../components/ImageCropperModal';
import { validateImageFile, checkImageCanLoad } from '../lib/imageUtils';

import { fallbackAvatar } from '../lib/avatar';
export default function ProfilePage({ user, onUpdateProfile, onLogout, onOpenPolicy }) {
  const [name, setName] = useState(user?.name || '');
  const [username, setUsername] = useState(user?.username || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [position, setPosition] = useState(user?.position || 'Midfielder');
  const [displayPic, setDisplayPic] = useState(user?.display_picture_url || '');
  const [emergencyName, setEmergencyName] = useState(user?.emergency_contact_name || '');
  const [emergencyPhone, setEmergencyPhone] = useState(user?.emergency_contact_phone || '');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [cropModalSrc, setCropModalSrc] = useState(null);
  const [fileError, setFileError] = useState('');
  const fileInputRef = useRef(null);

  const handleImageFileChange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    // Reset input so selecting the same file triggers onChange
    e.target.value = '';

    const validation = validateImageFile(file);
    if (!validation.valid) {
      setFileError(validation.error);
      return;
    }

    setFileError('');
    const reader = new FileReader();
    reader.onload = async (event) => {
      const dataUrl = event.target.result;
      const canLoad = await checkImageCanLoad(dataUrl);
      if (!canLoad.valid) {
        setFileError(canLoad.error);
        return;
      }
      setCropModalSrc(dataUrl);
    };
    reader.onerror = () => {
      setFileError('Failed to read the selected file.');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const updated = {
      ...user,
      name: name.trim(),
      username: (user?.username || username || '').trim().replace(/^@/, ''),
      phone: phone.trim(),
      position,
      display_picture_url: displayPic.trim(),
      emergency_contact_name: emergencyName.trim(),
      emergency_contact_phone: emergencyPhone.trim()
    };
    onUpdateProfile(updated);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div style={{ maxWidth: 'var(--container-form)', margin: '0 auto', padding: '32px var(--page-gutter) 60px var(--page-gutter)' }}>
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
          Player Profile
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
          This information will be displayed on match rosters and used for matchday safety.
        </p>
      </div>

      <div className="glass-panel" style={{ padding: '32px', background: 'var(--bg-card)', border: '1px solid var(--border-gold)' }}>
        {savedSuccess && (
          <div style={{
            padding: '12px 16px',
            borderRadius: '10px',
            background: 'rgba(236, 199, 46, 0.15)',
            border: '1px solid rgba(236, 199, 46, 0.35)',
            color: 'var(--accent-gold)',
            fontSize: '0.9rem',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '20px'
          }}>
            <CheckCircle2 size={18} /> Profile updated successfully!
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Avatar Preview & Custom File Upload */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', paddingBottom: '20px', borderBottom: '1px solid var(--border-glass)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
              <img
                src={displayPic || fallbackAvatar(name)}
                alt="Avatar Preview"
                style={{
                  width: '76px',
                  height: '76px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: '2px solid var(--accent-gold)',
                  boxShadow: '0 4px 12px var(--accent-gold-glow)'
                }}
              />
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
                    style={{ padding: '7px 14px', fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  >
                    <Upload size={14} /> {displayPic ? 'Change Photo' : 'Upload Photo'}
                  </button>

                  {displayPic && (
                    <button
                      type="button"
                      onClick={() => setDisplayPic('')}
                      style={{
                        padding: '7px 12px',
                        background: 'rgba(239, 68, 68, 0.12)',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        color: '#f87171',
                        borderRadius: '8px',
                        fontSize: '0.8rem',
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

                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  Supports JPG, PNG, WEBP, AVIF (Max 5MB)
                </div>
              </div>
            </div>

            {fileError && (
              <div style={{
                padding: '10px 14px',
                borderRadius: '8px',
                background: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                color: '#f87171',
                fontSize: '0.82rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <AlertCircle size={15} />
                  <span>{fileError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setFileError('')}
                  style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer', display: 'flex' }}
                >
                  <X size={14} />
                </button>
              </div>
            )}
          </div>

          {/* Name & Username */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
                Full Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="input-field"
              />
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  Username (@handle)
                </label>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                  <Lock size={12} /> Permanent
                </span>
              </div>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: '14px', top: '12px', color: 'var(--text-muted)', fontWeight: 700 }}>@</span>
                <input
                  type="text"
                  value={(user?.username || username || '').replace(/^@/, '')}
                  disabled
                  readOnly
                  placeholder="striker9"
                  className="input-field"
                  style={{
                    paddingLeft: '32px',
                    paddingRight: '36px',
                    cursor: 'not-allowed',
                    opacity: 0.72,
                    background: 'rgba(255, 255, 255, 0.04)',
                    borderColor: 'rgba(255, 255, 255, 0.1)'
                  }}
                />
                <Lock size={15} style={{ position: 'absolute', right: '14px', top: '14px', color: 'var(--text-muted)', opacity: 0.6 }} />
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                Username cannot be changed.
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
                Phone Number *
              </label>
              <div style={{ position: 'relative' }}>
                <Phone size={16} style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-muted)' }} />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. +44 7911 123456"
                  required
                  className="input-field"
                  style={{ paddingLeft: '40px' }}
                />
              </div>
            </div>
          </div>

          {/* Football Position */}
          <div>
            <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
              Primary Football Position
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

          {/* Emergency Contact */}
          <div style={{
            marginTop: '8px',
            padding: '20px',
            background: 'var(--bg-subtle)',
            border: '1px solid var(--border-glass)',
            borderRadius: '12px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '12px' }}>
              <Phone size={16} style={{ color: 'var(--accent-gold)' }} />
              Emergency Safety Contact (Admin/Organizer only)
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                  Contact Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Sarah Connor"
                  value={emergencyName}
                  onChange={(e) => setEmergencyName(e.target.value)}
                  className="input-field"
                />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                  Contact Phone Number
                </label>
                <input
                  type="tel"
                  placeholder="e.g. +44 7911 123456"
                  value={emergencyPhone}
                  onChange={(e) => setEmergencyPhone(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{
            display: 'flex',
            flexWrap: 'wrap-reverse',
            gap: '12px',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: '20px',
            paddingTop: '16px',
            borderTop: '1px solid var(--border-glass)'
          }}>
            <button
              type="button"
              onClick={onLogout}
              className="btn-secondary"
              style={{
                color: '#f87171',
                borderColor: 'rgba(239, 68, 68, 0.3)',
                height: '48px',
                padding: '0 20px',
                justifyContent: 'center',
                whiteSpace: 'nowrap'
              }}
            >
              Sign Out
            </button>

            <button
              type="submit"
              className="btn-primary"
              style={{
                flex: 1,
                minWidth: '180px',
                height: '48px',
                padding: '0 24px',
                justifyContent: 'center',
                whiteSpace: 'nowrap',
                fontSize: '0.95rem',
                fontWeight: 700
              }}
            >
              <Save size={18} />
              Save Changes
            </button>
          </div>
        </form>
      </div>

      {/* Legal & Policy Links */}
      <div className="glass-panel" style={{ padding: '24px', marginTop: '24px', background: 'var(--bg-card)' }}>
        <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '12px' }}>
          Terms & Platform Policies
        </div>
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', fontSize: '0.85rem' }}>
          <span
            style={{ cursor: 'pointer', color: 'var(--accent-gold)', textDecoration: 'underline', fontWeight: 600 }}
            onClick={() => onOpenPolicy && onOpenPolicy('terms')}
          >
            Terms & Conditions
          </span>
          <span
            style={{ cursor: 'pointer', color: 'var(--accent-gold)', textDecoration: 'underline', fontWeight: 600 }}
            onClick={() => onOpenPolicy && onOpenPolicy('privacy')}
          >
            Privacy Policy
          </span>
          <span
            style={{ cursor: 'pointer', color: 'var(--accent-gold)', textDecoration: 'underline', fontWeight: 600 }}
            onClick={() => onOpenPolicy && onOpenPolicy('refund')}
          >
            Refund & Cancellation
          </span>
          <span
            style={{ cursor: 'pointer', color: 'var(--accent-gold)', textDecoration: 'underline', fontWeight: 600 }}
            onClick={() => onOpenPolicy && onOpenPolicy('contact')}
          >
            Contact Us
          </span>
        </div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '14px' }}>
          © 2026 FuZa Football • Secured by Razorpay Merchant Gateway
        </div>
      </div>

      {cropModalSrc && (
        <ImageCropperModal
          imageSrc={cropModalSrc}
          title="Crop Profile Photo"
          onCropSave={(cropped) => {
            setDisplayPic(cropped);
            setCropModalSrc(null);
            setFileError('');
          }}
          onClose={() => setCropModalSrc(null)}
        />
      )}
    </div>
  );
}
