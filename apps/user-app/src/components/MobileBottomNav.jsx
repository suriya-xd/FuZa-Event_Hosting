import React from 'react';
import { Calendar, Image, Trophy, User } from 'lucide-react';

import { avatarUrl } from '../lib/avatar';
export default function MobileBottomNav({ activePage, setActivePage, registeredCount = 0, user, onLogin }) {
  const triggerHaptic = () => {
    if (typeof window !== 'undefined' && window.navigator && window.navigator.vibrate) {
      try {
        window.navigator.vibrate(10);
      } catch (e) {}
    }
  };

  const handleTabClick = (page) => {
    triggerHaptic();
    if ((page === 'profile' || page === 'media' || page === 'my-events') && !user) {
      if (onLogin) onLogin('login');
      return;
    }
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isFixturesActive = activePage === 'browse' || activePage === 'event-detail';

  return (
    <nav 
      className="mobile-only"
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 90,
        background: 'rgba(18, 51, 28, 0.95)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderTop: '1px solid var(--border-glass)',
        paddingBottom: 'calc(6px + var(--safe-area-bottom))',
        paddingTop: '6px',
        boxShadow: '0 -4px 20px rgba(0, 0, 0, 0.35)'
      }}
    >
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-around',
        maxWidth: '500px',
        margin: '0 auto'
      }}>
        {/* Fixtures Tab */}
        <button
          onClick={() => handleTabClick('browse')}
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '6px 0',
            background: 'transparent',
            color: isFixturesActive ? 'var(--accent-gold)' : 'var(--text-muted)',
            position: 'relative',
            transition: 'all 0.2s ease'
          }}
        >
          {isFixturesActive && (
            <div style={{
              position: 'absolute',
              top: '-6px',
              width: '28px',
              height: '3px',
              borderRadius: '2px',
              background: 'var(--accent-gold)',
              boxShadow: '0 0 8px var(--accent-gold-glow)'
            }} />
          )}
          <Calendar size={22} style={{ marginBottom: '3px', transform: isFixturesActive ? 'scale(1.1)' : 'scale(1)', transition: 'transform 0.2s ease' }} />
          <span style={{ fontSize: '0.72rem', fontWeight: isFixturesActive ? 700 : 500 }}>Matches</span>
        </button>

        {/* Gallery Tab */}
        <button
          onClick={() => handleTabClick('media')}
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '6px 0',
            background: 'transparent',
            color: activePage === 'media' ? 'var(--accent-gold)' : 'var(--text-muted)',
            position: 'relative',
            transition: 'all 0.2s ease'
          }}
        >
          {activePage === 'media' && (
            <div style={{
              position: 'absolute',
              top: '-6px',
              width: '28px',
              height: '3px',
              borderRadius: '2px',
              background: 'var(--accent-gold)',
              boxShadow: '0 0 8px var(--accent-gold-glow)'
            }} />
          )}
          <Image size={22} style={{ marginBottom: '3px', transform: activePage === 'media' ? 'scale(1.1)' : 'scale(1)', transition: 'transform 0.2s ease' }} />
          <span style={{ fontSize: '0.72rem', fontWeight: activePage === 'media' ? 700 : 500 }}>Gallery</span>
        </button>

        {/* History Tab */}
        <button
          onClick={() => handleTabClick('my-events')}
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '6px 0',
            background: 'transparent',
            color: activePage === 'my-events' ? 'var(--accent-gold)' : 'var(--text-muted)',
            position: 'relative',
            transition: 'all 0.2s ease'
          }}
        >
          {activePage === 'my-events' && (
            <div style={{
              position: 'absolute',
              top: '-6px',
              width: '28px',
              height: '3px',
              borderRadius: '2px',
              background: 'var(--accent-gold)',
              boxShadow: '0 0 8px var(--accent-gold-glow)'
            }} />
          )}
          <div style={{ position: 'relative', display: 'flex', marginBottom: '3px' }}>
            <Trophy size={22} style={{ transform: activePage === 'my-events' ? 'scale(1.1)' : 'scale(1)', transition: 'transform 0.2s ease' }} />
            {registeredCount > 0 && (
              <span style={{
                position: 'absolute',
                top: '-4px',
                right: '-8px',
                background: 'var(--accent-gold)',
                color: '#0d2615',
                fontSize: '0.62rem',
                fontWeight: 800,
                width: '16px',
                height: '16px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 6px var(--accent-gold-glow)'
              }}>
                {registeredCount}
              </span>
            )}
          </div>
          <span style={{ fontSize: '0.72rem', fontWeight: activePage === 'my-events' ? 700 : 500 }}>History</span>
        </button>

        {/* Profile Tab */}
        <button
          onClick={() => handleTabClick('profile')}
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '6px 0',
            background: 'transparent',
            color: activePage === 'profile' ? 'var(--accent-gold)' : 'var(--text-muted)',
            position: 'relative',
            transition: 'all 0.2s ease'
          }}
        >
          {activePage === 'profile' && (
            <div style={{
              position: 'absolute',
              top: '-6px',
              width: '28px',
              height: '3px',
              borderRadius: '2px',
              background: 'var(--accent-gold)',
              boxShadow: '0 0 8px var(--accent-gold-glow)'
            }} />
          )}
          {user ? (
            <img 
              src={avatarUrl(user)} 
              alt="Profile" 
              style={{
                width: '22px',
                height: '22px',
                borderRadius: '50%',
                objectFit: 'cover',
                marginBottom: '3px',
                border: activePage === 'profile' ? '2px solid var(--accent-gold)' : '1px solid var(--border-glass)'
              }}
            />
          ) : (
            <User size={22} style={{ marginBottom: '3px', transform: activePage === 'profile' ? 'scale(1.1)' : 'scale(1)', transition: 'transform 0.2s ease' }} />
          )}
          <span style={{ fontSize: '0.72rem', fontWeight: activePage === 'profile' ? 700 : 500 }}>
            {user ? 'Profile' : 'Sign In'}
          </span>
        </button>
      </div>
    </nav>
  );
}
