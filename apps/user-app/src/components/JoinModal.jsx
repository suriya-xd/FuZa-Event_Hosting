import React, { useState } from 'react';
import { X, ShieldCheck, CreditCard, Lock, CheckCircle2, Sparkles, AlertCircle } from 'lucide-react';
import confetti from 'canvas-confetti';
import { api } from '../lib/api';

export default function JoinModal({ event, user, onAuthenticate, onConfirmJoin, onClose }) {
  const [step, setStep] = useState(user ? 'payment' : 'auth');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPosition, setAuthPosition] = useState('Midfielder');
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const symbol = '₹';
  const costFormatted = event.cost_cents === 0 ? 'FREE' : `${symbol}${(event.cost_cents / 100).toFixed(2)}`;

  const handlePayAndJoin = async () => {
    setIsProcessing(true);
    setErrorMsg('');

    if (event.cost_cents === 0) {
      setIsProcessing(false);
      setStep('success');
      try { confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } }); } catch (e) {}
      setTimeout(() => { onConfirmJoin(event); }, 1800);
      return;
    }

    try {
      const orderData = await api.createOrder(
        event.id,
        user?.id || 'f7829a1b-3c4d-4e6f-8a8b-9c0d1e2f3a4b',
        user?.email || 'player@fuza.com'
      );

      const razorpayKey = orderData?.key_id || import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_TTe3Sy8CgV9u69';

      if (typeof window !== 'undefined' && window.Razorpay && orderData?.order_id) {
        const options = {
          key: razorpayKey,
          amount: orderData.amount || orderData.amount_cents || event.cost_cents,
          currency: orderData.currency || 'INR',
          name: "FuZa Football Events",
          description: `Registration: ${event.title}`,
          order_id: orderData.order_id,
          prefill: {
            name: user?.name || '',
            email: user?.email || 'player@fuza.com',
            contact: user?.phone || ''
          },
          theme: { color: "#2F7842" },
          handler: async function (response) {
            try {
              setIsProcessing(true);
              const verifyRes = await api.verifyPayment({
                registration_id: orderData.registration_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature
              }, user?.id);

              if (verifyRes && verifyRes.status === 'success') {
                setIsProcessing(false);
                setStep('success');
                try { confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } }); } catch (e) {}
                setTimeout(() => { onConfirmJoin(event); }, 1800);
              } else {
                throw new Error(verifyRes?.detail || 'Payment signature verification failed.');
              }
            } catch (err) {
              console.error("Payment verification error:", err);
              setErrorMsg(err.message || 'Payment verification failed. Please contact support.');
              setIsProcessing(false);
            }
          },
          modal: {
            ondismiss: function () {
              setIsProcessing(false);
            }
          }
        };

        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', function (response) {
          console.error("Razorpay payment failed:", response.error);
          setErrorMsg(response.error?.description || 'Payment transaction failed. Please try again.');
          setIsProcessing(false);
        });

        rzp.open();
        return;
      } else {
        throw new Error('Razorpay SDK failed to load. Please refresh and try again.');
      }
    } catch (e) {
      console.error("Order creation error:", e);
      setErrorMsg(e.message || 'Unable to initiate checkout. Please try again.');
      setIsProcessing(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div 
        className="glass-panel modal-content-responsive"
        style={{
          width: '100%',
          maxWidth: '460px',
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
        {/* Close Button */}
        {step !== 'success' && (
          <button
            onClick={onClose}
            style={{
              position: 'absolute',
              top: '18px',
              right: '18px',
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
        )}

        {/* STEP 1: AUTHENTICATION (Redirect to Login page if not authenticated) */}
        {step === 'auth' && (
          <div style={{ textAlign: 'center', padding: '16px 0' }}>
            <div style={{
              width: '56px',
              height: '56px',
              borderRadius: '16px',
              background: 'rgba(236, 199, 46, 0.15)',
              color: 'var(--accent-gold)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px auto'
            }}>
              <ShieldCheck size={30} />
            </div>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
              Sign In to Book Match
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '24px', lineHeight: '1.5' }}>
              Please sign in or create an account to register for <strong>{event.title}</strong> and join the squad.
            </p>

            <button
              type="button"
              onClick={() => {
                onClose();
                if (window.openFuZaAuth) window.openFuZaAuth('login');
              }}
              className="btn-primary"
              style={{ width: '100%', padding: '14px', fontSize: '1rem', justifyContent: 'center' }}
            >
              Sign In / Create Account
            </button>
          </div>
        )}

        {/* STEP 2: PAYMENT & REGISTRATION CONFIRMATION */}
        {step === 'payment' && (
          <div>
            <div style={{ textAlign: 'center', marginBottom: '18px' }}>
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                background: 'rgba(236, 199, 46, 0.15)',
                color: 'var(--accent-gold)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 10px auto'
              }}>
                <CreditCard size={24} />
              </div>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                Confirm Registration
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                {event.title}
              </p>
            </div>

            {/* Fee summary box */}
            <div style={{
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-glass)',
              borderRadius: '12px',
              padding: '16px',
              marginBottom: '18px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.88rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Player:</span>
                <strong style={{ color: '#ffffff' }}>{user?.name} (@{user?.username})</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.88rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Position:</span>
                <span style={{ color: 'var(--accent-gold)', fontWeight: 600 }}>{user?.position}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '10px', borderTop: '1px dashed var(--border-glass)', fontSize: '1rem', fontWeight: 700 }}>
                <span style={{ color: '#ffffff' }}>Registration Total:</span>
                <span style={{ color: 'var(--accent-gold)' }}>{costFormatted}</span>
              </div>
            </div>

            {/* Razorpay Secured Preview */}
            {event.cost_cents > 0 && (
              <div style={{ marginBottom: '18px' }}>
                <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '6px' }}>
                  <Lock size={12} /> SECURED BY RAZORPAY
                </label>
                <div style={{
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border-gold)',
                  borderRadius: '10px',
                  padding: '12px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <CreditCard size={18} style={{ color: 'var(--accent-gold)' }} />
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-primary)', fontWeight: 500 }}>
                      UPI • Cards • NetBanking • Wallets
                    </span>
                  </div>
                  <span style={{ fontSize: '0.72rem', color: 'var(--accent-gold)', background: 'rgba(236, 199, 46, 0.15)', padding: '3px 8px', borderRadius: '4px', fontWeight: 600 }}>Instant Checkout</span>
                </div>
              </div>
            )}

            {errorMsg && (
              <div style={{
                background: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid rgba(239, 68, 68, 0.35)',
                borderRadius: '8px',
                padding: '10px 14px',
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                color: '#f87171',
                fontSize: '0.86rem'
              }}>
                <AlertCircle size={18} style={{ flexShrink: 0 }} />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              onClick={handlePayAndJoin}
              disabled={isProcessing}
              className="btn-primary"
              style={{ width: '100%', padding: '14px', fontSize: '1rem' }}
            >
              {isProcessing ? (
                'Securing your spot...'
              ) : (
                `Pay ${costFormatted} & Join Squad`
              )}
            </button>
          </div>
        )}

        {/* STEP 3: SUCCESS CELEBRATION */}
        {step === 'success' && (
          <div style={{ textAlign: 'center', padding: '24px 0' }}>
            <div style={{
              width: '72px',
              height: '72px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #ECC72E 0%, #d8b224 100%)',
              color: '#0d2615',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 18px auto',
              boxShadow: '0 0 30px var(--accent-gold-glow)'
            }}
            className="glow-animation"
            >
              <CheckCircle2 size={42} />
            </div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
              Registration Confirmed!
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              You're in the squad for <strong>{event.title}</strong>.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
