import React, { useState } from 'react';
import { X, ShieldCheck, CreditCard, Lock, CheckCircle2, Sparkles, AlertCircle, Copy, Check, Share2, Users, ExternalLink } from 'lucide-react';
import confetti from 'canvas-confetti';
import { api } from '../lib/api';
import { generateInviteUrl, getInviteShareMessage } from '../lib/referral';

import { formatRupees } from '../lib/format';
function WhatsAppIcon({ size = 20, color = 'currentColor', style = {} }) {
  return (
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill={color}
      style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0, ...style }}
    >
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

export default function JoinModal({ event, user, onAuthenticate, onConfirmJoin, onClose }) {
  const [step, setStep] = useState(user ? 'payment' : 'auth');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPosition, setAuthPosition] = useState('Midfielder');
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedInvite, setCopiedInvite] = useState(false);

  const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const vipPassToken = urlParams ? (urlParams.get('vip_pass') || urlParams.get('free_invite')) : null;
  const hasVipPass = Boolean(vipPassToken);
  const isFree = event.cost_cents === 0 || hasVipPass;

  const costFormatted = isFree
    ? (hasVipPass ? 'FREE (VIP Invite)' : 'FREE')
    : formatRupees(event.cost_cents);

  const handlePayAndJoin = async () => {
    setIsProcessing(true);
    setErrorMsg('');

    // Case 1: VIP Pass Claim
    if (hasVipPass && vipPassToken) {
      if (!user?.id) {
        setStep('auth');
        setIsProcessing(false);
        return;
      }
      try {
        const claimResult = await api.claimEventPass(event.id, vipPassToken, user.id);

        // Remove vip_pass parameter from URL cleanly so subsequent refreshes don't re-attempt
        try {
          if (typeof window !== 'undefined' && window.history && window.history.replaceState) {
            const cleanUrl = new URL(window.location.href);
            cleanUrl.searchParams.delete('vip_pass');
            cleanUrl.searchParams.delete('free_invite');
            window.history.replaceState({}, document.title, cleanUrl.toString());
          }
        } catch (e) {}

        setIsProcessing(false);
        setStep('success');
        try { confetti({ particleCount: 85, spread: 75, origin: { y: 0.55 } }); } catch (e) {}
        onConfirmJoin(event, { keepModalOpen: true, claimedVip: true, participant: claimResult });
        return;
      } catch (err) {
        console.error('VIP pass claim error:', err);
        setErrorMsg(err.message || 'This VIP pass could not be claimed (it may have expired or already been claimed).');
        setIsProcessing(false);
        return;
      }
    }

    // Case 2: Naturally Free Game (cost_cents === 0)
    if (isFree) {
      try {
        if (user?.id) {
          await api.registerForEvent(event.id, user.id);
        }
      } catch (e) {
        console.warn('Free registration backend call:', e);
      }
      setIsProcessing(false);
      setStep('success');
      try { confetti({ particleCount: 85, spread: 75, origin: { y: 0.55 } }); } catch (e) {}
      onConfirmJoin(event, { keepModalOpen: true });
      return;
    }

    try {
      const orderData = await api.createOrder(event.id);

      // The key always comes from the backend that created the order, never a hard-coded fallback.
      const razorpayKey = orderData?.key_id;
      if (!razorpayKey) {
        throw new Error('Payments are temporarily unavailable. Please try again later.');
      }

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
                try { confetti({ particleCount: 85, spread: 75, origin: { y: 0.55 } }); } catch (e) {}
                onConfirmJoin(event, { keepModalOpen: true });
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
            cursor: 'pointer',
            zIndex: 10
          }}
        >
          <X size={18} />
        </button>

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

            {/* VIP Pass Callout */}
            {hasVipPass && (
              <div style={{
                background: 'rgba(236, 199, 46, 0.15)',
                border: '1px solid rgba(236, 199, 46, 0.45)',
                borderRadius: '12px',
                padding: '12px 14px',
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                color: 'var(--accent-gold)',
                fontSize: '0.84rem',
                fontWeight: 700
              }}>
                <Sparkles size={18} style={{ flexShrink: 0 }} />
                <span>Personal VIP Invitation: Registration fee is 100% Waived (₹0)!</span>
              </div>
            )}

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
            {event.cost_cents > 0 && !hasVipPass && (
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
              ) : hasVipPass ? (
                'Claim VIP Free Spot & Join Squad'
              ) : event.cost_cents === 0 ? (
                'Confirm Free Spot & Join'
              ) : (
                `Pay ${costFormatted} & Join Squad`
              )}
            </button>
          </div>
        )}

        {/* STEP 3: SUCCESS CELEBRATION & INVITE FRIENDS */}
        {step === 'success' && (
          <div>
            <div style={{ textAlign: 'center', marginBottom: '18px' }}>
              <div style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #ECC72E 0%, #d8b224 100%)',
                color: '#0d2615',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 12px auto',
                boxShadow: '0 0 28px var(--accent-gold-glow)'
              }}
              className="glow-animation"
              >
                <CheckCircle2 size={36} />
              </div>
              <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '4px' }}>
                You're On The Team Sheet!
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
                Registration confirmed for <strong>{event.title}</strong>.
              </p>
            </div>

            {/* Invite Friends Card */}
            <div style={{
              background: 'linear-gradient(135deg, rgba(37, 211, 102, 0.12) 0%, rgba(20, 56, 30, 0.95) 100%)',
              border: '1px solid rgba(37, 211, 102, 0.35)',
              borderRadius: '16px',
              padding: '18px',
              marginBottom: '16px',
              position: 'relative',
              overflow: 'hidden'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#25D366', fontWeight: 700, fontSize: '0.92rem' }}>
                  <Sparkles size={16} /> Invite Friends to Your Match
                </div>
                <span style={{ fontSize: '0.74rem', color: 'var(--accent-gold)', background: 'rgba(236, 199, 46, 0.15)', padding: '3px 8px', borderRadius: '12px', fontWeight: 700 }}>
                  {Math.max(0, event.max_participants - (event.participant_count || (event.participants?.length || 0)))} spots left
                </span>
              </div>

              <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', lineHeight: '1.45', marginBottom: '14px' }}>
                Football is always better with friends! Send your personal invite link so your friends can grab a spot before this fixture is full.
              </p>

              {/* Action 1: WhatsApp Share Button */}
              <button
                type="button"
                onClick={() => {
                  const msg = getInviteShareMessage(event, user, 'whatsapp');
                  window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '12px 16px',
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '0.92rem',
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(37, 211, 102, 0.35)',
                  marginBottom: '10px',
                  transition: 'all 0.2s ease'
                }}
              >
                <WhatsAppIcon size={20} color="#ffffff" />
                <span>Invite on WhatsApp</span>
                <ExternalLink size={15} />
              </button>

              {/* Action 2: Copy Link Bar */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                background: 'rgba(0, 0, 0, 0.3)',
                border: '1px solid var(--border-glass)',
                borderRadius: '8px',
                padding: '6px 8px'
              }}>
                <span style={{
                  flex: 1,
                  fontFamily: 'monospace',
                  fontSize: '0.74rem',
                  color: 'var(--text-muted)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}>
                  {generateInviteUrl(event, user, 'friend_invite')}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(generateInviteUrl(event, user, 'friend_invite'));
                    setCopiedInvite(true);
                    setTimeout(() => setCopiedInvite(false), 2000);
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    background: copiedInvite ? 'rgba(37, 211, 102, 0.25)' : 'var(--accent-gold)',
                    border: copiedInvite ? '1px solid rgba(37, 211, 102, 0.5)' : 'none',
                    color: copiedInvite ? '#25D366' : '#0d2615',
                    padding: '6px 10px',
                    borderRadius: '6px',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {copiedInvite ? (
                    <>
                      <Check size={13} style={{ color: '#25D366' }} /> Copied!
                    </>
                  ) : (
                    <>
                      <Copy size={13} /> Copy Link
                    </>
                  )}
                </button>
              </div>

              {/* Attribution info tag */}
              <div style={{
                marginTop: '10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '0.72rem',
                color: 'var(--text-muted)'
              }}>
                <span>Referral: <strong style={{ color: 'var(--accent-gold)' }}>@{user?.username || 'player'}</strong></span>
                <span style={{ opacity: 0.8 }}>UTM tracking active</span>
              </div>
            </div>

            {/* Done button */}
            <button
              type="button"
              onClick={onClose}
              className="btn-primary"
              style={{ width: '100%', padding: '12px', fontSize: '0.95rem', justifyContent: 'center' }}
            >
              Done • View Match Details
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
