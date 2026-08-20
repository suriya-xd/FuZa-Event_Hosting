import React from 'react';
import { LayoutDashboard, PlusCircle, Image, BarChart3, LogOut, Shield } from 'lucide-react';

export default function AdminNavbar({ activeTab, setActiveTab, adminUser, onLogout }) {
  return (
    <header style={{
      background: 'var(--admin-sidebar)',
      borderBottom: '1px solid var(--admin-card-border)',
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
          <div style={{
            width: '34px',
            height: '34px',
            borderRadius: '8px',
            background: 'linear-gradient(135deg, #10b981 0%, #047857 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.1rem'
          }}>
            🛡️
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.15rem', color: '#ffffff' }}>FuZa Admin</div>
            <div style={{ fontSize: '0.68rem', color: 'var(--primary)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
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
              background: activeTab === 'dashboard' ? 'rgba(16, 185, 129, 0.15)' : 'transparent',
              color: activeTab === 'dashboard' ? 'var(--primary)' : 'var(--text-muted)',
              border: activeTab === 'dashboard' ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid transparent',
              fontWeight: 600,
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
              background: activeTab === 'create-event' ? 'rgba(16, 185, 129, 0.15)' : 'transparent',
              color: activeTab === 'create-event' ? 'var(--primary)' : 'var(--text-muted)',
              border: activeTab === 'create-event' ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid transparent',
              fontWeight: 600,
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
              background: activeTab === 'media-manager' ? 'rgba(16, 185, 129, 0.15)' : 'transparent',
              color: activeTab === 'media-manager' ? 'var(--primary)' : 'var(--text-muted)',
              border: activeTab === 'media-manager' ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid transparent',
              fontWeight: 600,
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
              background: activeTab === 'analytics' ? 'rgba(16, 185, 129, 0.15)' : 'transparent',
              color: activeTab === 'analytics' ? 'var(--primary)' : 'var(--text-muted)',
              border: activeTab === 'analytics' ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid transparent',
              fontWeight: 600,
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
