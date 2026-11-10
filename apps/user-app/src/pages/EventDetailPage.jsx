import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ArrowLeft, Calendar, MapPin, Users, Share2, Check, ExternalLink, Receipt, ShieldCheck, UserPlus, Sparkles, Copy, MessageCircle, AlertCircle } from 'lucide-react';
import RosterGrid from '../components/RosterGrid';
import CalendarButton from '../components/CalendarButton';
import { generateInviteUrl, getStoredAttribution } from '../lib/referral';
import { api, normalizeEvent } from '../lib/api';
import { describeFixtureFormat } from '../lib/fixtureFormat';

import { formatDate, formatTime, formatRupees } from '../lib/format';
import { shortDate } from '../lib/matchDate';
import { safeExternalUrl } from '../lib/safeUrl';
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

  // The phone join bar stays hidden while the in-page "Book a spot" button is on screen.
  const joinButtonRef = useRef(null);
  const [joinButtonVisible, setJoinButtonVisible] = useState(true);
  useEffect(() => {
    const el = joinButtonRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setJoinButtonVisible(entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  });

  // Tell the floating sign-in button to step aside while the phone join bar is up.
  const joinBarUp = Boolean(joinButtonRef.current) && !joinButtonVisible;
  useEffect(() => {
    if (joinBarUp) document.body.dataset.joinbar = 'on';
    else delete document.body.dataset.joinbar;
    return () => { delete document.body.dataset.joinbar; };
  }, [joinBarUp]);

  // Same normalization as every other event the app loads (embedded meta, format, team count)
  const activeEvent = useMemo(() => normalizeEvent(currentEvent || event), [currentEvent, event]);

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
  const formattedDate = formatDate(eventDate);
  const formattedTime = formatTime(eventDate);

  const confirmedCount = Math.max(liveParticipants.length, activeEvent.participant_count || 0);
  const spotsLeft = Math.max(0, activeEvent.max_participants - confirmedCount);
  const isFull = spotsLeft === 0;

  const isUserInRoster = Boolean(user && liveParticipants.some(p => (p.user_id && p.user_id === user.id) || p.id === user.id));
  const effectiveIsRegistered = isRegistered || isUserInRoster;

  const hasValidVipPass = Boolean(vipPassToken && (!vipPassStatus || vipPassStatus.valid));
  const isVipPassInvalid = Boolean(vipPassToken && vipPassStatus && !vipPassStatus.valid);

  const costFormatted = (activeEvent.cost_cents === 0 || hasValidVipPass) ? 'FREE' : formatRupees(activeEvent.cost_cents);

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

  const capState = isFull ? 'full' : spotsLeft <= 3 ? 'limited' : 'open';
  const isFree = costFormatted === 'FREE';
  const priceLabel = isFree ? 'Free' : costFormatted;
  const showJoinBar = !effectiveIsRegistered && !isFull;
  const share = () => (onInviteFriends ? onInviteFriends(event) : handleCopyShareLink());
  const mapsUrl = safeExternalUrl(activeEvent.venue_maps_url);
  const description = activeEvent.description?.replace(/<!--fuza_meta:[\s\S]*?-->/g, '').trim();

  return (
    <div className={`wrap wrap--narrow page page--tight${showJoinBar ? ' has-joinbar' : ''}`}>
      <div className="back-row">
        <button type="button" onClick={onBack} className="btn-secondary">
          <ArrowLeft size={17} aria-hidden="true" />
          All matches
        </button>

        <button type="button" onClick={share} className="btn-secondary">
          {copied ? <Check size={17} aria-hidden="true" /> : <Share2 size={17} aria-hidden="true" />}
          {copied ? 'Link copied' : 'Share match'}
        </button>
      </div>

      {hasValidVipPass && (
        <div className="notice notice--gold" role="status">
          <Sparkles size={20} aria-hidden="true" />
          <div>
            <strong>Free entry{vipPassStatus?.recipient_name ? ` for ${vipPassStatus.recipient_name}` : ''}</strong>
            The organisers invited you personally. Your fee is waived, so claim your spot below.
          </div>
        </div>
      )}

      {isVipPassInvalid && (
        <div className="notice notice--danger" role="status">
          <AlertCircle size={20} aria-hidden="true" />
          <div>
            <strong>This invite link no longer works</strong>
            {vipPassStatus?.message || 'It has been claimed or has expired.'} The normal price applies.
          </div>
        </div>
      )}

      {attribution?.ref && (
        <div className="notice notice--green">
          <Sparkles size={20} aria-hidden="true" />
          <div>
            <strong>@{attribution.ref} invited you to this match</strong>
            Book a spot and you'll show up in the same squad list.
          </div>
        </div>
      )}

      <section className="detail-hero" aria-labelledby="match-title" data-enter>
        <div className="detail-hero__tags" style={{ '--i': 0 }}>
          <span className={`status status--${effectiveIsRegistered ? 'in' : capState}`}>
            {effectiveIsRegistered
              ? <><Check size={14} aria-hidden="true" /> You're in</>
              : <><span className="status__dot" aria-hidden="true" />{isFull ? 'Full' : `${spotsLeft} ${spotsLeft === 1 ? 'spot' : 'spots'} left`}</>}
          </span>
          {activeEvent.game_format && <span className="status">{activeEvent.game_format}</span>}
        </div>

        <h1 id="match-title" className="detail-hero__title" style={{ '--i': 1 }}>{activeEvent.title}</h1>

        <div className="kickoff" style={{ '--i': 2 }}>
          <div className="kickoff__item">
            <div className="kickoff__label">Date</div>
            <div className="kickoff__value">{shortDate(eventDate)}</div>
          </div>
          <div className="kickoff__item">
            <div className="kickoff__label">Kickoff</div>
            <div className="kickoff__value kickoff__value--yellow">{formattedTime}</div>
          </div>
          <div className="kickoff__item">
            <div className="kickoff__label">Players</div>
            <div className="kickoff__value">{confirmedCount}/{activeEvent.max_participants}</div>
          </div>
        </div>
      </section>

      <div className="detail-grid">
        <div className="panel facts">
          <div className="fact">
            <div className="fact__icon"><MapPin size={19} aria-hidden="true" /></div>
            <div>
              <div className="fact__label">Venue</div>
              <div className="fact__value">{activeEvent.venue_name}</div>
              {activeEvent.venue_address && <div className="fact__sub">{activeEvent.venue_address}</div>}
              {mapsUrl && (
                <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="link">
                  Get directions <ExternalLink size={13} aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          <div className="fact">
            <div className="fact__icon"><Calendar size={19} aria-hidden="true" /></div>
            <div>
              <div className="fact__label">When</div>
              <div className="fact__value">{shortDate(eventDate)} · <span className="mono">{formattedTime}</span> kickoff</div>
              <div className="fact__sub">{formattedDate}</div>
            </div>
          </div>

          <div className="fact">
            <div className="fact__icon"><Users size={19} aria-hidden="true" /></div>
            <div>
              <div className="fact__label">Squad</div>
              <div className="fact__value"><span className="mono">{confirmedCount}</span> of <span className="mono">{activeEvent.max_participants}</span> players</div>
              <div className="fact__sub">{describeFixtureFormat(activeEvent)}</div>
            </div>
          </div>

          {description && <p className="description">{description}</p>}
        </div>

        {effectiveIsRegistered ? (
          <div className="panel join-card join-card--in">
            <div className="join-card__in-icon"><ShieldCheck size={22} aria-hidden="true" /></div>
            <div>
              <h2 className="join-card__title">You're in the squad</h2>
              <p className="join-card__text">See you on the pitch. Bring your boots and shin pads.</p>
            </div>
            <div className="join-card__actions">
              <button type="button" onClick={share} className="btn-primary">
                <UserPlus size={17} aria-hidden="true" />
                Invite friends
              </button>
              <CalendarButton event={event} />
              <button type="button" onClick={() => onViewReceipt(event)} className="btn-secondary">
                <Receipt size={17} aria-hidden="true" />
                View receipt
              </button>
            </div>
          </div>
        ) : (
          <div className="panel join-card">
            <div className="join-card__price">
              {isFree ? 'Free' : costFormatted}
              {!isFree && <small>per player</small>}
            </div>
            <div>
              <h2 className="join-card__title">{isFull ? 'This match is full' : 'Book your spot'}</h2>
              <p className="join-card__text">
                {isFull
                  ? 'Every place is taken. Pick another match or check back if someone drops out.'
                  : 'Pay once and you’re confirmed straight away. Teams go up before kickoff.'}
              </p>
            </div>
            <div className="join-card__actions">
              <button
                ref={isFull ? undefined : joinButtonRef}
                type="button"
                onClick={() => (isFull ? onBack() : onJoinClick(event))}
                className={isFull ? 'btn-secondary btn-lg' : 'btn-primary btn-lg'}
              >
                {isFull ? 'See other matches' : `Book a spot · ${priceLabel}`}
              </button>
            </div>
          </div>
        )}
      </div>

      <section className="panel community" aria-labelledby="wa-title">
        <div className="community__body">
          <div className="community__icon"><WhatsAppIcon size={25} color="#ffffff" /></div>
          <div style={{ minWidth: 0 }}>
            <h2 id="wa-title" className="community__title" style={{ fontSize: '1.1rem', marginBottom: 4 }}>Join the players’ WhatsApp group</h2>
            <p>Pitch and weather updates, kit colours and the odd last-minute spot, before every kickoff.</p>
          </div>
        </div>
        <div className="community__actions btn-stack-mobile">
          <a href={WHATSAPP_GROUP_URL} target="_blank" rel="noopener noreferrer" className="btn-wa">
            <WhatsAppIcon size={18} />
            Join the group
          </a>
          <button type="button" onClick={handleCopyGroupLink} className="btn-secondary">
            {copiedGroupLink ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
            {copiedGroupLink ? 'Link copied' : 'Copy link'}
          </button>
        </div>
      </section>

      <section className="panel roster-panel" aria-label="Squad and teams">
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
          <div className="locked">
            <div className="empty-icon"><Users size={26} aria-hidden="true" /></div>
            <h3><span className="mono">{confirmedCount}</span> of <span className="mono">{activeEvent.max_participants}</span> players are in</h3>
            <p>Sign in to see who’s playing and the team line-ups.</p>
            <button type="button" onClick={() => window.openFuZaAuth?.('login')} className="btn-secondary">
              Sign in to see the squad
            </button>
          </div>
        )}
      </section>

      {/* Phone join bar: only while the player can still join, so it never stacks on a registered view. */}
      {showJoinBar && !joinButtonVisible && (
        <div className="joinbar mobile-only" style={{ display: 'flex' }}>
          <div style={{ minWidth: 0 }}>
            <div className="joinbar__title">{activeEvent.title}</div>
            <div className="joinbar__meta">
              <span className="mono">{priceLabel}</span> · {spotsLeft} {spotsLeft === 1 ? 'spot' : 'spots'} left
            </div>
          </div>
          <button type="button" onClick={() => onJoinClick(activeEvent)} className="btn-primary">
            Book a spot
          </button>
        </div>
      )}
    </div>
  );
}
