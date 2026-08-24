import React from 'react';
import { LayoutDashboard, PlusCircle, Image, BarChart3, Users, LogOut, Shield } from 'lucide-react';

export default function AdminNavbar({ activeTab, setActiveTab, adminUser, onLogout }) {
  return (
    <header style={{
      background: 'rgba(18, 51, 28, 0.95)',
      backdropFilter: 'blur(16px)',
      WebkitBackdropFilter: 'blur(16px)',
      borderBottom: '1px solid var(--admin-card-border)',
      boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
      position: 'sticky',
      top: 0,
      zIndex: 40
    }}>
      <div style={{
        maxWidth: '1300px',
        margin: '0 auto',
        padding: '12px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        {/* Brand */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <img 
            src="/logo.svg" 
            alt="FuZa Admin" 
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '11px',
              objectFit: 'contain',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
              border: '1px solid rgba(236, 199, 46, 0.35)'
            }}
          />
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.15rem', color: '#FFFFFF' }}>FuZa Admin</div>
            <div style={{ fontSize: '0.68rem', color: 'var(--accent-gold)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Shield size={10} /> 2FA Verified Session
            </div>
          </div>
        </div>

        {/* Tabs (Horizontal Swipeable on Mobile) */}
        <nav className="admin-scroll-tabs" style={{ flex: 1, maxWidth: '100%' }}>
          <button
            onClick={() => setActiveTab('dashboard')}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              background: activeTab === 'dashboard' ? 'rgba(236, 199, 46, 0.15)' : 'transparent',
              color: activeTab === 'dashboard' ? 'var(--accent-gold)' : 'var(--text-muted)',
              border: activeTab === 'dashboard' ? '1px solid rgba(236, 199, 46, 0.35)' : '1px solid transparent',
              fontWeight: 700,
              fontSize: '0.86rem',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              whiteSpace: 'nowrap'
            }}
          >
            <LayoutDashboard size={15} />
            Dashboard
          </button>

          <button
            onClick={() => setActiveTab('create-event')}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              background: activeTab === 'create-event' ? 'rgba(236, 199, 46, 0.15)' : 'transparent',
              color: activeTab === 'create-event' ? 'var(--accent-gold)' : 'var(--text-muted)',
              border: activeTab === 'create-event' ? '1px solid rgba(236, 199, 46, 0.35)' : '1px solid transparent',
              fontWeight: 700,
              fontSize: '0.86rem',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              whiteSpace: 'nowrap'
            }}
          >
            <PlusCircle size={15} />
            Create Fixture
          </button>

          <button
            onClick={() => setActiveTab('media-manager')}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              background: activeTab === 'media-manager' ? 'rgba(236, 199, 46, 0.15)' : 'transparent',
              color: activeTab === 'media-manager' ? 'var(--accent-gold)' : 'var(--text-muted)',
              border: activeTab === 'media-manager' ? '1px solid rgba(236, 199, 46, 0.35)' : '1px solid transparent',
              fontWeight: 700,
              fontSize: '0.86rem',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              whiteSpace: 'nowrap'
            }}
          >
            <Image size={15} />
            Media Uploads
          </button>

          <button
            onClick={() => setActiveTab('analytics')}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              background: activeTab === 'analytics' ? 'rgba(236, 199, 46, 0.15)' : 'transparent',
              color: activeTab === 'analytics' ? 'var(--accent-gold)' : 'var(--text-muted)',
              border: activeTab === 'analytics' ? '1px solid rgba(236, 199, 46, 0.35)' : '1px solid transparent',
              fontWeight: 700,
              fontSize: '0.86rem',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              whiteSpace: 'nowrap'
            }}
          >
            <BarChart3 size={15} />
            Analytics & Turnout
          </button>

          <button
            onClick={() => setActiveTab('users')}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              background: activeTab === 'users' ? 'rgba(236, 199, 46, 0.15)' : 'transparent',
              color: activeTab === 'users' ? 'var(--accent-gold)' : 'var(--text-muted)',
              border: activeTab === 'users' ? '1px solid rgba(236, 199, 46, 0.35)' : '1px solid transparent',
              fontWeight: 700,
              fontSize: '0.86rem',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              whiteSpace: 'nowrap'
            }}
          >
            <Users size={15} />
            Team & Admins
          </button>
        </nav>

        {/* User / Logout */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Signed in as <strong style={{ color: '#ffffff' }}>{adminUser?.name || 'Admin'}</strong>
          </div>
          <button
            onClick={onLogout}
            className="admin-btn-secondary"
            style={{ padding: '6px 12px', fontSize: '0.8rem', color: '#f87171' }}
          >
            <LogOut size={14} />
            Sign Out
          </button>
        </div>
      </div>
    </header>
  );
}
