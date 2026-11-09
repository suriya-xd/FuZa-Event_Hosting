import React, { useState } from 'react';
import { X, UserMinus, AlertTriangle, Shield, Check, Loader2 } from 'lucide-react';

export default function RemoveParticipantModal({
  event,
  participant,
  onConfirmRemove,
  onClose
}) {
  const [isRemoving, setIsRemoving] = useState(false);
  const [error, setError] = useState(null);

  if (!participant || !event) return null;

  const handleConfirm = async () => {
    setIsRemoving(true);
    setError(null);
    try {
      await onConfirmRemove(event.id, participant.user_id || participant.registration_id);
      onClose();
    } catch (err) {
      console.error('Error removing player from game:', err);
      setError(err.message || 'Failed to remove player. Please try again.');
      setIsRemoving(false);
    }
  };

  const isFreeInvite = participant.is_invited || (participant.user_id && participant.user_id.startsWith('guest_'));

  return (
    <div className="modal-overlay" style={{ zIndex: 1100 }}>
      <div
        className="glass-panel modal-content-responsive"
        style={{
          width: '100%',
          maxWidth: '460px',
          background: 'rgba(18, 43, 26, 0.98)',
          border: '1px solid rgba(239, 68, 68, 0.4)',
          borderRadius: '16px',
          padding: '24px',
          position: 'relative',
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.6), 0 0 30px rgba(239, 68, 68, 0.15)',
          animation: 'modalSlideUp 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                background: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid rgba(239, 68, 68, 0.35)',
                color: '#f87171',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <UserMinus size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-main)', margin: 0, letterSpacing: '-0.02em' }}>
                Remove Player from Game
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '2px 0 0' }}>
                {event.title}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            disabled={isRemoving}
            style={{
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              color: 'var(--text-dim)',
              borderRadius: '8px',
              width: '32px',
              height: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Player Profile Card Preview */}
        <div
          style={{
            background: 'rgba(0, 0, 0, 0.35)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '12px',
            padding: '14px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            marginBottom: '16px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '10px',
                background: 'rgba(236, 199, 46, 0.15)',
                border: '1px solid rgba(236, 199, 46, 0.3)',
                color: 'var(--accent-gold)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '0.95rem',
                flexShrink: 0
              }}
            >
              {participant.name ? participant.name.charAt(0).toUpperCase() : 'P'}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 800, color: 'var(--text-main)', fontSize: '0.95rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {participant.name || 'Anonymous Player'}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                <span>{participant.position || 'Player'}</span>
                {participant.phone && <span>• {participant.phone}</span>}
              </div>
            </div>
          </div>

          {isFreeInvite ? (
            <span
              style={{
                background: 'rgba(236, 199, 46, 0.15)',
                border: '1px solid rgba(236, 199, 46, 0.35)',
                color: 'var(--accent-gold)',
                fontSize: '0.7rem',
                fontWeight: 800,
                padding: '3px 8px',
                borderRadius: '6px',
                whiteSpace: 'nowrap',
                flexShrink: 0
              }}
            >
              VIP Free Invite
            </span>
          ) : (
            <span
              style={{
                background: 'rgba(52, 211, 153, 0.15)',
                border: '1px solid rgba(52, 211, 153, 0.35)',
                color: '#34d399',
                fontSize: '0.7rem',
                fontWeight: 800,
                padding: '3px 8px',
                borderRadius: '6px',
                whiteSpace: 'nowrap',
                flexShrink: 0
              }}
            >
              Confirmed Player
            </span>
          )}
        </div>

        {/* Warning Details */}
        <div
          style={{
            background: 'rgba(239, 68, 68, 0.08)',
            border: '1px solid rgba(239, 68, 68, 0.25)',
            borderRadius: '10px',
            padding: '12px 14px',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '10px',
            marginBottom: '20px'
          }}
        >
          <AlertTriangle size={18} style={{ color: '#f87171', flexShrink: 0, marginTop: '2px' }} />
          <div style={{ fontSize: '0.82rem', color: '#fca5a5', lineHeight: 1.45 }}>
            {isFreeInvite ? (
              <span>
                Removing <strong>{participant.name}</strong> will cancel their personal complimentary invitation and reopen a vacant spot on the roster. No payment refund is required.
              </span>
            ) : (
              <span>
                Removing <strong>{participant.name}</strong> will remove them from the squad roster and reopen their spot for other community members.
              </span>
            )}
          </div>
        </div>

        {error && (
          <div
            style={{
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid #ef4444',
              color: '#fca5a5',
              padding: '10px 14px',
              borderRadius: '8px',
              fontSize: '0.8rem',
              marginBottom: '16px'
            }}
          >
            {error}
          </div>
        )}

        {/* Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '10px' }}>
          <button
            type="button"
            onClick={onClose}
            disabled={isRemoving}
            className="admin-btn-secondary"
            style={{ padding: '9px 16px', fontSize: '0.84rem' }}
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={isRemoving}
            style={{
              background: '#ef4444',
              border: '1px solid #dc2626',
              color: '#fff',
              padding: '9px 18px',
              borderRadius: '8px',
              fontSize: '0.84rem',
              fontWeight: 800,
              cursor: isRemoving ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 4px 14px rgba(239, 68, 68, 0.4)',
              transition: 'all 0.15s ease'
            }}
          >
            {isRemoving ? (
              <>
                <Loader2 size={15} className="spinning" />
                <span>Removing...</span>
              </>
            ) : (
              <>
                <UserMinus size={15} />
                <span>Remove from Game</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
