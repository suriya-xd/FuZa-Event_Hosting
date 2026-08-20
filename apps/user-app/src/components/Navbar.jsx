import React from 'react';
import { Calendar, Image, Trophy, User, ShieldAlert } from 'lucide-react';

export default function Navbar({ activePage, setActivePage, user, onLogin, onLogout }) {
  return (
    <header style={{
      position: 'sticky',
      top: 0,
      zIndex: 50,
      background: 'rgba(18, 51, 28, 0.92)',
      backdropFilter: 'blur(16px)',
      WebkitBackdropFilter: 'blur(16px)',
      borderBottom: '1px solid var(--border-glass)',
      boxShadow: '0 4px 20px rgba(0, 0, 0, 0.25)'
    }}>
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '14px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        {/* Brand Logo */}
        <div 
          onClick={() => setActivePage('browse')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            cursor: 'pointer'
          }}
        >
          <div style={{
            width: '38px',
            height: '38px',
            borderRadius: '10px',
            background: 'linear-gradient(135deg, #2F7842 0%, #1e4d29 100%)',
            border: '1px solid rgba(236, 199, 46, 0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.25rem',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)'
          }}>
            ⚽
          </div>
          <div>
            <div style={{
              fontFamily: 'var(--font-heading)',
              fontSize: '1.35rem',
              fontWeight: 800,
              letterSpacing: '-0.02em',
              background: 'linear-gradient(90deg, #FFFFFF 0%, #ECC72E 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}>
              FuZa
            </div>
            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>
              Football Community
            </div>
          </div>
        </div>

        {/* Navigation Links (Desktop Only) */}
        <nav className="desktop-only" style={{ alignItems: 'center', gap: '8px' }}>
          <button
            onClick={() => setActivePage('browse')}
            style={{
              padding: '8px 14px',
              borderRadius: '10px',
              background: activePage === 'browse' || activePage === 'event-detail' ? 'rgba(236, 199, 46, 0.15)' : 'transparent',
              color: activePage === 'browse' || activePage === 'event-detail' ? 'var(--accent-gold)' : 'var(--text-secondary)',
              border: activePage === 'browse' || activePage === 'event-detail' ? '1px solid rgba(236, 199, 46, 0.35)' : '1px solid transparent',
              fontWeight: 700,
              fontSize: '0.9rem',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.2s ease'
            }}
          >
            <Calendar size={16} />
            Matches
          </button>

          <button
            onClick={() => {
              if (!user) {
                if (onLogin) onLogin('login');
              } else {
                setActivePage('media');
              }
            }}
            style={{
              padding: '8px 14px',
              borderRadius: '10px',
              background: activePage === 'media' ? 'rgba(236, 199, 46, 0.15)' : 'transparent',
              color: activePage === 'media' ? 'var(--accent-gold)' : 'var(--text-secondary)',
              border: activePage === 'media' ? '1px solid rgba(236, 199, 46, 0.35)' : '1px solid transparent',
              fontWeight: 700,
              fontSize: '0.9rem',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.2s ease'
            }}
          >
            <Image size={16} />
            Gallery
          </button>

          <button
            onClick={() => {
              if (!user) {
                if (onLogin) onLogin('login');
              } else {
                setActivePage('my-events');
              }
            }}
            style={{
              padding: '8px 14px',
              borderRadius: '10px',
              background: activePage === 'my-events' ? 'rgba(236, 199, 46, 0.15)' : 'transparent',
              color: activePage === 'my-events' ? 'var(--accent-gold)' : 'var(--text-secondary)',
              border: activePage === 'my-events' ? '1px solid rgba(236, 199, 46, 0.35)' : '1px solid transparent',
              fontWeight: 700,
              fontSize: '0.9rem',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.2s ease'
            }}
          >
            <Trophy size={16} />
            History
          </button>
        </nav>

        {/* User Profile (If Logged In) / Sign In Action */}
        {user ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div 
              onClick={() => setActivePage('profile')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '6px 14px',
                borderRadius: '30px',
                background: 'var(--bg-card)',
                border: '1px solid var(--border-glass)',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              <img 
                src={user.display_picture_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'} 
                alt={user.name}
                style={{ width: '28px', height: '28px', borderRadius: '50%', objectFit: 'cover', border: '1.5px solid var(--accent-gold)' }}
              />
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>{user.name.split(' ')[0]}</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--accent-gold)', fontWeight: 600 }}>@{user.username || 'player'}</div>
              </div>
            </div>
          </div>
        ) : (
          <button
            onClick={() => onLogin('login')}
            className="btn-primary"
            style={{ padding: '8px 18px', fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <User size={15} />
            Sign In
          </button>
        )}
      </div>
    </header>
  );
}
