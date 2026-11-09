import React, { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, Calendar, MapPin, Users, Share2, Check, ExternalLink, Receipt, ShieldCheck, UserPlus, Sparkles, Copy, MessageCircle, AlertCircle } from 'lucide-react';
import RosterGrid from '../components/RosterGrid';
import CalendarButton from '../components/CalendarButton';
import { generateInviteUrl, getStoredAttribution } from '../lib/referral';
import { api } from '../lib/api';

const WHATSAPP_GROUP_URL = 'https://chat.whatsapp.com/ItflrvRuD37D2Gi5hj7mnd';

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

export default function EventDetailPage({ 
  event, 
  onBack, 
  onJoinClick, 
  isRegistered, 
  onViewReceipt,
  onInviteFriends,
  user
}) {
  const [copied, setCopied] = useState(false);
  const [copiedGroupLink, setCopiedGroupLink] = useState(false);
  const [liveParticipants, setLiveParticipants] = useState(event?.participants || []);
  const [currentEvent, setCurrentEvent] = useState(event);
  const attribution = getStoredAttribution();

  const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const vipPassToken = urlParams ? (urlParams.get('vip_pass') || urlParams.get('free_invite')) : null;
  const [vipPassStatus, setVipPassStatus] = useState(null);

  // Normalize activeEvent from currentEvent or event prop, decoding any embedded fuza_meta
  const activeEvent = useMemo(() => {
    const raw = currentEvent || event;
    if (!raw) return null;
    const res = { ...raw };
    if (res.description && typeof res.description === 'string' && res.description.includes('<!--fuza_meta:')) {
      const match = res.description.match(/<!--fuza_meta:([\s\S]*?)-->/);
      if (match) {
        try {
          const meta = JSON.parse(match[1]);
          if (meta.teams_per_session) res.teams_per_session = Number(meta.teams_per_session);
          if (meta.game_format) res.game_format = meta.game_format;
          if (meta.team_allocations) res.team_allocations = meta.team_allocations;
        } catch (e) {}
        res.description = res.description.replace(/<!--fuza_meta:[\s\S]*?-->/g, '').trim();
      }
    }
    // Smart format inference for standard setups (e.g. 21 max participants with 7v7 / 3 teams)
    if (res.max_participants === 21 && (!res.teams_per_session || res.teams_per_session === 2)) {
      if (res.game_format === '7v7') {
        res.teams_per_session = 3;
      }
    }
    return res;
  }, [currentEvent, event]);

  // Sync with prop changes
  useEffect(() => {
    setCurrentEvent(event);
    if (Array.isArray(event?.participants)) {
      setLiveParticipants(event.participants);
    }
  }, [event]);

  // Fetch full live roster and event details from backend
  useEffect(() => {
    let isMounted = true;
    async function loadFreshRoster() {
      if (!event?.id && !event?.share_slug) return;
      try {
        const slug = event.share_slug || event.id;
        const fresh = await api.getEvent(slug);
        if (isMounted && fresh) {
          setCurrentEvent(fresh);
          if (Array.isArray(fresh.participants)) {
            setLiveParticipants(fresh.participants);
          }
        }
      } catch (e) {
        console.warn('Failed to refresh event roster:', e);
      }
    }
    loadFreshRoster();
    return () => { isMounted = false; };
    // Refetch when the user signs in or out: the roster is only returned to signed-in players.
  }, [event?.id, event?.share_slug, user?.id]);

  // Validate VIP pass if present in URL
  useEffect(() => {
    if (!vipPassToken || !activeEvent?.id) return;
    let isMounted = true;
    api.validateEventPass(activeEvent.id, vipPassToken).then(res => {
      if (isMounted && res) {
        setVipPassStatus(res);
      }
    }).catch(() => {});
    return () => { isMounted = false; };
  }, [vipPassToken, activeEvent?.id]);

  if (!activeEvent) return null;

  const eventDate = new Date(activeEvent.event_date);
  const formattedDate = eventDate.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
  const formattedTime = eventDate.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit'
  });

  const confirmedCount = Math.max(liveParticipants.length, activeEvent.participant_count || 0);
  const spotsLeft = Math.max(0, activeEvent.max_participants - confirmedCount);
  const isFull = spotsLeft === 0;

  const isUserInRoster = Boolean(user && liveParticipants.some(p => (p.user_id && p.user_id === user.id) || p.id === user.id));
  const effectiveIsRegistered = isRegistered || isUserInRoster;

  const hasValidVipPass = Boolean(vipPassToken && (!vipPassStatus || vipPassStatus.valid));
  const isVipPassInvalid = Boolean(vipPassToken && vipPassStatus && !vipPassStatus.valid);

  const costFormatted = (activeEvent.cost_cents === 0 || hasValidVipPass) ? 'FREE' : `₹${(activeEvent.cost_cents / 100).toFixed(2)}`;

  const handleCopyShareLink = () => {
    const url = generateInviteUrl(activeEvent, user, 'share_button');
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyGroupLink = () => {
    navigator.clipboard.writeText(WHATSAPP_GROUP_URL);
    setCopiedGroupLink(true);
    setTimeout(() => setCopiedGroupLink(false), 2000);
  };

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '24px 20px 60px 20px' }}>
      {/* Back button and share button */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <button
          onClick={onBack}
          className="btn-secondary"
          style={{ padding: '8px 14px', fontSize: '0.85rem' }}
        >
          <ArrowLeft size={16} />
          Back to Fixtures
        </button>

        <button
          onClick={() => onInviteFriends ? onInviteFriends(event) : handleCopyShareLink()}
          className="btn-secondary"
          style={{ padding: '8px 14px', fontSize: '0.85rem' }}
        >
          {copied ? <Check size={16} style={{ color: 'var(--accent-gold)' }} /> : <Share2 size={16} />}
          {copied ? 'Link Copied!' : 'Share Match'}
        </button>
      </div>

      {/* Active VIP Match Invitation banner if user clicked a valid personal free invite link */}
      {hasValidVipPass && (
        <div style={{
          background: 'linear-gradient(135deg, rgba(236, 199, 46, 0.2) 0%, rgba(216, 178, 36, 0.1) 100%)',
          border: '1px solid rgba(236, 199, 46, 0.45)',
          borderRadius: '12px',
          padding: '14px 18px',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          color: 'var(--accent-gold)',
          boxShadow: '0 4px 18px rgba(236, 199, 46, 0.15)'
        }}>
          <Sparkles size={22} style={{ flexShrink: 0 }} />
          <div>
            <div style={{ fontWeight: 800, fontSize: '0.98rem' }}>
              Personal VIP Match Invitation {vipPassStatus?.recipient_name ? `for ${vipPassStatus.recipient_name}` : ''}
            </div>
            <div style={{ fontSize: '0.82rem', color: 'rgba(255, 255, 255, 0.85)', marginTop: '2px' }}>
              You've been personally invited by the admin team. Registration fee is 100% waived — claim your spot for free!
            </div>
          </div>
        </div>
      )}

      {/* VIP Link Inactive (Already Claimed or Expired) Notice */}
      {isVipPassInvalid && (
        <div style={{
          background: 'rgba(239, 68, 68, 0.12)',
          border: '1px solid rgba(239, 68, 68, 0.35)',
          borderRadius: '12px',
          padding: '12px 18px',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          color: '#f87171'
        }}>
          <AlertCircle size={20} style={{ flexShrink: 0 }} />
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>VIP Invitation Inactive</div>
            <div style={{ fontSize: '0.82rem', color: 'rgba(255, 255, 255, 0.8)', marginTop: '2px' }}>
              {vipPassStatus?.message || 'This VIP pass link has already been claimed or has expired.'} Standard match entry applies.
            </div>
          </div>
        </div>
      )}

      {/* Referral welcome banner if incoming visitor arrived via invite link */}
      {attribution?.ref && (
        <div style={{
          background: 'rgba(37, 211, 102, 0.12)',
          border: '1px solid rgba(37, 211, 102, 0.35)',
          borderRadius: '12px',
          padding: '10px 16px',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '8px',
          color: '#25D366',
          fontSize: '0.86rem',
          fontWeight: 600
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={16} />
            <span>Invited by <strong style={{ color: '#ffffff' }}>@{attribution.ref}</strong> to join this match!</span>
          </div>
          <span style={{ fontSize: '0.75rem', opacity: 0.85, background: 'rgba(37, 211, 102, 0.18)', padding: '2px 8px', borderRadius: '10px' }}>
            Referral active
          </span>
        </div>
      )}

      {/* Main Header Card */}
      <div className="glass-panel" style={{ padding: '32px', marginBottom: '24px', position: 'relative', background: 'var(--bg-card)', border: '1px solid var(--border-gold)' }}>
        {/* Status indicator bar */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '16px'
        }}>
          <div className="capacity-pill">
            <span className={`capacity-indicator ${isFull ? 'capacity-full' : spotsLeft <= 3 ? 'capacity-limited' : 'capacity-available'}`} />
            <span style={{ 
              color: isFull ? '#f87171' : spotsLeft <= 3 ? 'var(--accent-gold)' : '#4ade80',
              fontWeight: 700 
            }}>
              {isFull ? 'Fixture Full' : `${spotsLeft} spots available`}
            </span>
          </div>

          <div style={{
            fontSize: '1.2rem',
            fontWeight: 800,
            color: 'var(--accent-gold)',
            background: 'rgba(236, 199, 46, 0.15)',
            border: '1px solid rgba(236, 199, 46, 0.35)',
            padding: '6px 14px',
            borderRadius: '10px'
          }}>
            {costFormatted}
          </div>
        </div>

        <h1 style={{
          fontSize: 'clamp(1.6rem, 3vw, 2.3rem)',
          fontWeight: 800,
          color: 'var(--text-primary)',
          marginBottom: '16px',
          lineHeight: '1.25'
        }}>
          {activeEvent.title}
        </h1>

        {/* Quick Specs */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '16px',
          padding: '20px',
          background: 'var(--bg-subtle)',
          border: '1px solid var(--border-glass)',
          borderRadius: '12px',
          marginBottom: '20px'
        }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
            <Calendar size={18} style={{ color: 'var(--accent-gold)', marginTop: '2px' }} />
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Date & Time</div>
              <div style={{ fontSize: '0.92rem', color: '#ffffff', fontWeight: 600 }}>{formattedDate}</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--accent-gold)', fontWeight: 700 }}>{formattedTime} Kickoff</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
            <MapPin size={18} style={{ color: 'var(--accent-gold)', marginTop: '2px' }} />
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Venue</div>
              <div style={{ fontSize: '0.92rem', color: '#ffffff', fontWeight: 600 }}>{activeEvent.venue_name}</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{activeEvent.venue_address}</div>
              {activeEvent.venue_maps_url && (
                <a 
                  href={activeEvent.venue_maps_url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', color: 'var(--accent-gold)', marginTop: '4px', textDecoration: 'underline', fontWeight: 600 }}
                >
                  Open in Maps <ExternalLink size={11} />
                </a>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
            <Users size={18} style={{ color: 'var(--accent-gold)', marginTop: '2px' }} />
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Squad Capacity</div>
              <div style={{ fontSize: '0.92rem', color: '#ffffff', fontWeight: 600 }}>
                {confirmedCount} / {activeEvent.max_participants} Players
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                {(() => {
                  const teams = Math.max(2, activeEvent.teams_per_session || 2);
                  const squad = activeEvent.max_participants || 14;
                  const perTeam = Math.floor(squad / teams);
                  const remainder = squad % teams;
                  const format = activeEvent.game_format || `${perTeam}v${perTeam}`;

                  if (teams === 2) {
                    return remainder > 0
                      ? `2 Teams Session (~${perTeam}v${perTeam} + ${remainder} rolling sub${remainder > 1 ? 's' : ''})`
                      : `2 Teams Session (${perTeam}v${perTeam})`;
                  }
                  return remainder > 0
                    ? `${teams} Teams Session • ~${perTeam} players each (${format} rotation with ${remainder} rolling sub${remainder > 1 ? 's' : ''})`
                    : `${teams} Teams Session • ${perTeam} players each (${format} rotation)`;
                })()}
              </div>
            </div>
          </div>
        </div>

        {/* Description */}
        {activeEvent.description && (
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.6', marginBottom: '24px' }}>
            {activeEvent.description.replace(/<!--fuza_meta:[\s\S]*?-->/g, '').trim()}
          </div>
        )}

        {/* CTA Banner: Join or Registered Controls */}
        <div style={{
          padding: '20px',
          borderRadius: '12px',
          background: effectiveIsRegistered 
            ? 'rgba(236, 199, 46, 0.12)' 
            : 'var(--bg-subtle)',
          border: effectiveIsRegistered ? '1px solid var(--border-gold)' : '1px solid var(--border-glass)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px'
        }}>
          {effectiveIsRegistered ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(236, 199, 46, 0.15)', color: 'var(--accent-gold)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <ShieldCheck size={24} />
                </div>
                <div>
                  <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>You are registered for this fixture!</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--accent-gold)', fontWeight: 600 }}>See you on the pitch. Don't forget your kit & shinpads.</div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button 
                  onClick={() => onInviteFriends ? onInviteFriends(event) : handleCopyShareLink()}
                  className="btn-primary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.88rem', padding: '8px 16px' }}
                >
                  <UserPlus size={16} />
                  Invite Friends
                </button>
                <CalendarButton event={event} />
                <button 
                  onClick={() => onViewReceipt(event)}
                  className="btn-secondary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.88rem' }}
                >
                  <Receipt size={16} />
                  View Receipt
                </button>
              </div>
            </>
          ) : (
            <>
              <div>
                <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {isFull ? 'This match has reached capacity' : 'Ready to play?'}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  {isFull ? 'Check back later or browse other upcoming fixtures.' : `Secure your spot for ${costFormatted}. Instant confirmation.`}
                </div>
              </div>

              <button
                onClick={() => onJoinClick(event)}
                disabled={isFull}
                className="btn-primary"
                style={{ padding: '12px 28px', fontSize: '0.95rem' }}
              >
                {isFull ? 'Squad Full' : `Join Match (${costFormatted})`}
              </button>
            </>
          )}
        </div>
      </div>

      {/* WHATSAPP COMMUNITY CARD */}
      <div 
        className="glass-panel"
        style={{
          padding: '22px 24px',
          marginBottom: '24px',
          background: 'linear-gradient(135deg, rgba(37, 211, 102, 0.12) 0%, rgba(18, 140, 126, 0.05) 100%)',
          border: '1px solid rgba(37, 211, 102, 0.35)',
          borderRadius: '16px',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.25)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '20px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', flex: '1 1 320px', minWidth: 0 }}>
          <div style={{
            width: '48px',
            height: '48px',
            borderRadius: '14px',
            background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 16px rgba(37, 211, 102, 0.4)',
            flexShrink: 0,
            marginTop: '2px'
          }}>
            <WhatsAppIcon size={25} color="#ffffff" />
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '0.72rem',
                fontWeight: 700,
                color: '#25D366',
                background: 'rgba(37, 211, 102, 0.15)',
                border: '1px solid rgba(37, 211, 102, 0.3)',
                padding: '2px 8px',
                borderRadius: '12px',
                textTransform: 'uppercase',
                letterSpacing: '0.4px'
              }}>
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#25D366', boxShadow: '0 0 6px #25D366', display: 'inline-block' }} />
                Match Community
              </span>
            </div>

            <h3 style={{
              fontSize: '1.12rem',
              fontWeight: 800,
              color: '#ffffff',
              margin: '0 0 4px 0',
              lineHeight: '1.3'
            }}>
              Join the Players WhatsApp Group
            </h3>

            <p style={{
              color: 'var(--text-secondary)',
              fontSize: '0.86rem',
              lineHeight: '1.5',
              margin: 0
            }}>
              Connect with fellow footballers, get live pitch & weather updates, coordinate team colors, and discuss match tactics before kickoff.
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <a
            href={WHATSAPP_GROUP_URL}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              padding: '11px 20px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '0.9rem',
              textDecoration: 'none',
              boxShadow: '0 4px 14px rgba(37, 211, 102, 0.35)',
              transition: 'all 0.2s ease',
              whiteSpace: 'nowrap'
            }}
          >
            <WhatsAppIcon size={18} color="#ffffff" />
            <span>Join Group</span>
            <ExternalLink size={14} />
          </a>

          <button
            type="button"
            onClick={handleCopyGroupLink}
            className="btn-secondary"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '10px 16px',
              fontSize: '0.86rem',
              whiteSpace: 'nowrap'
            }}
          >
            {copiedGroupLink ? <Check size={15} style={{ color: '#25D366' }} /> : <Copy size={15} />}
            <span>{copiedGroupLink ? 'Link Copied!' : 'Copy Link'}</span>
          </button>
        </div>
      </div>

      {/* PARTICIPANT ROSTER & TEAMS */}
      <div className="glass-panel" style={{ padding: '24px', background: 'var(--bg-card)' }}>
        {user ? (
          <RosterGrid
            participants={liveParticipants}
            maxParticipants={activeEvent.max_participants}
            teamsPerSession={activeEvent.teams_per_session}
            teamAllocations={activeEvent.team_allocations}
            gameFormat={activeEvent.game_format}
            event={activeEvent}
            currentUser={user}
          />
        ) : (
          // The API only returns the roster to signed-in players.
          <div style={{ textAlign: 'center', padding: '16px 8px' }}>
            <Users size={28} style={{ color: 'var(--accent-gold)', marginBottom: '10px' }} />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '6px' }}>
              {confirmedCount} / {activeEvent.max_participants} players in
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '16px' }}>
              Sign in to see who's playing and the team lineups.
            </p>
            <button onClick={() => window.openFuZaAuth?.('login')} className="btn-secondary" style={{ padding: '10px 24px' }}>
              Sign in to see the squad
            </button>
          </div>
        )}
      </div>

      {/* MOBILE FLOATING STICKY CTA BAR */}
      <div 
        className="mobile-only"
        style={{
          position: 'fixed',
          bottom: user ? 'calc(var(--bottom-nav-height) + var(--safe-area-bottom) + 8px)' : 'calc(var(--safe-area-bottom) + 12px)',
          left: '12px',
          right: '12px',
          zIndex: 85,
          background: 'rgba(26, 69, 38, 0.95)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          border: '1px solid var(--border-gold)',
          borderRadius: '16px',
          padding: '12px 16px',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
          <div>
            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#ffffff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '160px' }}>
              {activeEvent.title}
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--accent-gold)', fontWeight: 700 }}>
              {costFormatted} • {isFull ? 'Full' : `${spotsLeft} spots`}
            </div>
          </div>

          {effectiveIsRegistered ? (
            <button
              onClick={() => onViewReceipt(activeEvent)}
              className="btn-secondary"
              style={{ padding: '8px 14px', fontSize: '0.82rem', whiteSpace: 'nowrap' }}
            >
              <Receipt size={14} /> Receipt
            </button>
          ) : (
            <button
              onClick={() => onJoinClick(activeEvent)}
              disabled={isFull}
              className="btn-primary"
              style={{ padding: '10px 18px', fontSize: '0.85rem', whiteSpace: 'nowrap' }}
            >
              {isFull ? 'Full' : `Join (${costFormatted})`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
