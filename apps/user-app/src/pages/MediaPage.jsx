import React, { useState } from 'react';
import { Image, Tag, Calendar, X, Maximize2 } from 'lucide-react';

export default function MediaPage({ mediaList = [], onSelectEvent }) {
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '32px 20px 60px 20px' }}>
      <div style={{ marginBottom: '32px' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 12px', borderRadius: '20px', background: 'rgba(236, 199, 46, 0.15)', border: '1px solid rgba(236, 199, 46, 0.35)', color: 'var(--accent-gold)', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', marginBottom: '12px' }}>
          <Image size={14} /> Match Photography & Action Shots
        </div>
        <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
          Community Match Gallery
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
          Official photos captured by match organizers across our weekly London fixtures.
        </p>
      </div>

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
                src={photo.media_url}
                alt={photo.caption || 'Match moment'}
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
          onClick={() => setSelectedPhoto(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(10, 26, 15, 0.92)',
            backdropFilter: 'blur(12px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px'
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '900px', width: '100%', position: 'relative' }}
          >
            <button
              onClick={() => setSelectedPhoto(null)}
              style={{
                position: 'absolute',
                top: '-40px',
                right: '0',
                background: 'transparent',
                border: 'none',
                color: '#ffffff',
                cursor: 'pointer'
              }}
            >
              <X size={28} />
            </button>

            <img
              src={selectedPhoto.media_url}
              alt="Match photo"
              style={{
                width: '100%',
                maxHeight: '75vh',
                objectFit: 'contain',
                borderRadius: '12px',
                border: '1px solid var(--border-gold)'
              }}
            />

            {selectedPhoto.event_title && (
              <div style={{ marginTop: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <div style={{ fontSize: '0.92rem', color: 'var(--accent-gold)', fontWeight: 700 }}>
                  ⚽ {selectedPhoto.event_title}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
