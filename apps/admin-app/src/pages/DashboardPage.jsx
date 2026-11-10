import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Wallet, PlusCircle, Share2, Check, MapPin, ChevronRight } from 'lucide-react';
import { adminApi, USER_APP_URL } from '../lib/api';
import { formatDateTime, formatPrice, formatRupees } from '../lib/format';
import { fixturePath, linkClickHandler } from '../lib/router';

const FILTERS = [
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'past', label: 'Past' },
  { id: 'cancelled', label: 'Cancelled' },
  { id: 'all', label: 'All' },
];

const isPast = (ev) => new Date(ev.event_date) < new Date();

function fixtureStatus(ev, count, max) {
  if (ev.is_cancelled) return { label: 'Cancelled', tone: 'purple' };
  if (isPast(ev)) return { label: 'Played', tone: 'muted' };
  if (count >= max) return { label: 'Full', tone: 'red' };
  return { label: `${max - count} spots left`, tone: 'gold' };
}

export default function DashboardPage({ events = [], onNavigate }) {
  const [copiedId, setCopiedId] = useState(null);
  const [filter, setFilter] = useState('upcoming');
  const [collected, setCollected] = useState({ status: 'loading' }); // loading | ready | error

  useEffect(() => {
    let cancelled = false;
    adminApi.getCollected(7)
      .then((data) => { if (!cancelled) setCollected({ status: 'ready', ...data }); })
      .catch(() => { if (!cancelled) setCollected({ status: 'error' }); });
    return () => { cancelled = true; };
  }, []);

  const upcomingCount = events.filter((e) => !e.is_cancelled && !isPast(e)).length;

  const visible = useMemo(() => {
    const list = events.filter((ev) => {
      if (filter === 'upcoming') return !ev.is_cancelled && !isPast(ev);
      if (filter === 'past') return !ev.is_cancelled && isPast(ev);
      if (filter === 'cancelled') return ev.is_cancelled;
      return true;
    });
    // Upcoming soonest first; everything else most recent first.
    return list.sort((a, b) => {
      const diff = new Date(a.event_date) - new Date(b.event_date);
      return filter === 'upcoming' ? diff : -diff;
    });
  }, [events, filter]);

  const handleCopyLink = async (e, ev) => {
    e.preventDefault();
    e.stopPropagation();
    await navigator.clipboard.writeText(`${USER_APP_URL}/event/${ev.share_slug || ev.id}`);
    setCopiedId(ev.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="admin-page-container">
      {/* Top Welcome Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
        <div style={{ flex: '1', minWidth: 'min(260px, 100%)' }}>
          <h1 style={{ fontSize: 'clamp(1.4rem, 5vw, 1.85rem)', fontWeight: 800, color: 'var(--text-main)', marginBottom: '4px', letterSpacing: '-0.02em' }}>
            Organizer Control Center
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.4 }}>
            Open a fixture to manage its lineup, players, invites and settings.
          </p>
        </div>

        <button
          onClick={() => onNavigate('create-event')}
          className="admin-btn-primary btn-full-mobile"
          style={{ padding: '12px 20px', fontSize: '0.92rem', width: '100%', maxWidth: '220px' }}
        >
          <PlusCircle size={17} />
          Create New Fixture
        </button>
      </div>

      {/* KPI Overview Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))', gap: '12px', marginBottom: '24px' }}>
        <div className="admin-card" style={{ padding: '16px 18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-gold)', marginBottom: '4px' }}>
            <Calendar size={16} />
            <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Upcoming</span>
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.1 }}>{upcomingCount}</div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', marginTop: '4px' }}>{events.length} total recorded</div>
        </div>

        <div className="admin-card" style={{ padding: '16px 18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-gold)', marginBottom: '4px' }}>
            <Wallet size={16} />
            <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Collected</span>
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.1 }}>
            {collected.status === 'ready' ? formatRupees(collected.amount_cents) : '—'}
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', marginTop: '4px' }}>
            {collected.status === 'loading' && 'Last 7 days'}
            {collected.status === 'error' && "Couldn't load payments"}
            {collected.status === 'ready' && (
              `Last 7 days · ${collected.payments_count} ${collected.payments_count === 1 ? 'payment' : 'payments'}`
            )}
          </div>
        </div>
      </div>

      {/* Fixtures */}
      <div className="admin-card" style={{ padding: 'clamp(14px, 4vw, 22px)' }}>
        <div className="fixture-list-head">
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)' }}>Fixtures</h2>
          <div className="fixture-filter admin-scroll-tabs" role="group" aria-label="Filter fixtures">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`fixture-filter__btn${filter === f.id ? ' is-active' : ''}`}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {events.length === 0 && (
          <div className="fixture-empty">
            <Calendar size={34} />
            <strong>No fixtures scheduled</strong>
            <span>Create your first fixture to start welcoming players.</span>
            <button onClick={() => onNavigate('create-event')} className="admin-btn-primary" style={{ marginTop: '8px' }}>
              <PlusCircle size={15} /> Add First Match
            </button>
          </div>
        )}

        {events.length > 0 && visible.length === 0 && (
          <div className="fixture-empty">
            <Calendar size={28} />
            <span>No {filter === 'all' ? '' : filter} fixtures.</span>
          </div>
        )}

        <div className="card-grid" style={{ gap: '14px' }}>
          {visible.map((ev) => {
            const count = ev.participant_count || ev.participants?.length || 0;
            const max = ev.max_participants || 14;
            const status = fixtureStatus(ev, count, max);
            const path = fixturePath(ev.id);

            return (
              <div key={ev.id} className={`fixture-card${ev.is_cancelled ? ' is-cancelled' : ''}`}>
                <div className="fixture-card__head">
                  <div style={{ minWidth: 0 }}>
                    {/* The title link stretches over the whole card (see .fixture-card__link). */}
                    <a href={path} onClick={linkClickHandler(path)} className="fixture-card__link fixture-card__title">
                      {ev.title}
                    </a>
                    <div className="fixture-card__venue">
                      <MapPin size={13} />
                      <span>{ev.venue_name}</span>
                    </div>
                  </div>
                  <span className={`fixture-chip fixture-chip--${status.tone}`}>{status.label}</span>
                </div>

                <div className="fixture-card__when">
                  <span>{formatDateTime(ev.event_date)}</span>
                  <strong>{formatPrice(ev.cost_cents)}</strong>
                </div>

                <div>
                  <div className="fixture-card__squad">
                    <span>{count} / {max} players</span>
                    <span>{ev.game_format || '5v5'} · {ev.teams_per_session || 2} teams</span>
                  </div>
                  <div className="fixture-fill">
                    <div style={{ width: `${Math.min(100, (count / max) * 100)}%` }} />
                  </div>
                </div>

                <div className="fixture-card__foot">
                  <button
                    type="button"
                    className="fixture-icon-btn"
                    onClick={(e) => handleCopyLink(e, ev)}
                    aria-label="Copy share link"
                    title="Copy share link"
                  >
                    {copiedId === ev.id ? <Check size={16} /> : <Share2 size={16} />}
                    <span>{copiedId === ev.id ? 'Copied' : 'Share'}</span>
                  </button>
                  <span className="fixture-card__open" aria-hidden="true">
                    Manage <ChevronRight size={16} />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
