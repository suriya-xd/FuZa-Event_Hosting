import React, { useState, useEffect } from 'react';
import {
  X,
  UserPlus,
  Sparkles,
  Search,
  Check,
  Copy,
  Link,
  Phone,
  Mail,
  Shield,
  Calendar,
  MapPin,
  Trash2,
  Users,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Share2
} from 'lucide-react';
import { adminApi, USER_APP_URL } from '../lib/api';

import { formatDateTime } from '../lib/format';
const POSITIONS = [
  { value: 'Goalkeeper', label: 'GK', name: 'Goalkeeper', color: '#ECC72E', bg: 'rgba(236, 199, 46, 0.18)', border: 'rgba(236, 199, 46, 0.45)' },
  { value: 'Defender', label: 'DEF', name: 'Defender', color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.18)', border: 'rgba(56, 189, 248, 0.45)' },
  { value: 'Midfielder', label: 'MID', name: 'Midfielder', color: '#34d399', bg: 'rgba(52, 211, 153, 0.18)', border: 'rgba(52, 211, 153, 0.45)' },
  { value: 'Forward', label: 'FWD', name: 'Forward', color: '#f87171', bg: 'rgba(248, 113, 113, 0.18)', border: 'rgba(248, 113, 113, 0.45)' }
];

// `inline` renders the same tools as a section of the fixture page instead of a modal:
// no overlay or close button, and Cancel/Done reset the form rather than closing.
export default function InvitePlayerModal({
  event,
  onPlayerAdded,
  onClose,
  inline = false
}) {
  const [activeTab, setActiveTab] = useState('direct'); // 'direct' | 'pass'
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notice, setNotice] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);

  // Direct Entry Form State
  const [formData, setFormData] = useState({
    name: '',
    position: 'Midfielder',
    phone: '',
    email: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    user_id: null,
    notes: 'Personally invited by Admin'
  });

  // User Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  // Free Pass Link State
  const [passRecipient, setPassRecipient] = useState('');
  const [passNotes, setPassNotes] = useState('VIP Match Pass');
  const [passExpiryDays, setPassExpiryDays] = useState(7);
  const [createdPass, setCreatedPass] = useState(null);
  const [activePasses, setActivePasses] = useState([]);
  const [isLoadingPasses, setIsLoadingPasses] = useState(false);

  // Success summary after direct add
  const [addedPlayerResult, setAddedPlayerResult] = useState(null);

  // Search existing users
  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const users = await adminApi.searchUsers(searchQuery.trim());
        setSearchResults(Array.isArray(users) ? users : []);
      } catch (err) {
        console.warn('User search error:', err);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Load existing passes
  const loadPasses = async () => {
    if (!event?.id) return;
    setIsLoadingPasses(true);
    try {
      const passes = await adminApi.getEventPasses(event.id);
      setActivePasses(Array.isArray(passes) ? passes : []);
    } catch (err) {
      console.warn('Load passes error:', err);
    } finally {
      setIsLoadingPasses(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'pass') {
      loadPasses();
    }
  }, [activeTab, event?.id]);

  const showNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3000);
  };

  const handleCopy = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    showNotice('Copied to clipboard!');
    setTimeout(() => setCopiedKey(null), 2500);
  };

  // Select an existing registered platform user
  const handleSelectUser = (user) => {
    setSelectedUser(user);
    setFormData(prev => ({
      ...prev,
      name: user.name || user.username || '',
      position: user.position || 'Midfielder',
      phone: user.phone || '',
      user_id: user.id
    }));
    setSearchQuery('');
    setSearchResults([]);
  };

  const handleClearSelectedUser = () => {
    setSelectedUser(null);
    setFormData(prev => ({
      ...prev,
      name: '',
      user_id: null
    }));
  };

  // Submit Direct Entry
  const handleDirectSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      showNotice('Please enter the player name.');
      return;
    }

    setIsSubmitting(true);
    try {
      const newParticipant = await adminApi.invitePlayerToEvent(event.id, {
        name: formData.name.trim(),
        position: formData.position,
        phone: formData.phone.trim() || null,
        email: formData.email.trim() || null,
        emergency_contact_name: formData.emergency_contact_name.trim() || null,
        emergency_contact_phone: formData.emergency_contact_phone.trim() || null,
        user_id: formData.user_id,
        notes: formData.notes.trim() || 'Admin personal invite'
      });

      if (onPlayerAdded) {
        onPlayerAdded(newParticipant);
      }

      setAddedPlayerResult(newParticipant);
      showNotice(`${formData.name.trim()} added to the game!`);
    } catch (err) {
      console.error('Error inviting player:', err);
      showNotice(err.message || 'Failed to add player. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Generate Free Pass Link
  const handleCreatePass = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const pass = await adminApi.createEventPass(event.id, {
        recipient_name: passRecipient.trim() || 'VIP Guest',
        notes: passNotes.trim(),
        expiry_days: passExpiryDays,
        max_uses: 1
      });
      setCreatedPass(pass);
      setActivePasses(prev => [pass, ...prev]);
      showNotice('Personal Free VIP Pass generated!');
    } catch (err) {
      console.error('Error creating pass:', err);
      showNotice(err.message || 'Failed to create pass.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Revoke Pass
  const handleRevokePass = async (passId) => {
    try {
      await adminApi.revokeEventPass(event.id, passId);
      setActivePasses(prev => prev.filter(p => p.id !== passId && p.token !== passId));
      if (createdPass && (createdPass.id === passId || createdPass.token === passId)) {
        setCreatedPass(null);
      }
      showNotice('Pass revoked.');
    } catch (err) {
      console.warn('Revoke pass error:', err);
      showNotice(err.message || 'Failed to revoke pass.');
    }
  };

  const resetDirectForm = () => {
    setAddedPlayerResult(null);
    setSelectedUser(null);
    setFormData({
      name: '',
      position: 'Midfielder',
      phone: '',
      email: '',
      emergency_contact_name: '',
      emergency_contact_phone: '',
      user_id: null,
      notes: 'Personally invited by Admin'
    });
  };
  const handleClose = inline ? resetDirectForm : onClose;

  // Formatted date and venue
  const formattedDate = event?.event_date
    ? formatDateTime(event.event_date)
    : '';

  const matchUrl = `${USER_APP_URL}/event/${event?.share_slug || event?.id}`;

  const getWhatsAppDirectInviteText = (player) => {
    return `⚽ Hey ${player.name}!\n\nYou've been personally invited by the admin to play in *${event.title}* on *${formattedDate}* at *${event.venue_name || 'the venue'}*.\n\n✨ Your spot is 100% confirmed with waived entry (No payment needed)!\n\nView match lineup & details:\n${matchUrl}\n\nSee you on the pitch! 🏆`;
  };

  const getWhatsAppPassText = (pass) => {
    return `⚽ Hey ${pass.recipient_name || 'there'}!\n\nHere is your personal *VIP Complimentary Match Pass* for *${event.title}* on *${formattedDate}*.\n\n🎟️ Click to claim your free spot (No payment required):\n${pass.pass_url}\n\nSee you on the pitch! 🏆`;
  };

  const panelStyle = inline
    ? {
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--admin-card)',
        border: '1px solid var(--admin-card-border)',
        borderRadius: '14px',
        overflow: 'hidden'
      }
    : {
        width: '100%',
        maxWidth: '560px',
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        background: 'rgba(16, 40, 24, 0.98)',
        border: '1px solid rgba(236, 199, 46, 0.45)',
        borderRadius: '18px',
        overflow: 'hidden',
        boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65), 0 0 35px rgba(236, 199, 46, 0.15)',
        animation: 'modalSlideUp 0.22s cubic-bezier(0.16, 1, 0.3, 1)'
      };

  const panel = (
      <div
        className={inline ? undefined : 'glass-panel modal-content-responsive'}
        style={panelStyle}
      >
        {/* Header */}
        {!inline && (
        <div
          style={{
            padding: '20px 24px 16px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
            background: 'linear-gradient(180deg, rgba(236, 199, 46, 0.1) 0%, rgba(0, 0, 0, 0.2) 100%)',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '12px'
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <span
                style={{
                  background: 'rgba(236, 199, 46, 0.18)',
                  border: '1px solid rgba(236, 199, 46, 0.45)',
                  color: 'var(--accent-gold)',
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  padding: '3px 8px',
                  borderRadius: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  letterSpacing: '0.03em'
                }}
              >
                <Sparkles size={12} /> PERSONAL VIP INVITE • ₹0 WAIVED
              </span>
            </div>

            <h2
              style={{
                fontSize: '1.25rem',
                fontWeight: 800,
                color: 'var(--text-main)',
                margin: 0,
                letterSpacing: '-0.02em',
                lineHeight: 1.2
              }}
            >
              Invite Player to Game
            </h2>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                marginTop: '6px',
                fontSize: '0.78rem',
                color: 'var(--text-muted)'
              }}
            >
              <span>{event?.title}</span>
              {formattedDate && <span>• {formattedDate}</span>}
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              color: 'var(--text-dim)',
              borderRadius: '8px',
              width: '34px',
              height: '34px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0
            }}
          >
            <X size={18} />
          </button>
        </div>
        )}

        {/* Notice Toast */}
        {notice && (
          <div
            style={{
              background: 'rgba(236, 199, 46, 0.18)',
              borderBottom: '1px solid rgba(236, 199, 46, 0.4)',
              color: 'var(--accent-gold)',
              padding: '8px 24px',
              fontSize: '0.82rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              animation: 'fadeIn 0.15s ease'
            }}
          >
            <Check size={14} />
            <span>{notice}</span>
          </div>
        )}

        {/* Tab Navigation Switcher */}
        <div
          className="admin-scroll-tabs"
          style={{
            display: 'flex',
            padding: inline ? '10px clamp(12px, 4vw, 22px) 0' : '12px 24px 0',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            background: 'rgba(0, 0, 0, 0.2)',
            gap: '8px'
          }}
        >
          <button
            type="button"
            onClick={() => {
              setActiveTab('direct');
              setAddedPlayerResult(null);
            }}
            style={{
              padding: '8px 16px',
              fontSize: '0.82rem',
              fontWeight: 800,
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === 'direct' ? '2.5px solid var(--accent-gold)' : '2.5px solid transparent',
              color: activeTab === 'direct' ? 'var(--accent-gold)' : 'var(--text-muted)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.15s ease'
            }}
          >
            <UserPlus size={15} /> Direct Add to Roster
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('pass');
              setAddedPlayerResult(null);
            }}
            style={{
              padding: '8px 16px',
              fontSize: '0.82rem',
              fontWeight: 800,
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === 'pass' ? '2.5px solid var(--accent-gold)' : '2.5px solid transparent',
              color: activeTab === 'pass' ? 'var(--accent-gold)' : 'var(--text-muted)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.15s ease'
            }}
          >
            <Link size={15} /> Shareable Free VIP Link
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div style={{ padding: inline ? 'clamp(14px, 4vw, 22px)' : '20px 24px', overflowY: inline ? 'visible' : 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* TAB 1: DIRECT ADD */}
          {activeTab === 'direct' && !addedPlayerResult && (
            <form onSubmit={handleDirectSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Informational Callout */}
              <div
                style={{
                  background: 'rgba(236, 199, 46, 0.08)',
                  border: '1px solid rgba(236, 199, 46, 0.22)',
                  borderRadius: '10px',
                  padding: '12px 14px',
                  fontSize: '0.8rem',
                  color: 'var(--text-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px'
                }}
              >
                <Sparkles size={18} style={{ color: 'var(--accent-gold)', flexShrink: 0 }} />
                <span>
                  Adding a player here immediately secures their spot on the match roster with <strong>waived entry fee</strong>. You can later choose to remove them from the squad anytime.
                </span>
              </div>

              {/* Quick Search Existing Platform Users */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Quick Find Registered User (Optional)
                </label>
                <div
                  style={{
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    background: 'rgba(0, 0, 0, 0.25)',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    borderRadius: '8px',
                    padding: '8px 12px',
                    gap: '8px'
                  }}
                >
                  <Search size={15} style={{ color: 'var(--text-dim)', flexShrink: 0 }} />
                  <input
                    type="text"
                    placeholder="Search by name, @username, or phone..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      outline: 'none',
                      color: 'var(--text-main)',
                      fontSize: '0.84rem',
                      width: '100%'
                    }}
                  />
                  {isSearching && <span style={{ fontSize: '0.75rem', color: 'var(--accent-gold)' }}>Searching...</span>}
                </div>

                {/* Search Results Dropdown */}
                {searchResults.length > 0 && (
                  <div
                    style={{
                      background: 'rgba(14, 34, 20, 0.98)',
                      border: '1px solid rgba(236, 199, 46, 0.35)',
                      borderRadius: '8px',
                      overflow: 'hidden',
                      marginTop: '4px',
                      boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)'
                    }}
                  >
                    {searchResults.map((u) => (
                      <div
                        key={u.id}
                        onClick={() => handleSelectUser(u)}
                        style={{
                          padding: '10px 14px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
                          cursor: 'pointer',
                          transition: 'background 0.15s ease'
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(236, 199, 46, 0.12)')}
                        onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div
                            style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '8px',
                              background: 'rgba(236, 199, 46, 0.15)',
                              color: 'var(--accent-gold)',
                              fontWeight: 800,
                              fontSize: '0.85rem',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                          >
                            {u.name ? u.name.charAt(0).toUpperCase() : 'U'}
                          </div>
                          <div>
                            <div style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--text-main)' }}>{u.name}</div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                              {u.username ? `@${u.username}` : ''} {u.phone ? `• ${u.phone}` : ''}
                            </div>
                          </div>
                        </div>
                        <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--accent-gold)' }}>Select</span>
                      </div>
                    ))}
                  </div>
                )}

                {selectedUser && (
                  <div
                    style={{
                      background: 'rgba(52, 211, 153, 0.12)',
                      border: '1px solid rgba(52, 211, 153, 0.35)',
                      borderRadius: '8px',
                      padding: '8px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginTop: '4px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#34d399' }}>
                      <CheckCircle2 size={15} />
                      <span>Linked account: <strong>{selectedUser.name}</strong> ({selectedUser.username ? `@${selectedUser.username}` : 'User'})</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleClearSelectedUser}
                      style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', padding: 0 }}
                      title="Clear link"
                    >
                      <X size={14} />
                    </button>
                  </div>
                )}
              </div>

              {/* Full Name Input */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Player Full Name <span style={{ color: '#f87171' }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Marcus Rashford or Alex"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  className="admin-input"
                  style={{
                    background: 'rgba(0, 0, 0, 0.25)',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    padding: '9px 12px',
                    fontSize: '0.86rem'
                  }}
                />
              </div>

              {/* Tactical Position Selection */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Playing Position
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                  {POSITIONS.map((pos) => {
                    const isSelected = formData.position === pos.value;
                    return (
                      <button
                        key={pos.value}
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, position: pos.value }))}
                        style={{
                          padding: '8px 6px',
                          borderRadius: '8px',
                          border: isSelected ? `2px solid ${pos.color}` : '1px solid rgba(255, 255, 255, 0.1)',
                          background: isSelected ? pos.bg : 'rgba(0, 0, 0, 0.25)',
                          color: isSelected ? pos.color : 'var(--text-muted)',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '2px',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <span style={{ fontSize: '0.88rem' }}>{pos.label}</span>
                        <span style={{ fontSize: '0.68rem', fontWeight: 600, opacity: 0.85 }}>{pos.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Contact Details (Phone & Email) */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))', gap: '12px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Phone Number (WhatsApp)
                  </label>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      background: 'rgba(0, 0, 0, 0.25)',
                      border: '1px solid rgba(255, 255, 255, 0.15)',
                      borderRadius: '8px',
                      padding: '8px 12px',
                      gap: '8px'
                    }}
                  >
                    <Phone size={14} style={{ color: 'var(--accent-gold)' }} />
                    <input
                      type="tel"
                      placeholder="+91 98765 43210"
                      value={formData.phone}
                      onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        outline: 'none',
                        color: 'var(--text-main)',
                        fontSize: '0.84rem',
                        width: '100%'
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Email Address (Optional)
                  </label>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      background: 'rgba(0, 0, 0, 0.25)',
                      border: '1px solid rgba(255, 255, 255, 0.15)',
                      borderRadius: '8px',
                      padding: '8px 12px',
                      gap: '8px'
                    }}
                  >
                    <Mail size={14} style={{ color: 'var(--accent-gold)' }} />
                    <input
                      type="email"
                      placeholder="player@example.com"
                      value={formData.email}
                      onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        outline: 'none',
                        color: 'var(--text-main)',
                        fontSize: '0.84rem',
                        width: '100%'
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Personal Invite Note */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Personal Note / Reason for Free Entry
                </label>
                <input
                  type="text"
                  placeholder="e.g. Coach guest, VIP community member, or Tournament prize"
                  value={formData.notes}
                  onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                  className="admin-input"
                  style={{
                    background: 'rgba(0, 0, 0, 0.25)',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    padding: '8px 12px',
                    fontSize: '0.84rem'
                  }}
                />
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={isSubmitting}
                  className="admin-btn-secondary"
                  style={{ padding: '9px 16px', fontSize: '0.84rem' }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting || !formData.name.trim()}
                  className="admin-btn-primary"
                  style={{
                    padding: '9px 20px',
                    fontSize: '0.84rem',
                    fontWeight: 800,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    opacity: isSubmitting || !formData.name.trim() ? 0.6 : 1
                  }}
                >
                  <UserPlus size={15} />
                  <span>{isSubmitting ? 'Adding...' : 'Add Player to Game (Free)'}</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 1: SUCCESS CONFIRMATION AFTER DIRECT ADD */}
          {activeTab === 'direct' && addedPlayerResult && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', animation: 'fadeIn 0.2s ease' }}>
              <div
                style={{
                  background: 'rgba(52, 211, 153, 0.12)',
                  border: '1px solid rgba(52, 211, 153, 0.35)',
                  borderRadius: '12px',
                  padding: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px'
                }}
              >
                <div
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '12px',
                    background: '#34d399',
                    color: '#062914',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  <CheckCircle2 size={24} />
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#34d399' }}>
                    {addedPlayerResult.name} Added Successfully!
                  </h4>
                  <p style={{ margin: '3px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Confirmed as {addedPlayerResult.position} • 100% Free Entry • Spot confirmed
                  </p>
                </div>
              </div>

              {/* Pre-written WhatsApp Share Card */}
              <div
                style={{
                  background: 'rgba(0, 0, 0, 0.3)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  borderRadius: '12px',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent-gold)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Share Match Confirmation with Player
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(getWhatsAppDirectInviteText(addedPlayerResult), 'direct-whatsapp')}
                    style={{
                      background: copiedKey === 'direct-whatsapp' ? 'rgba(52, 211, 153, 0.2)' : 'rgba(255, 255, 255, 0.08)',
                      border: '1px solid rgba(255, 255, 255, 0.15)',
                      color: copiedKey === 'direct-whatsapp' ? '#34d399' : 'var(--text-main)',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      cursor: 'pointer'
                    }}
                  >
                    {copiedKey === 'direct-whatsapp' ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copiedKey === 'direct-whatsapp' ? 'Copied!' : 'Copy WhatsApp Message'}</span>
                  </button>
                </div>

                <div
                  style={{
                    background: 'rgba(0, 0, 0, 0.4)',
                    borderRadius: '8px',
                    padding: '12px',
                    fontSize: '0.8rem',
                    color: 'var(--text-main)',
                    fontFamily: 'monospace',
                    whiteSpace: 'pre-wrap',
                    lineHeight: 1.45,
                    border: '1px solid rgba(255, 255, 255, 0.06)'
                  }}
                >
                  {getWhatsAppDirectInviteText(addedPlayerResult)}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setAddedPlayerResult(null);
                    setFormData({
                      name: '',
                      position: 'Midfielder',
                      phone: '',
                      email: '',
                      emergency_contact_name: '',
                      emergency_contact_phone: '',
                      user_id: null,
                      notes: 'Personally invited by Admin'
                    });
                    setSelectedUser(null);
                  }}
                  className="admin-btn-secondary"
                  style={{ padding: '9px 16px', fontSize: '0.84rem' }}
                >
                  + Invite Another Player
                </button>

                <button
                  type="button"
                  onClick={handleClose}
                  className="admin-btn-primary"
                  style={{ padding: '9px 20px', fontSize: '0.84rem', fontWeight: 800 }}
                >
                  Done
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: PERSONAL FREE PASS LINK */}
          {activeTab === 'pass' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <form onSubmit={handleCreatePass} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div
                  style={{
                    background: 'rgba(236, 199, 46, 0.08)',
                    border: '1px solid rgba(236, 199, 46, 0.22)',
                    borderRadius: '10px',
                    padding: '12px 14px',
                    fontSize: '0.8rem',
                    color: 'var(--text-muted)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px'
                  }}
                >
                  <Link size={18} style={{ color: 'var(--accent-gold)', flexShrink: 0 }} />
                  <span>
                    Generate a personalized Free VIP Pass link. When the recipient opens the link, the registration fee is 100% waived automatically!
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))', gap: '12px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Recipient Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Alex or VIP Guest"
                      value={passRecipient}
                      onChange={(e) => setPassRecipient(e.target.value)}
                      className="admin-input"
                      style={{
                        background: 'rgba(0, 0, 0, 0.25)',
                        border: '1px solid rgba(255, 255, 255, 0.15)',
                        padding: '8px 12px',
                        fontSize: '0.84rem'
                      }}
                    />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Pass Expiry
                    </label>
                    <select
                      value={passExpiryDays}
                      onChange={(e) => setPassExpiryDays(parseInt(e.target.value, 10))}
                      className="admin-input"
                      style={{
                        background: 'rgba(0, 0, 0, 0.25)',
                        border: '1px solid rgba(255, 255, 255, 0.15)',
                        padding: '8px 12px',
                        fontSize: '0.84rem',
                        color: 'var(--text-main)'
                      }}
                    >
                      <option value={1}>1 Day</option>
                      <option value={3}>3 Days</option>
                      <option value={7}>7 Days (Standard)</option>
                      <option value={14}>14 Days</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '10px' }}>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="admin-btn-primary"
                    style={{
                      padding: '8px 18px',
                      fontSize: '0.84rem',
                      fontWeight: 800,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <Sparkles size={14} />
                    <span>Generate Free Pass Link</span>
                  </button>
                </div>
              </form>

              {/* Newly Created Pass Preview */}
              {createdPass && (
                <div
                  style={{
                    background: 'rgba(236, 199, 46, 0.12)',
                    border: '1.5px solid rgba(236, 199, 46, 0.45)',
                    borderRadius: '12px',
                    padding: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    animation: 'fadeIn 0.2s ease'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--accent-gold)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Check size={14} /> Free Pass Ready for {createdPass.recipient_name || 'Guest'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(getWhatsAppPassText(createdPass), 'pass-whatsapp')}
                      style={{
                        background: 'rgba(236, 199, 46, 0.2)',
                        border: '1px solid rgba(236, 199, 46, 0.4)',
                        color: 'var(--accent-gold)',
                        padding: '4px 10px',
                        borderRadius: '6px',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      {copiedKey === 'pass-whatsapp' ? <Check size={12} /> : <Copy size={12} />}
                      <span>{copiedKey === 'pass-whatsapp' ? 'Copied WhatsApp!' : 'Copy WhatsApp Message'}</span>
                    </button>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      background: 'rgba(0, 0, 0, 0.4)',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid rgba(255, 255, 255, 0.08)'
                    }}
                  >
                    <input
                      type="text"
                      readOnly
                      value={createdPass.pass_url}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--text-main)',
                        fontSize: '0.78rem',
                        width: '100%',
                        outline: 'none'
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => handleCopy(createdPass.pass_url, 'pass-url')}
                      className="admin-btn-secondary"
                      style={{ padding: '4px 10px', fontSize: '0.75rem', flexShrink: 0 }}
                    >
                      {copiedKey === 'pass-url' ? <Check size={12} /> : <Copy size={12} />}
                      <span>{copiedKey === 'pass-url' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Active Passes List */}
              <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Active Free Passes for this Match ({activePasses.length})
                </span>

                {activePasses.length === 0 ? (
                  <div
                    style={{
                      textAlign: 'center',
                      padding: '24px 16px',
                      background: 'rgba(0, 0, 0, 0.2)',
                      borderRadius: '10px',
                      color: 'var(--text-dim)',
                      fontSize: '0.82rem'
                    }}
                  >
                    No free passes generated yet for this fixture.
                  </div>
                ) : (
                  activePasses.map((pass) => (
                    <div
                      key={pass.id || pass.token}
                      style={{
                        background: 'rgba(0, 0, 0, 0.3)',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                        borderRadius: '10px',
                        padding: '10px 14px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px'
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span>{pass.recipient_name || 'Guest Pass'}</span>
                          <span
                            style={{
                              fontSize: '0.68rem',
                              fontWeight: 800,
                              padding: '2px 6px',
                              borderRadius: '4px',
                              background: pass.status === 'claimed' ? 'rgba(52, 211, 153, 0.15)' : 'rgba(236, 199, 46, 0.15)',
                              color: pass.status === 'claimed' ? '#34d399' : 'var(--accent-gold)'
                            }}
                          >
                            {pass.status === 'claimed' ? 'CLAIMED' : 'ACTIVE'}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                          Token: {pass.token}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <button
                          type="button"
                          onClick={() => handleCopy(pass.pass_url, `list-${pass.token}`)}
                          className="admin-btn-secondary"
                          style={{ padding: '5px 8px', fontSize: '0.74rem' }}
                          title="Copy Link"
                        >
                          {copiedKey === `list-${pass.token}` ? <Check size={12} /> : <Copy size={12} />}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRevokePass(pass.id || pass.token)}
                          style={{
                            background: 'rgba(239, 68, 68, 0.15)',
                            border: '1px solid rgba(239, 68, 68, 0.3)',
                            color: '#f87171',
                            padding: '5px 8px',
                            borderRadius: '6px',
                            fontSize: '0.74rem',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                          title="Revoke pass"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
  );

  return inline ? panel : (
    <div className="modal-overlay" style={{ zIndex: 1100 }}>
      {panel}
    </div>
  );
}
