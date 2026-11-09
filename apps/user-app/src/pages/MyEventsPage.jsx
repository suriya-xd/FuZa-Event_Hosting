import React, { useState } from 'react';
import { Calendar, Trophy, Receipt, Image, Clock, MapPin, CheckCircle2, ChevronRight, UserPlus, Shield } from 'lucide-react';
import CalendarButton from '../components/CalendarButton';
import { getTeamConfig } from '../components/UserTeamsPitchView';

export default function MyEventsPage({ 
  registeredEvents = [], 
  mediaList = [], 
  onSelectEvent, 
  onViewReceipt,
  onInviteFriends,
  user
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
            background: tab === 'upcoming' ? 'var(--accent-gold)' : 'var(--bg-card)',
            color: tab === 'upcoming' ? '#0d2615' : 'var(--text-secondary)',
            border: tab === 'upcoming' ? '1px solid var(--accent-gold)' : '1px solid var(--border-glass)',
            boxShadow: tab === 'upcoming' ? '0 4px 12px var(--accent-gold-glow)' : '0 2px 6px rgba(0, 0, 0, 0.15)',
            fontWeight: 700,
            fontSize: '0.92rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer',
            transition: 'all 0.2s ease'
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
            background: tab === 'past' ? 'var(--accent-gold)' : 'var(--bg-card)',
            color: tab === 'past' ? '#0d2615' : 'var(--text-secondary)',
            border: tab === 'past' ? '1px solid var(--accent-gold)' : '1px solid var(--border-glass)',
            boxShadow: tab === 'past' ? '0 4px 12px var(--accent-gold-glow)' : '0 2px 6px rgba(0, 0, 0, 0.15)',
            fontWeight: 700,
            fontSize: '0.92rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer',
            transition: 'all 0.2s ease'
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

            // Check if user is allocated to a team for this match
            let assignedTeam = null;
            if (user?.id && match?.team_allocations) {
              const currentUserId = String(user.id);
              for (const [key, val] of Object.entries(match.team_allocations)) {
                if (val && String(val.user_id) === currentUserId) {
                  const parts = key.split('_');
                  const teamIdx = parseInt(parts[1], 10);
                  const team = getTeamConfig(teamIdx);
                  assignedTeam = {
                    team,
                    number: val.number,
                    is_captain: val.is_captain
                  };
                  break;
                }
              }
            }

            // Photos for this fixture (empty while the gallery is paused).
            const eventPhotos = mediaList.filter(m => m.event_id === match.id);

            return (
              <div key={match.id} className="glass-panel" style={{ padding: '24px', background: 'var(--bg-card)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.8rem', color: 'var(--accent-gold)', fontWeight: 700, textTransform: 'uppercase' }}>
                        {dateStr} • {timeStr}
                      </span>
                      <span style={{ padding: '2px 8px', borderRadius: '4px', background: 'rgba(236, 199, 46, 0.15)', color: 'var(--accent-gold)', fontSize: '0.72rem', fontWeight: 700 }}>
                        Confirmed Squad
                      </span>
                      {assignedTeam && (
                        <span style={{
                          padding: '2px 8px',
                          borderRadius: '4px',
                          background: assignedTeam.team.color,
                          color: assignedTeam.team.textActive,
                          fontSize: '0.72rem',
                          fontWeight: 800,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          boxShadow: `0 0 8px ${assignedTeam.team.glow}`
                        }}>
                          <span>{assignedTeam.team.name} • #{assignedTeam.number}</span>
                          {assignedTeam.is_captain && <span>[C]</span>}
                        </span>
                      )}
                    </div>
                    <h3 
                      onClick={() => onSelectEvent(match)}
                      style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', cursor: 'pointer' }}
                    >
                      {match.title}
                    </h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', fontSize: '0.86rem', marginTop: '4px' }}>
                      <MapPin size={14} style={{ color: 'var(--accent-gold)' }} />
                      {match.venue_name}
                    </div>
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    {tab === 'upcoming' && (
                      <button 
                        onClick={() => onInviteFriends && onInviteFriends(match)}
                        className="btn-primary"
                        style={{ padding: '8px 14px', fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                      >
                        <UserPlus size={15} />
                        Invite Friends
                      </button>
                    )}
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
                      <Image size={15} style={{ color: 'var(--accent-gold)' }} />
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
                              aspectRatio: '16/10',
                              boxShadow: '0 2px 6px rgba(0,0,0,0.2)'
                            }}
                          >
                            <img 
                              src={photo.media_url} 
                              alt="Match photo" 
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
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
        <div className="glass-panel" style={{ padding: '60px 20px', textAlign: 'center', background: 'var(--bg-card)' }}>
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
