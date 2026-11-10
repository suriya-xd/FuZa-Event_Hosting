import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, Calendar, MapPin, Wallet, Users, Shield, LayoutGrid, Sparkles, Share2, Check,
  RefreshCw, Pencil, XCircle, Trash2, Search, X, Copy, Download, Phone, Mail, ShieldAlert,
  UserMinus, UserPlus, AlertCircle, ExternalLink
} from 'lucide-react';
import { adminApi, USER_APP_URL } from '../lib/api';
import { avatarUrl } from '../lib/avatar';
import { formatDateTime, formatPrice } from '../lib/format';
import { linkClickHandler, navigate } from '../lib/router';
import TacticalPitchAllocation from '../components/TacticalPitchAllocation';
import InvitePlayerModal from '../components/InvitePlayerModal';
import RemoveParticipantModal from '../components/RemoveParticipantModal';
import EditEventModal from '../components/EditEventModal';
import CancelEventModal from '../components/CancelEventModal';
import DeleteEventModal from '../components/DeleteEventModal';

const POSITIONS = {
  GK: { label: 'Goalkeeper', short: 'GK', color: '#ECC72E' },
  DEF: { label: 'Defender', short: 'DEF', color: '#38bdf8' },
  MID: { label: 'Midfielder', short: 'MID', color: '#34d399' },
  FWD: { label: 'Forward', short: 'FWD', color: '#f87171' },
};
// Profiles store the full name ("Forward"); older rows use the short code.
const POSITION_KEYS = { GOALKEEPER: 'GK', DEFENDER: 'DEF', MIDFIELDER: 'MID', FORWARD: 'FWD' };
const positionKey = (p) => {
  const raw = (p?.position || '').toUpperCase();
  return POSITIONS[raw] ? raw : POSITION_KEYS[raw] || null;
};

const TEAM_THEMES = [
  { badge: '🟡', color: '#d4f932', bib: 'Volt Yellow' },
  { badge: '🟢', color: '#34d399', bib: 'Emerald Green' },
  { badge: '🔵', color: '#38bdf8', bib: 'Electric Blue' },
  { badge: '🔴', color: '#f87171', bib: 'Crimson Red' },
  { badge: '🟣', color: '#c084fc', bib: 'Purple' },
  { badge: '🟠', color: '#fb923c', bib: 'Orange' },
];
const teamTheme = (i) => ({ ...TEAM_THEMES[i % TEAM_THEMES.length], name: `Team ${String.fromCharCode(65 + i)}` });

const SECTIONS = [
  { id: 'pitch', label: 'Pitch', short: 'Pitch', icon: LayoutGrid },
  { id: 'teams', label: 'Teams', short: 'Teams', icon: Shield },
  { id: 'players', label: 'Players', short: 'Players', icon: Users },
  { id: 'invite', label: 'Invite & Passes', short: 'Invite', icon: Sparkles },
];

const participantId = (p) => p.user_id || p.registration_id;
const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

function initialSection() {
  const hash = typeof window !== 'undefined' ? window.location.hash.slice(1) : '';
  return SECTIONS.some((s) => s.id === hash) ? hash : 'pitch';
}

