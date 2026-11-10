import React from 'react';
import { Clock, MapPin, ArrowRight, Check } from 'lucide-react';

import { formatTime, formatPrice } from '../lib/format';
import { dateParts, capacityState } from '../lib/matchDate';

export default function EventCard({ event, onSelect, isRegistered }) {
  const eventDate = new Date(event.event_date);
  const { dow, day, mon } = dateParts(eventDate);
  const time = formatTime(eventDate);

  const taken = event.participant_count || 0;
  const max = event.max_participants || 0;
  const spotsLeft = Math.max(0, max - taken);
  const state = capacityState(spotsLeft);
  const fill = max > 0 ? Math.min(1, taken / max) : 0;

  const price = formatPrice(event.cost_cents);
  const format = [event.game_format, event.teams_per_session ? `${event.teams_per_session} teams` : null]
    .filter(Boolean).join(' · ');

  return (
    <a
      href={`/event/${encodeURIComponent(event.share_slug || event.id)}`}
      className="match"
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        onSelect(event);
      }}
    >
      <div className="match__top">
        <div className="match__date" aria-hidden="true">
          <span className="match__dow">{dow}</span>
          <span className="match__day">{day}</span>
          <span className="match__mon">{mon}</span>
        </div>

        <div style={{ minWidth: 0 }}>
          <h3 className="match__title">{event.title}</h3>
          <span className="sr-only">{dow} {day} {mon}.</span>
          <div className="match__meta">
            <div className="match__meta-row">
              <Clock size={15} aria-hidden="true" />
              <span><span className="mono">{time}</span> kickoff{format ? ` · ${format}` : ''}</span>
            </div>
            <div className="match__meta-row">
              <MapPin size={15} aria-hidden="true" />
              <span>{event.venue_name}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="slots">
        <div className="slots__row">
          <span><strong className="mono">{taken}</strong> of <span className="mono">{max}</span> players in</span>
          <span>
            {state === 'full' ? 'Full' : `${spotsLeft} ${spotsLeft === 1 ? 'spot' : 'spots'} left`}
          </span>
        </div>
        <div className="slots__track">
          <div
            className={`slots__fill${state !== 'open' ? ` slots__fill--${state}` : ''}`}
            style={{ width: `${fill * 100}%` }}
          />
        </div>
      </div>

      <div className="match__foot">
        {isRegistered ? (
          <span className="status status--in"><Check size={14} aria-hidden="true" /> You're in</span>
        ) : (
          <span className={`price${price === 'FREE' ? ' price--free' : ''}`}>{price === 'FREE' ? 'Free' : price}</span>
        )}
        <span className="match__go">
          {state === 'full' || isRegistered ? 'See the squad' : 'Book a spot'}
          <ArrowRight size={16} aria-hidden="true" />
        </span>
      </div>
    </a>
  );
}
