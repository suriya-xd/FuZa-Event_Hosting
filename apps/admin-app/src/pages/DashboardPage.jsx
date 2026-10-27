import React, { useState } from 'react';
import { Calendar, Users, PoundSterling, PlusCircle, Share2, Check, ExternalLink, Shield, Pencil, Trash2, XCircle } from 'lucide-react';
import { USER_APP_URL } from '../lib/api';
import EditEventModal from '../components/EditEventModal';
import DeleteEventModal from '../components/DeleteEventModal';
import CancelEventModal from '../components/CancelEventModal';

export default function DashboardPage({ events = [], onNavigate, onEditEvent, onDeleteEvent, onCancelEvent }) {
  const [copiedId, setCopiedId] = useState(null);

  // Modal state
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);

  // Loading states
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelResult, setCancelResult] = useState(null);

  const handleCopyLink = (event) => {
    const url = `${USER_APP_URL}/event/${event.share_slug || event.id}`;
    navigator.clipboard.writeText(url);
    setCopiedId(event.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Edit
  const handleSaveEdit = async (updateData) => {
    setIsSaving(true);
    try {
      await onEditEvent(editTarget.id, updateData);
      setEditTarget(null);
    } finally {
      setIsSaving(false);
    }
  };

  // Delete
  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    try {
      await onDeleteEvent(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  // Cancel
  const handleConfirmCancel = async () => {
    setIsCancelling(true);
    try {
      const result = await onCancelEvent(cancelTarget.id);
      setCancelResult(result);
    } finally {
      setIsCancelling(false);
    }
  };

  const handleCloseCancelModal = () => {
    setCancelTarget(null);
    setCancelResult(null);
  };

  const upcomingCount = events.filter(e => !e.is_cancelled && new Date(e.event_date) > new Date()).length;
  const totalSpotsFilled = events.reduce((acc, e) => acc + (e.participant_count || 0), 0);

  const getStatusBadge = (ev) => {
    const count = ev.participant_count || (ev.participants?.length || 0);
    const max = ev.max_participants || 14;
    if (ev.is_cancelled) return { label: 'CANCELLED', bg: 'rgba(168,85,247,0.15)', color: '#c084fc' };
    if (count >= max) return { label: 'FULL', bg: 'rgba(239,68,68,0.15)', color: '#f87171' };
    return { label: `${count}/${max}`, bg: 'rgba(236,199,46,0.15)', color: 'var(--accent-gold)' };
  };

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '32px 20px 60px 20px' }}>
      {/* Modals */}
      {editTarget && (
        <EditEventModal
          event={editTarget}
          onSave={handleSaveEdit}
          onClose={() => setEditTarget(null)}
          isSaving={isSaving}
        />
      )}
      {deleteTarget && (
        <DeleteEventModal
          event={deleteTarget}
          onConfirm={handleConfirmDelete}
          onClose={() => setDeleteTarget(null)}
          isDeleting={isDeleting}
        />
      )}
      {cancelTarget && (
        <CancelEventModal
          event={cancelTarget}
          onConfirm={handleConfirmCancel}
          onClose={handleCloseCancelModal}
          isCancelling={isCancelling}
          cancelResult={cancelResult}
        />
      )}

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

        {events.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-dim)' }}>
            <Calendar size={40} style={{ margin: '0 auto 12px', opacity: 0.4 }} />
            <p style={{ fontWeight: 600 }}>No fixtures yet</p>
            <p style={{ fontSize: '0.85rem', marginTop: '4px' }}>Create your first fixture to get started.</p>
          </div>
        )}

        {/* Mobile View: Cards */}
        <div className="mobile-only" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {events.map((ev) => {
            const badge = getStatusBadge(ev);

            return (
              <div
                key={ev.id}
                style={{
                  background: ev.is_cancelled ? 'rgba(168,85,247,0.06)' : 'rgba(18, 51, 28, 0.6)',
                  border: `1px solid ${ev.is_cancelled ? 'rgba(168,85,247,0.25)' : 'var(--admin-card-border)'}`,
                  borderRadius: '12px',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  opacity: ev.is_cancelled ? 0.75 : 1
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
                    background: badge.bg,
                    color: badge.color,
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    whiteSpace: 'nowrap'
                  }}>
                    {badge.label}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  <span>{new Date(ev.event_date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} • {new Date(ev.event_date).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>
                  <strong style={{ color: 'var(--accent-gold)' }}>{ev.cost_cents === 0 ? 'FREE' : `₹${(ev.cost_cents / 100).toFixed(0)}`}</strong>
                </div>

                <div style={{ display: 'flex', gap: '6px', paddingTop: '6px', borderTop: '1px dashed var(--border-subtle)', flexWrap: 'wrap' }}>
                  <button onClick={() => handleCopyLink(ev)} className="admin-btn-secondary" style={{ flex: 1, padding: '7px', fontSize: '0.75rem' }}>
                    {copiedId === ev.id ? <Check size={12} style={{ color: 'var(--accent-gold)' }} /> : <Share2 size={12} />}
                    {copiedId === ev.id ? 'Copied' : 'Share'}
                  </button>
                  {!ev.is_cancelled && (
                    <button onClick={() => setEditTarget(ev)} className="admin-btn-secondary" style={{ flex: 1, padding: '7px', fontSize: '0.75rem' }}>
                      <Pencil size={12} /> Edit
                    </button>
                  )}
                  {!ev.is_cancelled && (
                    <button
                      onClick={() => setCancelTarget(ev)}
                      className="admin-btn-secondary"
                      style={{ flex: 1, padding: '7px', fontSize: '0.75rem', color: '#c084fc', borderColor: 'rgba(168,85,247,0.3)' }}
                    >
                      <XCircle size={12} /> Cancel
                    </button>
                  )}
                  <button
                    onClick={() => setDeleteTarget(ev)}
                    className="admin-btn-secondary"
                    style={{ flex: 1, padding: '7px', fontSize: '0.75rem', color: '#f87171', borderColor: 'rgba(239,68,68,0.3)' }}
                  >
                    <Trash2 size={12} /> Delete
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
                <th>Roster / Status</th>
                <th>Share</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {events.map((ev) => {
                const badge = getStatusBadge(ev);

                return (
                  <tr key={ev.id} style={{ opacity: ev.is_cancelled ? 0.65 : 1 }}>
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
                      {ev.cost_cents === 0 ? 'FREE' : `₹${(ev.cost_cents / 100).toFixed(0)}`}
                    </td>
                    <td>
                      <span style={{
                        padding: '3px 10px',
                        borderRadius: '6px',
                        background: badge.bg,
                        color: badge.color,
                        fontSize: '0.8rem',
                        fontWeight: 700
                      }}>
                        {badge.label}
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
                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                        {!ev.is_cancelled && (
                          <button
                            onClick={() => setEditTarget(ev)}
                            className="admin-btn-secondary"
                            style={{ padding: '6px 10px', fontSize: '0.78rem' }}
                            title="Edit fixture"
                          >
                            <Pencil size={13} /> Edit
                          </button>
                        )}
                        {!ev.is_cancelled && (
                          <button
                            onClick={() => setCancelTarget(ev)}
                            className="admin-btn-secondary"
                            style={{ padding: '6px 10px', fontSize: '0.78rem', color: '#c084fc', borderColor: 'rgba(168,85,247,0.35)' }}
                            title="Cancel fixture & refund players"
                          >
                            <XCircle size={13} /> Cancel
                          </button>
                        )}
                        <button
                          onClick={() => setDeleteTarget(ev)}
                          className="admin-btn-secondary"
                          style={{ padding: '6px 10px', fontSize: '0.78rem', color: '#f87171', borderColor: 'rgba(239,68,68,0.35)' }}
                          title="Permanently delete fixture"
                        >
                          <Trash2 size={13} /> Delete
                        </button>
                      </div>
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


