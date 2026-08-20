import React, { useState } from 'react';
import { ArrowLeft, Calendar, MapPin, Users, Share2, Check, ExternalLink, Receipt, ShieldCheck } from 'lucide-react';
import RosterGrid from '../components/RosterGrid';
import CalendarButton from '../components/CalendarButton';

export default function EventDetailPage({ 
  event, 
  onBack, 
  onJoinClick, 
  isRegistered, 
  onViewReceipt,
  user
}) {
  const [copied, setCopied] = useState(false);

  if (!event) return null;

  const eventDate = new Date(event.event_date);
  const formattedDate = eventDate.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
  const formattedTime = eventDate.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit'
  });

  const spotsLeft = Math.max(0, event.max_participants - (event.participant_count || (event.participants?.length || 0)));
  const isFull = spotsLeft === 0;

  const costFormatted = event.cost_cents === 0 ? 'FREE' : `₹${(event.cost_cents / 100).toFixed(2)}`;

  const handleCopyShareLink = () => {
    const url = `${window.location.origin}/event/${event.share_slug || event.id}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '24px 20px 60px 20px' }}>
      {/* Back button and share button */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <button
          onClick={onBack}
          className="btn-secondary"
          style={{ padding: '8px 14px', fontSize: '0.85rem' }}
        >
          <ArrowLeft size={16} />
          Back to Fixtures
        </button>

        <button
          onClick={handleCopyShareLink}
          className="btn-secondary"
          style={{ padding: '8px 14px', fontSize: '0.85rem' }}
        >
          {copied ? <Check size={16} style={{ color: 'var(--accent-gold)' }} /> : <Share2 size={16} />}
          {copied ? 'Link Copied!' : 'Share Match'}
        </button>
      </div>

      {/* Main Header Card */}
      <div className="glass-panel" style={{ padding: '32px', marginBottom: '24px', position: 'relative', background: 'var(--bg-card)', border: '1px solid var(--border-gold)' }}>
        {/* Status indicator bar */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '16px'
        }}>
          <div className="capacity-pill">
            <span className={`capacity-indicator ${isFull ? 'capacity-full' : spotsLeft <= 3 ? 'capacity-limited' : 'capacity-available'}`} />
            <span style={{ 
              color: isFull ? '#f87171' : spotsLeft <= 3 ? 'var(--accent-gold)' : '#4ade80',
              fontWeight: 700 
            }}>
              {isFull ? 'Fixture Full' : `${spotsLeft} spots available`}
            </span>
          </div>

          <div style={{
            fontSize: '1.2rem',
            fontWeight: 800,
            color: 'var(--accent-gold)',
            background: 'rgba(236, 199, 46, 0.15)',
            border: '1px solid rgba(236, 199, 46, 0.35)',
            padding: '6px 14px',
            borderRadius: '10px'
          }}>
            {costFormatted}
          </div>
        </div>

        <h1 style={{
          fontSize: 'clamp(1.6rem, 3vw, 2.3rem)',
          fontWeight: 800,
          color: 'var(--text-primary)',
          marginBottom: '16px',
          lineHeight: '1.25'
        }}>
          {event.title}
        </h1>

        {/* Quick Specs */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '16px',
          padding: '20px',
          background: 'var(--bg-subtle)',
          border: '1px solid var(--border-glass)',
          borderRadius: '12px',
          marginBottom: '20px'
        }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
            <Calendar size={18} style={{ color: 'var(--accent-gold)', marginTop: '2px' }} />
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Date & Time</div>
              <div style={{ fontSize: '0.92rem', color: '#ffffff', fontWeight: 600 }}>{formattedDate}</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--accent-gold)', fontWeight: 700 }}>{formattedTime} Kickoff</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
            <MapPin size={18} style={{ color: 'var(--accent-gold)', marginTop: '2px' }} />
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Venue</div>
              <div style={{ fontSize: '0.92rem', color: '#ffffff', fontWeight: 600 }}>{event.venue_name}</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{event.venue_address}</div>
              {event.venue_maps_url && (
                <a 
                  href={event.venue_maps_url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', color: 'var(--accent-gold)', marginTop: '4px', textDecoration: 'underline', fontWeight: 600 }}
                >
                  Open in Maps <ExternalLink size={11} />
                </a>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
            <Users size={18} style={{ color: 'var(--accent-gold)', marginTop: '2px' }} />
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Squad Capacity</div>
              <div style={{ fontSize: '0.92rem', color: '#ffffff', fontWeight: 600 }}>
                {event.participant_count || (event.participants?.length || 0)} / {event.max_participants} Players
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Balanced Game Format</div>
            </div>
          </div>
        </div>

        {/* Description */}
        {event.description && (
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.6', marginBottom: '24px' }}>
            {event.description}
          </div>
        )}

        {/* CTA Banner: Join or Registered Controls */}
        <div style={{
          padding: '20px',
          borderRadius: '12px',
          background: isRegistered 
            ? 'rgba(236, 199, 46, 0.12)' 
            : 'var(--bg-subtle)',
          border: isRegistered ? '1px solid var(--border-gold)' : '1px solid var(--border-glass)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px'
        }}>
          {isRegistered ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(236, 199, 46, 0.15)', color: 'var(--accent-gold)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <ShieldCheck size={24} />
                </div>
                <div>
                  <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>You are registered for this fixture!</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--accent-gold)', fontWeight: 600 }}>See you on the pitch. Don't forget your kit & shinpads.</div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <CalendarButton event={event} />
                <button 
                  onClick={() => onViewReceipt(event)}
                  className="btn-secondary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.88rem' }}
                >
                  <Receipt size={16} />
                  View Receipt
                </button>
              </div>
            </>
          ) : (
            <>
              <div>
                <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {isFull ? 'This match has reached capacity' : 'Ready to play?'}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  {isFull ? 'Check back later or browse other upcoming fixtures.' : `Secure your spot for ${costFormatted}. Instant confirmation.`}
                </div>
              </div>

              <button
                onClick={() => onJoinClick(event)}
                disabled={isFull}
                className="btn-primary"
                style={{ padding: '12px 28px', fontSize: '0.95rem' }}
              >
                {isFull ? 'Squad Full' : `Join Match (${costFormatted})`}
              </button>
            </>
          )}
        </div>
      </div>

      {/* PARTICIPANT ROSTER */}
      <div className="glass-panel" style={{ padding: '28px', background: 'var(--bg-card)' }}>
        <RosterGrid 
          participants={event.participants || []}
          maxParticipants={event.max_participants}
        />
      </div>

      {/* MOBILE FLOATING STICKY CTA BAR */}
      <div 
        className="mobile-only"
        style={{
          position: 'fixed',
          bottom: user ? 'calc(var(--bottom-nav-height) + var(--safe-area-bottom) + 8px)' : 'calc(var(--safe-area-bottom) + 12px)',
          left: '12px',
          right: '12px',
          zIndex: 85,
          background: 'rgba(26, 69, 38, 0.95)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          border: '1px solid var(--border-gold)',
          borderRadius: '16px',
          padding: '12px 16px',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
          <div>
            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#ffffff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '160px' }}>
              {event.title}
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--accent-gold)', fontWeight: 700 }}>
              {costFormatted} • {isFull ? 'Full' : `${spotsLeft} spots`}
            </div>
          </div>

          {isRegistered ? (
            <button
              onClick={() => onViewReceipt(event)}
              className="btn-secondary"
              style={{ padding: '8px 14px', fontSize: '0.82rem', whiteSpace: 'nowrap' }}
            >
              <Receipt size={14} /> Receipt
            </button>
          ) : (
            <button
              onClick={() => onJoinClick(event)}
              disabled={isFull}
              className="btn-primary"
              style={{ padding: '10px 18px', fontSize: '0.85rem', whiteSpace: 'nowrap' }}
            >
              {isFull ? 'Full' : `Join (${costFormatted})`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
