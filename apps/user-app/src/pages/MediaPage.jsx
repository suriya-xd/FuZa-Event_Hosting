import React, { useState } from 'react';
import { Image, Tag, Calendar, X, Maximize2, Download, Check, RefreshCw } from 'lucide-react';

// Photos are WebP (or JPEG where the uploader's browser couldn't write WebP).
const fileExt = (url = '') => (/\.(webp|jpe?g|png)(?:$|\?)/i.exec(url)?.[1] || 'jpg').toLowerCase();

export default function MediaPage({ mediaList = [], onSelectEvent }) {
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  const handleDownload = async (photo, e) => {
    if (e) e.stopPropagation();
    if (!photo || !photo.media_url || isDownloading) return;

    setIsDownloading(true);
    setDownloadSuccess(false);

    try {
      const response = await fetch(photo.media_url, { mode: 'cors' });
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      const cleanEventTitle = (photo.event_title || 'match-photo')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-');
      link.download = `fuza-${cleanEventTitle}-${photo.id || Date.now()}.${fileExt(photo.media_url)}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);

      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 2500);
    } catch (err) {
      console.warn('Direct blob download failed, falling back to direct window open:', err);
      const link = document.createElement('a');
      link.href = photo.media_url;
      link.target = '_blank';
      link.download = `fuza-match-photo-${photo.id || Date.now()}.${fileExt(photo.media_url)}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 2500);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div style={{ maxWidth: 'var(--container-wide)', margin: '0 auto', padding: '32px var(--page-gutter) 60px var(--page-gutter)' }}>
      <div style={{ marginBottom: '32px' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 12px', borderRadius: '20px', background: 'rgba(236, 199, 46, 0.15)', border: '1px solid rgba(236, 199, 46, 0.35)', color: 'var(--accent-gold)', fontSize: '0.8rem', fontWeight: 700, marginBottom: '12px' }}>
          <Image size={14} /> Match Photography & Action Shots
        </div>
        <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
          Community Match Gallery
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
          Official photos captured by match organizers across our weekly London fixtures.
        </p>
      </div>

      {mediaList.length === 0 && (
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
          No match photos yet. Photos from each fixture appear here once the organizers upload them.
        </p>
      )}

      {/* Grid Gallery */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 160px), 1fr))',
        gap: '12px'
      }}>
        {mediaList.map((photo) => (
          <div
            key={photo.id}
            className="glass-panel glass-panel-hover"
            onClick={() => setSelectedPhoto(photo)}
            style={{
              borderRadius: '16px',
              overflow: 'hidden',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              background: 'var(--bg-card)'
            }}
          >
            <div style={{ position: 'relative', aspectRatio: '4/3', overflow: 'hidden' }}>
              <img
                src={photo.thumbnail_url || photo.media_url}
                alt={photo.caption || 'Match moment'}
                loading="lazy"
                decoding="async"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  transition: 'transform 0.3s ease'
                }}
                onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
                onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
              />
              {photo.event_title && (
                <div style={{
                  position: 'absolute',
                  top: '12px',
                  left: '12px',
                  background: 'rgba(18, 51, 28, 0.88)',
                  backdropFilter: 'blur(8px)',
                  padding: '4px 10px',
                  borderRadius: '20px',
                  border: '1px solid var(--border-gold)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  color: 'var(--accent-gold)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  boxShadow: '0 2px 6px rgba(0, 0, 0, 0.3)'
                }}>
                  <Tag size={12} /> {photo.event_title}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Fullscreen Lightbox Modal */}
      {selectedPhoto && (
        <div 
          onClick={() => {
            setSelectedPhoto(null);
            setDownloadSuccess(false);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(10, 26, 15, 0.94)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '960px',
              width: '100%',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-gold)',
              borderRadius: '20px',
              padding: '16px',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}
          >
            {/* Top Toolbar */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                {selectedPhoto.event_title ? (
                  <span style={{
                    color: 'var(--accent-gold)',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}>
                    <Tag size={14} /> {selectedPhoto.event_title}
                  </span>
                ) : (
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 600 }}>
                    Match Photo
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                {/* Download Button */}
                <button
                  onClick={(e) => handleDownload(selectedPhoto, e)}
                  disabled={isDownloading}
                  className="btn-primary"
                  style={{
                    padding: '8px 16px',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    borderRadius: '10px'
                  }}
                  title="Download photo to your device"
                >
                  {isDownloading ? (
                    <>
                      <RefreshCw className="animate-spin" size={14} />
                      <span>Saving...</span>
                    </>
                  ) : downloadSuccess ? (
                    <>
                      <Check size={14} />
                      <span>Downloaded!</span>
                    </>
                  ) : (
                    <>
                      <Download size={14} />
                      <span>Download</span>
                    </>
                  )}
                </button>

                {/* Close Button */}
                <button
                  onClick={() => {
                    setSelectedPhoto(null);
                    setDownloadSuccess(false);
                  }}
                  style={{
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    color: '#ffffff',
                    width: '34px',
                    height: '34px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                  aria-label="Close photo preview"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Photo Container */}
            <div style={{
              width: '100%',
              maxHeight: '70vh',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: '#07150c',
              borderRadius: '12px',
              overflow: 'hidden'
            }}>
              <img
                src={selectedPhoto.media_url}
                alt={selectedPhoto.event_title || 'Match moment'}
                style={{
                  maxWidth: '100%',
                  maxHeight: '70vh',
                  objectFit: 'contain',
                  borderRadius: '10px'
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
