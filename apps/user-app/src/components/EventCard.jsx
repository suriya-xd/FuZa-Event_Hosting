import React from 'react';
import { Calendar, MapPin, Users, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function EventCard({ event, onSelect, isRegistered }) {
  const eventDate = new Date(event.event_date);
  const formattedDate = eventDate.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
  const formattedTime = eventDate.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit'
  });

  const spotsLeft = Math.max(0, event.max_participants - (event.participant_count || 0));
  const isFull = spotsLeft === 0;

  const costFormatted = event.cost_cents === 0 ? 'FREE' : `₹${(event.cost_cents / 100).toFixed(2)}`;

  return (
    <div 
      className="glass-panel glass-panel-hover"
      onClick={() => onSelect(event)}
      style={{
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        cursor: 'pointer',
        position: 'relative',
        overflow: 'hidden',
        background: 'var(--bg-card)'
      }}
    >
      {/* Top Accent Line */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: '3px',
        background: isRegistered 
          ? 'linear-gradient(90deg, #ECC72E, #4ade80)' 
          : isFull 
            ? 'linear-gradient(90deg, #e11d48, #f87171)' 
            : 'linear-gradient(90deg, #ECC72E, #2F7842)'
      }} />

      <div>
        {/* Top Badges */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <div className="capacity-pill">
            <span className={`capacity-indicator ${isFull ? 'capacity-full' : spotsLeft <= 3 ? 'capacity-limited' : 'capacity-available'}`} />
            <span style={{ 
              color: isFull ? '#f87171' : spotsLeft <= 3 ? 'var(--accent-gold)' : '#4ade80',
              fontWeight: 700
            }}>
              {isFull ? 'Fixture Full' : `${spotsLeft} spots left`}
            </span>
          </div>

          <div style={{
            fontSize: '0.95rem',
            fontWeight: 800,
            color: 'var(--accent-gold)',
            background: 'rgba(236, 199, 46, 0.15)',
            padding: '4px 12px',
            borderRadius: '8px',
            border: '1px solid rgba(236, 199, 46, 0.35)'
          }}>
            {costFormatted}
          </div>
        </div>

        {/* Title */}
        <h3 style={{
          fontSize: '1.25rem',
          fontWeight: 700,
          color: 'var(--text-primary)',
          marginBottom: '12px',
          lineHeight: '1.3'
        }}>
          {event.title}
        </h3>

        {/* Info Rows */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            <Calendar size={15} style={{ color: 'var(--accent-gold)', flexShrink: 0 }} />
            <span>{formattedDate} • <strong style={{ color: '#ffffff' }}>{formattedTime}</strong></span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            <MapPin size={15} style={{ color: 'var(--accent-gold)', flexShrink: 0 }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{event.venue_name}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            <Users size={15} style={{ color: 'var(--accent-gold)', flexShrink: 0 }} />
            <span>
              {event.participant_count || 0}/{event.max_participants} Players registered
              {event.teams_per_session ? ` • ${event.teams_per_session} Teams` : ''}
            </span>
          </div>
        </div>
      </div>

      {/* Footer / Action */}
      <div style={{
        paddingTop: '14px',
        borderTop: '1px solid var(--border-glass)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        {isRegistered ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#4ade80', fontWeight: 700, fontSize: '0.88rem' }}>
            <CheckCircle2 size={16} />
            You're in the squad!
          </div>
        ) : (
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            {isFull ? 'View Match Roster' : 'Tap to inspect & join'}
          </span>
        )}

        <div style={{
          width: '32px',
          height: '32px',
          borderRadius: '50%',
          background: 'rgba(236, 199, 46, 0.15)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--accent-gold)'
        }}>
          <ArrowRight size={16} />
        </div>
      </div>
    </div>
  );
}
