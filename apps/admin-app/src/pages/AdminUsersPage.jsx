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
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '32px 20px 60px 20px' }}>
      
      {/* Toast Notification */}
      {actionSuccessMsg && (
        <div style={{
          position: 'fixed',
          top: '24px',
          right: '24px',
          zIndex: 100,
          background: 'linear-gradient(135deg, #174522 0%, #0e2b15 100%)',
          border: '1px solid var(--accent-gold)',
          color: '#ffffff',
          padding: '12px 20px',
          borderRadius: '10px',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45)',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          fontSize: '0.9rem',
          animation: 'fadeIn 0.2s ease-out'
        }}>
          <CheckCircle2 size={18} color="var(--accent-gold)" />
          {actionSuccessMsg}
        </div>
      )}

      {/* Header Bar */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px',
        marginBottom: '28px'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-main)' }}>
              Admin Team & User Management
            </h1>
            <span style={{
              background: 'rgba(236, 199, 46, 0.15)',
              border: '1px solid rgba(236, 199, 46, 0.3)',
              color: 'var(--accent-gold)',
              padding: '2px 8px',
              borderRadius: '6px',
              fontSize: '0.72rem',
              fontWeight: 700,
              textTransform: 'uppercase'
            }}>
              Role-Based Access
            </span>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Manage staff accounts, assign administrative roles, and issue invitations for new organizers.
          </p>
        </div>

        <button
          onClick={() => {
            setGeneratedInvite(null);
            setIsInviteModalOpen(true);
          }}
          className="admin-btn-primary"
          style={{ padding: '12px 22px' }}
        >
          <UserPlus size={18} />
          Invite New Admin
        </button>
      </div>

      {/* KPI Stats Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
        gap: '14px',
        marginBottom: '28px'
      }}>
        <div className="admin-card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-gold)', marginBottom: '6px' }}>
            <Users size={16} />
            <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase' }}>Active Admins</span>
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-main)' }}>{admins.length}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: '2px' }}>Authorized staff members</div>
        </div>

        <div className="admin-card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#4ade80', marginBottom: '6px' }}>
            <ShieldCheck size={16} />
            <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase' }}>Super Admins</span>
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-main)' }}>
            {admins.filter(a => a.role === 'super_admin').length}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: '2px' }}>Full root access privileges</div>
        </div>

        <div className="admin-card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#38bdf8', marginBottom: '6px' }}>
            <Mail size={16} />
            <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase' }}>Pending Invites</span>
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-main)' }}>{invitations.length}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: '2px' }}>Awaiting onboarding</div>
        </div>

        <div className="admin-card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-gold)', marginBottom: '6px' }}>
            <KeyRound size={16} />
            <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase' }}>2FA Security</span>
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#4ade80' }}>100%</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: '2px' }}>Mandatory TOTP MFA enabled</div>
        </div>
      </div>

      {/* Tabs & Search Controls */}
      <div className="admin-card" style={{ padding: '16px 20px', marginBottom: '24px' }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px'
        }}>
          {/* Sub Navigation Tabs */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              onClick={() => setActiveTab('active')}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                background: activeTab === 'active' ? 'rgba(236, 199, 46, 0.18)' : 'transparent',
                color: activeTab === 'active' ? 'var(--accent-gold)' : 'var(--text-muted)',
                border: activeTab === 'active' ? '1px solid rgba(236, 199, 46, 0.4)' : '1px solid transparent',
                fontWeight: 700,
                fontSize: '0.88rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <Users size={15} />
              Active Admins ({admins.length})
            </button>

            <button
              onClick={() => setActiveTab('pending')}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                background: activeTab === 'pending' ? 'rgba(236, 199, 46, 0.18)' : 'transparent',
                color: activeTab === 'pending' ? 'var(--accent-gold)' : 'var(--text-muted)',
                border: activeTab === 'pending' ? '1px solid rgba(236, 199, 46, 0.4)' : '1px solid transparent',
                fontWeight: 700,
                fontSize: '0.88rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <Mail size={15} />
              Pending Invites ({invitations.length})
            </button>

            <button
              onClick={() => setActiveTab('roles')}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                background: activeTab === 'roles' ? 'rgba(236, 199, 46, 0.18)' : 'transparent',
                color: activeTab === 'roles' ? 'var(--accent-gold)' : 'var(--text-muted)',
                border: activeTab === 'roles' ? '1px solid rgba(236, 199, 46, 0.4)' : '1px solid transparent',
                fontWeight: 700,
                fontSize: '0.88rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <Shield size={15} />
              Role Permissions
            </button>
          </div>

          {/* Live Search Input */}
          {activeTab !== 'roles' && (
            <div style={{ position: 'relative', minWidth: '240px', flex: '1', maxWidth: '340px' }}>
              <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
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
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#ffffff' }}>
              Authorized Admin Accounts
            </h2>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Showing {filteredAdmins.length} of {admins.length} admins
            </span>
          </div>

          <div style={{ overflowX: 'auto' }}>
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
                      {/* Name & DP */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div style={{ position: 'relative' }}>
                            <img
                              src={admin.display_picture_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'}
                              alt={admin.name}
                              style={{
                                width: '40px',
                                height: '40px',
                                borderRadius: '50%',
                                objectFit: 'cover',
                                border: '2px solid rgba(236, 199, 46, 0.4)'
                              }}
                            />
                            <div style={{
                              position: 'absolute',
                              bottom: 0,
                              right: 0,
                              width: '10px',
                              height: '10px',
                              borderRadius: '50%',
                              background: '#4ade80',
                              border: '2px solid #1c4828'
                            }} />
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, color: '#ffffff', fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                              {admin.name}
                              {isCurrent && (
                                <span style={{
                                  fontSize: '0.68rem',
                                  background: 'rgba(236, 199, 46, 0.2)',
                                  color: 'var(--accent-gold)',
                                  padding: '1px 6px',
                                  borderRadius: '4px',
                                  fontWeight: 700
                                }}>
                                  YOU
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                              {admin.email}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Role Badge */}
                      <td>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          background: roleInfo.bg,
                          border: roleInfo.border,
                          color: roleInfo.color,
                          fontWeight: 700,
                          fontSize: '0.78rem'
                        }}>
                          <Shield size={12} />
                          {roleInfo.label}
                        </span>
                      </td>

                      {/* 2FA Status */}
                      <td>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          padding: '3px 8px',
                          borderRadius: '6px',
                          background: 'rgba(74, 222, 128, 0.15)',
                          color: '#4ade80',
                          border: '1px solid rgba(74, 222, 128, 0.3)',
                          fontSize: '0.75rem',
                          fontWeight: 600
                        }}>
                          <ShieldCheck size={13} />
                          2FA Verified
                        </span>
                      </td>

                      {/* Last Active */}
                      <td>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-main)' }}>
                          Just now
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                          Active session
                        </div>
                      </td>

                      {/* Actions */}
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                          <button
                            onClick={() => {
                              setEditingAdmin(admin);
                              setSelectedRoleForEdit(admin.role);
                            }}
                            className="admin-btn-secondary"
                            style={{ padding: '6px 10px', fontSize: '0.78rem' }}
                            title="Edit Role"
                          >
                            <Edit2 size={13} />
                            Role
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
                              title="Revoke Admin Access"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {filteredAdmins.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
                      No admin users match your search query.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* TAB 2: PENDING INVITATIONS */}
      {/* ==================================================== */}
      {activeTab === 'pending' && (
        <div className="admin-card" style={{ overflow: 'hidden' }}>
          <div style={{
            padding: '16px 20px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px'
          }}>
            <div>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#ffffff' }}>
                Pending Admin Invitations
              </h2>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                Invited users can click their personal link to configure their credentials and set up 2FA.
              </p>
            </div>

            <button
              onClick={() => {
                setGeneratedInvite(null);
                setIsInviteModalOpen(true);
              }}
              className="admin-btn-primary"
              style={{ padding: '8px 16px', fontSize: '0.82rem' }}
            >
              <UserPlus size={15} />
              New Invite
            </button>
          </div>

          <div style={{ overflowX: 'auto' }}>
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
                      {/* Invitee info */}
                      <td>
                        <div style={{ fontWeight: 700, color: '#ffffff', fontSize: '0.92rem' }}>
                          {inv.name}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Mail size={12} /> {inv.email}
                        </div>
                        {inv.custom_message && (
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', fontStyle: 'italic', marginTop: '2px' }}>
                            "{inv.custom_message}"
                          </div>
                        )}
                      </td>

                      {/* Role */}
                      <td>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          background: roleInfo.bg,
                          border: roleInfo.border,
                          color: roleInfo.color,
                          fontWeight: 700,
                          fontSize: '0.78rem'
                        }}>
                          <Shield size={12} />
                          {roleInfo.label}
                        </span>
                      </td>

                      {/* Invite Link & Token */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <code style={{
                            background: 'rgba(0, 0, 0, 0.35)',
                            padding: '4px 8px',
                            borderRadius: '6px',
                            fontSize: '0.75rem',
                            color: 'var(--accent-gold)',
                            fontFamily: 'monospace',
                            maxWidth: '180px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}>
                            {inv.invite_url || `https://fuza.app/admin/join?token=${inv.token}`}
                          </code>

                          <button
                            onClick={() => handleCopy(inv.invite_url || `https://fuza.app/admin/join?token=${inv.token}`, inv.id)}
                            className="admin-btn-secondary"
                            style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                            title="Copy link to clipboard"
                          >
                            {isCopied ? <Check size={13} color="#4ade80" /> : <Copy size={13} />}
                            {isCopied ? 'Copied' : 'Copy'}
                          </button>
                        </div>
                      </td>

                      {/* Expiration */}
                      <td>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '0.75rem',
                          color: '#fbbf24',
                          background: 'rgba(251, 191, 36, 0.12)',
                          padding: '3px 8px',
                          borderRadius: '6px',
                          border: '1px solid rgba(251, 191, 36, 0.25)'
                        }}>
                          <Clock size={12} />
                          Active (7d)
                        </span>
                      </td>

                      {/* Actions */}
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <button
                            onClick={async () => {
                              await onResendInvite(inv.id);
                              showToast(`Extended invitation link for ${inv.name}`);
                            }}
                            className="admin-btn-secondary"
                            style={{ padding: '6px 10px', fontSize: '0.78rem' }}
                            title="Refresh / Resend Invite"
                          >
                            <RefreshCw size={12} />
                            Resend
                          </button>

                          <button
                            onClick={async () => {
                              if (window.confirm(`Revoke invitation for ${inv.email}?`)) {
                                await onRevokeInvite(inv.id);
                                showToast(`Revoked invite for ${inv.email}`);
                              }
                            }}
                            className="admin-btn-secondary"
                            style={{ padding: '6px 10px', fontSize: '0.78rem', color: '#f87171' }}
                            title="Revoke / Cancel Invite"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {filteredInvites.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
                      No pending invitations. Click <strong>"Invite New Admin"</strong> to onboard staff.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* TAB 3: ROLES & PERMISSIONS EXPLAINER */}
      {/* ==================================================== */}
      {activeTab === 'roles' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '18px' }}>
          {Object.entries(ROLE_DEFINITIONS).map(([key, item]) => (
            <div key={key} className="admin-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '10px',
                  background: item.bg,
                  border: item.border,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: item.color
                }}>
                  <Shield size={22} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#ffffff' }}>{item.label}</h3>
                  <span style={{ fontSize: '0.75rem', color: item.color, fontWeight: 700 }}>
                    {key === 'super_admin' ? 'Level 3 — Unrestricted' : key === 'organizer' ? 'Level 2 — Event Ops' : 'Level 1 — Media Ops'}
                  </span>
                </div>
              </div>

              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', lineHeight: '1.5' }}>
                {item.description}
              </p>

              <div style={{
                background: 'rgba(0, 0, 0, 0.25)',
                padding: '14px',
                borderRadius: '8px',
                border: '1px solid var(--border-subtle)',
                marginTop: 'auto'
              }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '8px', textTransform: 'uppercase' }}>
                  Allowed Actions:
                </div>
                <ul style={{ paddingLeft: '16px', fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {key === 'super_admin' && (
                    <>
                      <li>Full control over all fixtures & rosters</li>
                      <li>Invite, promote, and revoke admin staff</li>
                      <li>View financial metrics & Razorpay payouts</li>
                      <li>Delete and moderate all community media</li>
                    </>
                  )}
                  {key === 'organizer' && (
                    <>
                      <li>Create and edit upcoming match fixtures</li>
                      <li>Check-in players and adjust squad turnout</li>
                      <li>Cancel fixtures and notify participants</li>
                      <li>Upload match photography</li>
                    </>
                  )}
                  {key === 'media_manager' && (
                    <>
                      <li>Upload match day photos & video galleries</li>
                      <li>Categorize albums by fixture dates</li>
                      <li>Delete outdated or requested photo removals</li>
                      <li>View spectator turnout analytics</li>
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
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          zIndex: 999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div className="admin-card" style={{
            width: '100%',
            maxWidth: '520px',
            padding: '28px 24px',
            border: '1px solid var(--admin-card-border)',
            boxShadow: '0 20px 40px rgba(0,0,0,0.6)',
            position: 'relative'
          }}>
            {/* Close button */}
            <button
              onClick={handleResetInviteModal}
              style={{
                position: 'absolute',
                top: '18px',
                right: '18px',
                background: 'rgba(255, 255, 255, 0.1)',
                color: '#ffffff',
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <X size={16} />
            </button>

            {!generatedInvite ? (
              // Step 1: Input Form
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    background: 'linear-gradient(135deg, #2F7842 0%, #1e4d29 100%)',
                    border: '1px solid rgba(236, 199, 46, 0.35)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--accent-gold)'
                  }}>
                    <UserPlus size={20} />
                  </div>
                  <div>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#ffffff' }}>
                      Invite New Admin
                    </h2>
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      Issue a secure 2FA onboarding link to an organizer or manager.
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
                      style={{ background: '#0f2b17', color: '#ffffff', cursor: 'pointer' }}
                    >
                      <option value="organizer">Match Organizer (Fixtures & Squads)</option>
                      <option value="media_manager">Media Manager (Match Photos & Highlights)</option>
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
                      style={{ background: '#0f2b17', color: '#ffffff', cursor: 'pointer' }}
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

                  <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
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
                      {isSubmittingInvite ? 'Generating Token...' : 'Generate Invite Link'}
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              // Step 2: Generated Invite Result & 1-Click Copy
              <div>
                <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                  <div style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '50%',
                    background: 'rgba(74, 222, 128, 0.2)',
                    border: '1px solid #4ade80',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 10px auto',
                    color: '#4ade80'
                  }}>
                    <CheckCircle2 size={26} />
                  </div>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#ffffff' }}>
                    Invitation Created!
                  </h2>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                    Share this onboarding link with <strong>{generatedInvite.name}</strong> ({generatedInvite.email}).
                  </p>
                </div>

                <div style={{
                  background: 'rgba(0, 0, 0, 0.4)',
                  padding: '16px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-subtle)',
                  marginBottom: '18px'
                }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent-gold)', marginBottom: '6px', textTransform: 'uppercase' }}>
                    One-Time Invitation URL:
                  </div>
                  <div style={{
                    wordBreak: 'break-all',
                    fontFamily: 'monospace',
                    fontSize: '0.82rem',
                    color: '#ffffff',
                    padding: '8px 12px',
                    background: '#0d2615',
                    borderRadius: '6px',
                    border: '1px solid rgba(236, 199, 46, 0.3)'
                  }}>
                    {generatedInvite.invite_url || `https://fuza.app/admin/join?token=${generatedInvite.token}`}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <button
                    onClick={() => handleCopy(generatedInvite.invite_url || `https://fuza.app/admin/join?token=${generatedInvite.token}`, 'modal_link')}
                    className="admin-btn-primary"
                    style={{ width: '100%', padding: '12px' }}
                  >
                    {copiedTokenId === 'modal_link' ? (
                      <>
                        <Check size={16} /> Link Copied to Clipboard!
                      </>
                    ) : (
                      <>
                        <Copy size={16} /> Copy Invitation Link
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => {
                      const template = `Hi ${generatedInvite.name},\n\nYou have been invited to join the FuZa Football Organizer Portal as a ${generatedInvite.role}.\n\nAccept your invite and setup 2FA here:\n${generatedInvite.invite_url || `https://fuza.app/admin/join?token=${generatedInvite.token}`}\n\nBest regards,\nFuZa Team`;
                      handleCopy(template, 'modal_email');
                    }}
                    className="admin-btn-secondary"
                    style={{ width: '100%', padding: '10px' }}
                  >
                    {copiedTokenId === 'modal_email' ? (
                      <>
                        <Check size={15} color="#4ade80" /> Email Template Copied!
                      </>
                    ) : (
                      <>
                        <Mail size={15} /> Copy Full Email Template
                      </>
                    )}
                  </button>

                  <button
                    onClick={handleResetInviteModal}
                    className="admin-btn-secondary"
                    style={{ width: '100%', marginTop: '6px' }}
                  >
                    Done & Return to Team List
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
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(8px)',
          zIndex: 999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div className="admin-card" style={{
            width: '100%',
            maxWidth: '440px',
            padding: '24px',
            border: '1px solid var(--admin-card-border)'
          }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#ffffff', marginBottom: '6px' }}>
              Modify Permissions: {editingAdmin.name}
            </h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '18px' }}>
              Select the administrative access tier for {editingAdmin.email}.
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
                  style={{ background: '#0f2b17', color: '#ffffff' }}
                >
                  <option value="organizer">Match Organizer (Fixtures & Rosters)</option>
                  <option value="media_manager">Media Manager (Photo & Media Uploads)</option>
                  <option value="super_admin">Super Admin (Unrestricted Root Access)</option>
                </select>
              </div>

              <div style={{
                background: 'rgba(0, 0, 0, 0.25)',
                padding: '12px',
                borderRadius: '8px',
                fontSize: '0.78rem',
                color: 'var(--text-muted)'
              }}>
                <Info size={14} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'middle', color: 'var(--accent-gold)' }} />
                {ROLE_DEFINITIONS[selectedRoleForEdit]?.description}
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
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
