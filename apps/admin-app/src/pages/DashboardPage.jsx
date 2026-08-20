import React, { useState } from 'react';
import { Calendar, Users, PoundSterling, PlusCircle, Share2, Check, ExternalLink, Shield } from 'lucide-react';

export default function DashboardPage({ events = [], onNavigate, onSelectEvent }) {
  const [copiedId, setCopiedId] = useState(null);

  const handleCopyLink = (event) => {
    const url = `https://app.fuza.com/event/${event.share_slug || event.id}`;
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
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: '20px',
        marginBottom: '36px'
      }}>
        <div className="admin-card" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--primary)', marginBottom: '8px' }}>
            <Calendar size={18} />
            <span style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase' }}>Active Upcoming Fixtures</span>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#ffffff' }}>{upcomingCount}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginTop: '4px' }}>{events.length} total recorded</div>
        </div>

        <div className="admin-card" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#38bdf8', marginBottom: '8px' }}>
            <Users size={18} />
            <span style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase' }}>Total Registered Players</span>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#ffffff' }}>{totalSpotsFilled}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginTop: '4px' }}>Across all published squads</div>
        </div>

        <div className="admin-card" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#f59e0b', marginBottom: '8px' }}>
            <Shield size={18} />
            <span style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase' }}>2FA Security Status</span>
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary)', marginTop: '6px' }}>Enforced & Active</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginTop: '4px' }}>MFA TOTP protection on all sessions</div>
        </div>
      </div>

      {/* Fixtures Table Card */}
      <div className="admin-card" style={{ padding: '24px', overflowX: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#ffffff' }}>
            All Scheduled Fixtures ({events.length})
          </h2>
        </div>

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
                    <div style={{ fontWeight: 700, color: '#ffffff', fontSize: '0.95rem' }}>{ev.title}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{ev.venue_name}</div>
                  </td>
                  <td>
                    <div>{new Date(ev.event_date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--primary)', fontWeight: 600 }}>
                      {new Date(ev.event_date).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </td>
                  <td style={{ fontWeight: 700 }}>
                    {ev.cost_cents === 0 ? 'FREE' : `£${(ev.cost_cents / 100).toFixed(2)}`}
                  </td>
                  <td>
                    <span style={{
                      padding: '3px 8px',
                      borderRadius: '6px',
                      background: isFull ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                      color: isFull ? '#f87171' : 'var(--primary)',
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
                      {copiedId === ev.id ? <Check size={13} style={{ color: 'var(--primary)' }} /> : <Share2 size={13} />}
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
  );
}
