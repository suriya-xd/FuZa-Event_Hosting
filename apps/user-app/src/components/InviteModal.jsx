import React, { useState } from 'react';
import { X, Copy, Check, Share2, Sparkles, Users, ExternalLink } from 'lucide-react';
import { generateInviteUrl, getInviteShareMessage } from '../lib/referral';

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

export default function InviteModal({ event, user, onClose }) {
  const [copied, setCopied] = useState(false);

  if (!event) return null;

  const spotsLeft = Math.max(0, event.max_participants - (event.participant_count || (event.participants?.length || 0)));
  const copyUrl = generateInviteUrl(event, user, 'friend_invite');
  const whatsappUrl = generateInviteUrl(event, user, 'whatsapp');
  const whatsappMsg = getInviteShareMessage(event, user, 'whatsapp');

  const handleCopy = () => {
    navigator.clipboard.writeText(copyUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleWhatsAppShare = () => {
    const shareUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(whatsappMsg)}`;
    window.open(shareUrl, '_blank', 'noopener,noreferrer');
  };

  const handleNativeShare = async () => {
    const nativeUrl = generateInviteUrl(event, user, 'native_share');
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Join ${event.title} on FuZa`,
          text: `I just joined ${event.title}! Come play with our squad:`,
          url: nativeUrl
        });
      } catch (err) {
        if (err.name !== 'AbortError') {
          handleCopy();
        }
      }
    } else {
      handleCopy();
    }
  };

  return (
    <div className="modal-overlay" style={{ zIndex: 120 }}>
      <div 
        className="glass-panel modal-content-responsive"
        style={{
          width: '100%',
          maxWidth: '500px',
          maxHeight: '90vh',
          overflowY: 'auto',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-gold)',
          borderRadius: '24px',
          padding: '28px',
          position: 'relative',
          boxShadow: '0 20px 45px -10px rgba(0, 0, 0, 0.5)'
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
            cursor: 'pointer'
          }}
        >
          <X size={18} />
        </button>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '22px' }}>
          <div style={{
            width: '54px',
            height: '54px',
            borderRadius: '16px',
            background: 'rgba(236, 199, 46, 0.18)',
            border: '1px solid rgba(236, 199, 46, 0.4)',
            color: 'var(--accent-gold)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 14px auto',
            boxShadow: '0 4px 16px var(--accent-gold-glow)'
          }}>
            <Sparkles size={28} />
          </div>
          <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '6px' }}>
            Invite Friends & Squad Mates
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: '1.5' }}>
            Bring your friends along to <strong>{event.title}</strong> before spots fill up!
          </p>
        </div>

        {/* Match Spots Info Pill */}
        <div style={{
          background: 'var(--bg-subtle)',
          border: '1px solid var(--border-glass)',
          borderRadius: '12px',
          padding: '12px 16px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            <Users size={16} style={{ color: 'var(--accent-gold)' }} />
            <span>Open Squad Spots:</span>
          </div>
          <span style={{
            fontWeight: 800,
            fontSize: '0.9rem',
            color: spotsLeft <= 3 ? 'var(--accent-gold)' : '#4ade80'
          }}>
            {spotsLeft} spots remaining
          </span>
        </div>

        {/* Sharing Action 1: WhatsApp */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
          <button
            onClick={handleWhatsAppShare}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px',
              padding: '14px 20px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '0.98rem',
              border: 'none',
              cursor: 'pointer',
              boxShadow: '0 6px 18px rgba(37, 211, 102, 0.35)',
              transition: 'all 0.2s ease'
            }}
          >
            <WhatsAppIcon size={22} color="#ffffff" />
            <span>Share on WhatsApp</span>
            <ExternalLink size={16} />
          </button>

          {/* Sharing Action 2: Web Share (if supported) */}
          {typeof navigator !== 'undefined' && navigator.share && (
            <button
              onClick={handleNativeShare}
              className="btn-secondary"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '12px 18px',
                borderRadius: '12px',
                fontSize: '0.9rem',
                fontWeight: 700
              }}
            >
              <Share2 size={16} />
              <span>More Share Options (Messages, Telegram, etc.)</span>
            </button>
          )}
        </div>

        {/* Copy Link Section */}
        <div style={{ marginBottom: '20px' }}>
          <label style={{
            fontSize: '0.78rem',
            color: 'var(--text-muted)',
            fontWeight: 600,
            display: 'block',
            marginBottom: '8px',
            textTransform: 'uppercase',
            letterSpacing: '0.04em'
          }}>
            Or Copy Your Personal Invite Link
          </label>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: 'rgba(0, 0, 0, 0.3)',
            border: '1px solid var(--border-glass)',
            borderRadius: '10px',
            padding: '8px 10px'
          }}>
            <span style={{
              flex: 1,
              fontFamily: 'monospace',
              fontSize: '0.78rem',
              color: 'var(--text-secondary)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}>
              {copyUrl}
            </span>
            <button
              onClick={handleCopy}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: copied ? 'rgba(37, 211, 102, 0.25)' : 'var(--accent-gold)',
                border: copied ? '1px solid rgba(37, 211, 102, 0.5)' : 'none',
                color: copied ? '#25D366' : '#0d2615',
                padding: '7px 14px',
                borderRadius: '8px',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.2s ease'
              }}
            >
              {copied ? (
                <>
                  <Check size={14} style={{ color: '#25D366' }} /> Copied!
                </>
              ) : (
                <>
                  <Copy size={14} /> Copy Link
                </>
              )}
            </button>
          </div>
        </div>

        {/* UTM Attribution Transparency Pill */}
        <div style={{
          background: 'rgba(236, 199, 46, 0.08)',
          border: '1px solid rgba(236, 199, 46, 0.2)',
          borderRadius: '10px',
          padding: '10px 14px',
          fontSize: '0.76rem',
          color: 'var(--text-muted)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '6px',
          marginBottom: '20px'
        }}>
          <div>
            Referral Tag: <strong style={{ color: 'var(--accent-gold)' }}>@{user?.username || 'player'}</strong>
          </div>
          <div style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: 'rgba(255,255,255,0.5)' }}>
            UTM: ref={user?.username || user?.id || 'player'}
          </div>
        </div>

        <button
          onClick={onClose}
          className="btn-secondary"
          style={{ width: '100%', padding: '12px', justifyContent: 'center' }}
        >
          Done
        </button>
      </div>
    </div>
  );
}
