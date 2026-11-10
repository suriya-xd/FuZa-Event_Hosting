// Returns `url` only if it is an absolute http(s) link, so stored links can never run script
// (javascript:, data:, vbscript:) when rendered into an href. Anything else returns null.
export function safeExternalUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return null;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null;
  } catch {
    return null;
  }
}
