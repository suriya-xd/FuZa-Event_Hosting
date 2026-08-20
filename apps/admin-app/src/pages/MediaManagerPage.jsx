import React, { useState } from 'react';
import { Image, Upload, Tag, CheckCircle2, Trash2, ExternalLink } from 'lucide-react';

export default function MediaManagerPage({ mediaList = [], events = [], onAddMedia, onDeleteMedia }) {
  const [photoUrl, setPhotoUrl] = useState('');
  const [selectedEventId, setSelectedEventId] = useState('');
  const [caption, setCaption] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState(false);

  const handleUploadSubmit = (e) => {
    e.preventDefault();
    if (!photoUrl.trim()) return;

    const matchedEvent = events.find(e => e.id === selectedEventId);

    const newMedia = {
      id: `media_${Math.random().toString(36).substr(2, 9)}`,
      event_id: selectedEventId || null,
      event_title: matchedEvent ? matchedEvent.title : 'General Match Photo',
      media_url: photoUrl.trim(),
      caption: caption.trim(),
      uploaded_at: new Date().toISOString()
    };

    onAddMedia(newMedia);
    setPhotoUrl('');
    setCaption('');
    setUploadSuccess(true);
    setTimeout(() => setUploadSuccess(false), 2500);
  };

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '32px 20px 60px 20px' }}>
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '6px' }}>
          Match Media & Photography Manager
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Upload high-resolution match photography and tag them to specific fixtures. Tagged photos automatically populate attendee match galleries.
        </p>
      </div>

      {/* Upload Form Card */}
      <div className="admin-card" style={{ padding: '28px', marginBottom: '36px' }}>
        <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#ffffff', marginBottom: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Upload size={18} style={{ color: 'var(--primary)' }} />
          Upload & Tag New Photo
        </h2>

        {uploadSuccess && (
          <div style={{
            padding: '12px 16px',
            borderRadius: '8px',
            background: 'rgba(16, 185, 129, 0.15)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            color: 'var(--primary)',
            fontSize: '0.88rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '18px'
          }}>
            <CheckCircle2 size={16} /> Photo uploaded and tagged successfully!
          </div>
        )}

        <form onSubmit={handleUploadSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                Image Storage URL (Supabase Storage / Unsplash / Direct link) *
              </label>
              <input
                type="url"
                placeholder="https://images.unsplash.com/photo-..."
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                required
                className="admin-input"
              />
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                Associated Fixture Tag
              </label>
              <select
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="admin-input"
              >
                <option value="">-- General Match Highlight (No specific fixture) --</option>
                {events.map(ev => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title} ({new Date(ev.event_date).toLocaleDateString('en-GB')})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
              Action Caption / Description
            </label>
            <input
              type="text"
              placeholder="e.g. Stunning top-corner free kick in the 65th minute ⚽"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="admin-input"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '6px' }}>
            <button type="submit" className="admin-btn-primary">
              <Upload size={16} />
              Publish Photo to Community
            </button>
          </div>
        </form>
      </div>

      {/* Existing Uploads Grid */}
      <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#ffffff', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Image size={18} style={{ color: 'var(--primary)' }} />
        Uploaded Community Media Library ({mediaList.length})
      </h2>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
        gap: '20px'
      }}>
        {mediaList.map((media) => (
          <div key={media.id} className="admin-card" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <div style={{ position: 'relative', aspectRatio: '16/10', overflow: 'hidden' }}>
              <img
                src={media.media_url}
                alt={media.caption || 'Match'}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              {media.event_title && (
                <div style={{
                  position: 'absolute',
                  top: '10px',
                  left: '10px',
                  background: 'rgba(10, 14, 23, 0.85)',
                  padding: '4px 10px',
                  borderRadius: '16px',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  color: 'var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}>
                  <Tag size={12} /> {media.event_title}
                </div>
              )}
            </div>

            <div style={{ padding: '16px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ fontSize: '0.88rem', color: 'var(--text-main)', marginBottom: '12px' }}>
                {media.caption || 'No caption provided'}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: '1px solid var(--border-subtle)' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                  {new Date(media.uploaded_at).toLocaleDateString('en-GB')}
                </span>
                <button
                  onClick={() => onDeleteMedia(media.id)}
                  style={{ background: 'transparent', color: '#ef4444', border: 'none', cursor: 'pointer', padding: '4px' }}
                  title="Delete media"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
