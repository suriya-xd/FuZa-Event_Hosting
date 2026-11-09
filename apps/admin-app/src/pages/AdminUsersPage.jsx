import React, { useState } from 'react';
import {
  Users,
  UserPlus,
  Shield,
  ShieldCheck,
  Mail,
  Clock,
  Copy,
  Check,
  Trash2,
  Edit2,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Search,
  KeyRound,
  X,
  Sparkles,
  Info
} from 'lucide-react';

const ROLE_DEFINITIONS = {
  super_admin: {
    label: 'Super Admin',
    badgeClass: 'role-badge-super',
    bg: 'linear-gradient(135deg, rgba(236, 199, 46, 0.25) 0%, rgba(216, 178, 36, 0.15) 100%)',
    border: '1px solid rgba(236, 199, 46, 0.45)',
    color: '#ECC72E',
    description: 'Full platform authority — fixture management, financial records, media publishing, and admin team provisioning.'
  },
  organizer: {
    label: 'Match Organizer',
    badgeClass: 'role-badge-organizer',
    bg: 'linear-gradient(135deg, rgba(47, 120, 66, 0.35) 0%, rgba(30, 77, 41, 0.2) 100%)',
    border: '1px solid rgba(74, 222, 128, 0.4)',
    color: '#4ade80',
    description: 'Create and edit fixtures, manage player rosters, verify on-pitch turnout, and communicate with participants.'
  },
  media_manager: {
    label: 'Media Manager',
    badgeClass: 'role-badge-media',
    bg: 'linear-gradient(135deg, rgba(56, 189, 248, 0.25) 0%, rgba(14, 116, 144, 0.15) 100%)',
    border: '1px solid rgba(56, 189, 248, 0.4)',
    color: '#38bdf8',
    description: 'Upload high-resolution match photography, manage video highlights, and curate the public community gallery.'
  }
};

