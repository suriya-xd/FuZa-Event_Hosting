import React, { useMemo, useState } from 'react';
import { Search, ArrowRight, ArrowDown, ChevronLeft, ChevronRight } from 'lucide-react';
import EventCard from '../components/EventCard';
import { formatTime, formatPrice } from '../lib/format';
import { shortDate } from '../lib/matchDate';

const PAGE_SIZE = 5;

const FILTERS = [
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'available', label: 'Open spots' },
  { id: 'all', label: 'All' },
];

export default function EventBrowsePage({ events = [], onSelectEvent, registeredEventIds = [], user, onLogin }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState('upcoming');
  const [page, setPage] = useState(1);

  const now = new Date();
  const isUpcoming = (e) => new Date(e.event_date) > now;
  const hasSpace = (e) => (e.participant_count || 0) < e.max_participants;

  const upcoming = useMemo(
    () => events.filter(isUpcoming).sort((a, b) => new Date(a.event_date) - new Date(b.event_date)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [events]
  );
  const nextMatch = upcoming.find(hasSpace) || upcoming[0];
  const openCount = upcoming.filter(hasSpace).length;

  const counts = {
    upcoming: upcoming.length,
    available: openCount,
    all: events.length,
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredEvents = events
    .filter(event => {
      const matchesSearch = !q ||
        event.title?.toLowerCase().includes(q) ||
        event.venue_name?.toLowerCase().includes(q) ||
        event.venue_address?.toLowerCase().includes(q);
      if (!matchesSearch) return false;
      if (filterMode === 'upcoming') return isUpcoming(event);
      if (filterMode === 'available') return isUpcoming(event) && hasSpace(event);
      return true;
    })
    .sort((a, b) => new Date(a.event_date) - new Date(b.event_date));

  const pageCount = Math.max(1, Math.ceil(filteredEvents.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const firstIndex = (currentPage - 1) * PAGE_SIZE;
  const pageEvents = filteredEvents.slice(firstIndex, firstIndex + PAGE_SIZE);

  const goToPage = (n) => {
    setPage(n);
    document.getElementById('matches')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToList = () => {
    document.getElementById('matches')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="wrap hero__grid">
          <div data-enter className="hero__copy">
            <p className="hero__eyebrow" style={{ '--i': 0 }}>
              <span className="status__dot" aria-hidden="true" />
              {upcoming.length > 0
                ? `${upcoming.length} upcoming ${upcoming.length === 1 ? 'match' : 'matches'} · ${openCount} with open spots`
                : 'Community football · 5v5, 7v7 and 8v8'}
            </p>
            <h1 id="hero-title" className="hero__title" style={{ '--i': 1 }}>
              Book your spot in this week’s <em>football</em>.
            </h1>
            <p className="hero__lead" style={{ '--i': 2 }}>
              5v5, 7v7 and 8v8 games for anyone who wants to play. Pay for your place,
              see who’s in the squad, and get your team and shirt number on match day.
            </p>
            <div className="hero__actions" style={{ '--i': 3 }}>
              <button type="button" className="btn-primary btn-lg" onClick={scrollToList}>
                See the matches
                <ArrowDown size={18} className="btn-arrow" aria-hidden="true" />
              </button>
              {!user && (
                <button type="button" className="btn-secondary btn-lg" onClick={() => onLogin?.('signup')}>
                  Create an account
                </button>
              )}
            </div>

            {nextMatch && (
              <a
                href={`/event/${encodeURIComponent(nextMatch.share_slug || nextMatch.id)}`}
                className="next-up"
                style={{ '--i': 4 }}
                onClick={(e) => { e.preventDefault(); onSelectEvent(nextMatch); }}
              >
                <div style={{ minWidth: 0 }}>
                  <div className="next-up__label">Next kickoff</div>
                  <div className="next-up__title">{nextMatch.title}</div>
                  <div className="next-up__meta">
                    {shortDate(nextMatch.event_date)} · <span className="mono">{formatTime(nextMatch.event_date)}</span>
                    {' · '}{formatPrice(nextMatch.cost_cents) === 'FREE' ? 'Free' : <span className="mono">{formatPrice(nextMatch.cost_cents)}</span>}
                  </div>
                </div>
                <ArrowRight size={20} className="next-up__go" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </section>

      <section id="matches" className="wrap page" aria-labelledby="matches-title" style={{ scrollMarginTop: 'var(--nav-h)' }}>
        <div className="section-head">
          <div>
            <h2 id="matches-title">Matches</h2>
            <p>Pick a game, check the squad, pay to lock in your place.</p>
          </div>
        </div>

        <div className="toolbar">
          <label className="search">
            <span className="sr-only">Search matches</span>
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search by match or venue"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
              className="input-field"
            />
          </label>

          <div className="segmented" role="group" aria-label="Show">
            {FILTERS.map(f => (
              <button
                key={f.id}
                type="button"
                className="segmented__btn"
                aria-pressed={filterMode === f.id}
                onClick={() => { setFilterMode(f.id); setPage(1); }}
              >
                {f.label}
                <span className="segmented__count">{counts[f.id]}</span>
              </button>
            ))}
          </div>
        </div>

        {filteredEvents.length > 0 ? (
          <>
            <div className="match-list">
              {pageEvents.map(event => (
                <EventCard
                  key={event.id}
                  event={event}
                  onSelect={onSelectEvent}
                  isRegistered={registeredEventIds.includes(event.id)}
                />
              ))}
            </div>

            {pageCount > 1 && (
              <nav className="pager" aria-label="Match pages">
                <p className="pager__info">
                  Showing <span className="mono">{firstIndex + 1}–{firstIndex + pageEvents.length}</span> of <span className="mono">{filteredEvents.length}</span>
                </p>
                <div className="pager__controls">
                  <button
                    type="button"
                    className="pager__btn"
                    onClick={() => goToPage(currentPage - 1)}
                    disabled={currentPage === 1}
                    aria-label="Previous page"
                  >
                    <ChevronLeft size={18} aria-hidden="true" />
                  </button>
                  {Array.from({ length: pageCount }, (_, i) => i + 1).map(n => (
                    <button
                      key={n}
                      type="button"
                      className="pager__btn"
                      aria-current={n === currentPage ? 'page' : undefined}
                      aria-label={`Page ${n}`}
                      onClick={() => goToPage(n)}
                    >
                      {n}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="pager__btn"
                    onClick={() => goToPage(currentPage + 1)}
                    disabled={currentPage === pageCount}
                    aria-label="Next page"
                  >
                    <ChevronRight size={18} aria-hidden="true" />
                  </button>
                </div>
              </nav>
            )}
          </>
        ) : (
          <div className="empty">
            <div className="empty-icon"><Search size={26} aria-hidden="true" /></div>
            <h3>No matches here yet</h3>
            <p>
              {q
                ? `Nothing matches “${searchQuery.trim()}”. Try a venue name, or show all matches.`
                : 'New games go up every week. Show all matches, or check back soon.'}
            </p>
            {filterMode !== 'all' && (
              <div className="btn-row">
                <button type="button" className="btn-secondary" onClick={() => { setFilterMode('all'); setSearchQuery(''); setPage(1); }}>
                  Show all matches
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </>
  );
}
