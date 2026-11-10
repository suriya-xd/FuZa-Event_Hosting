import React from 'react';
import { X, ShieldCheck, FileText, RefreshCw, MessageCircle, ExternalLink, CheckCircle, Copy, Check, Zap, Users, Bell } from 'lucide-react';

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

export default function PolicyPages({ initialTab = 'terms', onClose }) {
  const [activeTab, setActiveTab] = React.useState(initialTab);
  const [copiedLink, setCopiedLink] = React.useState(false);

  const handleCopyLink = () => {
    navigator.clipboard.writeText('https://chat.whatsapp.com/ItflrvRuD37D2Gi5hj7mnd');
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  return (
    <div className="modal-overlay">
      <div 
        className="glass-panel modal-content-responsive"
        style={{
          width: '100%',
          maxWidth: '780px',
          maxHeight: '90vh',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-gold)',
          borderRadius: '24px',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          overflow: 'hidden',
          boxShadow: '0 20px 45px -10px rgba(0, 0, 0, 0.45)'
        }}
      >
        {/* Mobile Sheet Grab Handle */}
        <div className="sheet-grab-handle mobile-only" style={{ marginTop: '12px' }} />
        {/* Header */}
        <div style={{
          padding: '20px 24px',
          borderBottom: '1px solid var(--border-glass)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'var(--bg-card)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              background: 'rgba(236, 199, 46, 0.15)',
              color: 'var(--accent-gold)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <ShieldCheck size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                FuZa Football Legal & Policies
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.78rem', margin: 0 }}>
                Razorpay Merchant Compliance & Platform Guidelines
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              background: 'rgba(255, 255, 255, 0.1)',
              border: 'none',
              borderRadius: '50%',
              width: '34px',
              height: '34px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              cursor: 'pointer',
              transition: 'background 0.2s'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div style={{
          display: 'flex',
          borderBottom: '1px solid var(--border-glass)',
          background: 'var(--bg-subtle)',
          overflowX: 'auto'
        }}>
          <button
            onClick={() => setActiveTab('terms')}
            style={{
              flex: 1,
              padding: '12px 16px',
              background: activeTab === 'terms' ? 'var(--bg-card)' : 'transparent',
              border: 'none',
              borderBottom: activeTab === 'terms' ? '2px solid var(--accent-gold)' : '2px solid transparent',
              color: activeTab === 'terms' ? 'var(--accent-gold)' : 'var(--text-secondary)',
              fontWeight: activeTab === 'terms' ? 700 : 500,
              fontSize: '0.85rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              whiteSpace: 'nowrap'
            }}
          >
            <FileText size={16} /> Terms & Conditions
          </button>

          <button
            onClick={() => setActiveTab('privacy')}
            style={{
              flex: 1,
              padding: '12px 16px',
              background: activeTab === 'privacy' ? 'var(--bg-card)' : 'transparent',
              border: 'none',
              borderBottom: activeTab === 'privacy' ? '2px solid var(--accent-gold)' : '2px solid transparent',
              color: activeTab === 'privacy' ? 'var(--accent-gold)' : 'var(--text-secondary)',
              fontWeight: activeTab === 'privacy' ? 700 : 500,
              fontSize: '0.85rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              whiteSpace: 'nowrap'
            }}
          >
            <ShieldCheck size={16} /> Privacy Policy
          </button>

          <button
            onClick={() => setActiveTab('refund')}
            style={{
              flex: 1,
              padding: '12px 16px',
              background: activeTab === 'refund' ? 'var(--bg-card)' : 'transparent',
              border: 'none',
              borderBottom: activeTab === 'refund' ? '2px solid var(--accent-gold)' : '2px solid transparent',
              color: activeTab === 'refund' ? 'var(--accent-gold)' : 'var(--text-secondary)',
              fontWeight: activeTab === 'refund' ? 700 : 500,
              fontSize: '0.85rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              whiteSpace: 'nowrap'
            }}
          >
            <RefreshCw size={16} /> Refund & Cancellation
          </button>

          <button
            onClick={() => setActiveTab('contact')}
            style={{
              flex: 1,
              padding: '12px 16px',
              background: activeTab === 'contact' ? 'var(--bg-card)' : 'transparent',
              border: 'none',
              borderBottom: activeTab === 'contact' ? '2px solid var(--accent-gold)' : '2px solid transparent',
              color: activeTab === 'contact' ? 'var(--accent-gold)' : 'var(--text-secondary)',
              fontWeight: activeTab === 'contact' ? 700 : 500,
              fontSize: '0.85rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              whiteSpace: 'nowrap'
            }}
          >
            <MessageCircle size={16} /> Contact Us
          </button>
        </div>

        {/* Policy Content Scroll View */}
        <div style={{
          padding: '24px',
          overflowY: 'auto',
          flex: 1,
          color: 'var(--text-secondary)',
          lineHeight: '1.6',
          fontSize: '0.9rem'
        }}>

          {/* TAB 1: TERMS & CONDITIONS */}
          {activeTab === 'terms' && (
            <div>
              <h3 style={{ color: 'var(--text-primary)', fontSize: '1.2rem', marginBottom: '8px' }}>
                Terms & Conditions of Service
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
                Last updated: August 20, 2026 • Applies to all FuZa Community Event Bookings
              </p>

              <h4 style={{ color: 'var(--accent-gold)', marginTop: '16px', marginBottom: '6px' }}>1. Platform Overview</h4>
              <p>
                FuZa Football ("FuZa", "we", "us") provides a community sports event management platform enabling players to discover, register for, and participate in recreational football matches and tournaments. By registering or making a payment on this website, you agree to these Terms.
              </p>

              <h4 style={{ color: 'var(--accent-gold)', marginTop: '16px', marginBottom: '6px' }}>2. Player Eligibility & Code of Conduct</h4>
              <p>
                All participants must be at least 18 years of age or accompanied by a consenting parent/guardian. Players are expected to uphold fair play, respect match officials and opponents, and wear appropriate sports footwear (astroturf boots/moulded studs as required by the venue).
              </p>

              <h4 style={{ color: 'var(--accent-gold)', marginTop: '16px', marginBottom: '6px' }}>3. Booking & Payment Authorization</h4>
              <p>
                Match slots are allocated on a first-come, first-served basis upon full payment confirmation. All online payments are securely processed through Razorpay using UPI, Credit/Debit Cards, NetBanking, or Wallets.
              </p>

              <h4 style={{ color: 'var(--accent-gold)', marginTop: '16px', marginBottom: '6px' }}>4. Health & Safety Disclaimer</h4>
              <p>
                Football is a physical sport involving inherent risk of injury. Players participate at their own risk and are advised to hold suitable personal health insurance. FuZa and its venue partners are not liable for accidental injuries or personal property loss during events.
              </p>
            </div>
          )}

          {/* TAB 2: PRIVACY POLICY */}
          {activeTab === 'privacy' && (
            <div>
              <h3 style={{ color: 'var(--text-primary)', fontSize: '1.2rem', marginBottom: '8px' }}>
                Privacy & Personal Data Protection Policy
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
                Last updated: August 20, 2026 • Compliant with Indian IT Act & GDPR Principles
              </p>

              <h4 style={{ color: 'var(--accent-gold)', marginTop: '16px', marginBottom: '6px' }}>1. Information We Collect</h4>
              <p>
                To organize balanced fixtures and communicate match updates, we collect your name, email address, preferred football position, emergency contact details, and optional profile avatars.
              </p>

              <h4 style={{ color: 'var(--accent-gold)', marginTop: '16px', marginBottom: '6px' }}>2. Payment Data & Security</h4>
              <p>
                <strong>FuZa does NOT store or process your bank account details, UPI PIN, or credit card numbers.</strong> All payment data is encrypted and securely processed directly by Razorpay Payment Gateway under PCI-DSS Level 1 certification standards.
              </p>

              <h4 style={{ color: 'var(--accent-gold)', marginTop: '16px', marginBottom: '6px' }}>3. Use of Information</h4>
              <p>
                Your personal details are strictly used to:
              </p>
              <ul style={{ paddingLeft: '20px', margin: '8px 0' }}>
                <li>Confirm fixture bookings and issue match receipts.</li>
                <li>Display player squad rosters to co-participants.</li>
                <li>Send match updates or weather-related notifications.</li>
              </ul>

              <h4 style={{ color: 'var(--accent-gold)', marginTop: '16px', marginBottom: '6px' }}>4. Data Protection Rights</h4>
              <p>
                You may request access to, correction of, or deletion of your account data at any time by contacting our privacy team at <code>privacy@fuza.com</code>.
              </p>
            </div>
          )}

          {/* TAB 3: REFUND & CANCELLATION POLICY */}
          {activeTab === 'refund' && (
            <div>
              <h3 style={{ color: 'var(--text-primary)', fontSize: '1.2rem', marginBottom: '8px' }}>
                Refund & Cancellation Policy
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
                Transparent Rules for Weather, Pitch Closures, and Player Withdrawals
              </p>

              <div style={{
                background: 'rgba(236, 199, 46, 0.12)',
                border: '1px solid rgba(236, 199, 46, 0.3)',
                borderRadius: '10px',
                padding: '14px 16px',
                marginBottom: '16px'
              }}>
                <div style={{ color: 'var(--accent-gold)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                  <CheckCircle size={16} /> Automated Refund Guarantee via Razorpay
                </div>
                <span style={{ fontSize: '0.84rem', color: 'var(--text-primary)' }}>
                  All approved refunds are initiated automatically back to the original source payment method (UPI account / Card / Netbanking) via Razorpay within <strong>5 to 7 working days</strong>.
                </span>
              </div>

              <h4 style={{ color: 'var(--accent-gold)', marginTop: '16px', marginBottom: '6px' }}>1. Cancellation by Organizer / Venue</h4>
              <p>
                If a fixture is cancelled by FuZa or the venue operator due to extreme weather, pitch maintenance, or safety concerns, <strong>100% of your registration fee will be automatically refunded</strong>.
              </p>

              <h4 style={{ color: 'var(--accent-gold)', marginTop: '16px', marginBottom: '6px' }}>2. Cancellation by Player (Withdrawal)</h4>
              <ul style={{ paddingLeft: '20px', margin: '8px 0' }}>
                <li><strong>24+ Hours Before Kickoff:</strong> 100% full refund credited to original payment source.</li>
                <li><strong>Within 24 Hours of Kickoff:</strong> Non-refundable (unless a replacement player fills the slot).</li>
              </ul>

              <h4 style={{ color: 'var(--accent-gold)', marginTop: '16px', marginBottom: '6px' }}>3. How to Request a Refund</h4>
              <p>
                To request a refund, navigate to your <strong>My Squad / My Events</strong> tab in the app and click "Cancel Booking", or email <code>support@fuza.com</code> with your Transaction ID.
              </p>
            </div>
          )}

          {/* TAB 4: CONTACT US (WHATSAPP COMMUNITY) */}
          {activeTab === 'contact' && (
            <div>
              <div style={{ marginBottom: '22px' }}>
                <h3 style={{ color: 'var(--text-primary)', fontSize: '1.3rem', fontWeight: 800, marginBottom: '6px' }}>
                  Join the FuZa Football WhatsApp Community
                </h3>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
                  Need support, have questions about matches, or want to connect with players? Join our official WhatsApp group for instant organizer assistance and fixture coordination.
                </p>
              </div>

              {/* Main WhatsApp Card */}
              <div style={{
                background: 'linear-gradient(135deg, rgba(37, 211, 102, 0.15) 0%, rgba(20, 56, 30, 0.95) 100%)',
                border: '1px solid rgba(37, 211, 102, 0.4)',
                borderRadius: '16px',
                padding: '24px',
                marginBottom: '20px',
                boxShadow: '0 10px 30px -4px rgba(0, 0, 0, 0.45)',
                position: 'relative',
                overflow: 'hidden'
              }}>
                {/* Background ambient glow */}
                <div style={{
                  position: 'absolute',
                  top: '-40px',
                  right: '-40px',
                  width: '160px',
                  height: '160px',
                  borderRadius: '50%',
                  background: 'rgba(37, 211, 102, 0.2)',
                  filter: 'blur(45px)',
                  pointerEvents: 'none'
                }} />

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '12px',
                      background: 'rgba(37, 211, 102, 0.2)',
                      border: '1px solid rgba(37, 211, 102, 0.5)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 4px 14px rgba(37, 211, 102, 0.3)'
                    }}>
                      <WhatsAppIcon size={28} color="#25D366" />
                    </div>
                    <div>
                      <div style={{ color: '#ffffff', fontWeight: 800, fontSize: '1.08rem' }}>
                        FuZa Community & Support Group
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'rgba(255, 255, 255, 0.7)' }}>
                        Official WhatsApp Group • London Matches
                      </div>
                    </div>
                  </div>

                  <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 12px',
                    borderRadius: '20px',
                    background: 'rgba(37, 211, 102, 0.18)',
                    border: '1px solid rgba(37, 211, 102, 0.4)',
                    color: '#25D366',
                    fontSize: '0.75rem',
                    fontWeight: 700
                  }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#25D366', display: 'inline-block', boxShadow: '0 0 8px #25D366' }} />
                    Active Group
                  </div>
                </div>

                <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: '1.5', marginBottom: '20px' }}>
                  Tap below to join the group directly, ask questions to match admins, receive real-time fixture updates, or copy the invite link to share with teammates.
                </p>

                {/* Main CTA Link Button */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <a
                    href="https://chat.whatsapp.com/ItflrvRuD37D2Gi5hj7mnd"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '10px',
                      padding: '14px 22px',
                      borderRadius: '12px',
                      background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)',
                      color: '#ffffff',
                      fontWeight: 800,
                      fontSize: '0.98rem',
                      textDecoration: 'none',
                      boxShadow: '0 6px 20px rgba(37, 211, 102, 0.38)',
                      transition: 'all 0.2s ease',
                      cursor: 'pointer'
                    }}
                  >
                    <WhatsAppIcon size={22} color="#ffffff" />
                    <span>Join WhatsApp Group</span>
                    <ExternalLink size={16} />
                  </a>

                  {/* Copy Link Input Bar */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    background: 'rgba(0, 0, 0, 0.32)',
                    border: '1px solid var(--border-glass)',
                    borderRadius: '10px',
                    padding: '8px 12px'
                  }}>
                    <span style={{
                      color: 'var(--text-muted)',
                      fontSize: '0.78rem',
                      fontFamily: 'monospace',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}>
                      https://chat.whatsapp.com/ItflrvRuD37D2Gi5hj7mnd
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        background: copiedLink ? 'rgba(37, 211, 102, 0.25)' : 'rgba(255, 255, 255, 0.1)',
                        border: copiedLink ? '1px solid rgba(37, 211, 102, 0.5)' : '1px solid rgba(255, 255, 255, 0.15)',
                        color: copiedLink ? '#25D366' : 'var(--text-primary)',
                        padding: '6px 12px',
                        borderRadius: '8px',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      {copiedLink ? (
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
              </div>

              {/* Support & Community Benefits */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(200px, 100%), 1fr))', gap: '12px' }}>
                <div style={{
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border-glass)',
                  borderRadius: '12px',
                  padding: '16px'
                }}>
                  <div style={{ color: 'var(--accent-gold)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.85rem' }}>
                    <Zap size={16} /> Direct Support
                  </div>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: '1.4' }}>
                    Questions on booking confirmations, pitch locations, or cancellation refunds? Chat directly with organizers.
                  </p>
                </div>

                <div style={{
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border-glass)',
                  borderRadius: '12px',
                  padding: '16px'
                }}>
                  <div style={{ color: 'var(--accent-gold)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.85rem' }}>
                    <Bell size={16} /> Match Alerts & Spots
                  </div>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: '1.4' }}>
                    Get real-time notices when new fixtures are announced or when emergency backup spots open up.
                  </p>
                </div>

                <div style={{
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border-glass)',
                  borderRadius: '12px',
                  padding: '16px'
                }}>
                  <div style={{ color: 'var(--accent-gold)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.85rem' }}>
                    <Users size={16} /> Community & Lineups
                  </div>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: '1.4' }}>
                    Get team bib assignments, match photos, and connect with other passionate footballers across London.
                  </p>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Footer info bar */}
        <div style={{
          padding: '12px 24px',
          borderTop: '1px solid var(--border-glass)',
          background: 'var(--bg-subtle)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '0.78rem',
          color: 'var(--text-muted)'
        }}>
          <div>Verified Merchant • Razorpay Payment Infrastructure</div>
          <button
            onClick={onClose}
            className="btn-primary"
            style={{ padding: '6px 18px', fontSize: '0.82rem' }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
