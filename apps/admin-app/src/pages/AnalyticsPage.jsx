import React from 'react';
import { Users, TrendingUp, Calendar } from 'lucide-react';

import { formatDate, formatRupees } from '../lib/format';
export default function AnalyticsPage({ events = [] }) {
  // Aggregate mock & dynamic analytics metrics
  const totalRevenue = events.reduce((acc, e) => acc + ((e.participant_count || 0) * (e.cost_cents || 0)), 0);
  const totalRegistered = events.reduce((acc, e) => acc + (e.participant_count || 0), 0);
  const totalCapacity = events.reduce((acc, e) => acc + (e.max_participants || 14), 0);
  const avgOccupancy = totalCapacity > 0 ? Math.round((totalRegistered / totalCapacity) * 100) : 0;

  // Regular players (populated dynamically from confirmed registrations)
  const regularPlayers = [];

  return (
    <div className="admin-page-container">
      {/* Header */}
      <div style={{ marginBottom: '22px' }}>
        <h1 style={{ fontSize: 'clamp(1.4rem, 5vw, 1.85rem)', fontWeight: 800, color: 'var(--text-main)', marginBottom: '4px', letterSpacing: '-0.02em' }}>
          Analytics, Turnout & Payments
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.4 }}>
          Deep-dive turnout metrics, regular attendee frequencies, and revenue audit logs.
        </p>
      </div>

      {/* KPI Cards (Responsive grid: 2-column on mobile, 3-column on desktop) */}
      <div className="stat-grid" style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))',
        gap: '12px',
        marginBottom: '24px'
      }}>
        <div className="admin-card" style={{ padding: '16px 18px' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>
            Total Revenue
          </div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--accent-gold)', margin: '4px 0', lineHeight: 1.15 }}>
            {formatRupees(totalRevenue)}
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>Verified bookings</div>
        </div>

        <div className="admin-card" style={{ padding: '16px 18px' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>
            Avg Occupancy
          </div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#60a5fa', margin: '4px 0', lineHeight: 1.15 }}>
            {avgOccupancy}%
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>Across all fixtures</div>
        </div>

        <div className="admin-card" style={{ padding: '16px 18px' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>
            Registrations
          </div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#4ade80', margin: '4px 0', lineHeight: 1.15 }}>
            {totalRegistered}
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>Confirmed players</div>
        </div>
      </div>

      {/* 1. Fixture Turnout Table */}
      <div className="admin-card" style={{ padding: 'clamp(14px, 4vw, 24px)', marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <TrendingUp size={18} style={{ color: 'var(--accent-gold)' }} />
            Fixture Participation & Turnout
          </h2>
        </div>

        {events.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '36px 16px', color: 'var(--text-dim)' }}>
            <Calendar size={32} style={{ margin: '0 auto 8px', opacity: 0.4 }} />
            <p style={{ fontWeight: 600 }}>No fixtures recorded yet</p>
          </div>
        ) : (
          <div className="admin-table-container">
            <table className="admin-table admin-table--stack">
              <thead>
                <tr>
                  <th style={{ position: 'sticky', left: 0, zIndex: 2, background: 'rgba(18, 51, 28, 0.95)' }}>Fixture Name</th>
                  <th>Date</th>
                  <th>Fee</th>
                  <th>Cap</th>
                  <th>Registered</th>
                  <th>Turnout %</th>
                  <th>Revenue</th>
                </tr>
              </thead>
              <tbody>
                {events.map(ev => {
                  const regCount = ev.participant_count || 0;
                  const cap = ev.max_participants || 14;
                  const pct = Math.round((regCount / cap) * 100);
                  const rev = regCount * (ev.cost_cents || 0);

                  return (
                    <tr key={ev.id}>
                      <td data-label="Fixture Name" style={{ fontWeight: 700, position: 'sticky', left: 0, zIndex: 1, background: 'rgba(18, 51, 28, 0.92)', minWidth: '160px' }}>
                        {ev.title}
                      </td>
                      <td data-label="Date" style={{ whiteSpace: 'nowrap' }}>{formatDate(ev.event_date)}</td>
                      <td data-label="Fee">{formatRupees(ev.cost_cents)}</td>
                      <td data-label="Cap">{cap}</td>
                      <td data-label="Registered">
                        <span style={{ color: regCount >= cap ? '#f87171' : 'var(--accent-gold)', fontWeight: 700 }}>
                          {regCount} / {cap}
                        </span>
                      </td>
                      <td data-label="Turnout">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: '100px' }}>
                          <div style={{ width: '60px', height: '6px', background: 'rgba(255, 255, 255, 0.15)', borderRadius: '3px', overflow: 'hidden' }}>
                            <div style={{ width: `${Math.min(pct, 100)}%`, height: '100%', background: 'var(--accent-gold)' }} />
                          </div>
                          <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>{pct}%</span>
                        </div>
                      </td>
                      <td data-label="Revenue" style={{ fontWeight: 700, color: 'var(--accent-gold)', whiteSpace: 'nowrap' }}>{formatRupees(rev)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 2. Regular Participants Frequency */}
      <div className="admin-card" style={{ padding: 'clamp(14px, 4vw, 24px)' }}>
        <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Users size={18} style={{ color: 'var(--accent-gold)' }} />
          Regular Community Participants
        </h2>

        <div className="admin-table-container">
          <table className="admin-table admin-table--stack">
            <thead>
              <tr>
                <th>Player Name</th>
                <th>Handle</th>
                <th>Position</th>
                <th>Matches</th>
                <th>Attendance</th>
                <th>Contributed</th>
              </tr>
            </thead>
            <tbody>
              {regularPlayers.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--text-dim)' }}>
                    No player attendance records recorded yet.
                  </td>
                </tr>
              ) : (
                regularPlayers.map((p, idx) => (
                  <tr key={idx}>
                    <td data-label="Player Name" style={{ fontWeight: 600 }}>{p.name}</td>
                    <td data-label="Handle" style={{ color: 'var(--text-muted)' }}>@{p.username}</td>
                    <td data-label="Position">
                      <span style={{ padding: '2px 8px', borderRadius: '4px', background: 'rgba(236, 199, 46, 0.15)', color: 'var(--accent-gold)', fontSize: '0.78rem', border: '1px solid rgba(236, 199, 46, 0.35)' }}>
                        {p.position}
                      </span>
                    </td>
                    <td data-label="Matches" style={{ fontWeight: 700 }}>{p.matches} matches</td>
                    <td data-label="Attendance" style={{ color: '#4ade80', fontWeight: 600 }}>{p.attendanceRate}</td>
                    <td data-label="Contributed" style={{ fontWeight: 700, color: 'var(--accent-gold)' }}>{p.totalPaid}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
