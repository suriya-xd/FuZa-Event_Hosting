import React, { useState } from 'react';
import { Calendar, Users, PlusCircle, Share2, Check, Pencil, Trash2, XCircle, Shield, Sparkles, UserPlus } from 'lucide-react';
import { USER_APP_URL } from '../lib/api';
import EditEventModal from '../components/EditEventModal';
import DeleteEventModal from '../components/DeleteEventModal';
import CancelEventModal from '../components/CancelEventModal';
import SquadLineupModal from '../components/SquadLineupModal';
import InvitePlayerModal from '../components/InvitePlayerModal';

export default function DashboardPage({ events = [], onNavigate, onEditEvent, onDeleteEvent, onCancelEvent, onUpdateEvent }) {
  const [copiedId, setCopiedId] = useState(null);

  // Modal state
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [lineupTarget, setLineupTarget] = useState(null);
  const [inviteTarget, setInviteTarget] = useState(null);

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
    <div className="admin-page-container">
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
      {lineupTarget && (
        <SquadLineupModal
          event={lineupTarget}
          onClose={() => setLineupTarget(null)}
          onUpdateEvent={(updated) => {
            setLineupTarget(updated);
            if (onUpdateEvent) onUpdateEvent(updated);
          }}
        />
      )}
      {inviteTarget && (
        <InvitePlayerModal
          event={inviteTarget}
          onPlayerAdded={(newParticipant) => {
            const existing = inviteTarget.participants || [];
            const updatedParticipants = [
              newParticipant,
              ...existing.filter(p => (p.user_id || p.registration_id) !== (newParticipant.user_id || newParticipant.registration_id))
            ];
            const updated = {
              ...inviteTarget,
              participants: updatedParticipants,
              participant_count: updatedParticipants.length
            };
            setInviteTarget(updated);
            if (onUpdateEvent) onUpdateEvent(updated);
          }}
          onClose={() => setInviteTarget(null)}
        />
      )}

      {/* Top Welcome Bar */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px',
        marginBottom: '24px'
      }}>
        <div style={{ flex: '1', minWidth: '260px' }}>
          <h1 style={{ fontSize: 'clamp(1.4rem, 5vw, 1.85rem)', fontWeight: 800, color: 'var(--text-main)', marginBottom: '4px', letterSpacing: '-0.02em' }}>
            Organizer Control Center
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.4 }}>
            Manage fixtures, track squads, upload photography, and monitor community turnout.
          </p>
        </div>

        <button
          onClick={() => onNavigate('create-event')}
          className="admin-btn-primary"
          style={{
            padding: '12px 20px',
            fontSize: '0.92rem',
            width: '100%',
            maxWidth: '220px'
          }}
        >
          <PlusCircle size={17} />
          Create New Fixture
        </button>
      </div>

      {/* KPI Overview Cards (Responsive 2-column or flex on mobile) */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))',
        gap: '12px',
        marginBottom: '24px'
      }}>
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
            <Users size={16} />
            <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Players</span>
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.1 }}>{totalSpotsFilled}</div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', marginTop: '4px' }}>Registered in squads</div>
        </div>
      </div>

      {/* Fixtures Card */}
      <div className="admin-card" style={{ padding: 'clamp(14px, 4vw, 22px)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)' }}>
            Scheduled Fixtures ({events.length})
          </h2>
          {events.length > 0 && (
            <span style={{ fontSize: '0.75rem', color: 'var(--accent-gold)', fontWeight: 600 }}>
              Live Roster Synced
            </span>
          )}
        </div>

        {events.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-dim)' }}>
            <Calendar size={38} style={{ margin: '0 auto 12px', opacity: 0.4 }} />
            <p style={{ fontWeight: 600, color: 'var(--text-main)' }}>No fixtures scheduled</p>
            <p style={{ fontSize: '0.85rem', marginTop: '4px', color: 'var(--text-muted)' }}>Create your first fixture to start welcoming players.</p>
            <button
              onClick={() => onNavigate('create-event')}
              className="admin-btn-primary"
              style={{ marginTop: '16px', padding: '10px 18px', fontSize: '0.85rem' }}
            >
              <PlusCircle size={15} /> Add First Match
            </button>
          </div>
        )}

        {/* Fixtures Grid (Cards) */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))',
          gap: '14px'
        }}>
          {events.map((ev) => {
            const badge = getStatusBadge(ev);

            return (
              <div
                key={ev.id}
                style={{
                  background: ev.is_cancelled ? 'rgba(168,85,247,0.06)' : 'rgba(18, 51, 28, 0.65)',
                  border: `1px solid ${ev.is_cancelled ? 'rgba(168,85,247,0.3)' : 'var(--admin-card-border)'}`,
                  borderRadius: '12px',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  opacity: ev.is_cancelled ? 0.8 : 1,
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)'
                }}
              >
                {/* Title & Badge */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontWeight: 700,
                      color: 'var(--text-main)',
                      fontSize: '0.98rem',
                      lineHeight: 1.25,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}>
                      {ev.title}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {ev.venue_name}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px' }}>
                      <span style={{
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        color: 'var(--accent-gold)',
                        background: 'rgba(236, 199, 46, 0.12)',
                        border: '1px solid rgba(236, 199, 46, 0.3)',
                        padding: '2px 7px',
                        borderRadius: '5px',
                        letterSpacing: '0.02em'
                      }}>
                        {ev.teams_per_session || 2} Teams
                      </span>
                      <span style={{
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        color: '#38bdf8',
                        background: 'rgba(56, 189, 248, 0.12)',
                        border: '1px solid rgba(56, 189, 248, 0.3)',
                        padding: '2px 7px',
                        borderRadius: '5px'
                      }}>
                        {ev.game_format || '5v5'}
                      </span>
                    </div>
                  </div>
                  <span style={{
                    padding: '3px 8px',
                    borderRadius: '6px',
                    background: badge.bg,
                    color: badge.color,
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                    flexShrink: 0
                  }}>
                    {badge.label}
                  </span>
                </div>

                {/* Timing & Price */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '0.82rem',
                  color: 'var(--text-muted)',
                  background: 'rgba(0, 0, 0, 0.2)',
                  padding: '8px 10px',
                  borderRadius: '8px'
                }}>
                  <span style={{ fontWeight: 500 }}>
                    {new Date(ev.event_date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} • {new Date(ev.event_date).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <strong style={{ color: 'var(--accent-gold)', fontSize: '0.92rem' }}>
                    {ev.cost_cents === 0 ? 'FREE' : `₹${(ev.cost_cents / 100).toFixed(0)}`}
                  </strong>
                </div>

                {/* View Squad Lineup & Direct Invite Action Buttons */}
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    onClick={() => setLineupTarget(ev)}
                    className="admin-btn-primary"
                    style={{
                      flex: 1,
                      padding: '9px 12px',
                      fontSize: '0.84rem',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      borderRadius: '8px'
                    }}
                    title="View complete squad roster, player contacts, and tactical lineups"
                  >
                    <Shield size={15} />
                    <span>
                      Teams ({ev.participant_count || (ev.participants?.length || 0)}/{ev.max_participants || 14})
                    </span>
                  </button>

                  {!ev.is_cancelled && (
                    <button
                      onClick={() => setInviteTarget(ev)}
                      className="admin-btn-secondary"
                      style={{
                        padding: '9px 12px',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        borderRadius: '8px',
                        borderColor: 'rgba(236, 199, 46, 0.4)',
                        color: 'var(--accent-gold)'
                      }}
                      title="Personally invite someone to this game without needing to pay"
                    >
                      <Sparkles size={14} />
                      <span>Invite</span>
                    </button>
                  )}
                </div>

                {/* Responsive Action Buttons (2x2 grid on mobile via .fixture-actions-grid) */}
                <div className="fixture-actions-grid" style={{ paddingTop: '8px', borderTop: '1px dashed var(--border-subtle)' }}>
                  <button
                    onClick={() => handleCopyLink(ev)}
                    className="admin-btn-secondary"
                    style={{ flex: 1, padding: '8px 10px', fontSize: '0.78rem' }}
                    title="Copy share link to clipboard"
                  >
                    {copiedId === ev.id ? <Check size={14} style={{ color: 'var(--accent-gold)' }} /> : <Share2 size={14} />}
                    {copiedId === ev.id ? 'Copied' : 'Share'}
                  </button>

                  {!ev.is_cancelled && (
                    <button
                      onClick={() => setEditTarget(ev)}
                      className="admin-btn-secondary"
                      style={{ flex: 1, padding: '8px 10px', fontSize: '0.78rem' }}
                    >
                      <Pencil size={14} /> Edit
                    </button>
                  )}

                  {!ev.is_cancelled && (
                    <button
                      onClick={() => setCancelTarget(ev)}
                      className="admin-btn-secondary"
                      style={{
                        flex: 1,
                        padding: '8px 10px',
                        fontSize: '0.78rem',
                        color: '#c084fc',
                        borderColor: 'rgba(168,85,247,0.35)'
                      }}
                    >
                      <XCircle size={14} /> Cancel
                    </button>
                  )}

                  <button
                    onClick={() => setDeleteTarget(ev)}
                    className="admin-btn-secondary"
                    style={{
                      flex: 1,
                      padding: '8px 10px',
                      fontSize: '0.78rem',
                      color: '#f87171',
                      borderColor: 'rgba(239,68,68,0.35)'
                    }}
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
