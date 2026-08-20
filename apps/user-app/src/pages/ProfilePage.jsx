import React, { useState } from 'react';
import { User, Phone, Shield, Save, CheckCircle2, AlertCircle } from 'lucide-react';

export default function ProfilePage({ user, onUpdateProfile, onLogout }) {
  const [name, setName] = useState(user?.name || '');
  const [username, setUsername] = useState(user?.username || '');
  const [position, setPosition] = useState(user?.position || 'Midfielder');
  const [displayPic, setDisplayPic] = useState(user?.display_picture_url || '');
  const [emergencyName, setEmergencyName] = useState(user?.emergency_contact_name || '');
  const [emergencyPhone, setEmergencyPhone] = useState(user?.emergency_contact_phone || '');
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    const updated = {
      ...user,
      name: name.trim(),
      username: username.trim(),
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
    <div style={{ maxWidth: '720px', margin: '0 auto', padding: '32px 20px 60px 20px' }}>
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
          Player Profile
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
          This information will be displayed on match rosters and used for matchday safety.
        </p>
      </div>

      <div className="glass-panel" style={{ padding: '32px' }}>
        {savedSuccess && (
          <div style={{
            padding: '12px 16px',
            borderRadius: '10px',
            background: 'rgba(16, 185, 129, 0.15)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            color: 'var(--pitch-neon)',
            fontSize: '0.9rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '20px'
          }}>
            <CheckCircle2 size={18} /> Profile updated successfully!
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Avatar Preview & URL */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px', paddingBottom: '20px', borderBottom: '1px solid var(--border-glass)' }}>
            <img
              src={displayPic || `https://api.dicebear.com/7.x/bottts/svg?seed=${name || 'player'}`}
              alt="Avatar Preview"
              style={{
                width: '72px',
                height: '72px',
                borderRadius: '16px',
                objectFit: 'cover',
                border: '2px solid rgba(16, 185, 129, 0.4)'
              }}
            />
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
                Profile Picture URL
              </label>
              <input
                type="url"
                placeholder="https://..."
                value={displayPic}
                onChange={(e) => setDisplayPic(e.target.value)}
                className="input-field"
              />
            </div>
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
              <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
                Username (@handle)
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. striker9"
                className="input-field"
              />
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
              style={{ background: '#0a0e17' }}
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
            background: 'rgba(255, 255, 255, 0.02)',
            border: '1px solid var(--border-glass)',
            borderRadius: '12px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '12px' }}>
              <Phone size={16} style={{ color: 'var(--pitch-neon)' }} />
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
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px' }}>
            <button
              type="button"
              onClick={onLogout}
              className="btn-secondary"
              style={{ color: '#ef4444' }}
            >
              Sign Out
            </button>

            <button type="submit" className="btn-primary">
              <Save size={16} />
              Save Profile Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
