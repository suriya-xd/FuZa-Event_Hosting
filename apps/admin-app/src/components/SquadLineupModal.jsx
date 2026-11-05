import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Users,
  Phone,
  Mail,
  ShieldAlert,
  Calendar,
  MapPin,
  Search,
  Download,
  Copy,
  Check,
  RefreshCw,
  UserCheck,
  AlertCircle,
  Shield,
  UserPlus,
  UserMinus,
  Sparkles,
  Trash2
} from 'lucide-react';
import { adminApi } from '../lib/api';
import TacticalPitchAllocation from './TacticalPitchAllocation';
import InvitePlayerModal from './InvitePlayerModal';
import RemoveParticipantModal from './RemoveParticipantModal';

const POSITION_COLORS = {
  GK: { bg: 'rgba(236, 199, 46, 0.18)', border: 'rgba(236, 199, 46, 0.45)', text: '#ECC72E', label: 'Goalkeeper' },
  DEF: { bg: 'rgba(56, 189, 248, 0.18)', border: 'rgba(56, 189, 248, 0.45)', text: '#38bdf8', label: 'Defender' },
  MID: { bg: 'rgba(52, 211, 153, 0.18)', border: 'rgba(52, 211, 153, 0.45)', text: '#34d399', label: 'Midfielder' },
  FWD: { bg: 'rgba(248, 113, 113, 0.18)', border: 'rgba(248, 113, 113, 0.45)', text: '#f87171', label: 'Forward' },
};

const TEAM_THEMES = [
  { name: 'Team A', badge: '🟡', bg: 'rgba(212, 249, 50, 0.12)', border: 'rgba(212, 249, 50, 0.45)', text: '#d4f932', bib: 'Volt Yellow' },
  { name: 'Team B', badge: '🟢', bg: 'rgba(52, 211, 153, 0.12)', border: 'rgba(52, 211, 153, 0.45)', text: '#34d399', bib: 'Emerald Green' },
  { name: 'Team C', badge: '🔵', bg: 'rgba(56, 189, 248, 0.12)', border: 'rgba(56, 189, 248, 0.45)', text: '#38bdf8', bib: 'Electric Blue' },
  { name: 'Team D', badge: '🔴', bg: 'rgba(248, 113, 113, 0.12)', border: 'rgba(248, 113, 113, 0.45)', text: '#f87171', bib: 'Crimson Red' },
  { name: 'Team E', badge: '🟣', bg: 'rgba(192, 132, 252, 0.12)', border: 'rgba(192, 132, 252, 0.45)', text: '#c084fc', bib: 'Purple' },
  { name: 'Team F', badge: '🟠', bg: 'rgba(251, 146, 60, 0.12)', border: 'rgba(251, 146, 60, 0.45)', text: '#fb923c', bib: 'Orange' },
];

const getThemeForIndex = (i) => {
  const base = TEAM_THEMES[i % TEAM_THEMES.length];
  const letter = String.fromCharCode(65 + i);
  return {
    ...base,
    name: `Team ${letter}`
  };
};

