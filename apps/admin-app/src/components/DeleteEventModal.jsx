import React from 'react';
import { X, Trash2, AlertTriangle } from 'lucide-react';

export default function DeleteEventModal({ event, onConfirm, onClose, isDeleting }) {
  return (
    <div
      onClick={e => e.target === e.currentTarget && onClose()}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'rgba(0,0,0,0.78)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '12px',
        animation: 'fadeIn 0.15s ease'
      }}
    >
      <div style={{
        background: 'linear-gradient(145deg, #2a1a1a 0%, #1a0f0f 100%)',
        border: '1px solid rgba(239,68,68,0.35)',
        borderRadius: '16px',
        width: '100%',
        maxWidth: '440px',
        boxShadow: '0 24px 60px rgba(0,0,0,0.7)',
        animation: 'slideUp 0.2s ease',
        overflow: 'hidden'
      }}>
        {/* Red top accent */}
        <div style={{ height: '4px', background: 'linear-gradient(90deg, #ef4444, #dc2626)' }} />

        <div style={{ padding: 'clamp(18px, 4vw, 26px)' }}>
          {/* Icon + Title */}
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', marginBottom: '16px' }}>
            <div style={{
              width: '42px', height: '42px', borderRadius: '10px',
              background: 'rgba(239,68,68,0.18)',
              border: '1px solid rgba(239,68,68,0.35)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0
            }}>
              <AlertTriangle size={20} color="#ef4444" />
            </div>
            <div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#fff', marginBottom: '3px' }}>
                Delete Fixture
              </h2>
              <p style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.55)', lineHeight: 1.45 }}>
                This action is <strong style={{ color: '#f87171' }}>permanent and irreversible</strong>.
              </p>
            </div>
          </div>

          {/* Event info */}
          <div style={{
            background: 'rgba(239,68,68,0.08)',
            border: '1px solid rgba(239,68,68,0.2)',
            borderRadius: '10px',
            padding: '12px 14px',
            marginBottom: '18px'
          }}>
            <div style={{ fontWeight: 700, color: '#fff', marginBottom: '3px', fontSize: '0.92rem' }}>{event.title}</div>
            <div style={{ fontSize: '0.76rem', color: 'rgba(255,255,255,0.5)' }}>
              {event.venue_name} • {new Date(event.event_date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#f87171', marginTop: '6px', fontWeight: 600 }}>
              ⚠ Does NOT process refunds. Use "Cancel Event" if players paid.
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: '10px' }}>
            <button onClick={onClose} className="admin-btn-secondary" disabled={isDeleting} style={{ flex: 1 }}>
              Keep Fixture
            </button>
            <button
              onClick={onConfirm}
              disabled={isDeleting}
              style={{
                flex: 1.2,
                background: isDeleting ? 'rgba(239,68,68,0.4)' : 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                color: '#fff',
                fontWeight: 700,
                minHeight: '44px',
                padding: '10px 16px',
                borderRadius: '10px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                border: 'none',
                cursor: isDeleting ? 'not-allowed' : 'pointer',
                boxShadow: isDeleting ? 'none' : '0 4px 14px rgba(239,68,68,0.35)',
                transition: 'all 0.2s ease',
                fontSize: '0.88rem'
              }}
            >
              <Trash2 size={15} />
              {isDeleting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
