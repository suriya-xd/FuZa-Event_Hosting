import React, { useState, useRef } from 'react';
import { Image, Upload, Tag, CheckCircle2, Trash2, X, Eye, Filter, Search, Plus, Sparkles, FolderPlus, ArrowRight } from 'lucide-react';

export default function MediaManagerPage({ mediaList = [], events = [], onAddMedia, onDeleteMedia }) {
  const [activeTab, setActiveTab] = useState('upload'); // 'upload' | 'view'
  const [stagedImages, setStagedImages] = useState([]);
  const [defaultEventId, setDefaultEventId] = useState('');
  const [selectedFilterEventId, setSelectedFilterEventId] = useState('');
  
  const [previewPhoto, setPreviewPhoto] = useState(null); // { url, title, event_title }
  const [uploadSuccessCount, setUploadSuccessCount] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef(null);

  // Sort events in descending order of event_date (recent events first)
  const sortedEvents = [...events].sort((a, b) => {
    const dateA = new Date(a.event_date || a.created_at || 0);
    const dateB = new Date(b.event_date || b.created_at || 0);
    return dateB - dateA;
  });

// Compress and optimize image client-side to prevent massive payload and memory overhead
const compressImage = (file, maxWidth = 1600, quality = 0.8) => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new window.Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const compressed = canvas.toDataURL('image/jpeg', quality);
        resolve(compressed);
      };
      img.onerror = () => resolve(e.target.result);
      img.src = e.target.result;
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
};

  // Handle local file picker (Bulk selection with client-side compression)
  const handleFilesSelected = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const newStaged = [];
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      try {
        const compressedDataUrl = await compressImage(file);
        if (compressedDataUrl) {
          const estimatedKb = Math.round((compressedDataUrl.length * 0.75) / 1024);
          newStaged.push({
            id: `staged_${Math.random().toString(36).substring(2, 10)}`,
            name: file.name,
            media_url: compressedDataUrl,
            event_id: defaultEventId || '',
            sizeStr: `${estimatedKb} KB (optimized)`
          });
        }
      } catch (err) {
        console.warn('Image compression fallback:', err);
      }
    }

    if (newStaged.length > 0) {
      setStagedImages(prev => [...prev, ...newStaged]);
    }

    // Reset file input so user can re-add same files if desired
    e.target.value = null;
  };

  // Bulk update event for all staged images
  const handleApplyDefaultEventToAll = () => {
    setStagedImages(prev => prev.map(img => ({ ...img, event_id: defaultEventId })));
  };

  // Remove single staged image
  const handleRemoveStaged = (id) => {
    setStagedImages(prev => prev.filter(item => item.id !== id));
  };

  // Update event for specific staged item
  const handleStagedEventChange = (id, eventId) => {
    setStagedImages(prev => prev.map(item => item.id === id ? { ...item, event_id: eventId } : item));
  };

  // Submit all staged images to Supabase / Backend
  const handleSubmitUploads = async () => {
    if (!stagedImages.length || isSubmitting) return;

    setIsSubmitting(true);

    const mediaToSave = stagedImages.map(item => {
      const matchedEvent = sortedEvents.find(ev => ev.id === item.event_id);
      return {
        id: `media_${Math.random().toString(36).substring(2, 10)}`,
        event_id: item.event_id || null,
        event_title: matchedEvent ? matchedEvent.title : 'General Match Photo',
        storage_path: `photos/${item.name || 'match_photo.jpg'}`,
        media_url: item.media_url,
        uploaded_at: new Date().toISOString()
      };
    });

    await onAddMedia(mediaToSave);

    const count = mediaToSave.length;
    setStagedImages([]);
    setIsSubmitting(false);
    setUploadSuccessCount(count);
    setTimeout(() => setUploadSuccessCount(null), 5000);
  };

  // Filtered media for Tab 2
  const filteredMediaList = selectedFilterEventId
    ? mediaList.filter(m => m.event_id === selectedFilterEventId)
    : mediaList;

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '32px 20px 60px 20px' }}>
      {/* Header */}
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '6px' }}>
          Match Photography & Media Hub
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Bulk upload high-resolution fixture photos and organize published community media.
        </p>
      </div>

      {/* Main Tabs Navigation */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        borderBottom: '1px solid var(--border-subtle)',
        marginBottom: '28px',
        paddingBottom: '2px'
      }}>
        <button
          onClick={() => setActiveTab('upload')}
          style={{
            padding: '12px 22px',
            borderRadius: '10px 10px 0 0',
            background: activeTab === 'upload' ? 'rgba(236, 199, 46, 0.15)' : 'transparent',
            color: activeTab === 'upload' ? 'var(--accent-gold)' : 'var(--text-muted)',
            borderBottom: activeTab === 'upload' ? '3px solid var(--accent-gold)' : '3px solid transparent',
            fontWeight: 700,
            fontSize: '0.92rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer',
            transition: 'all 0.2s ease'
          }}
        >
          <Upload size={18} />
          Image Bulk Upload
          {stagedImages.length > 0 && (
            <span style={{
              background: 'var(--accent-gold)',
              color: '#0d2615',
              fontSize: '0.75rem',
              fontWeight: 800,
              padding: '2px 8px',
              borderRadius: '12px',
              marginLeft: '4px'
            }}>
              {stagedImages.length} staged
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('view')}
          style={{
            padding: '12px 22px',
            borderRadius: '10px 10px 0 0',
            background: activeTab === 'view' ? 'rgba(236, 199, 46, 0.15)' : 'transparent',
            color: activeTab === 'view' ? 'var(--accent-gold)' : 'var(--text-muted)',
            borderBottom: activeTab === 'view' ? '3px solid var(--accent-gold)' : '3px solid transparent',
            fontWeight: 700,
            fontSize: '0.92rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer',
            transition: 'all 0.2s ease'
          }}
        >
          <Image size={18} />
          View Uploaded Images
          <span style={{
            background: 'rgba(255, 255, 255, 0.15)',
            color: '#ffffff',
            fontSize: '0.75rem',
            fontWeight: 700,
            padding: '2px 8px',
            borderRadius: '12px',
            marginLeft: '4px'
          }}>
            {mediaList.length}
          </span>
        </button>
      </div>

      {/* TAB 1: BULK IMAGE UPLOAD */}
      {activeTab === 'upload' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
          {/* Success Banner */}
          {uploadSuccessCount !== null && (
            <div style={{
              padding: '16px 20px',
              borderRadius: '12px',
              background: 'rgba(236, 199, 46, 0.15)',
              border: '1px solid rgba(236, 199, 46, 0.35)',
              color: 'var(--text-main)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <CheckCircle2 size={20} style={{ color: 'var(--accent-gold)' }} />
                <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>
                  Successfully published {uploadSuccessCount} photo{uploadSuccessCount > 1 ? 's' : ''} to the community gallery!
                </span>
              </div>
              <button
                onClick={() => setActiveTab('view')}
                className="admin-btn-secondary"
                style={{ fontSize: '0.85rem', padding: '6px 14px' }}
              >
                View Gallery <ArrowRight size={14} />
              </button>
            </div>
          )}

          {/* Bulk Dropzone & URL Input Container */}
          <div className="admin-card" style={{ padding: '24px' }}>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FolderPlus size={18} style={{ color: 'var(--accent-gold)' }} />
              Add Images to Bulk Staging List
            </h2>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '20px' }}>
              {/* File Dropzone */}
              <div
                onClick={() => fileInputRef.current?.click()}
                style={{
                  border: '2px dashed rgba(236, 199, 46, 0.35)',
                  borderRadius: '12px',
                  padding: '36px 20px',
                  textAlign: 'center',
                  background: 'rgba(18, 51, 28, 0.5)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '12px'
                }}
                onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--accent-gold)'}
                onMouseOut={(e) => e.currentTarget.style.borderColor = 'rgba(236, 199, 46, 0.35)'}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  multiple
                  accept="image/*"
                  onChange={handleFilesSelected}
                  style={{ display: 'none' }}
                />
                <div style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: '50%',
                  background: 'rgba(236, 199, 46, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--accent-gold)'
                }}>
                  <Upload size={24} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-main)' }}>
                    Click or Drag & Drop multiple images here to bulk upload
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                    Supports PNG, JPG, JPEG, WEBP files
                  </div>
                </div>
              </div>
            </div>

            {/* Default Fixture Selection & Bulk Apply */}
            <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: '280px' }}>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                  Default Event for Uploads:
                </label>
                <select
                  value={defaultEventId}
                  onChange={(e) => setDefaultEventId(e.target.value)}
                  className="admin-input"
                  style={{ maxWidth: '400px' }}
                >
                  <option value="">-- General Match Highlight (No specific fixture) --</option>
                  {sortedEvents.map(ev => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title} ({new Date(ev.event_date).toLocaleDateString('en-GB')})
                    </option>
                  ))}
                </select>
              </div>

              {stagedImages.length > 0 && (
                <button
                  type="button"
                  onClick={handleApplyDefaultEventToAll}
                  className="admin-btn-secondary"
                  style={{ fontSize: '0.82rem' }}
                  title="Apply default event tag to all staged items below"
                >
                  <Tag size={14} style={{ color: 'var(--accent-gold)' }} />
                  Apply Default Tag to All Staged ({stagedImages.length})
                </button>
              )}
            </div>
          </div>

          {/* Staged Images List */}
          <div className="admin-card" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  Staged Upload List ({stagedImages.length})
                </h2>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                  Review photos and set associated event tags before submitting.
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {stagedImages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setStagedImages([])}
                    style={{ background: 'transparent', color: '#f87171', border: 'none', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 600 }}
                  >
                    Clear List
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSubmitUploads}
                  disabled={stagedImages.length === 0 || isSubmitting}
                  className="admin-btn-primary"
                  style={{ opacity: stagedImages.length === 0 || isSubmitting ? 0.5 : 1 }}
                >
                  <Upload size={16} />
                  {isSubmitting ? 'Uploading...' : `Submit (${stagedImages.length}) Photos`}
                </button>
              </div>
            </div>

            {stagedImages.length > 0 ? (
              <div style={{ overflowX: 'auto' }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th style={{ width: '80px' }}>Preview</th>
                      <th>Image Source</th>
                      <th style={{ minWidth: '300px' }}>Associated Fixture Tag (Recent First)</th>
                      <th style={{ width: '70px', textAlign: 'center' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stagedImages.map((item, index) => (
                      <tr key={item.id}>
                        {/* Thumbnail & Preview Trigger */}
                        <td>
                          <div
                            onClick={() => setPreviewPhoto({ url: item.media_url, title: item.name })}
                            style={{
                              width: '64px',
                              height: '48px',
                              borderRadius: '6px',
                              overflow: 'hidden',
                              position: 'relative',
                              cursor: 'pointer',
                              border: '1px solid var(--border-subtle)'
                            }}
                            title="Click to preview image"
                          >
                            <img
                              src={item.media_url}
                              alt="Preview"
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                            <div style={{
                              position: 'absolute',
                              inset: 0,
                              background: 'rgba(0,0,0,0.4)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              opacity: 0,
                              transition: 'opacity 0.2s ease'
                            }}
                            onMouseOver={(e) => e.currentTarget.style.opacity = 1}
                            onMouseOut={(e) => e.currentTarget.style.opacity = 0}
                            >
                              <Eye size={16} style={{ color: '#ffffff' }} />
                            </div>
                          </div>
                        </td>

                        {/* Image Name / Info */}
                        <td>
                          <div style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-main)' }}>
                            #{index + 1}. {item.name}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: '2px' }}>
                            {item.sizeStr}
                          </div>
                        </td>

                        {/* Searchable / Sorted Event Select */}
                        <td>
                          <select
                            value={item.event_id}
                            onChange={(e) => handleStagedEventChange(item.id, e.target.value)}
                            className="admin-input"
                            style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                          >
                            <option value="">-- General Match Highlight (No specific fixture) --</option>
                            {sortedEvents.map(ev => (
                              <option key={ev.id} value={ev.id}>
                                {ev.title} ({new Date(ev.event_date).toLocaleDateString('en-GB')})
                              </option>
                            ))}
                          </select>
                        </td>

                        {/* Remove Action */}
                        <td style={{ textAlign: 'center' }}>
                          <button
                            type="button"
                            onClick={() => handleRemoveStaged(item.id)}
                            style={{ background: 'transparent', color: '#f87171', border: 'none', cursor: 'pointer', padding: '6px' }}
                            title="Remove photo from staged list"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div style={{
                textAlign: 'center',
                padding: '50px 20px',
                background: 'rgba(18, 51, 28, 0.6)',
                borderRadius: '10px',
                border: '1px dashed var(--border-subtle)'
              }}>
                <Upload size={32} style={{ color: 'var(--text-dim)', marginBottom: '10px' }} />
                <h3 style={{ fontSize: '1rem', color: 'var(--text-main)', marginBottom: '4px' }}>
                  No photos staged for upload
                </h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Use the upload section above to add images to this list. They will only be published when you click Submit.
                </p>
              </div>
            )}

            {/* Bottom Submit Action Bar */}
            {stagedImages.length > 0 && (
              <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Ready to publish {stagedImages.length} image{stagedImages.length > 1 ? 's' : ''}
                </span>
                <button
                  type="button"
                  onClick={handleSubmitUploads}
                  disabled={isSubmitting}
                  className="admin-btn-primary"
                >
                  <Upload size={16} />
                  {isSubmitting ? 'Uploading...' : `Submit (${stagedImages.length}) Photos`}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: VIEW UPLOADED IMAGES */}
      {activeTab === 'view' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Controls & Filter Bar */}
          <div className="admin-card" style={{ padding: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Image size={20} style={{ color: 'var(--accent-gold)' }} />
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)' }}>
                Published Media Library ({filteredMediaList.length})
              </h2>
            </div>

            {/* Event Filter Dropdown (Sorted by event date desc) */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: '300px' }}>
              <Filter size={16} style={{ color: 'var(--text-muted)' }} />
              <select
                value={selectedFilterEventId}
                onChange={(e) => setSelectedFilterEventId(e.target.value)}
                className="admin-input"
                style={{ padding: '8px 12px', fontSize: '0.85rem' }}
              >
                <option value="">All Events & General Highlights</option>
                {sortedEvents.map(ev => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title} ({new Date(ev.event_date).toLocaleDateString('en-GB')})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Media Grid */}
          {filteredMediaList.length > 0 ? (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: '20px'
            }}>
              {filteredMediaList.map((media) => (
                <div key={media.id} className="admin-card" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                  {/* Image container */}
                  <div
                    onClick={() => setPreviewPhoto({ url: media.media_url, title: media.event_title || 'Match Photo', event_title: media.event_title })}
                    style={{ position: 'relative', aspectRatio: '16/10', overflow: 'hidden', cursor: 'pointer' }}
                  >
                    <img
                      src={media.media_url}
                      alt={media.event_title || 'Match photo'}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.3s ease' }}
                      onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.04)'}
                      onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
                    />

                    {/* Tag badge */}
                    {media.event_title && (
                      <div style={{
                        position: 'absolute',
                        top: '10px',
                        left: '10px',
                        background: 'rgba(18, 51, 28, 0.9)',
                        backdropFilter: 'blur(6px)',
                        padding: '4px 10px',
                        borderRadius: '16px',
                        border: '1px solid var(--border-subtle)',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        color: 'var(--accent-gold)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        boxShadow: '0 2px 6px rgba(0, 0, 0, 0.3)'
                      }}>
                        <Tag size={12} /> {media.event_title}
                      </div>
                    )}

                    {/* Hover eye preview hint */}
                    <div style={{
                      position: 'absolute',
                      bottom: '8px',
                      right: '8px',
                      background: 'rgba(0,0,0,0.6)',
                      borderRadius: '50%',
                      padding: '6px',
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <Eye size={14} />
                    </div>
                  </div>

                  {/* Card details */}
                  <div style={{ padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-subtle)' }}>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      Uploaded {new Date(media.uploaded_at || Date.now()).toLocaleDateString('en-GB')}
                    </span>
                    <button
                      onClick={() => onDeleteMedia(media.id)}
                      style={{ background: 'transparent', color: '#f87171', border: 'none', cursor: 'pointer', padding: '4px' }}
                      title="Delete photo"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="admin-card" style={{ padding: '60px 20px', textAlign: 'center' }}>
              <Image size={36} style={{ color: 'var(--text-dim)', marginBottom: '12px' }} />
              <h3 style={{ fontSize: '1.1rem', color: 'var(--text-main)', marginBottom: '6px' }}>
                No uploaded media found
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                {selectedFilterEventId ? 'No photos tagged under the selected fixture filter.' : 'No images have been uploaded to the community library yet.'}
              </p>
            </div>
          )}
        </div>
      )}

      {/* FULLSCREEN IMAGE PREVIEW LIGHTBOX MODAL */}
      {previewPhoto && (
        <div
          onClick={() => setPreviewPhoto(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(10, 26, 15, 0.92)',
            backdropFilter: 'blur(10px)',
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
              onClick={() => setPreviewPhoto(null)}
              style={{
                position: 'absolute',
                top: '-44px',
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
              src={previewPhoto.url}
              alt="Full Preview"
              style={{
                width: '100%',
                maxHeight: '75vh',
                objectFit: 'contain',
                borderRadius: '12px',
                border: '1px solid rgba(236, 199, 46, 0.35)'
              }}
            />

            {previewPhoto.event_title && (
              <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ padding: '4px 12px', borderRadius: '16px', background: 'rgba(236, 199, 46, 0.2)', color: 'var(--accent-gold)', fontSize: '0.82rem', fontWeight: 700 }}>
                  <Tag size={13} style={{ display: 'inline', marginRight: '4px' }} />
                  {previewPhoto.event_title}
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