export default function AdminUsersPage({
  admins = [],
  invitations = [],
  currentAdminUser,
  onInviteAdmin,
  onResendInvite,
  onRevokeInvite,
  onUpdateRole,
  onRemoveAdmin
}) {
  const [activeTab, setActiveTab] = useState('active'); // 'active' | 'pending' | 'roles'
  const [searchQuery, setSearchQuery] = useState('');
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [copiedTokenId, setCopiedTokenId] = useState(null);
  const [actionSuccessMsg, setActionSuccessMsg] = useState('');

  // Form State for New Invite
  const [inviteForm, setInviteForm] = useState({
    name: '',
    email: '',
    role: 'organizer',
    custom_message: '',
    expiry_days: 7
  });
  const [isSubmittingInvite, setIsSubmittingInvite] = useState(false);
  const [generatedInvite, setGeneratedInvite] = useState(null);

  // Edit Role State
  const [selectedRoleForEdit, setSelectedRoleForEdit] = useState('organizer');

  // Copy helper
  const handleCopy = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedTokenId(id);
    setTimeout(() => setCopiedTokenId(null), 2200);
  };

  const showToast = (msg) => {
    setActionSuccessMsg(msg);
    setTimeout(() => setActionSuccessMsg(''), 3000);
  };

  // Submit Invite Form
  const handleInviteSubmit = async (e) => {
    e.preventDefault();
    if (!inviteForm.email || !inviteForm.name) return;

    setIsSubmittingInvite(true);
    try {
      const result = await onInviteAdmin({
        ...inviteForm,
        expiry_days: Number(inviteForm.expiry_days)
      });
      if (result) {
        setGeneratedInvite(result);
        showToast(`Invitation created for ${inviteForm.email}!`);
      }
    } catch (err) {
      console.error(err);
      showToast(err.message || 'Could not create the invitation');
    } finally {
      setIsSubmittingInvite(false);
    }
  };

  const handleResetInviteModal = () => {
    setIsInviteModalOpen(false);
    setGeneratedInvite(null);
    setInviteForm({
      name: '',
      email: '',
      role: 'organizer',
      custom_message: '',
      expiry_days: 7
    });
  };

  const handleEditRoleSubmit = async (e) => {
    e.preventDefault();
    if (!editingAdmin) return;
    await onUpdateRole(editingAdmin.id, selectedRoleForEdit);
    showToast(`Updated role for ${editingAdmin.name}`);
    setEditingAdmin(null);
  };

  // Filtered Admins & Invites
  const filteredAdmins = admins.filter(admin => {
    const q = searchQuery.toLowerCase();
    return (
      admin.name?.toLowerCase().includes(q) ||
      admin.email?.toLowerCase().includes(q) ||
      admin.username?.toLowerCase().includes(q) ||
      admin.role?.toLowerCase().includes(q)
    );
  });

  const filteredInvites = invitations.filter(inv => {
    const q = searchQuery.toLowerCase();
    return (
      inv.name?.toLowerCase().includes(q) ||
      inv.email?.toLowerCase().includes(q) ||
      inv.role?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="admin-page-container">
      {/* Toast Notification */}
      {actionSuccessMsg && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '16px',
          left: '16px',
          maxWidth: '400px',
          margin: '0 auto',
          zIndex: 1000,
          background: 'linear-gradient(135deg, #174522 0%, #0e2b15 100%)',
          border: '1px solid var(--accent-gold)',
          color: '#ffffff',
          padding: '12px 16px',
          borderRadius: '10px',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45)',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          fontSize: '0.88rem',
          animation: 'fadeIn 0.2s ease-out'
        }}>
          <CheckCircle2 size={18} color="var(--accent-gold)" style={{ flexShrink: 0 }} />
          <span>{actionSuccessMsg}</span>
        </div>
      )}

      {/* Header Bar */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '14px',
        marginBottom: '22px'
      }}>
        <div style={{ flex: '1', minWidth: '240px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
            <h1 style={{ fontSize: 'clamp(1.35rem, 5vw, 1.85rem)', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
              Team & Admins
            </h1>
            <span style={{
              background: 'rgba(236, 199, 46, 0.15)',
              border: '1px solid rgba(236, 199, 46, 0.3)',
              color: 'var(--accent-gold)',
              padding: '2px 8px',
              borderRadius: '6px',
              fontSize: '0.68rem',
              fontWeight: 700,
              textTransform: 'uppercase'
            }}>
              Role-Based Access
            </span>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem', lineHeight: 1.4 }}>
            Manage staff accounts, assign administrative roles, and issue invites.
          </p>
        </div>

        <button
          onClick={() => {
            setGeneratedInvite(null);
            setIsInviteModalOpen(true);
          }}
          className="admin-btn-primary"
          style={{ padding: '11px 18px', width: '100%', maxWidth: '200px', fontSize: '0.9rem' }}
        >
          <UserPlus size={16} />
          Invite New Admin
        </button>
      </div>

      {/* KPI Stats Grid (2x2 on Mobile) */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))',
        gap: '12px',
        marginBottom: '22px'
      }}>
        <div className="admin-card" style={{ padding: '14px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--accent-gold)', marginBottom: '4px' }}>
            <Users size={15} />
            <span style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase' }}>Active</span>
          </div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.15 }}>{admins.length}</div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', marginTop: '2px' }}>Authorized staff</div>
        </div>

        <div className="admin-card" style={{ padding: '14px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#4ade80', marginBottom: '4px' }}>
            <ShieldCheck size={15} />
            <span style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase' }}>Super</span>
          </div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.15 }}>
            {admins.filter(a => a.role === 'super_admin').length}
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', marginTop: '2px' }}>Full root access</div>
        </div>

        <div className="admin-card" style={{ padding: '14px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#38bdf8', marginBottom: '4px' }}>
            <Mail size={15} />
            <span style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase' }}>Invited</span>
          </div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.15 }}>{invitations.length}</div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', marginTop: '2px' }}>Pending link setup</div>
        </div>

        <div className="admin-card" style={{ padding: '14px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--accent-gold)', marginBottom: '4px' }}>
            <KeyRound size={15} />
            <span style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase' }}>Security</span>
          </div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#4ade80', lineHeight: 1.15 }}>100%</div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', marginTop: '2px' }}>2FA enforced</div>
        </div>
      </div>

      {/* Tabs & Search Controls */}
      <div className="admin-card" style={{ padding: '12px 14px', marginBottom: '20px' }}>
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}>
          {/* Sub Navigation Tabs (Scrollable on small screens) */}
          <div className="admin-scroll-tabs">
            <button
              onClick={() => setActiveTab('active')}
              style={{
                padding: '8px 14px',
                borderRadius: '8px',
                background: activeTab === 'active' ? 'rgba(236, 199, 46, 0.18)' : 'transparent',
                color: activeTab === 'active' ? 'var(--accent-gold)' : 'var(--text-muted)',
                border: activeTab === 'active' ? '1px solid rgba(236, 199, 46, 0.4)' : '1px solid transparent',
                fontWeight: 700,
                fontSize: '0.84rem',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                whiteSpace: 'nowrap'
              }}
            >
              <Users size={14} />
              Active Admins ({admins.length})
            </button>

            <button
              onClick={() => setActiveTab('pending')}
              style={{
                padding: '8px 14px',
                borderRadius: '8px',
                background: activeTab === 'pending' ? 'rgba(236, 199, 46, 0.18)' : 'transparent',
                color: activeTab === 'pending' ? 'var(--accent-gold)' : 'var(--text-muted)',
                border: activeTab === 'pending' ? '1px solid rgba(236, 199, 46, 0.4)' : '1px solid transparent',
                fontWeight: 700,
                fontSize: '0.84rem',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                whiteSpace: 'nowrap'
              }}
            >
              <Mail size={14} />
              Pending ({invitations.length})
            </button>

            <button
              onClick={() => setActiveTab('roles')}
              style={{
                padding: '8px 14px',
                borderRadius: '8px',
                background: activeTab === 'roles' ? 'rgba(236, 199, 46, 0.18)' : 'transparent',
                color: activeTab === 'roles' ? 'var(--accent-gold)' : 'var(--text-muted)',
                border: activeTab === 'roles' ? '1px solid rgba(236, 199, 46, 0.4)' : '1px solid transparent',
                fontWeight: 700,
                fontSize: '0.84rem',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                whiteSpace: 'nowrap'
              }}
            >
              <Shield size={14} />
              Permissions
            </button>
          </div>

          {/* Live Search Input */}
          {activeTab !== 'roles' && (
            <div style={{ position: 'relative', width: '100%' }}>
              <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
              <input
                type="text"
                placeholder={activeTab === 'active' ? "Search admin name, email..." : "Search pending invites..."}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="admin-input"
                style={{ paddingLeft: '36px', height: '38px', fontSize: '0.85rem' }}
              />
            </div>
          )}
        </div>
      </div>

      {/* ==================================================== */}
      {/* TAB 1: ACTIVE ADMINS DIRECTORY */}
      {/* ==================================================== */}
      {activeTab === 'active' && (
        <div className="admin-card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#ffffff' }}>
              Authorized Admin Accounts
            </h2>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              {filteredAdmins.length} admins
            </span>
          </div>

          {/* Desktop View: Table */}
          <div className="desktop-only-block admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Admin Member</th>
                  <th>Role & Privileges</th>
                  <th>2FA Status</th>
                  <th>Last Active</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredAdmins.map((admin) => {
                  const roleInfo = ROLE_DEFINITIONS[admin.role] || ROLE_DEFINITIONS.organizer;
                  const isCurrent = currentAdminUser?.email === admin.email || currentAdminUser?.id === admin.id;

                  return (
                    <tr key={admin.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <img
                            src={admin.display_picture_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'}
                            alt={admin.name}
                            style={{ width: '38px', height: '38px', borderRadius: '50%', objectFit: 'cover', border: '2px solid rgba(236, 199, 46, 0.4)' }}
                          />
                          <div>
                            <div style={{ fontWeight: 700, color: '#ffffff', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                              {admin.name}
                              {isCurrent && (
                                <span style={{ fontSize: '0.65rem', background: 'rgba(236, 199, 46, 0.2)', color: 'var(--accent-gold)', padding: '1px 5px', borderRadius: '4px', fontWeight: 700 }}>
                                  YOU
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{admin.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 8px', borderRadius: '6px', background: roleInfo.bg, border: roleInfo.border, color: roleInfo.color, fontWeight: 700, fontSize: '0.78rem' }}>
                          <Shield size={12} /> {roleInfo.label}
                        </span>
                      </td>
                      <td>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#4ade80', fontSize: '0.8rem', fontWeight: 600 }}>
                          <KeyRound size={12} /> Active
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{admin.last_active_at || 'Just now'}</td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <button
                            onClick={() => {
                              setSelectedRoleForEdit(admin.role);
                              setEditingAdmin(admin);
                            }}
                            className="admin-btn-secondary"
                            style={{ padding: '6px 10px', fontSize: '0.78rem' }}
                          >
                            <Edit2 size={12} /> Role
                          </button>
                          {!isCurrent && (
                            <button
                              onClick={() => {
                                if (window.confirm(`Revoke admin access for ${admin.name}?`)) {
                                  onRemoveAdmin(admin.id);
                                  showToast(`Revoked admin access for ${admin.name}`);
                                }
                              }}
                              className="admin-btn-secondary"
                              style={{ padding: '6px 10px', fontSize: '0.78rem', color: '#f87171' }}
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile View: Cards */}
          <div className="mobile-only-block" style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {filteredAdmins.map((admin) => {
              const roleInfo = ROLE_DEFINITIONS[admin.role] || ROLE_DEFINITIONS.organizer;
              const isCurrent = currentAdminUser?.email === admin.email || currentAdminUser?.id === admin.id;

              return (
                <div key={admin.id} className="mobile-record-card">
                  {/* Avatar & Info */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <img
                      src={admin.display_picture_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'}
                      alt={admin.name}
                      style={{ width: '42px', height: '42px', borderRadius: '50%', objectFit: 'cover', border: '2px solid rgba(236, 199, 46, 0.4)' }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, color: '#ffffff', fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{admin.name}</span>
                        {isCurrent && (
                          <span style={{ fontSize: '0.65rem', background: 'rgba(236, 199, 46, 0.2)', color: 'var(--accent-gold)', padding: '1px 5px', borderRadius: '4px', fontWeight: 700, flexShrink: 0 }}>
                            YOU
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {admin.email}
                      </div>
                    </div>
                  </div>

                  {/* Role & 2FA Status Row */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '3px 8px', borderRadius: '6px', background: roleInfo.bg, border: roleInfo.border, color: roleInfo.color, fontWeight: 700, fontSize: '0.75rem' }}>
                      <Shield size={12} /> {roleInfo.label}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#4ade80', fontSize: '0.75rem', fontWeight: 600 }}>
                      <KeyRound size={12} /> 2FA Active
                    </span>
                  </div>

                  {/* Action Buttons */}
                  <div style={{ display: 'flex', gap: '8px', paddingTop: '8px', borderTop: '1px dashed var(--border-subtle)' }}>
                    <button
                      onClick={() => {
                        setSelectedRoleForEdit(admin.role);
                        setEditingAdmin(admin);
                      }}
                      className="admin-btn-secondary"
                      style={{ flex: 1, padding: '8px', fontSize: '0.8rem' }}
                    >
                      <Edit2 size={13} /> Change Role
                    </button>
                    {!isCurrent && (
                      <button
                        onClick={() => {
                          if (window.confirm(`Revoke admin access for ${admin.name}?`)) {
                            onRemoveAdmin(admin.id);
                            showToast(`Revoked admin access for ${admin.name}`);
                          }
                        }}
                        className="admin-btn-secondary"
                        style={{ padding: '8px 14px', fontSize: '0.8rem', color: '#f87171', borderColor: 'rgba(239, 68, 68, 0.3)' }}
                        title="Revoke admin access"
                      >
                        <Trash2 size={14} /> Remove
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {filteredAdmins.length === 0 && (
              <div style={{ textAlign: 'center', padding: '30px 16px', color: 'var(--text-muted)' }}>
                No admin users match your search query.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* TAB 2: PENDING INVITATIONS */}
      {/* ==================================================== */}
      {activeTab === 'pending' && (
        <div className="admin-card" style={{ overflow: 'hidden' }}>
          <div style={{
            padding: '14px 16px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '8px'
          }}>
            <div>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#ffffff' }}>
                Pending Invitations ({invitations.length})
              </h2>
            </div>

            <button
              onClick={() => {
                setGeneratedInvite(null);
                setIsInviteModalOpen(true);
              }}
              className="admin-btn-primary"
              style={{ padding: '7px 14px', fontSize: '0.8rem' }}
            >
              <UserPlus size={14} /> New Invite
            </button>
          </div>

          {/* Desktop View: Table */}
          <div className="desktop-only-block admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Invited Staff Member</th>
                  <th>Assigned Role</th>
                  <th>Invite Link & Token</th>
                  <th>Expiration</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredInvites.map((inv) => {
                  const roleInfo = ROLE_DEFINITIONS[inv.role] || ROLE_DEFINITIONS.organizer;
                  const isCopied = copiedTokenId === inv.id;

                  return (
                    <tr key={inv.id}>
                      <td>
                        <div style={{ fontWeight: 700, color: '#ffffff', fontSize: '0.9rem' }}>{inv.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Mail size={12} /> {inv.email}
                        </div>
                      </td>
                      <td>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '3px 8px', borderRadius: '6px', background: roleInfo.bg, border: roleInfo.border, color: roleInfo.color, fontWeight: 700, fontSize: '0.78rem' }}>
                          <Shield size={12} /> {roleInfo.label}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <code style={{ background: 'rgba(0,0,0,0.3)', padding: '3px 6px', borderRadius: '4px', fontSize: '0.75rem', color: 'var(--accent-gold)', maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {inv.invite_url || `${typeof window !== 'undefined' ? window.location.origin : 'https://fuza.vercel.app'}/admin/join?token=${inv.token}`}
                          </code>
                          <button
                            onClick={() => handleCopy(inv.invite_url || `${typeof window !== 'undefined' ? window.location.origin : 'https://fuza.vercel.app'}/admin/join?token=${inv.token}`, inv.id)}
                            className="admin-btn-secondary"
                            style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                          >
                            {isCopied ? <Check size={12} color="#4ade80" /> : <Copy size={12} />}
                          </button>
                        </div>
                      </td>
                      <td>
                        <span style={{ fontSize: '0.75rem', color: '#fbbf24', background: 'rgba(251, 191, 36, 0.12)', padding: '2px 6px', borderRadius: '4px' }}>
                          Active (7d)
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '6px' }}>
                          <button
                            onClick={async () => {
                              await onResendInvite(inv.id);
                              showToast(`Extended invite link for ${inv.name}`);
                            }}
                            className="admin-btn-secondary"
                            style={{ padding: '5px 8px', fontSize: '0.75rem' }}
                          >
                            <RefreshCw size={12} /> Resend
                          </button>
                          <button
                            onClick={async () => {
                              if (window.confirm(`Revoke invite for ${inv.email}?`)) {
                                await onRevokeInvite(inv.id);
                                showToast(`Revoked invite for ${inv.email}`);
                              }
                            }}
                            className="admin-btn-secondary"
                            style={{ padding: '5px 8px', fontSize: '0.75rem', color: '#f87171' }}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile View: Cards */}
          <div className="mobile-only-block" style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {filteredInvites.map((inv) => {
              const roleInfo = ROLE_DEFINITIONS[inv.role] || ROLE_DEFINITIONS.organizer;
              const isCopied = copiedTokenId === inv.id;

              return (
                <div key={inv.id} className="mobile-record-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ fontWeight: 700, color: '#ffffff', fontSize: '0.92rem' }}>{inv.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{inv.email}</div>
                    </div>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '3px 8px', borderRadius: '6px', background: roleInfo.bg, border: roleInfo.border, color: roleInfo.color, fontWeight: 700, fontSize: '0.72rem' }}>
                      {roleInfo.label}
                    </span>
                  </div>

                  {/* Copy Link Row */}
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <input
                      type="text"
                      readOnly
                      value={inv.invite_url || `${typeof window !== 'undefined' ? window.location.origin : 'https://fuza.vercel.app'}/admin/join?token=${inv.token}`}
                      style={{
                        flex: 1,
                        background: 'rgba(0, 0, 0, 0.3)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: '6px',
                        padding: '6px 10px',
                        fontSize: '0.75rem',
                        color: 'var(--accent-gold)',
                        fontFamily: 'monospace'
                      }}
                    />
                    <button
                      onClick={() => handleCopy(inv.invite_url || `${typeof window !== 'undefined' ? window.location.origin : 'https://fuza.vercel.app'}/admin/join?token=${inv.token}`, inv.id)}
                      className="admin-btn-secondary"
                      style={{ padding: '6px 12px', fontSize: '0.75rem', whiteSpace: 'nowrap' }}
                    >
                      {isCopied ? <Check size={13} color="#4ade80" /> : <Copy size={13} />}
                      {isCopied ? 'Copied' : 'Copy'}
                    </button>
                  </div>

                  {/* Actions Row */}
                  <div style={{ display: 'flex', gap: '8px', paddingTop: '8px', borderTop: '1px dashed var(--border-subtle)' }}>
                    <button
                      onClick={async () => {
                        await onResendInvite(inv.id);
                        showToast(`Extended invite for ${inv.name}`);
                      }}
                      className="admin-btn-secondary"
                      style={{ flex: 1, padding: '8px', fontSize: '0.8rem' }}
                    >
                      <RefreshCw size={13} /> Resend Link
                    </button>
                    <button
                      onClick={async () => {
                        if (window.confirm(`Revoke invitation for ${inv.email}?`)) {
                          await onRevokeInvite(inv.id);
                          showToast(`Revoked invite for ${inv.email}`);
                        }
                      }}
                      className="admin-btn-secondary"
                      style={{ padding: '8px 12px', fontSize: '0.8rem', color: '#f87171', borderColor: 'rgba(239, 68, 68, 0.3)' }}
                    >
                      <Trash2 size={13} /> Revoke
                    </button>
                  </div>
                </div>
              );
            })}

            {filteredInvites.length === 0 && (
              <div style={{ textAlign: 'center', padding: '30px 16px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                No pending invitations. Click <strong>"New Invite"</strong> to onboard staff.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* TAB 3: ROLES & PERMISSIONS EXPLAINER */}
      {/* ==================================================== */}
      {activeTab === 'roles' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '14px' }}>
          {Object.entries(ROLE_DEFINITIONS).map(([key, item]) => (
            <div key={key} className="admin-card" style={{ padding: 'clamp(16px, 4vw, 22px)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  background: item.bg,
                  border: item.border,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: item.color
                }}>
                  <Shield size={20} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.08rem', fontWeight: 800, color: '#ffffff' }}>{item.label}</h3>
                  <span style={{ fontSize: '0.72rem', color: item.color, fontWeight: 700 }}>
                    {key === 'super_admin' ? 'Level 3 — Unrestricted' : key === 'organizer' ? 'Level 2 — Match Ops' : 'Level 1 — Media Ops'}
                  </span>
                </div>
              </div>

              <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', lineHeight: '1.45' }}>
                {item.description}
              </p>

              <div style={{
                background: 'rgba(0, 0, 0, 0.25)',
                padding: '12px',
                borderRadius: '8px',
                border: '1px solid var(--border-subtle)',
                marginTop: 'auto'
              }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '6px', textTransform: 'uppercase' }}>
                  Allowed Actions:
                </div>
                <ul style={{ paddingLeft: '16px', fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {key === 'super_admin' && (
                    <>
                      <li>Full control over fixtures & rosters</li>
                      <li>Invite, promote, and revoke staff</li>
                      <li>View financial records & payouts</li>
                      <li>Delete & moderate gallery media</li>
                    </>
                  )}
                  {key === 'organizer' && (
                    <>
                      <li>Create & edit match fixtures</li>
                      <li>Check-in players & verify turnout</li>
                      <li>Cancel fixtures & trigger refunds</li>
                      <li>Upload match photography</li>
                    </>
                  )}
                  {key === 'media_manager' && (
                    <>
                      <li>Upload fixture photos & highlights</li>
                      <li>Categorize albums by match dates</li>
                      <li>Delete or replace photos</li>
                      <li>View spectator turnout stats</li>
                    </>
                  )}
                </ul>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL: INVITE NEW ADMIN */}
      {/* ==================================================== */}
      {isInviteModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.78)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px'
        }}>
          <div className="admin-card" style={{
            width: '100%',
            maxWidth: '500px',
            maxHeight: '92vh',
            overflowY: 'auto',
            padding: 'clamp(18px, 5vw, 26px)',
            border: '1px solid var(--admin-card-border)',
            boxShadow: '0 20px 40px rgba(0,0,0,0.6)',
            position: 'relative'
          }}>
            {/* Close button */}
            <button
              onClick={handleResetInviteModal}
              style={{
                position: 'absolute',
                top: '14px',
                right: '14px',
                background: 'rgba(255, 255, 255, 0.1)',
                color: '#ffffff',
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              aria-label="Close"
            >
              <X size={16} />
            </button>

            {!generatedInvite ? (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
                  <div style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '10px',
                    background: 'linear-gradient(135deg, #2F7842 0%, #1e4d29 100%)',
                    border: '1px solid rgba(236, 199, 46, 0.35)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--accent-gold)'
                  }}>
                    <UserPlus size={18} />
                  </div>
                  <div>
                    <h2 style={{ fontSize: '1.18rem', fontWeight: 800, color: '#ffffff' }}>
                      Invite New Admin
                    </h2>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      Issue a secure 2FA onboarding link.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleInviteSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '5px' }}>
                      Full Name *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Alex Morgan"
                      required
                      value={inviteForm.name}
                      onChange={(e) => setInviteForm(prev => ({ ...prev, name: e.target.value }))}
                      className="admin-input"
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '5px' }}>
                      Staff Email Address *
                    </label>
                    <input
                      type="email"
                      placeholder="alex@fuza.com or personal email"
                      required
                      value={inviteForm.email}
                      onChange={(e) => setInviteForm(prev => ({ ...prev, email: e.target.value }))}
                      className="admin-input"
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '5px' }}>
                      Administrative Role *
                    </label>
                    <select
                      value={inviteForm.role}
                      onChange={(e) => setInviteForm(prev => ({ ...prev, role: e.target.value }))}
                      className="admin-input"
                    >
                      <option value="organizer">Match Organizer (Fixtures & Squads)</option>
                      <option value="media_manager">Media Manager (Photos & Highlights)</option>
                      <option value="super_admin">Super Admin (Full Root Permissions)</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '5px' }}>
                      Link Expiration Duration
                    </label>
                    <select
                      value={inviteForm.expiry_days}
                      onChange={(e) => setInviteForm(prev => ({ ...prev, expiry_days: e.target.value }))}
                      className="admin-input"
                    >
                      <option value="3">3 Days</option>
                      <option value="7">7 Days (Recommended)</option>
                      <option value="14">14 Days</option>
                      <option value="30">30 Days</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '5px' }}>
                      Custom Welcome Message (Optional)
                    </label>
                    <textarea
                      placeholder="Welcome to FuZa! Here is your secure admin onboarding link..."
                      rows={2}
                      value={inviteForm.custom_message}
                      onChange={(e) => setInviteForm(prev => ({ ...prev, custom_message: e.target.value }))}
                      className="admin-input"
                      style={{ resize: 'vertical' }}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                    <button
                      type="button"
                      onClick={handleResetInviteModal}
                      className="admin-btn-secondary"
                      style={{ flex: 1 }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingInvite}
                      className="admin-btn-primary"
                      style={{ flex: 2 }}
                    >
                      {isSubmittingInvite ? 'Generating...' : 'Generate Link'}
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div>
                <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                  <div style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '50%',
                    background: 'rgba(74, 222, 128, 0.2)',
                    border: '1px solid #4ade80',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 8px auto',
                    color: '#4ade80'
                  }}>
                    <CheckCircle2 size={24} />
                  </div>
                  <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#ffffff' }}>
                    Invitation Created!
                  </h2>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    Share with <strong>{generatedInvite.name}</strong> ({generatedInvite.email}).
                  </p>
                </div>

                <div style={{
                  background: 'rgba(0, 0, 0, 0.4)',
                  padding: '14px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-subtle)',
                  marginBottom: '16px'
                }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent-gold)', marginBottom: '6px', textTransform: 'uppercase' }}>
                    One-Time Invitation URL:
                  </div>
                  <div style={{
                    wordBreak: 'break-all',
                    fontFamily: 'monospace',
                    fontSize: '0.8rem',
                    color: '#ffffff',
                    padding: '8px 10px',
                    background: '#0d2615',
                    borderRadius: '6px',
                    border: '1px solid rgba(236, 199, 46, 0.3)',
                    lineHeight: 1.35
                  }}>
                    {generatedInvite.invite_url || `${typeof window !== 'undefined' ? window.location.origin : 'https://fuza.vercel.app'}/admin/join?token=${generatedInvite.token}`}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <button
                    onClick={() => handleCopy(generatedInvite.invite_url || `${typeof window !== 'undefined' ? window.location.origin : 'https://fuza.vercel.app'}/admin/join?token=${generatedInvite.token}`, 'modal_link')}
                    className="admin-btn-primary"
                    style={{ width: '100%', padding: '12px' }}
                  >
                    {copiedTokenId === 'modal_link' ? (
                      <>
                        <Check size={16} /> Copied to Clipboard!
                      </>
                    ) : (
                      <>
                        <Copy size={16} /> Copy Invitation Link
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => {
                      const template = `Hi ${generatedInvite.name},\n\nYou have been invited to join the FuZa Football Organizer Portal as a ${generatedInvite.role}.\n\nAccept your invite and setup 2FA here:\n${generatedInvite.invite_url || `${typeof window !== 'undefined' ? window.location.origin : 'https://fuza.vercel.app'}/admin/join?token=${generatedInvite.token}`}\n\nBest regards,\nFuZa Team`;
                      handleCopy(template, 'modal_email');
                    }}
                    className="admin-btn-secondary"
                    style={{ width: '100%', padding: '10px' }}
                  >
                    {copiedTokenId === 'modal_email' ? (
                      <>
                        <Check size={14} color="#4ade80" /> Template Copied!
                      </>
                    ) : (
                      <>
                        <Mail size={14} /> Copy Full Email Template
                      </>
                    )}
                  </button>

                  <button
                    onClick={handleResetInviteModal}
                    className="admin-btn-secondary"
                    style={{ width: '100%', marginTop: '4px' }}
                  >
                    Done & Return to List
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL: EDIT ROLE */}
      {/* ==================================================== */}
      {editingAdmin && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.78)',
          backdropFilter: 'blur(8px)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px'
        }}>
          <div className="admin-card" style={{
            width: '100%',
            maxWidth: '440px',
            padding: '22px',
            border: '1px solid var(--admin-card-border)',
            position: 'relative'
          }}>
            <button
              onClick={() => setEditingAdmin(null)}
              style={{
                position: 'absolute',
                top: '14px',
                right: '14px',
                background: 'rgba(255, 255, 255, 0.1)',
                color: '#ffffff',
                width: '30px',
                height: '30px',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <X size={15} />
            </button>

            <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#ffffff', marginBottom: '4px' }}>
              Modify Permissions
            </h2>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
              Select administrative tier for <strong>{editingAdmin.name}</strong>.
            </p>

            <form onSubmit={handleEditRoleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                  Select Role
                </label>
                <select
                  value={selectedRoleForEdit}
                  onChange={(e) => setSelectedRoleForEdit(e.target.value)}
                  className="admin-input"
                >
                  <option value="organizer">Match Organizer (Fixtures & Rosters)</option>
                  <option value="media_manager">Media Manager (Photos & Highlights)</option>
                  <option value="super_admin">Super Admin (Unrestricted Root Access)</option>
                </select>
              </div>

              <div style={{
                background: 'rgba(0, 0, 0, 0.25)',
                padding: '12px',
                borderRadius: '8px',
                fontSize: '0.76rem',
                color: 'var(--text-muted)',
                lineHeight: 1.4
              }}>
                <Info size={14} style={{ display: 'inline', marginRight: '5px', verticalAlign: 'middle', color: 'var(--accent-gold)' }} />
                {ROLE_DEFINITIONS[selectedRoleForEdit]?.description}
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => setEditingAdmin(null)}
                  className="admin-btn-secondary"
                  style={{ flex: 1 }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-btn-primary"
                  style={{ flex: 1 }}
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