export default function FixturePage({ eventId, initialEvent, onEventChange, onEditEvent, onCancelEvent, onDeleteEvent }) {
  const [event, setEvent] = useState(initialEvent || null);
  const [status, setStatus] = useState(initialEvent ? 'ready' : 'loading'); // loading | ready | missing
  const [isRefreshing, setIsRefreshing] = useState(false);
  // The dashboard's copy of a fixture has counts but no roster; sections wait for the full fixture.
  const [rosterLoaded, setRosterLoaded] = useState(false);
  const [section, setSection] = useState(initialSection);
  const [notice, setNotice] = useState(null); // { text, tone: 'ok' | 'error' }

  const [editing, setEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelResult, setCancelResult] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [removeTarget, setRemoveTarget] = useState(null);
  const noticeTimer = useRef(null);

  const flash = (text, tone = 'ok') => {
    setNotice({ text, tone });
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(null), tone === 'error' ? 5000 : 3000);
  };
  useEffect(() => () => window.clearTimeout(noticeTimer.current), []);

  const applyUpdate = (updated) => {
    setEvent(updated);
    if (onEventChange) onEventChange(updated);
  };

  const refresh = async () => {
    setIsRefreshing(true);
    const fresh = await adminApi.getEvent(eventId);
    setIsRefreshing(false);
    if (fresh && fresh.id) {
      applyUpdate(fresh);
      setStatus('ready');
      setRosterLoaded(true);
    } else {
      setStatus((s) => (s === 'loading' ? 'missing' : s));
    }
  };

  useEffect(() => {
    refresh();
  }, [eventId]);

  const goToSection = (id) => {
    setSection(id);
    window.history.replaceState({}, '', `${window.location.pathname}#${id}`);
  };

  if (status === 'loading') {
    return (
      <div className="admin-page-container fixture-page">
        <BackLink />
        <div className="admin-card fixture-empty"><RefreshCw size={22} className="spin" /> Loading fixture…</div>
      </div>
    );
  }

  if (status === 'missing' || !event) {
    return (
      <div className="admin-page-container fixture-page">
        <BackLink />
        <div className="admin-card fixture-empty">
          <AlertCircle size={28} />
          <strong>Fixture not found</strong>
          <span>It may have been deleted, or the link is wrong.</span>
        </div>
      </div>
    );
  }

  const participants = event.participants || [];
  const max = event.max_participants || 14;
  const count = participants.length || event.participant_count || 0;
  const isPast = new Date(event.event_date) < new Date();
  const editable = !event.is_cancelled;
  const shareUrl = `${USER_APP_URL}/event/${event.share_slug || event.id}`;

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      flash('Fixture link copied to clipboard.');
    } catch {
      flash(shareUrl);
    }
  };

  const handleSaveEdit = async (updateData) => {
    setIsSaving(true);
    try {
      const updated = await onEditEvent(event.id, updateData);
      applyUpdate({ ...event, ...updateData, ...(updated || {}) });
      setEditing(false);
      flash('Fixture details saved.');
    } catch (err) {
      flash(err.message || 'Could not save changes.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmCancel = async () => {
    setIsCancelling(true);
    try {
      const result = await onCancelEvent(event.id);
      setCancelResult(result);
      applyUpdate({ ...event, is_cancelled: true });
    } catch (err) {
      setCancelling(false);
      flash(err.message || 'Could not cancel this fixture.', 'error');
    } finally {
      setIsCancelling(false);
    }
  };

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    try {
      await onDeleteEvent(event.id);
      navigate('/');
    } catch (err) {
      setDeleting(false);
      flash(err.message || 'Could not delete this fixture.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const handlePlayerAdded = (player) => {
    const rest = participants.filter((p) => participantId(p) !== participantId(player));
    const updatedParticipants = [player, ...rest];
    applyUpdate({ ...event, participants: updatedParticipants, participant_count: updatedParticipants.length });
    flash(`${player.name} added to the game.`);
  };

  const handleRemove = async (eventIdArg, pid) => {
    await adminApi.removeParticipantFromEvent(eventIdArg, pid);
    const removed = participants.find((p) => participantId(p) === pid);
    const updatedParticipants = participants.filter((p) => participantId(p) !== pid);
    const allocations = { ...(event.team_allocations || {}) };
    Object.keys(allocations).forEach((k) => {
      if (allocations[k]?.user_id === pid) delete allocations[k];
    });
    applyUpdate({
      ...event,
      participants: updatedParticipants,
      participant_count: updatedParticipants.length,
      team_allocations: allocations,
    });
    flash(`${removed?.name || 'Player'} removed. Spot reopened.`);
  };

  // Resolves only once the server has stored the lineup; throws otherwise so the pitch can say so.
  const saveAllocations = async (allocations) => {
    const saved = await adminApi.updateEvent(event.id, { team_allocations: allocations });
    if (!saved) {
      flash('Could not save the lineup. Please try again.', 'error');
      throw new Error('Could not save the lineup. Please try again.');
    }
    applyUpdate({ ...event, ...saved, team_allocations: saved.team_allocations || allocations });
    flash('Lineup saved. Signed-in players now see it on the fixture page.');
  };

  return (
    <div className="admin-page-container fixture-page">
      <BackLink />

      {/* Header */}
      <section className="admin-card fixture-hero">
        <div className="fixture-chips">
          <StatusChip event={event} count={count} max={max} isPast={isPast} />
          <span className="fixture-chip fixture-chip--blue">{event.game_format || '5v5'}</span>
          <span className="fixture-chip">{event.teams_per_session || 2} teams</span>
        </div>

        <h1 className="fixture-title">{event.title}</h1>

        <dl className="fixture-meta">
          <MetaItem icon={Calendar} label="Kick-off" value={formatDateTime(event.event_date)} />
          <MetaItem
            icon={MapPin}
            label="Venue"
            value={event.venue_name}
            sub={event.venue_address}
          />
          <MetaItem icon={Wallet} label="Entry" value={formatPrice(event.cost_cents)} />
          <MetaItem icon={Users} label="Squad" value={`${count} / ${max} players`} />
        </dl>

        <div className="fixture-fill" aria-label={`${count} of ${max} spots filled`}>
          <div style={{ width: `${Math.min(100, (count / max) * 100)}%` }} />
        </div>

        <div className="fixture-actions">
          {editable && (
            <button type="button" className="admin-btn-primary fixture-actions__primary" onClick={() => goToSection('invite')}>
              <UserPlus size={16} /> Invite player
            </button>
          )}
          <button type="button" className="admin-btn-secondary" onClick={handleShare}>
            <Share2 size={15} /> Share link
          </button>
          <a className="admin-btn-secondary" href={shareUrl} target="_blank" rel="noopener noreferrer">
            <ExternalLink size={15} /> Player view
          </a>
          <button type="button" className="admin-btn-secondary" onClick={refresh} disabled={isRefreshing}>
            <RefreshCw size={15} className={isRefreshing ? 'spin' : ''} /> Refresh
          </button>
          {editable && (
            <button type="button" className="admin-btn-secondary" onClick={() => setEditing(true)}>
              <Pencil size={15} /> Edit
            </button>
          )}
          {editable && (
            <button type="button" className="admin-btn-secondary fixture-btn--warn" onClick={() => setCancelling(true)}>
              <XCircle size={15} /> Cancel fixture
            </button>
          )}
          <button type="button" className="admin-btn-secondary fixture-btn--danger" onClick={() => setDeleting(true)}>
            <Trash2 size={15} /> Delete
          </button>
        </div>
      </section>

      {notice && (
        <div className={`fixture-notice fixture-notice--${notice.tone}`} role="status">
          {notice.tone === 'error' ? <AlertCircle size={15} /> : <Check size={15} />}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Section tabs */}
      <nav className="fixture-tabs" aria-label="Fixture sections">
        {SECTIONS.filter((s) => editable || s.id !== 'invite').map(({ id, label, short, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className={`fixture-tab${section === id ? ' is-active' : ''}`}
            aria-current={section === id ? 'page' : undefined}
            onClick={() => goToSection(id)}
          >
            <Icon size={16} />
            <span className="fixture-tab__label">{label}</span>
            <span className="fixture-tab__short">{short}</span>
            {id === 'players' && <span className="fixture-tab__count">{count}</span>}
          </button>
        ))}
      </nav>

      <div className="fixture-section">
        {!rosterLoaded && (
          <div className="admin-card fixture-empty"><RefreshCw size={20} className="spin" /> Loading players…</div>
        )}
        {rosterLoaded && section === 'pitch' && (
          <TacticalPitchAllocation
            event={event}
            onSaveAllocations={saveAllocations}
            onUpdateEvent={applyUpdate}
          />
        )}

        {rosterLoaded && section === 'teams' && <TeamsSection event={event} participants={participants} onFlash={flash} />}

        {rosterLoaded && section === 'players' && (
          <PlayersSection
            event={event}
            participants={participants}
            max={max}
            canInvite={editable}
            onInvite={() => goToSection('invite')}
            onRemove={setRemoveTarget}
            onFlash={flash}
          />
        )}

        {rosterLoaded && section === 'invite' && editable && (
          <InvitePlayerModal inline event={event} onPlayerAdded={handlePlayerAdded} />
        )}
      </div>

      {editing && (
        <EditEventModal event={event} onSave={handleSaveEdit} onClose={() => setEditing(false)} isSaving={isSaving} />
      )}
      {cancelling && (
        <CancelEventModal
          event={event}
          onConfirm={handleConfirmCancel}
          onClose={() => { setCancelling(false); setCancelResult(null); }}
          isCancelling={isCancelling}
          cancelResult={cancelResult}
        />
      )}
      {deleting && (
        <DeleteEventModal event={event} onConfirm={handleConfirmDelete} onClose={() => setDeleting(false)} isDeleting={isDeleting} />
      )}
      {removeTarget && (
        <RemoveParticipantModal
          event={event}
          participant={removeTarget}
          onConfirmRemove={handleRemove}
          onClose={() => setRemoveTarget(null)}
        />
      )}
    </div>
  );
}

function BackLink() {
  return (
    <a href="/" onClick={linkClickHandler('/')} className="fixture-back">
      <ArrowLeft size={16} /> All fixtures
    </a>
  );
}

function StatusChip({ event, count, max, isPast }) {
  if (event.is_cancelled) return <span className="fixture-chip fixture-chip--purple">Cancelled</span>;
  if (isPast) return <span className="fixture-chip fixture-chip--muted">Played</span>;
  if (count >= max) return <span className="fixture-chip fixture-chip--red">Full</span>;
  return <span className="fixture-chip fixture-chip--gold">Open · {max - count} spots left</span>;
}

function MetaItem({ icon: Icon, label, value, sub }) {
  return (
    <div className="fixture-meta__item">
      <Icon size={16} />
      <div>
        <dt>{label}</dt>
        <dd>{value || '—'}</dd>
        {sub && <dd className="fixture-meta__sub">{sub}</dd>}
      </div>
    </div>
  );
}

function PositionTag({ player }) {
  const key = positionKey(player);
  const pos = key ? POSITIONS[key] : null;
  return (
    <span className="fixture-pos" style={pos ? { color: pos.color, borderColor: `${pos.color}66`, background: `${pos.color}1f` } : undefined}>
      {pos ? pos.short : player.position || 'Player'}
    </span>
  );
}

function TeamsSection({ event, participants, onFlash }) {
  const teamsCount = Math.max(2, event.teams_per_session || 2);

  const teams = useMemo(() => {
    const out = Array.from({ length: teamsCount }, (_, i) => ({ index: i, theme: teamTheme(i), players: [] }));
    const weight = { GK: 1, DEF: 2, MID: 3, FWD: 4 };
    [...participants]
      .sort((a, b) => (weight[positionKey(a)] || 5) - (weight[positionKey(b)] || 5))
      .forEach((p, i) => out[i % teamsCount].players.push(p));
    return out;
  }, [participants, teamsCount]);

  const copyForWhatsApp = async () => {
    if (participants.length === 0) {
      onFlash('No registered players to split into teams yet.', 'error');
      return;
    }
    let text = `⚽ MATCH LINEUP: ${event.title}\n`;
    if (event.venue_name) text += `📍 ${event.venue_name}\n`;
    text += `🗓️ ${formatDateTime(event.event_date)}\n\n`;
    teams.forEach((t) => {
      text += `${t.theme.badge} ${t.theme.name} (${t.theme.bib}):\n`;
      text += t.players.length
        ? t.players.map((p, i) => `  ${i + 1}. ${p.name || 'Player'} - ${positionKey(p) || 'MID'}`).join('\n')
        : '  (no players yet)';
      text += '\n\n';
    });
    await navigator.clipboard.writeText(text.trim());
    onFlash(`Copied ${teamsCount} team lists for WhatsApp.`);
  };

  return (
    <div className="fixture-stack">
      <div className="fixture-toolbar">
        <p className="fixture-hint">
          Players are auto-balanced by position across {teamsCount} teams. Use the Pitch tab to set exact positions.
        </p>
        <button type="button" className="admin-btn-primary" onClick={copyForWhatsApp}>
          <Copy size={15} /> Copy for WhatsApp
        </button>
      </div>

      <div className="fixture-team-grid">
        {teams.map((team) => (
          <div key={team.index} className="admin-card fixture-team" style={{ borderColor: `${team.theme.color}66` }}>
            <div className="fixture-team__head">
              <span className="fixture-team__name" style={{ color: team.theme.color }}>
                {team.theme.badge} {team.theme.name}
              </span>
              <span className="fixture-team__meta">{team.theme.bib} · {team.players.length}</span>
            </div>
            {team.players.length === 0 ? (
              <p className="fixture-muted">No players yet.</p>
            ) : (
              <ol className="fixture-team__list">
                {team.players.map((p) => (
                  <li key={participantId(p)}>
                    <img src={avatarUrl(p)} alt="" className="fixture-avatar fixture-avatar--sm" />
                    <span className="fixture-ellipsis">{p.name || 'Player'}</span>
                    <PositionTag player={p} />
                  </li>
                ))}
              </ol>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function PlayersSection({ event, participants, max, canInvite, onInvite, onRemove, onFlash }) {
  const [query, setQuery] = useState('');
  const [position, setPosition] = useState('ALL');

  const counts = useMemo(() => {
    const c = { ALL: participants.length, GK: 0, DEF: 0, MID: 0, FWD: 0 };
    participants.forEach((p) => { const k = positionKey(p); if (k) c[k] += 1; });
    return c;
  }, [participants]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return participants.filter((p) => {
      if (position !== 'ALL' && positionKey(p) !== position) return false;
      if (!q) return true;
      return [p.name, p.username, p.phone, p.email, p.emergency_contact_name, p.emergency_contact_phone]
        .some((v) => v && String(v).toLowerCase().includes(q));
    });
  }, [participants, query, position]);

  const copy = async (text, label) => {
    await navigator.clipboard.writeText(text);
    onFlash(`${label} copied.`);
  };

  const copyAllPhones = () => {
    const phones = participants.map((p) => p.phone).filter(Boolean);
    if (phones.length === 0) {
      onFlash('No player phone numbers recorded yet.', 'error');
      return;
    }
    copy(phones.join(', '), `${phones.length} phone numbers`);
  };

  const exportCsv = () => {
    if (participants.length === 0) {
      onFlash('No players to export yet.', 'error');
      return;
    }
    const header = ['#', 'Name', 'Username', 'Position', 'Phone', 'Email', 'Emergency contact', 'Emergency phone', 'Registered', 'Invited'];
    const rows = participants.map((p, i) => [
      i + 1, p.name, p.username ? `@${p.username}` : '', p.position, p.phone, p.email,
      p.emergency_contact_name, p.emergency_contact_phone,
      p.registered_at ? new Date(p.registered_at).toLocaleString('en-GB') : '',
      p.is_invited ? 'Yes' : 'No',
    ].map(csvCell).join(','));
    const blob = new Blob([[header.map(csvCell).join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `squad_${(event.title || 'fixture').replace(/[^a-z0-9_-]/gi, '_').toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onFlash('Squad CSV downloaded.');
  };

  const openSpots = Math.max(0, max - participants.length);

  return (
    <div className="fixture-stack">
      <div className="fixture-toolbar fixture-toolbar--players">
        <label className="fixture-search">
          <Search size={15} />
          <input
            type="search"
            placeholder="Search players, phone or email"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="Clear search"><X size={14} /></button>
          )}
        </label>

        <div className="fixture-filter admin-scroll-tabs" role="group" aria-label="Filter by position">
          {['ALL', 'GK', 'DEF', 'MID', 'FWD'].map((k) => (
            <button
              key={k}
              type="button"
              className={`fixture-filter__btn${position === k ? ' is-active' : ''}`}
              onClick={() => setPosition(k)}
            >
              {k === 'ALL' ? 'All' : k} <span>{counts[k]}</span>
            </button>
          ))}
        </div>

        <div className="fixture-toolbar__actions">
          <button type="button" className="admin-btn-secondary" onClick={copyAllPhones}>
            <Copy size={14} /> Copy phones
          </button>
          <button type="button" className="admin-btn-secondary" onClick={exportCsv}>
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      {participants.length === 0 && (
        <div className="admin-card fixture-empty">
          <Users size={28} />
          <strong>No players yet</strong>
          <span>Share the fixture link or invite players directly.</span>
        </div>
      )}
      {participants.length > 0 && filtered.length === 0 && (
        <div className="admin-card fixture-empty"><Search size={22} /> No players match this filter.</div>
      )}

      <ul className="fixture-players">
        {filtered.map((p, i) => (
          <li key={participantId(p)} className="admin-card fixture-player">
            <div className="fixture-player__top">
              <img src={avatarUrl(p)} alt="" className="fixture-avatar" />
              <div className="fixture-player__id">
                <div className="fixture-player__name">
                  <span className="fixture-player__fullname">{p.name || 'Player'}</span>
                  <PositionTag player={p} />
                  {p.is_invited && <span className="fixture-chip fixture-chip--gold fixture-chip--xs"><Sparkles size={11} /> Free entry</span>}
                </div>
                <div className="fixture-player__sub">
                  {p.username && <span>@{p.username}</span>}
                  <span>#{participants.indexOf(p) + 1} · {p.registered_at ? formatDateTime(p.registered_at) : 'Confirmed'}</span>
                </div>
              </div>
              <button
                type="button"
                className="fixture-icon-btn fixture-icon-btn--danger"
                onClick={() => onRemove(p)}
                aria-label={`Remove ${p.name || 'player'}`}
                title="Remove from this fixture"
              >
                <UserMinus size={16} />
              </button>
            </div>

            <div className="fixture-player__contacts">
              <ContactLine icon={Phone} value={p.phone} href={p.phone && `tel:${p.phone}`} empty="No phone" onCopy={() => copy(p.phone, 'Phone')} />
              <ContactLine icon={Mail} value={p.email} href={p.email && `mailto:${p.email}`} empty="No email" onCopy={() => copy(p.email, 'Email')} />
              <ContactLine
                icon={ShieldAlert}
                tone="warn"
                value={p.emergency_contact_phone ? `${p.emergency_contact_name || 'Emergency'} · ${p.emergency_contact_phone}` : p.emergency_contact_name}
                href={p.emergency_contact_phone && `tel:${p.emergency_contact_phone}`}
                empty="No emergency contact"
              />
            </div>
          </li>
        ))}
      </ul>

      {position === 'ALL' && !query && openSpots > 0 && (
        <div className="fixture-open-spots">
          <span>{openSpots} open {openSpots === 1 ? 'spot' : 'spots'}</span>
          {canInvite && (
            <button type="button" className="admin-btn-secondary" onClick={onInvite}>
              <UserPlus size={14} /> Invite a player
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function ContactLine({ icon: Icon, value, href, empty, onCopy, tone }) {
  return (
    <div className={`fixture-contact${tone ? ` fixture-contact--${tone}` : ''}`}>
      <Icon size={14} />
      {value ? (
        <a href={href} className="fixture-ellipsis">{value}</a>
      ) : (
        <span className="fixture-muted">{empty}</span>
      )}
      {value && onCopy && (
        <button type="button" className="fixture-icon-btn" onClick={onCopy} aria-label="Copy">
          <Copy size={13} />
        </button>
      )}
    </div>
  );
}
