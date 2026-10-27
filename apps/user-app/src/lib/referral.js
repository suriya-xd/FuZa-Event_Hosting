/**
 * Referral & UTM Tracking Utilities for FuZa Football
 */

/**
 * Generates an event invite URL configured with UTM parameters for attribution.
 *
 * @param {Object} event - The match/fixture object
 * @param {Object} user - The current registered user (inviter)
 * @param {string} source - Traffic source ('whatsapp', 'friend_invite', 'native_share', 'instagram', 'twitter', etc.)
 * @returns {string} Fully formatted URL with UTM tracking parameters
 */
export function generateInviteUrl(event, user, source = 'whatsapp') {
  if (!event) return window.location.origin;

  const slug = event.share_slug || event.id || '';
  const baseUrl = `${window.location.origin}/event/${encodeURIComponent(slug)}`;
  const refIdentifier = user?.username || user?.id || 'player';

  const params = new URLSearchParams({
    utm_source: source,
    utm_medium: 'referral',
    utm_campaign: 'fixture_invite',
    utm_content: slug,
    utm_term: refIdentifier,
    ref: refIdentifier
  });

  return `${baseUrl}?${params.toString()}`;
}

/**
 * Pre-formats a friendly invite message with the UTM-tracked invite link
 *
 * @param {Object} event - The match/fixture object
 * @param {Object} user - The current registered user
 * @param {string} source - Source channel ('whatsapp', 'native_share', etc.)
 * @returns {string} Message ready for sending
 */
export function getInviteShareMessage(event, user, source = 'whatsapp') {
  if (!event) return '';
  const inviteUrl = generateInviteUrl(event, user, source);

  let dateStr = '';
  if (event.event_date) {
    try {
      const d = new Date(event.event_date);
      dateStr = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    } catch (e) {}
  }

  const matchTitle = event.title || 'FuZa Football Match';
  const venue = event.venue_name ? ` at ${event.venue_name}` : '';
  const dateInfo = dateStr ? ` (${dateStr})` : '';

  return `⚽ Hey! I just secured my spot for *${matchTitle}*${venue}${dateInfo} on FuZa. Spots are filling up—grab yours and join our squad on the pitch:\n\n${inviteUrl}`;
}

/**
 * Captures UTM parameters from current URL on landing and stores in sessionStorage/localStorage
 * @returns {Object|null}
 */
export function captureUtmAttribution() {
  if (typeof window === 'undefined') return null;

  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get('utm_source');
    const utmMedium = params.get('utm_medium');
    const utmCampaign = params.get('utm_campaign');
    const utmTerm = params.get('utm_term');
    const utmContent = params.get('utm_content');
    const ref = params.get('ref') || utmTerm;

    if (utmSource || ref || utmCampaign) {
      const attribution = {
        utm_source: utmSource || 'direct',
        utm_medium: utmMedium || 'referral',
        utm_campaign: utmCampaign || 'fixture_invite',
        utm_term: utmTerm || ref || '',
        utm_content: utmContent || '',
        ref: ref || '',
        landing_url: window.location.href,
        referrer: document.referrer || '',
        captured_at: new Date().toISOString()
      };

      sessionStorage.setItem('fuza_attribution', JSON.stringify(attribution));
      localStorage.setItem('fuza_attribution', JSON.stringify(attribution));
      return attribution;
    }

    const existing = sessionStorage.getItem('fuza_attribution') || localStorage.getItem('fuza_attribution');
    return existing ? JSON.parse(existing) : null;
  } catch (e) {
    console.warn('Error reading or storing UTM attribution:', e);
    return null;
  }
}

/**
 * Retrieves the currently captured attribution data
 * @returns {Object|null}
 */
export function getStoredAttribution() {
  if (typeof window === 'undefined') return null;
  try {
    const existing = sessionStorage.getItem('fuza_attribution') || localStorage.getItem('fuza_attribution');
    return existing ? JSON.parse(existing) : null;
  } catch (e) {
    return null;
  }
}
