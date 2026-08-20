import React from 'react';
import { X, CheckCircle2, Receipt, Download, Calendar, MapPin, Hash, CreditCard } from 'lucide-react';

export default function ReceiptModal({ receipt, event, onClose }) {
  if (!receipt || !event) return null;

  const paidDate = receipt.paid_at ? new Date(receipt.paid_at) : new Date();
  const formattedPaidDate = paidDate.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  const printReceipt = () => {
    window.print();
  };

  return (
    <div className="modal-overlay">
      <div 
        className="glass-panel modal-content-responsive"
        style={{
          width: '100%',
          maxWidth: '480px',
          maxHeight: '90vh',
          overflowY: 'auto',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-gold)',
          padding: '28px',
          position: 'relative',
          boxShadow: '0 20px 45px -10px rgba(0, 0, 0, 0.45)'
        }}
      >
        {/* Mobile Sheet Grab Handle */}
        <div className="sheet-grab-handle mobile-only" />
        {/* Close button */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '20px',
            right: '20px',
            background: 'rgba(255, 255, 255, 0.1)',
            border: 'none',
            borderRadius: '50%',
            width: '32px',
            height: '32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ffffff',
            cursor: 'pointer'
          }}
        >
          <X size={18} />
        </button>

        {/* Receipt Header */}
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{
            width: '54px',
            height: '54px',
            borderRadius: '50%',
            background: 'rgba(236, 199, 46, 0.15)',
            border: '1px solid var(--border-gold)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 12px auto',
            color: 'var(--accent-gold)'
          }}>
            <Receipt size={26} />
          </div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            Official Match Receipt
          </h2>
          <div style={{ fontSize: '0.85rem', color: '#4ade80', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginTop: '4px' }}>
            <CheckCircle2 size={15} /> Payment Confirmed
          </div>
        </div>

        {/* Receipt Content */}
        <div style={{
          background: 'var(--bg-subtle)',
          border: '1px solid var(--border-glass)',
          borderRadius: '12px',
          padding: '20px',
          marginBottom: '20px'
        }}>
          {/* Amount Paid */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingBottom: '14px',
            borderBottom: '1px dashed var(--border-glass)',
            marginBottom: '16px'
          }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Total Paid</span>
            <span style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--accent-gold)' }}>
              ₹{((receipt.amount_cents || event.cost_cents || 0) / 100).toFixed(2)}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.86rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Fixture:</span>
              <strong style={{ color: '#ffffff', textAlign: 'right', maxWidth: '240px' }}>{event.title}</strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Event ID:</span>
              <span style={{ fontFamily: 'monospace', color: 'var(--text-secondary)' }}>{event.id.slice(0, 13)}...</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Transaction Ref:</span>
              <span style={{ fontFamily: 'monospace', color: 'var(--text-secondary)' }}>{receipt.transaction_id || `tx_pi_${event.id.slice(0, 8)}`}</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Payment Date:</span>
              <span style={{ color: 'var(--text-primary)' }}>{formattedPaidDate}</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Payment Method:</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-primary)' }}>
                <CreditCard size={14} style={{ color: 'var(--accent-gold)' }} /> Razorpay UPI / Card
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '10px' }}>
          <button 
            onClick={printReceipt}
            className="btn-secondary" 
            style={{ flex: 1 }}
          >
            <Download size={16} />
            Print / Save
          </button>
          <button 
            onClick={onClose}
            className="btn-primary" 
            style={{ flex: 1 }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
