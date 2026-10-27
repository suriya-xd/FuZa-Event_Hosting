import React from 'react';
import { X, XCircle, AlertTriangle, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';

export default function CancelEventModal({ event, onConfirm, onClose, isCancelling, cancelResult }) {
  const participantCount = event.participant_count || event.participants?.length || 0;
  const hasPaidRegistrations = participantCount > 0 && (event.cost_cents || 0) > 0;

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
        background: 'linear-gradient(145deg, #1e1a28 0%, #140f1e 100%)',
        border: '1px solid rgba(168,85,247,0.35)',
        borderRadius: '16px',
        width: '100%',
        maxWidth: '480px',
        maxHeight: '92vh',
        overflowY: 'auto',
        boxShadow: '0 24px 60px rgba(0,0,0,0.7)',
        animation: 'slideUp 0.2s ease',
        overflow: 'hidden'
      }}>
        {/* Purple top accent */}
        <div style={{ height: '4px', background: 'linear-gradient(90deg, #a855f7, #7c3aed)' }} />

        <div style={{ padding: 'clamp(18px, 4vw, 26px)' }}>
          {/* Result view after cancellation */}
          {cancelResult ? (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
                <CheckCircle2 size={26} color="#4ade80" style={{ flexShrink: 0 }} />
                <div>
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#fff', marginBottom: '2px' }}>
                    Fixture Cancelled
                  </h2>
                  <p style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.55)' }}>Refunds have been initiated via Razorpay</p>
                </div>
              </div>

              <div style={{
                background: 'rgba(74,222,128,0.08)', border: '1px solid rgba(74,222,128,0.2)',
                borderRadius: '12px', padding: '14px', marginBottom: '16px'
              }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', textAlign: 'center' }}>
                  <div>
                    <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#fff' }}>{cancelResult.total_registrations}</div>
                    <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Total</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#4ade80' }}>{cancelResult.refunds_initiated}</div>
                    <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Refunded</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '1.45rem', fontWeight: 800, color: cancelResult.refunds_failed > 0 ? '#f87171' : '#94a3b8' }}>
                      {cancelResult.refunds_failed}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Failed</div>
                  </div>
                </div>
              </div>

              {cancelResult.refunds_failed > 0 && (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: '8px',
                  padding: '10px 12px', borderRadius: '8px',
                  background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.3)',
                  color: '#f87171', fontSize: '0.78rem', marginBottom: '16px'
                }}>
                  <AlertCircle size={14} style={{ flexShrink: 0 }} />
                  Some refunds failed. Check Razorpay dashboard to process manually.
                </div>
              )}

              <button onClick={onClose} className="admin-btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                Done
              </button>
            </div>
          ) : (
            <>
              {/* Icon + Title */}
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', marginBottom: '18px' }}>
                <div style={{
                  width: '42px', height: '42px', borderRadius: '10px',
                  background: 'rgba(168,85,247,0.18)',
                  border: '1px solid rgba(168,85,247,0.35)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <XCircle size={20} color="#a855f7" />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#fff', marginBottom: '3px' }}>
                    Cancel Fixture
                  </h2>
                  <p style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.55)', lineHeight: 1.45 }}>
                    The fixture will be marked as cancelled and registration will close.
                  </p>
                </div>
              </div>

              {/* Event info */}
              <div style={{
                background: 'rgba(168,85,247,0.08)',
                border: '1px solid rgba(168,85,247,0.2)',
                borderRadius: '10px',
                padding: '12px 14px',
                marginBottom: '14px'
              }}>
                <div style={{ fontWeight: 700, color: '#fff', marginBottom: '4px', fontSize: '0.92rem' }}>{event.title}</div>
                <div style={{ fontSize: '0.76rem', color: 'rgba(255,255,255,0.5)', marginBottom: '8px' }}>
                  {event.venue_name} • {new Date(event.event_date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}
                </div>
                <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.76rem', color: 'rgba(255,255,255,0.7)' }}>
                    👥 <strong style={{ color: '#fff' }}>{participantCount}</strong> players
                  </span>
                  <span style={{ fontSize: '0.76rem', color: 'rgba(255,255,255,0.7)' }}>
                    ₹ <strong style={{ color: '#ECC72E' }}>{(event.cost_cents / 100).toFixed(0)}</strong> per player
                  </span>
                </div>
              </div>

              {/* Refund warning */}
              {hasPaidRegistrations && (
                <div style={{
                  display: 'flex', gap: '10px',
                  padding: '12px 14px', borderRadius: '10px',
                  background: 'rgba(236,199,46,0.1)', border: '1px solid rgba(236,199,46,0.3)',
                  marginBottom: '18px'
                }}>
                  <AlertTriangle size={16} color="#ECC72E" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <p style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.8)', lineHeight: 1.45, margin: 0 }}>
                    <strong style={{ color: '#ECC72E' }}>Razorpay refunds will be initiated</strong> for all {participantCount} registered players.
                  </p>
                </div>
              )}

              {!hasPaidRegistrations && participantCount > 0 && (
                <div style={{
                  display: 'flex', gap: '10px',
                  padding: '12px 14px', borderRadius: '10px',
                  background: 'rgba(148,163,184,0.1)', border: '1px solid rgba(148,163,184,0.2)',
                  marginBottom: '18px'
                }}>
                  <AlertCircle size={16} color="#94a3b8" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <p style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.7)', margin: 0 }}>
                    Free fixture. {participantCount} registrations will be cancelled with no refunds needed.
                  </p>
                </div>
              )}

              {/* Actions */}
              <div style={{ display: 'flex', gap: '10px' }}>
                <button onClick={onClose} className="admin-btn-secondary" disabled={isCancelling} style={{ flex: 1 }}>
                  Keep Active
                </button>
                <button
                  onClick={onConfirm}
                  disabled={isCancelling}
                  style={{
                    flex: 1.3,
                    background: isCancelling ? 'rgba(168,85,247,0.4)' : 'linear-gradient(135deg, #a855f7 0%, #7c3aed 100%)',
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
                    cursor: isCancelling ? 'not-allowed' : 'pointer',
                    boxShadow: isCancelling ? 'none' : '0 4px 14px rgba(168,85,247,0.35)',
                    transition: 'all 0.2s ease',
                    fontSize: '0.88rem'
                  }}
                >
                  {isCancelling ? <RefreshCw size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <XCircle size={14} />}
                  {isCancelling ? 'Processing...' : 'Cancel Fixture'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
