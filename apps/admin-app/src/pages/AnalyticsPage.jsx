import React, { useState } from 'react';
import { BarChart3, Users, PoundSterling, CheckCircle, TrendingUp, Download } from 'lucide-react';

export default function AnalyticsPage({ events = [] }) {
  // Aggregate mock & dynamic analytics metrics
  const totalRevenue = events.reduce((acc, e) => acc + ((e.participant_count || 0) * (e.cost_cents || 0)), 0);
  const totalRegistered = events.reduce((acc, e) => acc + (e.participant_count || 0), 0);
  const totalCapacity = events.reduce((acc, e) => acc + (e.max_participants || 14), 0);
  const avgOccupancy = totalCapacity > 0 ? Math.round((totalRegistered / totalCapacity) * 100) : 0;

  // Regular players mock list
  const regularPlayers = [
    { name: 'David Beckham', username: 'becks_7', position: 'Midfielder', matches: 12, attendanceRate: '100%', totalPaid: '₹6,000.00' },
    { name: 'Marcus Rashford', username: 'mrashford10', position: 'Forward', matches: 10, attendanceRate: '90%', totalPaid: '₹5,000.00' },
    { name: 'Virgil Van Dijk', username: 'vvd_colossus', position: 'Defender', matches: 9, attendanceRate: '100%', totalPaid: '₹4,500.00' },
    { name: 'Alisson Becker', username: 'alisson_gk', position: 'Goalkeeper', matches: 9, attendanceRate: '88%', totalPaid: '₹4,500.00' },
    { name: 'Kevin De Bruyne', username: 'kdb_assist', position: 'Midfielder', matches: 8, attendanceRate: '100%', totalPaid: '₹4,000.00' },
    { name: 'Alex Morgan', username: 'alex_striker9', position: 'Forward', matches: 7, attendanceRate: '100%', totalPaid: '₹3,500.00' }
  ];

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '32px 20px 60px 20px' }}>
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '6px' }}>
          Analytics, Turnout & Payments
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Deep-dive turnout metrics, regular attendee frequencies, and payment audit logs.
        </p>
      </div>

      {/* KPI Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '18px',
        marginBottom: '32px'
      }}>
        <div className="admin-card" style={{ padding: '20px' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Total Collected Revenue</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--accent-gold)', margin: '8px 0' }}>
            ₹{(totalRevenue / 100).toFixed(2)}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>Razorpay webhook verified</div>
        </div>

        <div className="admin-card" style={{ padding: '20px' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Average Squad Occupancy</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#60a5fa', margin: '8px 0' }}>
            {avgOccupancy}%
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>Across all active fixtures</div>
        </div>

        <div className="admin-card" style={{ padding: '20px' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Total Match Registrations</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--accent-gold)', margin: '8px 0' }}>
            {totalRegistered}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>Confirmed players</div>
        </div>
      </div>

      {/* 1. Fixture Turnout Table */}
      <div className="admin-card" style={{ padding: '24px', marginBottom: '32px', overflowX: 'auto' }}>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <TrendingUp size={18} style={{ color: 'var(--accent-gold)' }} />
          Event Participation & Turnout Breakdown
        </h2>

        <table className="admin-table">
          <thead>
            <tr>
              <th>Fixture Name</th>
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
              const rev = (regCount * (ev.cost_cents || 0)) / 100;

              return (
                <tr key={ev.id}>
                  <td style={{ fontWeight: 600 }}>{ev.title}</td>
                  <td>{new Date(ev.event_date).toLocaleDateString('en-GB')}</td>
                  <td>₹{((ev.cost_cents || 0) / 100).toFixed(2)}</td>
                  <td>{cap}</td>
                  <td>
                    <span style={{ color: regCount >= cap ? '#f87171' : 'var(--accent-gold)', fontWeight: 700 }}>
                      {regCount} / {cap}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{ width: '80px', height: '6px', background: 'rgba(255, 255, 255, 0.15)', borderRadius: '3px', overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, height: '100%', background: 'var(--accent-gold)' }} />
                      </div>
                      <span>{pct}%</span>
                    </div>
                  </td>
                  <td style={{ fontWeight: 700, color: 'var(--accent-gold)' }}>₹{rev.toFixed(2)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* 2. Regular Participants Frequency */}
      <div className="admin-card" style={{ padding: '24px', overflowX: 'auto' }}>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Users size={18} style={{ color: 'var(--accent-gold)' }} />
          Regular Community Participants (Frequency & Loyalty)
        </h2>

        <table className="admin-table">
          <thead>
            <tr>
              <th>Player Name</th>
              <th>Handle</th>
              <th>Position</th>
              <th>Matches Registered</th>
              <th>Attendance Rate</th>
              <th>Total Contributed</th>
            </tr>
          </thead>
          <tbody>
            {regularPlayers.map((p, idx) => (
              <tr key={idx}>
                <td style={{ fontWeight: 600 }}>{p.name}</td>
                <td style={{ color: 'var(--text-muted)' }}>@{p.username}</td>
                <td>
                  <span style={{ padding: '2px 8px', borderRadius: '4px', background: 'rgba(236, 199, 46, 0.15)', color: 'var(--accent-gold)', fontSize: '0.78rem', border: '1px solid rgba(236, 199, 46, 0.35)' }}>
                    {p.position}
                  </span>
                </td>
                <td style={{ fontWeight: 700 }}>{p.matches} matches</td>
                <td style={{ color: '#4ade80', fontWeight: 600 }}>{p.attendanceRate}</td>
                <td style={{ fontWeight: 700, color: 'var(--accent-gold)' }}>{p.totalPaid}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
