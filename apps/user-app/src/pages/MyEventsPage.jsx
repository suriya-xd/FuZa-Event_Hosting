import React, { useState } from 'react';
import { Calendar, Trophy, Receipt, Image, Clock, MapPin, CheckCircle2, ChevronRight } from 'lucide-react';
import CalendarButton from '../components/CalendarButton';

export default function MyEventsPage({ 
  registeredEvents = [], 
  mediaList = [], 
  onSelectEvent, 
  onViewReceipt 
}) {
  const [tab, setTab] = useState('upcoming'); // 'upcoming' | 'past'

  const now = new Date();
  const upcomingMatches = registeredEvents.filter(e => new Date(e.event_date) >= now);
  const pastMatches = registeredEvents.filter(e => new Date(e.event_date) < now);

  const displayedMatches = tab === 'upcoming' ? upcomingMatches : pastMatches;

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '32px 20px 60px 20px' }}>
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
          My Match Participation
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
          Track your registered fixtures, download calendars, view payment receipts, and look back at match photography.
        </p>
      </div>

      {/* Tabs */}
      <div style={{
        display: 'flex',
        gap: '12px',
        borderBottom: '1px solid var(--border-glass)',
        paddingBottom: '14px',
        marginBottom: '28px'
      }}>
        <button
          onClick={() => setTab('upcoming')}
          style={{
            padding: '10px 20px',
            borderRadius: '12px',
            background: tab === 'upcoming' ? 'rgba(16, 185, 129, 0.2)' : 'transparent',
            color: tab === 'upcoming' ? 'var(--pitch-neon)' : 'var(--text-secondary)',
            border: tab === 'upcoming' ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid transparent',
            fontWeight: 700,
            fontSize: '0.92rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer'
          }}
        >
          <Clock size={16} />
          Upcoming Fixtures ({upcomingMatches.length})
        </button>

        <button
          onClick={() => setTab('past')}
          style={{
            padding: '10px 20px',
            borderRadius: '12px',
            background: tab === 'past' ? 'rgba(16, 185, 129, 0.2)' : 'transparent',
            color: tab === 'past' ? 'var(--pitch-neon)' : 'var(--text-secondary)',
            border: tab === 'past' ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid transparent',
            fontWeight: 700,
            fontSize: '0.92rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer'
          }}
        >
          <Trophy size={16} />
          Past Matches ({pastMatches.length})
        </button>
      </div>

      {/* Matches List */}
      {displayedMatches.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {displayedMatches.map(match => {
            const matchDate = new Date(match.event_date);
            const dateStr = matchDate.toLocaleDateString('en-GB', {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
              year: 'numeric'
            });
            const timeStr = matchDate.toLocaleTimeString('en-GB', {
              hour: '2-digit',
              minute: '2-digit'
            });

            // Find match tagged photos
            const eventPhotos = mediaList.filter(m => m.event_id === match.id);

            return (
              <div key={match.id} className="glass-panel" style={{ padding: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                      <span style={{ fontSize: '0.8rem', color: 'var(--pitch-neon)', fontWeight: 700, textTransform: 'uppercase' }}>
                        {dateStr} • {timeStr}
                      </span>
                      <span style={{ padding: '2px 8px', borderRadius: '4px', background: 'rgba(16, 185, 129, 0.15)', color: 'var(--pitch-neon)', fontSize: '0.72rem', fontWeight: 600 }}>
                        Confirmed Squad
                      </span>
                    </div>
                    <h3 
                      onClick={() => onSelectEvent(match)}
                      style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', cursor: 'pointer' }}
                    >
                      {match.title}
                    </h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', fontSize: '0.86rem', marginTop: '4px' }}>
                      <MapPin size={14} style={{ color: 'var(--pitch-neon)' }} />
                      {match.venue_name}
                    </div>
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    {tab === 'upcoming' && <CalendarButton event={match} />}
                    <button 
                      onClick={() => onViewReceipt(match)}
                      className="btn-secondary"
                      style={{ padding: '8px 14px', fontSize: '0.85rem' }}
                    >
                      <Receipt size={15} />
                      Receipt
                    </button>
                    <button 
                      onClick={() => onSelectEvent(match)}
                      className="btn-secondary"
                      style={{ padding: '8px 14px', fontSize: '0.85rem' }}
                    >
                      View Details <ChevronRight size={14} />
                    </button>
                  </div>
                </div>

                {/* If Past Match: Dedicated Event-Specific Media Sub-section */}
                {tab === 'past' && (
                  <div style={{
                    marginTop: '18px',
                    paddingTop: '16px',
                    borderTop: '1px solid var(--border-glass)'
                  }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '12px' }}>
                      <Image size={15} style={{ color: 'var(--pitch-neon)' }} />
                      Match Photography Highlights ({eventPhotos.length})
                    </div>

                    {eventPhotos.length > 0 ? (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '12px' }}>
                        {eventPhotos.map(photo => (
                          <div 
                            key={photo.id}
                            style={{
                              borderRadius: '10px',
                              overflow: 'hidden',
                              border: '1px solid var(--border-glass)',
                              position: 'relative',
                              aspectRatio: '16/10'
                            }}
                          >
                            <img 
                              src={photo.media_url} 
                              alt={photo.caption || 'Match moment'} 
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                            {photo.caption && (
                              <div style={{
                                position: 'absolute',
                                bottom: 0,
                                left: 0,
                                right: 0,
                                padding: '6px 8px',
                                background: 'rgba(0, 0, 0, 0.75)',
                                fontSize: '0.72rem',
                                color: '#ffffff'
                              }}>
                                {photo.caption}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                        No match photos uploaded by organizers for this fixture yet.
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="glass-panel" style={{ padding: '60px 20px', textAlign: 'center' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>⚽</div>
          <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '8px' }}>
            No {tab} matches found
          </h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            {tab === 'upcoming' 
              ? 'You have not registered for any upcoming fixtures yet.' 
              : 'You have no past match participation records.'}
          </p>
        </div>
      )}
    </div>
  );
}
