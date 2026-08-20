import React from 'react';
import { X, ShieldCheck, FileText, RefreshCw, Mail, Phone, MapPin, ExternalLink, CheckCircle } from 'lucide-react';

export default function PolicyPages({ initialTab = 'terms', onClose }) {
  const [activeTab, setActiveTab] = React.useState(initialTab);

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: 100,
      background: 'rgba(0, 0, 0, 0.85)',
      backdropFilter: 'blur(10px)',
      WebkitBackdropFilter: 'blur(10px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px'
    }}>
      <div 
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: '780px',
          maxHeight: '85vh',
          background: '#0d131f',
          border: '1px solid rgba(16, 185, 129, 0.35)',
          borderRadius: '16px',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          overflow: 'hidden',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.8)'
        }}
      >
        {/* Header */}
        <div style={{
          padding: '20px 24px',
          borderBottom: '1px solid var(--border-glass)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'rgba(10, 14, 23, 0.95)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              background: 'rgba(16, 185, 129, 0.15)',
              color: 'var(--pitch-neon)',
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
              background: 'rgba(255, 255, 255, 0.06)',
              border: 'none',
              borderRadius: '50%',
              width: '34px',
              height: '34px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-secondary)',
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
          background: 'rgba(15, 23, 42, 0.6)',
          overflowX: 'auto'
        }}>
          <button
            onClick={() => setActiveTab('terms')}
            style={{
              flex: 1,
              padding: '12px 16px',
              background: activeTab === 'terms' ? 'rgba(16, 185, 129, 0.12)' : 'transparent',
              border: 'none',
              borderBottom: activeTab === 'terms' ? '2px solid var(--pitch-neon)' : '2px solid transparent',
              color: activeTab === 'terms' ? 'var(--pitch-neon)' : 'var(--text-secondary)',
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
              background: activeTab === 'privacy' ? 'rgba(16, 185, 129, 0.12)' : 'transparent',
              border: 'none',
              borderBottom: activeTab === 'privacy' ? '2px solid var(--pitch-neon)' : '2px solid transparent',
              color: activeTab === 'privacy' ? 'var(--pitch-neon)' : 'var(--text-secondary)',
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
              background: activeTab === 'refund' ? 'rgba(16, 185, 129, 0.12)' : 'transparent',
              border: 'none',
              borderBottom: activeTab === 'refund' ? '2px solid var(--pitch-neon)' : '2px solid transparent',
              color: activeTab === 'refund' ? 'var(--pitch-neon)' : 'var(--text-secondary)',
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
              background: activeTab === 'contact' ? 'rgba(16, 185, 129, 0.12)' : 'transparent',
              border: 'none',
              borderBottom: activeTab === 'contact' ? '2px solid var(--pitch-neon)' : '2px solid transparent',
              color: activeTab === 'contact' ? 'var(--pitch-neon)' : 'var(--text-secondary)',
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
            <Mail size={16} /> Contact Us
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

              <h4 style={{ color: 'var(--pitch-neon)', marginTop: '16px', marginBottom: '6px' }}>1. Platform Overview</h4>
              <p>
                FuZa Football ("FuZa", "we", "us") provides a community sports event management platform enabling players to discover, register for, and participate in recreational football matches and tournaments. By registering or making a payment on this website, you agree to these Terms.
              </p>

              <h4 style={{ color: 'var(--pitch-neon)', marginTop: '16px', marginBottom: '6px' }}>2. Player Eligibility & Code of Conduct</h4>
              <p>
                All participants must be at least 18 years of age or accompanied by a consenting parent/guardian. Players are expected to uphold fair play, respect match officials and opponents, and wear appropriate sports footwear (astroturf boots/moulded studs as required by the venue).
              </p>

              <h4 style={{ color: 'var(--pitch-neon)', marginTop: '16px', marginBottom: '6px' }}>3. Booking & Payment Authorization</h4>
              <p>
                Match slots are allocated on a first-come, first-served basis upon full payment confirmation. All online payments are securely processed through Razorpay using UPI, Credit/Debit Cards, NetBanking, or Wallets.
              </p>

              <h4 style={{ color: 'var(--pitch-neon)', marginTop: '16px', marginBottom: '6px' }}>4. Health & Safety Disclaimer</h4>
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

              <h4 style={{ color: 'var(--pitch-neon)', marginTop: '16px', marginBottom: '6px' }}>1. Information We Collect</h4>
              <p>
                To organize balanced fixtures and communicate match updates, we collect your name, email address, preferred football position, emergency contact details, and optional profile avatars.
              </p>

              <h4 style={{ color: 'var(--pitch-neon)', marginTop: '16px', marginBottom: '6px' }}>2. Payment Data & Security</h4>
              <p>
                <strong>FuZa does NOT store or process your bank account details, UPI PIN, or credit card numbers.</strong> All payment data is encrypted and securely processed directly by Razorpay Payment Gateway under PCI-DSS Level 1 certification standards.
              </p>

              <h4 style={{ color: 'var(--pitch-neon)', marginTop: '16px', marginBottom: '6px' }}>3. Use of Information</h4>
              <p>
                Your personal details are strictly used to:
              </p>
              <ul style={{ paddingLeft: '20px', margin: '8px 0' }}>
                <li>Confirm fixture bookings and issue match receipts.</li>
                <li>Display player squad rosters to co-participants.</li>
                <li>Send match updates or weather-related notifications.</li>
              </ul>

              <h4 style={{ color: 'var(--pitch-neon)', marginTop: '16px', marginBottom: '6px' }}>4. Data Protection Rights</h4>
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
                background: 'rgba(16, 185, 129, 0.08)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                borderRadius: '10px',
                padding: '14px 16px',
                marginBottom: '16px'
              }}>
                <div style={{ color: 'var(--pitch-neon)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                  <CheckCircle size={16} /> Automated Refund Guarantee via Razorpay
                </div>
                <span style={{ fontSize: '0.84rem' }}>
                  All approved refunds are initiated automatically back to the original source payment method (UPI account / Card / Netbanking) via Razorpay within <strong>5 to 7 working days</strong>.
                </span>
              </div>

              <h4 style={{ color: 'var(--pitch-neon)', marginTop: '16px', marginBottom: '6px' }}>1. Cancellation by Organizer / Venue</h4>
              <p>
                If a fixture is cancelled by FuZa or the venue operator due to extreme weather, pitch maintenance, or safety concerns, <strong>100% of your registration fee will be automatically refunded</strong>.
              </p>

              <h4 style={{ color: 'var(--pitch-neon)', marginTop: '16px', marginBottom: '6px' }}>2. Cancellation by Player (Withdrawal)</h4>
              <ul style={{ paddingLeft: '20px', margin: '8px 0' }}>
                <li><strong>24+ Hours Before Kickoff:</strong> 100% full refund credited to original payment source.</li>
                <li><strong>Within 24 Hours of Kickoff:</strong> Non-refundable (unless a replacement player fills the slot).</li>
              </ul>

              <h4 style={{ color: 'var(--pitch-neon)', marginTop: '16px', marginBottom: '6px' }}>3. How to Request a Refund</h4>
              <p>
                To request a refund, navigate to your <strong>My Squad / My Events</strong> tab in the app and click "Cancel Booking", or email <code>support@fuza.com</code> with your Transaction ID.
              </p>
            </div>
          )}

          {/* TAB 4: CONTACT US */}
          {activeTab === 'contact' && (
            <div>
              <h3 style={{ color: 'var(--text-primary)', fontSize: '1.2rem', marginBottom: '8px' }}>
                Customer Support & Contact Information
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '20px' }}>
                We're here to help with match bookings, pitch inquiries, and payment questions.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '24px' }}>
                <div style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid var(--border-glass)',
                  borderRadius: '12px',
                  padding: '16px'
                }}>
                  <div style={{ color: 'var(--pitch-neon)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}>
                    <Mail size={18} /> Support Email
                  </div>
                  <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>support@fuza.com</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>24/7 email support (Avg response &lt; 2 hrs)</div>
                </div>

                <div style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid var(--border-glass)',
                  borderRadius: '12px',
                  padding: '16px'
                }}>
                  <div style={{ color: 'var(--pitch-neon)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}>
                    <Phone size={18} /> Emergency Helpline
                  </div>
                  <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>+91 98765 43210</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>Available on Match Days (8 AM - 10 PM)</div>
                </div>
              </div>

              <div style={{
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid var(--border-glass)',
                borderRadius: '12px',
                padding: '16px'
              }}>
                <div style={{ color: 'var(--text-primary)', fontWeight: 700, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <MapPin size={18} style={{ color: 'var(--pitch-neon)' }} /> Registered Business Address
                </div>
                <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                  <strong>FuZa Football Event Hosting Services</strong><br />
                  100 Feet Road, Indiranagar<br />
                  Bengaluru, Karnataka 560038, India
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Footer info bar */}
        <div style={{
          padding: '12px 24px',
          borderTop: '1px solid var(--border-glass)',
          background: 'rgba(10, 14, 23, 0.95)',
          display: 'flex',
          justify: 'space-between',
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