export default function SquadLineupModal({ event, onClose, onUpdateEvent }) {
  const [currentEvent, setCurrentEvent] = useState(event);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPosition, setSelectedPosition] = useState('ALL');
  const [actionNotice, setActionNotice] = useState(null);
  const [viewMode, setViewMode] = useState('pitch'); // 'pitch' | 'roster' | 'teams'

  // Modal states for personal invitations & removals
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [removeTargetParticipant, setRemoveTargetParticipant] = useState(null);

  // Sync event on open and allow refresh
  const fetchLiveLineup = async () => {
    if (!currentEvent?.id) return;
    setIsLoading(true);
    try {
      const fresh = await adminApi.getEvent(currentEvent.id);
      if (fresh && fresh.id) {
        setCurrentEvent(fresh);
        if (onUpdateEvent) onUpdateEvent(fresh);
      }
    } catch (err) {
      console.warn('Failed to refresh squad lineup:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlayerInvited = (newParticipant) => {
    setCurrentEvent(prev => {
      const existing = prev.participants || [];
      const updatedParticipants = [
        newParticipant,
        ...existing.filter(p => (p.user_id || p.registration_id) !== (newParticipant.user_id || newParticipant.registration_id))
      ];
      const updated = {
        ...prev,
        participants: updatedParticipants,
        participant_count: updatedParticipants.length
      };
      if (onUpdateEvent) onUpdateEvent(updated);
      return updated;
    });
    setActionNotice(`${newParticipant.name} has been personally added to the game!`);
    setTimeout(() => setActionNotice(null), 3000);
  };

  const handleConfirmRemoveParticipant = async (eventId, participantId) => {
    await adminApi.removeParticipantFromEvent(eventId, participantId);
    setCurrentEvent(prev => {
      const existing = prev.participants || [];
      const target = existing.find(p => (p.user_id || p.registration_id) === participantId);
      const updatedParticipants = existing.filter(p => (p.user_id || p.registration_id) !== participantId);

      // Clean up team_allocations if this player was allocated on the tactical pitch
      let updatedAllocations = prev.team_allocations;
      if (updatedAllocations) {
        const cleaned = { ...updatedAllocations };
        let modified = false;
        Object.entries(cleaned).forEach(([k, v]) => {
          if (v && v.user_id === participantId) {
            delete cleaned[k];
            modified = true;
          }
        });
        if (modified) updatedAllocations = cleaned;
      }

      const updated = {
        ...prev,
        participants: updatedParticipants,
        participant_count: updatedParticipants.length,
        team_allocations: updatedAllocations
      };
      if (onUpdateEvent) onUpdateEvent(updated);
      setActionNotice(`${target?.name || 'Player'} removed from game. Spot reopened.`);
      setTimeout(() => setActionNotice(null), 3500);
      return updated;
    });
  };

  useEffect(() => {
    fetchLiveLineup();
  }, [event?.id]);

  const participants = currentEvent?.participants || [];
  const maxParticipants = currentEvent?.max_participants || 14;
  const teamsCount = Math.max(2, currentEvent?.teams_per_session || 2);
  const participantCount = participants.length;

  // Auto-distribute participants across teamsCount balancing tactical positions
  const distributedTeams = useMemo(() => {
    const teams = Array.from({ length: teamsCount }, (_, i) => ({
      index: i,
      theme: getThemeForIndex(i),
      players: []
    }));

    const posWeight = { GK: 1, DEF: 2, MID: 3, FWD: 4 };
    const sorted = [...participants].sort((a, b) => {
      const pA = posWeight[(a.position || '').toUpperCase()] || 5;
      const pB = posWeight[(b.position || '').toUpperCase()] || 5;
      return pA - pB;
    });

    sorted.forEach((player, idx) => {
      teams[idx % teamsCount].players.push(player);
    });

    return teams;
  }, [participants, teamsCount]);

  // Copy balanced teams to clipboard for WhatsApp/Match groups
  const handleCopyTeamsLineup = () => {
    if (participants.length === 0) {
      setActionNotice('No registered players to generate teams.');
      setTimeout(() => setActionNotice(null), 2500);
      return;
    }

    let text = `⚽ MATCH LINEUP: ${currentEvent?.title || 'FuZa Fixture'}\n`;
    if (currentEvent?.venue_name) text += `📍 Venue: ${currentEvent.venue_name}\n`;
    text += `👥 Format: ${teamsCount} Teams per Session (${participantCount}/${maxParticipants} registered)\n\n`;

    distributedTeams.forEach((t) => {
      text += `${t.theme.badge} ${t.theme.name} (${t.theme.bib}) [${t.players.length} Players]:\n`;
      if (t.players.length === 0) {
        text += `  (No players assigned yet)\n`;
      } else {
        t.players.forEach((p, idx) => {
          text += `  ${idx + 1}. ${p.name || 'Player'} - ${p.position || 'MID'}${p.username ? ` (@${p.username})` : ''}\n`;
        });
      }
      text += '\n';
    });

    navigator.clipboard.writeText(text.trim());
    setActionNotice(`Copied ${teamsCount} team rosters to clipboard!`);
    setTimeout(() => setActionNotice(null), 3000);
  };

  // Tactical breakdown
  const positionStats = useMemo(() => {
    const stats = { GK: 0, DEF: 0, MID: 0, FWD: 0, OTHER: 0 };
    participants.forEach(p => {
      const pos = (p.position || '').toUpperCase();
      if (stats[pos] !== undefined) {
        stats[pos]++;
      } else {
        stats.OTHER++;
      }
    });
    return stats;
  }, [participants]);

  // Filtered participants
  const filteredParticipants = useMemo(() => {
    return participants.filter((p) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesQuery =
        !q ||
        (p.name && p.name.toLowerCase().includes(q)) ||
        (p.username && p.username.toLowerCase().includes(q)) ||
        (p.phone && p.phone.toLowerCase().includes(q)) ||
        (p.email && p.email.toLowerCase().includes(q)) ||
        (p.emergency_contact_name && p.emergency_contact_name.toLowerCase().includes(q)) ||
        (p.emergency_contact_phone && p.emergency_contact_phone.toLowerCase().includes(q));

      const pos = (p.position || 'OTHER').toUpperCase();
      const matchesPosition =
        selectedPosition === 'ALL' ||
        (selectedPosition === 'OTHER' ? !['GK', 'DEF', 'MID', 'FWD'].includes(pos) : pos === selectedPosition);

      return matchesQuery && matchesPosition;
    });
  }, [participants, searchQuery, selectedPosition]);

  // Copy helper
  const handleCopy = (text, key, label) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setActionNotice(`${label} copied to clipboard!`);
    setTimeout(() => {
      setCopiedKey(null);
      setActionNotice(null);
    }, 2500);
  };

  // Copy all phone numbers for WhatsApp group / SMS broadcast
  const handleCopyAllPhones = () => {
    const phones = participants
      .map(p => p.phone)
      .filter(phone => !!phone && phone.trim().length > 0);

    if (phones.length === 0) {
      setActionNotice('No player phone numbers recorded yet.');
      setTimeout(() => setActionNotice(null), 2500);
      return;
    }

    const phoneText = phones.join(', ');
    navigator.clipboard.writeText(phoneText);
    setActionNotice(`Copied ${phones.length} player phone numbers!`);
    setTimeout(() => setActionNotice(null), 3000);
  };

  // Export full squad CSV for turf match records
  const handleExportCSV = () => {
    if (participants.length === 0) {
      setActionNotice('No participants registered to export.');
      setTimeout(() => setActionNotice(null), 2500);
      return;
    }

    const headers = [
      'Slot #',
      'Full Name',
      'Username',
      'Playing Position',
      'Player Phone',
      'Player Email',
      'Emergency Contact Name',
      'Emergency Contact Phone',
      'Registration Time',
      'Status'
    ];

    const rows = participants.map((p, idx) => [
      idx + 1,
      `"${(p.name || '').replace(/"/g, '""')}"`,
      `"${(p.username ? `@${p.username}` : '').replace(/"/g, '""')}"`,
      `"${p.position || 'Unassigned'}"`,
      `"${(p.phone || '').replace(/"/g, '""')}"`,
      `"${(p.email || '').replace(/"/g, '""')}"`,
      `"${(p.emergency_contact_name || '').replace(/"/g, '""')}"`,
      `"${(p.emergency_contact_phone || '').replace(/"/g, '""')}"`,
      `"${p.registered_at ? new Date(p.registered_at).toLocaleString('en-GB') : ''}"`,
      `"${p.status || 'Confirmed'}"`
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeTitle = (currentEvent.title || 'fixture').replace(/[^a-z0-9_-]/gi, '_').toLowerCase();
    link.setAttribute('href', url);
    link.setAttribute('download', `squad_lineup_${safeTitle}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setActionNotice('Squad Lineup CSV exported successfully!');
    setTimeout(() => setActionNotice(null), 3000);
  };

  const getInitials = (name, username) => {
    if (name && name.trim()) {
      const parts = name.trim().split(/\s+/);
      if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      return parts[0].slice(0, 2).toUpperCase();
    }
    if (username) return username.slice(0, 2).toUpperCase();
    return 'FZ';
  };

  const emptySpotsCount = Math.max(0, maxParticipants - participantCount);

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        background: 'rgba(0, 0, 0, 0.82)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '12px',
        animation: 'fadeIn 0.15s ease'
      }}
    >
      <div
        style={{
          background: 'linear-gradient(145deg, #184224 0%, #0f2c17 100%)',
          border: '1px solid rgba(236, 199, 46, 0.32)',
          borderRadius: '18px',
          width: '100%',
          maxWidth: '860px',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.75)',
          animation: 'slideUp 0.2s ease',
          overflow: 'hidden'
        }}
      >
        {/* Header Banner */}
        <div
          style={{
            padding: '18px 22px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
            background: 'rgba(0, 0, 0, 0.25)',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '16px'
          }}
        >
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '3px 10px',
                  borderRadius: '20px',
                  background: 'rgba(236, 199, 46, 0.15)',
                  border: '1px solid rgba(236, 199, 46, 0.35)',
                  color: 'var(--accent-gold)',
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase'
                }}
              >
                <Users size={12} />
                Squad Lineup Roster
              </span>

              <span
                style={{
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  color: participantCount >= maxParticipants ? '#f87171' : 'var(--accent-gold)',
                  background: 'rgba(0, 0, 0, 0.3)',
                  padding: '3px 8px',
                  borderRadius: '6px'
                }}
              >
                {participantCount} / {maxParticipants} Spots
              </span>

              <span
                style={{
                  fontSize: '0.74rem',
                  fontWeight: 800,
                  color: '#38bdf8',
                  background: 'rgba(56, 189, 248, 0.15)',
                  border: '1px solid rgba(56, 189, 248, 0.35)',
                  padding: '3px 9px',
                  borderRadius: '6px'
                }}
              >
                {teamsCount} Teams Session
              </span>
            </div>

            <h2
              style={{
                fontSize: 'clamp(1.2rem, 3.5vw, 1.5rem)',
                fontWeight: 800,
                color: 'var(--text-main)',
                letterSpacing: '-0.02em',
                lineHeight: 1.2
              }}
            >
              {currentEvent?.title || 'Fixture Lineup'}
            </h2>

            {/* Venue & Date Details */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '14px',
                marginTop: '8px',
                fontSize: '0.82rem',
                color: 'var(--text-muted)'
              }}
            >
              {currentEvent?.event_date && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <Calendar size={13} style={{ color: 'var(--accent-gold)' }} />
                  <span>
                    {new Date(currentEvent.event_date).toLocaleDateString('en-GB', {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric'
                    })}{' '}
                    •{' '}
                    {new Date(currentEvent.event_date).toLocaleTimeString('en-GB', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                </div>
              )}

              {currentEvent?.venue_name && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <MapPin size={13} style={{ color: 'var(--accent-gold)' }} />
                  <span style={{ maxWidth: '280px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {currentEvent.venue_name}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              onClick={() => setIsInviteModalOpen(true)}
              className="admin-btn-primary"
              title="Personally invite player to game without payment"
              style={{
                padding: '8px 14px',
                fontSize: '0.8rem',
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                borderRadius: '8px',
                boxShadow: '0 0 15px rgba(236, 199, 46, 0.25)'
              }}
            >
              <Sparkles size={14} />
              <span>Invite to Game (Free)</span>
            </button>

            <button
              onClick={fetchLiveLineup}
              disabled={isLoading}
              className="admin-btn-secondary"
              title="Refresh live squad roster"
              style={{ padding: '8px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <RefreshCw size={14} className={isLoading ? 'spinning' : ''} style={{ animation: isLoading ? 'spin 1s linear infinite' : 'none' }} />
              <span className="desktop-only">Refresh</span>
            </button>

            <button
              onClick={onClose}
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                color: 'var(--text-main)',
                borderRadius: '8px',
                width: '36px',
                height: '36px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Action Notice Banner */}
        {actionNotice && (
          <div
            style={{
              background: 'rgba(236, 199, 46, 0.16)',
              borderBottom: '1px solid rgba(236, 199, 46, 0.35)',
              color: 'var(--accent-gold)',
              padding: '8px 20px',
              fontSize: '0.82rem',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              animation: 'fadeIn 0.15s ease'
            }}
          >
            <Check size={14} />
            <span>{actionNotice}</span>
          </div>
        )}

        {/* Scrollable Content Container */}
        <div style={{ padding: '20px 22px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* Tactical Position Breakdown Pill Bar */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
              gap: '10px'
            }}
          >
            <div
              style={{
                background: 'rgba(0, 0, 0, 0.25)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '10px',
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}
            >
              <span style={{ fontSize: '0.78rem', color: 'var(--text-dim)', fontWeight: 600 }}>Total Registered</span>
              <span style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)' }}>
                {participantCount} <span style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>/ {maxParticipants}</span>
              </span>
            </div>

            <div
              style={{
                background: POSITION_COLORS.GK.bg,
                border: `1px solid ${POSITION_COLORS.GK.border}`,
                borderRadius: '10px',
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}
            >
              <span style={{ fontSize: '0.78rem', color: POSITION_COLORS.GK.text, fontWeight: 700 }}>GK (Goalkeepers)</span>
              <span style={{ fontSize: '1.05rem', fontWeight: 800, color: POSITION_COLORS.GK.text }}>{positionStats.GK}</span>
            </div>

            <div
              style={{
                background: POSITION_COLORS.DEF.bg,
                border: `1px solid ${POSITION_COLORS.DEF.border}`,
                borderRadius: '10px',
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}
            >
              <span style={{ fontSize: '0.78rem', color: POSITION_COLORS.DEF.text, fontWeight: 700 }}>DEF (Defenders)</span>
              <span style={{ fontSize: '1.05rem', fontWeight: 800, color: POSITION_COLORS.DEF.text }}>{positionStats.DEF}</span>
            </div>

            <div
              style={{
                background: POSITION_COLORS.MID.bg,
                border: `1px solid ${POSITION_COLORS.MID.border}`,
                borderRadius: '10px',
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}
            >
              <span style={{ fontSize: '0.78rem', color: POSITION_COLORS.MID.text, fontWeight: 700 }}>MID (Midfielders)</span>
              <span style={{ fontSize: '1.05rem', fontWeight: 800, color: POSITION_COLORS.MID.text }}>{positionStats.MID}</span>
            </div>

            <div
              style={{
                background: POSITION_COLORS.FWD.bg,
                border: `1px solid ${POSITION_COLORS.FWD.border}`,
                borderRadius: '10px',
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}
            >
              <span style={{ fontSize: '0.78rem', color: POSITION_COLORS.FWD.text, fontWeight: 700 }}>FWD (Forwards)</span>
              <span style={{ fontSize: '1.05rem', fontWeight: 800, color: POSITION_COLORS.FWD.text }}>{positionStats.FWD}</span>
            </div>
          </div>

          {/* View Mode Switcher: Teams vs Full Squad Contacts vs Rosters List */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              background: 'rgba(0, 0, 0, 0.32)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '12px',
              padding: '8px 12px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setViewMode('pitch')}
                style={{
                  padding: '7px 14px',
                  borderRadius: '8px',
                  fontSize: '0.8rem',
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: viewMode === 'pitch' ? '#d4f932' : 'rgba(255, 255, 255, 0.05)',
                  color: viewMode === 'pitch' ? '#0d2615' : 'var(--text-muted)',
                  border: viewMode === 'pitch' ? '1.5px solid #d4f932' : '1px solid rgba(255, 255, 255, 0.1)',
                  boxShadow: viewMode === 'pitch' ? '0 0 14px rgba(212, 249, 50, 0.35)' : 'none',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <Shield size={14} /> Teams
              </button>

              <button
                type="button"
                onClick={() => setViewMode('roster')}
                style={{
                  padding: '7px 14px',
                  borderRadius: '8px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: viewMode === 'roster' ? 'var(--accent-gold)' : 'rgba(255, 255, 255, 0.05)',
                  color: viewMode === 'roster' ? '#0f2c17' : 'var(--text-muted)',
                  border: viewMode === 'roster' ? '1px solid var(--accent-gold)' : '1px solid rgba(255, 255, 255, 0.1)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <Users size={14} /> Squad Contacts ({participants.length})
              </button>

              <button
                type="button"
                onClick={() => setViewMode('teams')}
                style={{
                  padding: '7px 14px',
                  borderRadius: '8px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: viewMode === 'teams' ? 'var(--accent-gold)' : 'rgba(255, 255, 255, 0.05)',
                  color: viewMode === 'teams' ? '#0f2c17' : 'var(--text-muted)',
                  border: viewMode === 'teams' ? '1px solid var(--accent-gold)' : '1px solid rgba(255, 255, 255, 0.1)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <Users size={14} /> Rosters List ({teamsCount})
              </button>
            </div>

            {viewMode === 'teams' && (
              <button
                onClick={handleCopyTeamsLineup}
                className="admin-btn-primary"
                style={{
                  padding: '6px 12px',
                  fontSize: '0.78rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
                title="Copy formatted teams breakdown to clipboard for WhatsApp"
              >
                <Copy size={13} /> Copy Teams for WhatsApp
              </button>
            )}
          </div>

          {viewMode === 'pitch' ? (
            <TacticalPitchAllocation
              event={currentEvent}
              onSaveAllocations={async (newAllocations) => {
                const updated = { ...currentEvent, team_allocations: newAllocations };
                setCurrentEvent(updated);
                if (onUpdateEvent) onUpdateEvent(updated);
                try {
                  await adminApi.updateEvent(currentEvent.id, { team_allocations: newAllocations });
                } catch (err) {
                  console.warn('Backend update error / local saved:', err);
                }
              }}
              onUpdateEvent={(updated) => {
                setCurrentEvent(updated);
                if (onUpdateEvent) onUpdateEvent(updated);
              }}
            />
          ) : viewMode === 'teams' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{
                fontSize: '0.82rem',
                color: 'var(--text-muted)',
                background: 'rgba(236, 199, 46, 0.08)',
                border: '1px solid rgba(236, 199, 46, 0.22)',
                borderRadius: '10px',
                padding: '12px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px'
              }}>
                <Shield size={18} style={{ color: 'var(--accent-gold)', flexShrink: 0 }} />
                <span>
                  Showing <strong>{teamsCount} Teams</strong> session format (~{Math.floor(maxParticipants / teamsCount)} players target per team). Registered squad members are automatically balanced by position (GK, DEF, MID, FWD).
                </span>
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
                gap: '14px'
              }}>
                {distributedTeams.map((team) => (
                  <div
                    key={team.index}
                    style={{
                      background: 'rgba(18, 51, 28, 0.75)',
                      border: `1.5px solid ${team.theme.border}`,
                      borderRadius: '14px',
                      padding: '16px 18px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                      boxShadow: '0 4px 14px rgba(0, 0, 0, 0.25)'
                    }}
                  >
                    {/* Team Header */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingBottom: '10px',
                      borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '1.25rem' }}>{team.theme.badge}</span>
                        <div>
                          <div style={{ fontSize: '1rem', fontWeight: 800, color: team.theme.text }}>
                            {team.theme.name}
                          </div>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-dim)' }}>
                            {team.theme.bib}
                          </div>
                        </div>
                      </div>

                      <span style={{
                        fontSize: '0.76rem',
                        fontWeight: 800,
                        color: team.theme.text,
                        background: team.theme.bg,
                        border: `1px solid ${team.theme.border}`,
                        padding: '3px 8px',
                        borderRadius: '6px'
                      }}>
                        {team.players.length} Players
                      </span>
                    </div>

                    {/* Team Player List */}
                    {team.players.length === 0 ? (
                      <div style={{ padding: '24px 12px', textAlign: 'center', color: 'var(--text-dim)', fontSize: '0.82rem' }}>
                        No players assigned to this team yet.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {team.players.map((p, pIdx) => {
                          const posKey = (p.position || '').toUpperCase();
                          const posTheme = POSITION_COLORS[posKey] || {
                            bg: 'rgba(255, 255, 255, 0.1)',
                            border: 'rgba(255, 255, 255, 0.2)',
                            text: 'var(--text-muted)',
                            label: p.position || 'Player'
                          };

                          return (
                            <div
                              key={p.user_id || pIdx}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                background: 'rgba(0, 0, 0, 0.2)',
                                border: '1px solid rgba(255, 255, 255, 0.08)',
                                borderRadius: '8px',
                                padding: '8px 10px'
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                                <span style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--text-dim)', width: '18px' }}>
                                  #{pIdx + 1}
                                </span>
                                <div style={{
                                  width: '30px',
                                  height: '30px',
                                  borderRadius: '8px',
                                  overflow: 'hidden',
                                  background: 'rgba(0, 0, 0, 0.3)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: '0.75rem',
                                  fontWeight: 800,
                                  color: 'var(--accent-gold)'
                                }}>
                                  {p.display_picture_url ? (
                                    <img src={p.display_picture_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                  ) : (
                                    getInitials(p.name, p.username)
                                  )}
                                </div>
                                <div>
                                  <div style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--text-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {p.name || 'Anonymous Player'}
                                  </div>
                                  {p.username && (
                                    <div style={{ fontSize: '0.72rem', color: 'var(--accent-gold)' }}>
                                      @{p.username}
                                    </div>
                                  )}
                                </div>
                              </div>

                              <span style={{
                                fontSize: '0.7rem',
                                fontWeight: 800,
                                color: posTheme.text,
                                background: posTheme.bg,
                                border: `1px solid ${posTheme.border}`,
                                padding: '3px 8px',
                                borderRadius: '6px'
                              }}>
                                {posTheme.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* Quick Action Tools Bar */}
              <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              background: 'rgba(0, 0, 0, 0.22)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '12px',
              padding: '12px 16px'
            }}
          >
            {/* Search Input */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                borderRadius: '8px',
                padding: '7px 12px',
                flex: '1 1 240px'
              }}
            >
              <Search size={15} style={{ color: 'var(--text-dim)' }} />
              <input
                type="text"
                placeholder="Search player, @username, phone, or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  color: 'var(--text-main)',
                  fontSize: '0.82rem',
                  width: '100%'
                }}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  style={{ background: 'transparent', color: 'var(--text-dim)', padding: 0 }}
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Position Filter Tabs */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              {['ALL', 'GK', 'DEF', 'MID', 'FWD'].map((pos) => {
                const isActive = selectedPosition === pos;
                return (
                  <button
                    key={pos}
                    onClick={() => setSelectedPosition(pos)}
                    style={{
                      padding: '5px 10px',
                      borderRadius: '6px',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      background: isActive ? 'var(--accent-gold)' : 'rgba(255, 255, 255, 0.06)',
                      color: isActive ? '#0f2c17' : 'var(--text-muted)',
                      border: isActive ? '1px solid var(--accent-gold)' : '1px solid rgba(255, 255, 255, 0.1)'
                    }}
                  >
                    {pos}
                  </button>
                );
              })}
            </div>

            {/* Quick Actions (Copy Phones, Export CSV) */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button
                onClick={handleCopyAllPhones}
                className="admin-btn-secondary"
                style={{ padding: '7px 12px', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                title="Copy all player phone numbers for WhatsApp/SMS group"
              >
                <Copy size={13} />
                <span>Copy Phones</span>
              </button>

              <button
                onClick={handleExportCSV}
                className="admin-btn-secondary"
                style={{ padding: '7px 12px', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                title="Download complete lineup CSV for matchday safety records"
              >
                <Download size={13} />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          {/* Squad Roster List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {filteredParticipants.length === 0 && participants.length === 0 && (
              <div
                style={{
                  textAlign: 'center',
                  padding: '40px 16px',
                  background: 'rgba(0, 0, 0, 0.2)',
                  borderRadius: '12px',
                  border: '1px dashed rgba(255, 255, 255, 0.15)'
                }}
              >
                <Users size={36} style={{ color: 'var(--text-dim)', margin: '0 auto 12px', opacity: 0.5 }} />
                <h4 style={{ fontSize: '1rem', color: 'var(--text-main)', marginBottom: '4px' }}>No Players Registered Yet</h4>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Share the fixture link with community members to start filling up the squad.
                </p>
              </div>
            )}

            {filteredParticipants.length === 0 && participants.length > 0 && (
              <div
                style={{
                  textAlign: 'center',
                  padding: '30px 16px',
                  background: 'rgba(0, 0, 0, 0.2)',
                  borderRadius: '12px',
                  color: 'var(--text-dim)'
                }}
              >
                <Search size={28} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
                <p style={{ fontSize: '0.85rem' }}>No players match your search filter "{searchQuery}".</p>
              </div>
            )}

            {filteredParticipants.map((player, idx) => {
              const posKey = (player.position || '').toUpperCase();
              const posTheme = POSITION_COLORS[posKey] || {
                bg: 'rgba(255, 255, 255, 0.1)',
                border: 'rgba(255, 255, 255, 0.2)',
                text: 'var(--text-muted)',
                label: player.position || 'Player'
              };

              const slotNum = idx + 1;
              const phoneKey = `phone-${player.user_id || idx}`;
              const emailKey = `email-${player.user_id || idx}`;

              return (
                <div
                  key={player.user_id || idx}
                  style={{
                    background: 'rgba(18, 51, 28, 0.72)',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    borderRadius: '14px',
                    padding: '16px 18px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)',
                    transition: 'border-color 0.2s ease'
                  }}
                >
                  {/* Top Bar: Slot, Avatar, Identity, Position, Status */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '12px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0, flex: 1 }}>
                      {/* Slot Number Pill */}
                      <span
                        style={{
                          background: 'rgba(236, 199, 46, 0.15)',
                          border: '1px solid rgba(236, 199, 46, 0.35)',
                          color: 'var(--accent-gold)',
                          fontWeight: 800,
                          fontSize: '0.78rem',
                          padding: '4px 8px',
                          borderRadius: '8px',
                          letterSpacing: '0.02em',
                          flexShrink: 0
                        }}
                      >
                        #{slotNum}
                      </span>

                      {/* Avatar */}
                      <div
                        style={{
                          width: '44px',
                          height: '44px',
                          borderRadius: '12px',
                          overflow: 'hidden',
                          background: 'rgba(0, 0, 0, 0.35)',
                          border: '1px solid rgba(255, 255, 255, 0.15)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}
                      >
                        {player.display_picture_url ? (
                          <img
                            src={player.display_picture_url}
                            alt={player.name || player.username}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            onError={(e) => {
                              e.target.style.display = 'none';
                              e.target.parentElement.innerText = getInitials(player.name, player.username);
                            }}
                          />
                        ) : (
                          <span style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--accent-gold)' }}>
                            {getInitials(player.name, player.username)}
                          </span>
                        )}
                      </div>

                      {/* Name & Username */}
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span
                            style={{
                              fontWeight: 800,
                              color: 'var(--text-main)',
                              fontSize: '1rem',
                              lineHeight: 1.2
                            }}
                          >
                            {player.name || 'Anonymous Player'}
                          </span>
                          {player.username && (
                            <span
                              style={{
                                fontSize: '0.8rem',
                                color: 'var(--accent-gold)',
                                fontWeight: 600
                              }}
                            >
                              @{player.username}
                            </span>
                          )}
                        </div>

                        {/* Registration Timestamp */}
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', marginTop: '3px' }}>
                          Registered:{' '}
                          {player.registered_at
                            ? new Date(player.registered_at).toLocaleString('en-GB', {
                                day: 'numeric',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit'
                              })
                            : 'Confirmed'}
                        </div>
                      </div>
                    </div>

                    {/* Position & Status Badges and Actions */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0, flexWrap: 'wrap' }}>
                      {(player.is_invited || (player.user_id && player.user_id.startsWith('guest_'))) && (
                        <span
                          style={{
                            background: 'rgba(236, 199, 46, 0.18)',
                            border: '1px solid rgba(236, 199, 46, 0.45)',
                            color: 'var(--accent-gold)',
                            padding: '4px 10px',
                            borderRadius: '8px',
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            letterSpacing: '0.02em'
                          }}
                          title="Personally invited by Admin (Complimentary waived entry)"
                        >
                          <Sparkles size={12} />
                          VIP Free Entry
                        </span>
                      )}

                      <span
                        style={{
                          background: posTheme.bg,
                          border: `1px solid ${posTheme.border}`,
                          color: posTheme.text,
                          padding: '4px 10px',
                          borderRadius: '8px',
                          fontSize: '0.75rem',
                          fontWeight: 800,
                          letterSpacing: '0.03em',
                          textTransform: 'uppercase'
                        }}
                      >
                        {posTheme.label}
                      </span>

                      <span
                        style={{
                          background: 'rgba(34, 197, 94, 0.15)',
                          border: '1px solid rgba(34, 197, 94, 0.35)',
                          color: '#4ade80',
                          padding: '4px 8px',
                          borderRadius: '8px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        <UserCheck size={12} />
                        {player.status || 'Confirmed'}
                      </span>

                      {/* Remove from Game Button */}
                      <button
                        type="button"
                        onClick={() => setRemoveTargetParticipant(player)}
                        style={{
                          background: 'rgba(239, 68, 68, 0.12)',
                          border: '1px solid rgba(239, 68, 68, 0.35)',
                          color: '#f87171',
                          padding: '4px 10px',
                          borderRadius: '8px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '5px',
                          transition: 'all 0.15s ease'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = '#ef4444';
                          e.currentTarget.style.color = '#fff';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'rgba(239, 68, 68, 0.12)';
                          e.currentTarget.style.color = '#f87171';
                        }}
                        title="Remove player from this game fixture"
                      >
                        <UserMinus size={13} />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>

                  {/* Contact & Emergency Information Grid */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                      gap: '10px',
                      background: 'rgba(0, 0, 0, 0.22)',
                      borderRadius: '10px',
                      padding: '12px 14px',
                      border: '1px solid rgba(255, 255, 255, 0.06)'
                    }}
                  >
                    {/* Direct Contact Details */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'var(--text-dim)', fontWeight: 700, letterSpacing: '0.04em' }}>
                        Player Contact
                      </span>

                      {/* Phone */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', fontSize: '0.82rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)' }}>
                          <Phone size={13} style={{ color: 'var(--accent-gold)' }} />
                          {player.phone ? (
                            <a
                              href={`tel:${player.phone}`}
                              style={{ color: 'var(--text-main)', textDecoration: 'none', fontWeight: 600 }}
                            >
                              {player.phone}
                            </a>
                          ) : (
                            <span style={{ color: 'var(--text-dim)', fontStyle: 'italic' }}>No phone recorded</span>
                          )}
                        </div>

                        {player.phone && (
                          <button
                            onClick={() => handleCopy(player.phone, phoneKey, 'Phone number')}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: copiedKey === phoneKey ? 'var(--accent-gold)' : 'var(--text-dim)',
                              padding: '2px 4px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '3px',
                              fontSize: '0.72rem'
                            }}
                            title="Copy phone"
                          >
                            {copiedKey === phoneKey ? <Check size={12} /> : <Copy size={12} />}
                          </button>
                        )}
                      </div>

                      {/* Email */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', fontSize: '0.82rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', overflow: 'hidden' }}>
                          <Mail size={13} style={{ color: 'var(--accent-gold)', flexShrink: 0 }} />
                          {player.email ? (
                            <a
                              href={`mailto:${player.email}`}
                              style={{
                                color: 'var(--text-main)',
                                textDecoration: 'none',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap'
                              }}
                            >
                              {player.email}
                            </a>
                          ) : (
                            <span style={{ color: 'var(--text-dim)', fontStyle: 'italic' }}>No email provided</span>
                          )}
                        </div>

                        {player.email && (
                          <button
                            onClick={() => handleCopy(player.email, emailKey, 'Email')}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: copiedKey === emailKey ? 'var(--accent-gold)' : 'var(--text-dim)',
                              padding: '2px 4px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '3px',
                              fontSize: '0.72rem'
                            }}
                            title="Copy email"
                          >
                            {copiedKey === emailKey ? <Check size={12} /> : <Copy size={12} />}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Safety & Emergency Contact Details */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <ShieldAlert size={12} style={{ color: '#f59e0b' }} />
                        <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: '#f59e0b', fontWeight: 700, letterSpacing: '0.04em' }}>
                          Safety & Emergency Contact
                        </span>
                      </div>

                      <div style={{ fontSize: '0.82rem' }}>
                        {player.emergency_contact_name || player.emergency_contact_phone ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                              {player.emergency_contact_name || 'Emergency Contact'}
                            </div>
                            {player.emergency_contact_phone ? (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <Phone size={12} style={{ color: '#f59e0b' }} />
                                <a
                                  href={`tel:${player.emergency_contact_phone}`}
                                  style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '0.8rem' }}
                                >
                                  {player.emergency_contact_phone}
                                </a>
                              </div>
                            ) : (
                              <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem', fontStyle: 'italic' }}>
                                Phone pending
                              </span>
                            )}
                          </div>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-dim)', fontStyle: 'italic', fontSize: '0.78rem' }}>
                            <AlertCircle size={13} style={{ opacity: 0.6 }} />
                            <span>Emergency details not registered</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Empty Spot Placeholders */}
            {selectedPosition === 'ALL' && !searchQuery && emptySpotsCount > 0 && (
              <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Available Open Spots ({emptySpotsCount})
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                    gap: '10px'
                  }}
                >
                  {Array.from({ length: emptySpotsCount }).map((_, i) => {
                    const spotIndex = participantCount + i + 1;
                    return (
                      <div
                        key={spotIndex}
                        style={{
                          background: 'rgba(0, 0, 0, 0.18)',
                          border: '1px dashed rgba(255, 255, 255, 0.12)',
                          borderRadius: '10px',
                          padding: '12px 14px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          color: 'var(--text-dim)'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span
                            style={{
                              background: 'rgba(255, 255, 255, 0.05)',
                              padding: '2px 6px',
                              borderRadius: '4px',
                              fontSize: '0.72rem',
                              fontWeight: 700
                            }}
                          >
                            #{spotIndex}
                          </span>
                          <span style={{ fontSize: '0.82rem', fontWeight: 500 }}>Awaiting Player</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsInviteModalOpen(true)}
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            color: 'var(--accent-gold)',
                            background: 'rgba(236, 199, 46, 0.12)',
                            border: '1px solid rgba(236, 199, 46, 0.3)',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            transition: 'all 0.15s ease'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = 'var(--accent-gold)';
                            e.currentTarget.style.color = '#0e2917';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = 'rgba(236, 199, 46, 0.12)';
                            e.currentTarget.style.color = 'var(--accent-gold)';
                          }}
                          title="Personally invite player to this spot"
                        >
                          <UserPlus size={11} />
                          <span>Invite</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div
          style={{
            padding: '14px 22px',
            borderTop: '1px solid rgba(255, 255, 255, 0.1)',
            background: 'rgba(0, 0, 0, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px'
          }}
        >
          <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>
            Showing {filteredParticipants.length} of {participantCount} players registered
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              onClick={handleExportCSV}
              className="admin-btn-secondary"
              style={{ padding: '8px 14px', fontSize: '0.82rem' }}
            >
              <Download size={14} /> Export CSV
            </button>

            <button
              onClick={onClose}
              className="admin-btn-primary"
              style={{ padding: '8px 18px', fontSize: '0.82rem' }}
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {/* Personally Invite Player Modal (Free Entry) */}
      {isInviteModalOpen && (
        <InvitePlayerModal
          event={currentEvent}
          onPlayerAdded={handlePlayerInvited}
          onClose={() => setIsInviteModalOpen(false)}
        />
      )}

      {/* Remove Player from Game Confirmation Modal */}
      {removeTargetParticipant && (
        <RemoveParticipantModal
          event={currentEvent}
          participant={removeTargetParticipant}
          onConfirmRemove={handleConfirmRemoveParticipant}
          onClose={() => setRemoveTargetParticipant(null)}
        />
      )}
    </div>
  );
}
