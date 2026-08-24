import React, { useState } from 'react';
import { Calendar, Users, PoundSterling, PlusCircle, Share2, Check, ExternalLink, Shield } from 'lucide-react';
import { USER_APP_URL } from '../lib/api';

export default function DashboardPage({ events = [], onNavigate, onSelectEvent }) {
  const [copiedId, setCopiedId] = useState(null);

  const handleCopyLink = (event) => {
    const url = `${USER_APP_URL}/event/${event.share_slug || event.id}`;
    navigator.clipboard.writeText(url);
    setCopiedId(event.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const upcomingCount = events.filter(e => new Date(e.event_date) > new Date()).length;
  const totalSpotsFilled = events.reduce((acc, e) => acc + (e.participant_count || 0), 0);

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '32px 20px 60px 20px' }}>
      {/* Top Welcome Bar */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px',
        marginBottom: '32px'
      }}>
        <div>
          <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '4px' }}>
            Organizer Control Center
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Manage fixtures, view participant rosters, upload match photography, and track turnout.
          </p>
        </div>

        <button
          onClick={() => onNavigate('create-event')}
          className="admin-btn-primary"
          style={{ padding: '12px 22px' }}
        >
          <PlusCircle size={17} />
          Create New Fixture
        </button>
      </div>

      {/* KPI Overview Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))',
        gap: '14px',
        marginBottom: '28px'
      }}>
        <div className="admin-card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-gold)', marginBottom: '6px' }}>
            <Calendar size={16} />
            <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase' }}>Upcoming</span>
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)' }}>{upcomingCount}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: '2px' }}>{events.length} total recorded</div>
        </div>

        <div className="admin-card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-gold)', marginBottom: '6px' }}>
            <Users size={16} />
            <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase' }}>Players</span>
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)' }}>{totalSpotsFilled}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: '2px' }}>Registered in squads</div>
        </div>

        <div className="admin-card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-gold)', marginBottom: '6px' }}>
            <Shield size={16} />
            <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase' }}>Security</span>
          </div>
          <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--accent-gold)', marginTop: '4px' }}>2FA Verified</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: '2px' }}>Session protection</div>
        </div>
      </div>

      {/* Fixtures Card */}
      <div className="admin-card" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)' }}>
            Scheduled Fixtures ({events.length})
          </h2>
        </div>

        {/* Mobile View: Cards */}
        <div className="mobile-only" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {events.map((ev) => {
            const count = ev.participant_count || (ev.participants?.length || 0);
            const max = ev.max_participants || 14;
            const isFull = count >= max;

            return (
              <div 
                key={ev.id}
                style={{
                  background: 'rgba(18, 51, 28, 0.6)',
                  border: '1px solid var(--admin-card-border)',
                  borderRadius: '12px',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.95rem' }}>{ev.title}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{ev.venue_name}</div>
                  </div>
                  <span style={{
                    padding: '3px 8px',
                    borderRadius: '6px',
                    background: isFull ? 'rgba(239, 68, 68, 0.15)' : 'rgba(236, 199, 46, 0.15)',
                    color: isFull ? '#f87171' : 'var(--accent-gold)',
                    fontSize: '0.75rem',
                    fontWeight: 700
                  }}>
                    {count}/{max} {isFull ? 'FULL' : ''}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  <span>{new Date(ev.event_date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} • {new Date(ev.event_date).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>
                  <strong style={{ color: 'var(--accent-gold)' }}>{ev.cost_cents === 0 ? 'FREE' : `₹${(ev.cost_cents / 100).toFixed(2)}`}</strong>
                </div>

                <div style={{ display: 'flex', gap: '8px', paddingTop: '6px', borderTop: '1px dashed var(--border-subtle)' }}>
                  <button
                    onClick={() => handleCopyLink(ev)}
                    className="admin-btn-secondary"
                    style={{ flex: 1, padding: '8px', fontSize: '0.78rem' }}
                  >
                    {copiedId === ev.id ? <Check size={13} style={{ color: 'var(--accent-gold)' }} /> : <Share2 size={13} />}
                    {copiedId === ev.id ? 'Copied' : 'Share'}
                  </button>
                  <button
                    onClick={() => onNavigate('analytics')}
                    className="admin-btn-secondary"
                    style={{ flex: 1, padding: '8px', fontSize: '0.78rem' }}
                  >
                    Roster
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop View: Table */}
        <div className="desktop-only" style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Title & Venue</th>
                <th>Date & Time</th>
                <th>Fee</th>
                <th>Roster Capacity</th>
                <th>Share Link</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {events.map((ev) => {
                const count = ev.participant_count || (ev.participants?.length || 0);
                const max = ev.max_participants || 14;
                const isFull = count >= max;

                return (
                  <tr key={ev.id}>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.95rem' }}>{ev.title}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{ev.venue_name}</div>
                    </td>
                    <td>
                      <div>{new Date(ev.event_date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--accent-gold)', fontWeight: 600 }}>
                        {new Date(ev.event_date).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </td>
                    <td style={{ fontWeight: 700, color: 'var(--accent-gold)' }}>
                      {ev.cost_cents === 0 ? 'FREE' : `₹${(ev.cost_cents / 100).toFixed(2)}`}
                    </td>
                    <td>
                      <span style={{
                        padding: '3px 8px',
                        borderRadius: '6px',
                        background: isFull ? 'rgba(239, 68, 68, 0.15)' : 'rgba(236, 199, 46, 0.15)',
                        color: isFull ? '#f87171' : 'var(--accent-gold)',
                        fontSize: '0.8rem',
                        fontWeight: 700
                      }}>
                        {count} / {max} {isFull ? '(FULL)' : ''}
                      </span>
                    </td>
                    <td>
                      <button
                        onClick={() => handleCopyLink(ev)}
                        className="admin-btn-secondary"
                        style={{ padding: '6px 10px', fontSize: '0.78rem' }}
                      >
                        {copiedId === ev.id ? <Check size={13} style={{ color: 'var(--accent-gold)' }} /> : <Share2 size={13} />}
                        {copiedId === ev.id ? 'Copied' : 'Copy URL'}
                      </button>
                    </td>
                    <td>
                      <button
                        onClick={() => onNavigate('analytics')}
                        className="admin-btn-secondary"
                        style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                      >
                        Inspect Roster
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
