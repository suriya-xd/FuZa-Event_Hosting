import React, { useState } from 'react';
import { Trophy, Receipt, Clock, MapPin, CheckCircle2, ChevronRight, UserPlus } from 'lucide-react';
import CalendarButton from '../components/CalendarButton';
import { getTeamConfig } from '../components/UserTeamsPitchView';

import { formatDate, formatTime } from '../lib/format';
import { dateParts } from '../lib/matchDate';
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
    <div className="wrap wrap--narrow page">
      <div className="section-head">
        <div>
          <h1>My matches</h1>
          <p>Your bookings, receipts and team numbers, plus photos once a match is played.</p>
        </div>
      </div>

      <div className="toolbar">
        <div className="segmented" role="tablist" aria-label="Which matches">
          <button
            type="button"
            role="tab"
            className="segmented__btn"
            aria-selected={tab === 'upcoming'}
            onClick={() => setTab('upcoming')}
          >
            <Clock size={16} aria-hidden="true" />
            Upcoming
            <span className="segmented__count">{upcomingMatches.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            className="segmented__btn"
            aria-selected={tab === 'past'}
            onClick={() => setTab('past')}
          >
            <Trophy size={16} aria-hidden="true" />
            Played
            <span className="segmented__count">{pastMatches.length}</span>
          </button>
        </div>
      </div>

      {displayedMatches.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--s-4)' }}>
          {displayedMatches.map(match => {
            const matchDate = new Date(match.event_date);
            const { dow, day, mon } = dateParts(matchDate);
            const timeStr = formatTime(matchDate);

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
              <article key={match.id} className="panel booking">
                <div className="match__date" aria-hidden="true">
                  <span className="match__dow">{dow}</span>
                  <span className="match__day">{day}</span>
                  <span className="match__mon">{mon}</span>
                </div>

                <div style={{ minWidth: 0 }}>
                  <div className="booking__tags">
                    <span className="status status--open"><CheckCircle2 size={14} aria-hidden="true" /> Booked</span>
                    {assignedTeam && (
                      <span
                        className="team-tag"
                        style={{ background: assignedTeam.team.color, color: assignedTeam.team.textActive }}
                      >
                        {assignedTeam.team.name} · #{assignedTeam.number}{assignedTeam.is_captain ? ' · Captain' : ''}
                      </span>
                    )}
                  </div>
                  <h2 className="booking__title">
                    <button type="button" onClick={() => onSelectEvent(match)}>{match.title}</button>
                  </h2>
                  <div className="booking__meta">
                    <span className="sr-only">{formatDate(matchDate)}</span>
                    <span><Clock size={15} aria-hidden="true" /><span className="mono">{timeStr}</span> kickoff</span>
                    <span><MapPin size={15} aria-hidden="true" />{match.venue_name}</span>
                  </div>

                  <div className="booking__actions btn-stack-mobile">
                    {tab === 'upcoming' && (
                      <button type="button" onClick={() => onInviteFriends?.(match)} className="btn-primary">
                        <UserPlus size={17} aria-hidden="true" />
                        Invite friends
                      </button>
                    )}
                    {tab === 'upcoming' && <CalendarButton event={match} />}
                    <button type="button" onClick={() => onViewReceipt(match)} className="btn-secondary">
                      <Receipt size={17} aria-hidden="true" />
                      Receipt
                    </button>
                    <button type="button" onClick={() => onSelectEvent(match)} className="btn-secondary">
                      Match details <ChevronRight size={16} className="btn-arrow" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {tab === 'past' && (
                  <div className="booking__photos">
                    <h4>Match photos</h4>
                    {eventPhotos.length > 0 ? (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(180px, 100%), 1fr))', gap: 'var(--s-3)' }}>
                        {eventPhotos.map(photo => (
                          <div
                            key={photo.id}
                            style={{ borderRadius: 'var(--r-sm)', overflow: 'hidden', aspectRatio: '16/10', border: '1px solid var(--line)' }}
                          >
                            <img src={photo.thumbnail_url || photo.media_url} alt={`A moment from ${match.title}`} loading="lazy" decoding="async" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p style={{ color: 'var(--muted)', fontSize: 'var(--t-small)' }}>
                        No photos from this match yet.
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty">
          <div className="empty-icon"><Trophy size={26} aria-hidden="true" /></div>
          <h2>{tab === 'upcoming' ? 'No matches booked yet' : 'No matches played yet'}</h2>
          <p>
            {tab === 'upcoming'
              ? 'Pick a game from the match list and your booking shows up here.'
              : 'Matches you’ve played show up here with their photos.'}
          </p>
        </div>
      )}
    </div>
  );
}
