import React from 'react';
import { X, Trash2, AlertTriangle } from 'lucide-react';

export default function DeleteEventModal({ event, onConfirm, onClose, isDeleting }) {
  return (
    <div
      onClick={e => e.target === e.currentTarget && onClose()}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'rgba(0,0,0,0.75)',
        backdropFilter: 'blur(4px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '16px',
        animation: 'fadeIn 0.15s ease'
      }}
    >
      <div style={{
        background: 'linear-gradient(145deg, #2a1a1a 0%, #1a0f0f 100%)',
        border: '1px solid rgba(239,68,68,0.35)',
        borderRadius: '18px',
        width: '100%',
        maxWidth: '440px',
        boxShadow: '0 24px 60px rgba(0,0,0,0.7)',
        animation: 'slideUp 0.2s ease',
        overflow: 'hidden'
      }}>
        {/* Red top accent */}
        <div style={{ height: '4px', background: 'linear-gradient(90deg, #ef4444, #dc2626)' }} />

        <div style={{ padding: '28px 28px 24px' }}>
          {/* Icon + Title */}
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', marginBottom: '20px' }}>
            <div style={{
              width: '48px', height: '48px', borderRadius: '12px',
              background: 'rgba(239,68,68,0.18)',
              border: '1px solid rgba(239,68,68,0.35)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0
            }}>
              <AlertTriangle size={22} color="#ef4444" />
            </div>
            <div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#fff', marginBottom: '4px' }}>
                Delete Fixture
              </h2>
              <p style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.55)', lineHeight: 1.5 }}>
                This action is <strong style={{ color: '#f87171' }}>permanent and irreversible</strong>. The fixture and all associated data will be removed.
              </p>
            </div>
          </div>

          {/* Event info */}
          <div style={{
            background: 'rgba(239,68,68,0.08)',
            border: '1px solid rgba(239,68,68,0.2)',
            borderRadius: '10px',
            padding: '14px 16px',
            marginBottom: '24px'
          }}>
            <div style={{ fontWeight: 700, color: '#fff', marginBottom: '4px', fontSize: '0.95rem' }}>{event.title}</div>
            <div style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.5)' }}>
              {event.venue_name} • {new Date(event.event_date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
            </div>
            <div style={{ fontSize: '0.78rem', color: '#f87171', marginTop: '6px', fontWeight: 600 }}>
              ⚠ This will NOT process refunds. Use "Cancel Event" instead if players are registered.
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
            <button onClick={onClose} className="admin-btn-secondary" disabled={isDeleting}>
              Keep Fixture
            </button>
            <button
              onClick={onConfirm}
              disabled={isDeleting}
              style={{
                background: isDeleting ? 'rgba(239,68,68,0.4)' : 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                color: '#fff',
                fontWeight: 700,
                minHeight: '44px',
                padding: '10px 22px',
                borderRadius: '10px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                border: 'none',
                cursor: isDeleting ? 'not-allowed' : 'pointer',
                boxShadow: isDeleting ? 'none' : '0 4px 14px rgba(239,68,68,0.35)',
                transition: 'all 0.2s ease',
                fontSize: '0.92rem'
              }}
            >
              <Trash2 size={15} />
              {isDeleting ? 'Deleting...' : 'Delete Permanently'}
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px) } to { opacity: 1; transform: translateY(0) } }
      `}</style>
    </div>
  );
}
