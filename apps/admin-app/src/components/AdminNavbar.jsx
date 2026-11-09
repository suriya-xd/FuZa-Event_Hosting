import React from 'react';
import { LayoutDashboard, PlusCircle, Image, BarChart3, Users, LogOut, Shield, User } from 'lucide-react';
import { hasRole } from '../lib/supabase';

export default function AdminNavbar({ activeTab, setActiveTab, adminUser, onLogout }) {
  // Each tab shows only for Roles the backend will actually serve.
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', shortLabel: 'Dashboard', icon: LayoutDashboard, minRole: 'organizer' },
    { id: 'create-event', label: 'New Fixture', shortLabel: 'New Fixture', icon: PlusCircle, minRole: 'organizer' },
    { id: 'media-manager', label: 'Media', shortLabel: 'Media', icon: Image, minRole: 'media_manager' },
    { id: 'analytics', label: 'Analytics', shortLabel: 'Analytics', icon: BarChart3, minRole: 'organizer' },
    { id: 'users', label: 'Admins', shortLabel: 'Admins', icon: Users, minRole: 'super_admin' },
  ].filter(item => hasRole(adminUser?.role, item.minRole));

  return (
    <>
      {/* Top Header */}
      <header style={{
        background: 'rgba(14, 38, 22, 0.96)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        borderBottom: '1px solid var(--admin-card-border)',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
        position: 'sticky',
        top: 0,
        zIndex: 50,
        paddingTop: 'var(--safe-top)'
      }}>
        <div style={{
          maxWidth: 'var(--container-wide)',
          margin: '0 auto',
          padding: '10px var(--page-gutter)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px'
        }}>
          {/* Brand */}
          <div 
            onClick={() => setActiveTab('dashboard')}
            style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}
          >
            <img 
              src="/logo.svg" 
              alt="FuZa Admin" 
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                objectFit: 'contain',
                boxShadow: '0 3px 10px rgba(0, 0, 0, 0.35)',
                border: '1px solid rgba(236, 199, 46, 0.35)'
              }}
            />
            <div>
              <div style={{ fontWeight: 800, fontSize: '1.08rem', color: '#FFFFFF', letterSpacing: '-0.01em', lineHeight: 1.15 }}>
                FuZa Admin
              </div>
              <div style={{ fontSize: '0.65rem', color: 'var(--accent-gold)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                <Shield size={10} /> 2FA Verified
              </div>
            </div>
          </div>

          {/* Desktop-Only Tab Navigation */}
          <nav className="desktop-only" style={{ alignItems: 'center', gap: '6px' }}>
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '8px',
                    background: isActive ? 'rgba(236, 199, 46, 0.15)' : 'transparent',
                    color: isActive ? 'var(--accent-gold)' : 'var(--text-muted)',
                    border: isActive ? '1px solid rgba(236, 199, 46, 0.35)' : '1px solid transparent',
                    fontWeight: 700,
                    fontSize: '0.84rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    whiteSpace: 'nowrap',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <Icon size={15} />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* User Profile & Sign Out */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {/* Desktop user text */}
            <div className="desktop-only" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', alignItems: 'center', gap: '6px' }}>
              <User size={14} style={{ color: 'var(--accent-gold)' }} />
              <strong style={{ color: '#ffffff' }}>{adminUser?.name || 'Admin'}</strong>
            </div>

            {/* Mobile user chip */}
            <div className="mobile-only" style={{
              fontSize: '0.75rem',
              color: 'var(--accent-gold)',
              background: 'rgba(236, 199, 46, 0.12)',
              border: '1px solid rgba(236, 199, 46, 0.25)',
              borderRadius: '20px',
              padding: '4px 9px',
              fontWeight: 700,
              maxWidth: '120px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}>
              {adminUser?.name?.split(' ')[0] || 'Admin'}
            </div>

            <button
              onClick={onLogout}
              className="admin-btn-secondary"
              style={{
                padding: '6px 10px',
                fontSize: '0.78rem',
                color: '#f87171',
                borderColor: 'rgba(239, 68, 68, 0.35)',
                minHeight: '34px'
              }}
              title="Sign out of Admin session"
            >
              <LogOut size={13} />
              <span className="desktop-only-block">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile-Only Bottom Navigation Bar */}
      <nav className="admin-bottom-nav" aria-label="Mobile Navigation">
        {navItems.map(item => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`admin-bottom-nav-item ${isActive ? 'active' : ''}`}
            >
              <div className="nav-icon-wrap">
                <Icon size={18} strokeWidth={isActive ? 2.4 : 1.8} />
              </div>
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
