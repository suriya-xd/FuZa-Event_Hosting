import React from 'react';
import { User, Shield } from 'lucide-react';

export default function RosterGrid({ participants = [], maxParticipants = 14 }) {
  const getPositionBadgeClass = (pos) => {
    switch (pos?.toLowerCase()) {
      case 'goalkeeper': return 'badge-pos-gk';
      case 'defender': return 'badge-pos-def';
      case 'midfielder': return 'badge-pos-mid';
      case 'forward': return 'badge-pos-fwd';
      default: return 'badge-pos-mid';
    }
  };

  const emptySlotsCount = Math.max(0, maxParticipants - participants.length);

  return (
    <div style={{ marginTop: '20px' }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '16px'
      }}>
        <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Shield size={18} style={{ color: 'var(--accent-gold)' }} />
          Squad Lineup ({participants.length}/{maxParticipants})
        </h3>
        <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
          {emptySlotsCount === 0 ? 'Squad Full' : `${emptySlotsCount} open spots`}
        </span>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 170px), 1fr))',
        gap: '10px'
      }}>
        {participants.map((player, idx) => (
          <div 
            key={player.registration_id || player.user_id || idx}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '12px 14px',
              borderRadius: '12px',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-glass)',
              boxShadow: '0 2px 6px rgba(0, 0, 0, 0.15)',
              transition: 'all 0.2s ease'
            }}
          >
            {/* Player Avatar */}
            <div style={{ position: 'relative' }}>
              <img 
                src={player.display_picture_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${player.name}`} 
                alt={player.name}
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '10px',
                  objectFit: 'cover',
                  border: '1.5px solid var(--accent-gold)'
                }}
              />
              <div style={{
                position: 'absolute',
                bottom: '-4px',
                right: '-4px',
                width: '18px',
                height: '18px',
                borderRadius: '50%',
                background: 'var(--accent-gold)',
                border: '1px solid #12331c',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.65rem',
                fontWeight: 800,
                color: '#0d2615'
              }}>
                {idx + 1}
              </div>
            </div>

            {/* Player Details */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{
                fontSize: '0.92rem',
                fontWeight: 700,
                color: 'var(--text-primary)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}>
                {player.name}
              </div>
              <div style={{
                fontSize: '0.75rem',
                color: 'var(--text-muted)',
                marginBottom: '4px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}>
                @{player.username || 'player'}
              </div>
              <span className={`badge-pos ${getPositionBadgeClass(player.position)}`}>
                {player.position || 'Midfielder'}
              </span>
            </div>
          </div>
        ))}

        {/* Empty Slot Placeholders */}
        {Array.from({ length: emptySlotsCount }).map((_, idx) => (
          <div 
            key={`empty-${idx}`}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '12px 14px',
              borderRadius: '12px',
              background: 'var(--bg-subtle)',
              border: '1px dashed rgba(255, 255, 255, 0.15)',
              opacity: 0.8
            }}
          >
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              background: 'var(--bg-input)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-muted)'
            }}>
              <User size={18} />
            </div>
            <div>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                Spot {participants.length + idx + 1}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                Available
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
