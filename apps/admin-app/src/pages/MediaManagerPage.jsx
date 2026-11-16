import React, { useState, useRef, useEffect } from 'react';
import { Image, Upload, Tag, CheckCircle2, Trash2, X, Eye, Filter, FolderPlus, ArrowRight } from 'lucide-react';

import { formatDate } from '../lib/format';
import { prepareImage, uploadPrepared, removeUploaded, formatKb } from '../lib/mediaUpload';

export default function MediaManagerPage({ mediaList = [], events = [], onAddMedia, onDeleteMedia }) {
  const [activeTab, setActiveTab] = useState('upload'); // 'upload' | 'view'
  const [stagedImages, setStagedImages] = useState([]);
  const [defaultEventId, setDefaultEventId] = useState('');
  const [selectedFilterEventId, setSelectedFilterEventId] = useState('');
  
  const [previewPhoto, setPreviewPhoto] = useState(null); // { url, title, event_title }
  const [uploadSuccessCount, setUploadSuccessCount] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef(null);

  // Free the staged previews' object URLs when leaving the page.
  const stagedRef = useRef(stagedImages);
  stagedRef.current = stagedImages;
  useEffect(() => () => stagedRef.current.forEach(item => URL.revokeObjectURL(item.previewUrl)), []);

  // Sort events in descending order of event_date (recent events first)
  const sortedEvents = [...events].sort((a, b) => {
    const dateA = new Date(a.event_date || a.created_at || 0);
    const dateB = new Date(b.event_date || b.created_at || 0);
    return dateB - dateA;
  });

  // Resize each picked photo in the browser (full copy + thumbnail) and stage it for tagging.
  // Nothing is stored inline: publishing uploads the files to Storage (see lib/mediaUpload).
  const handleFilesSelected = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = null; // so the same files can be picked again
    if (!files.length) return;

    const newStaged = [];
    let unreadable = 0;
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      try {
        const prepared = await prepareImage(file);
        newStaged.push({
          id: `staged_${Math.random().toString(36).substring(2, 10)}`,
          name: file.name,
          prepared,
          previewUrl: prepared.previewUrl,
          event_id: defaultEventId || '',
          sizeStr: `${formatKb(prepared.full.size)} (optimized)`
        });
      } catch (err) {
        unreadable += 1;
        console.warn('Could not process image:', file.name, err);
      }
    }

    setUploadError(unreadable ? `${unreadable} file${unreadable > 1 ? 's' : ''} couldn't be read as an image and ${unreadable > 1 ? 'were' : 'was'} skipped.` : '');
    if (newStaged.length > 0) {
      setStagedImages(prev => [...prev, ...newStaged]);
    }
  };

  // Bulk update event for all staged images
  const handleApplyDefaultEventToAll = () => {
    setStagedImages(prev => prev.map(img => ({ ...img, event_id: defaultEventId })));
  };

  // Remove single staged image
  const handleRemoveStaged = (id) => {
    setStagedImages(prev => {
      const removed = prev.find(item => item.id === id);
      if (removed) URL.revokeObjectURL(removed.previewUrl);
      return prev.filter(item => item.id !== id);
    });
  };

  const handleClearStaged = () => {
    stagedImages.forEach(item => URL.revokeObjectURL(item.previewUrl));
    setStagedImages([]);
  };

  // Update event for specific staged item
  const handleStagedEventChange = (id, eventId) => {
    setStagedImages(prev => prev.map(item => item.id === id ? { ...item, event_id: eventId } : item));
  };

  // Upload each staged photo to Storage, then record its path. Failed items stay staged.
  const handleSubmitUploads = async () => {
    if (!stagedImages.length || isSubmitting) return;

    setIsSubmitting(true);
    setUploadError('');
    const failed = [];
    let published = 0;

    for (const item of stagedImages) {
      let path = null;
      try {
        path = await uploadPrepared(item.prepared, item.event_id || null);
        const saved = await onAddMedia({ event_id: item.event_id || null, storage_path: path });
        if (!saved) throw new Error('The photo could not be saved');
        URL.revokeObjectURL(item.previewUrl);
        published += 1;
      } catch (err) {
        console.warn('Photo upload failed:', item.name, err);
        if (path) await removeUploaded(path);
        failed.push(item);
      }
    }

    setStagedImages(failed);
    setIsSubmitting(false);
    if (failed.length) {
      setUploadError(`${failed.length} photo${failed.length > 1 ? 's' : ''} failed to upload. They're still staged below: try publishing again.`);
    }
    if (published) {
      setUploadSuccessCount(published);
      setTimeout(() => setUploadSuccessCount(null), 5000);
    }
  };

  // Filtered media for Tab 2
  const filteredMediaList = selectedFilterEventId
    ? mediaList.filter(m => m.event_id === selectedFilterEventId)
    : mediaList;

  return (
    <div className="admin-page-container">
      {/* Header */}
      <div style={{ marginBottom: '20px' }}>
        <h1 style={{ fontSize: 'clamp(1.4rem, 5vw, 1.85rem)', fontWeight: 800, color: 'var(--text-main)', marginBottom: '4px', letterSpacing: '-0.02em' }}>
          Match Photography & Media Hub
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.4 }}>
          Bulk upload fixture photos and organize published community media.
        </p>
      </div>

      {/* Main Tabs Navigation (Responsive 50/50 on Mobile) */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '8px',
        borderBottom: '1px solid var(--border-subtle)',
        marginBottom: '22px',
        paddingBottom: '2px'
      }}>
        <button
          onClick={() => setActiveTab('upload')}
          style={{
            padding: '12px 14px',
            borderRadius: '10px 10px 0 0',
            background: activeTab === 'upload' ? 'rgba(236, 199, 46, 0.15)' : 'transparent',
            color: activeTab === 'upload' ? 'var(--accent-gold)' : 'var(--text-muted)',
            borderBottom: activeTab === 'upload' ? '3px solid var(--accent-gold)' : '3px solid transparent',
            fontWeight: 700,
            fontSize: '0.88rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            textAlign: 'center'
          }}
        >
          <Upload size={16} />
          <span>Bulk Upload</span>
          {stagedImages.length > 0 && (
            <span style={{
              background: 'var(--accent-gold)',
              color: '#0d2615',
              fontSize: '0.7rem',
              fontWeight: 800,
              padding: '1px 6px',
              borderRadius: '10px'
            }}>
              {stagedImages.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('view')}
          style={{
            padding: '12px 14px',
            borderRadius: '10px 10px 0 0',
            background: activeTab === 'view' ? 'rgba(236, 199, 46, 0.15)' : 'transparent',
            color: activeTab === 'view' ? 'var(--accent-gold)' : 'var(--text-muted)',
            borderBottom: activeTab === 'view' ? '3px solid var(--accent-gold)' : '3px solid transparent',
            fontWeight: 700,
            fontSize: '0.88rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            textAlign: 'center'
          }}
        >
          <Image size={16} />
          <span>Gallery ({mediaList.length})</span>
        </button>
      </div>

      {/* TAB 1: BULK IMAGE UPLOAD */}
      {activeTab === 'upload' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {uploadError && (
            <div role="alert" style={{
              padding: '12px 16px',
              borderRadius: '12px',
              background: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#fca5a5',
              fontSize: '0.85rem',
              fontWeight: 600
            }}>
              {uploadError}
            </div>
          )}

          {/* Success Banner */}
          {uploadSuccessCount !== null && (
            <div style={{
              padding: '14px 16px',
              borderRadius: '12px',
              background: 'rgba(236, 199, 46, 0.15)',
              border: '1px solid rgba(236, 199, 46, 0.35)',
              color: 'var(--text-main)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              flexWrap: 'wrap'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CheckCircle2 size={18} style={{ color: 'var(--accent-gold)', flexShrink: 0 }} />
                <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>
                  Published {uploadSuccessCount} photo{uploadSuccessCount > 1 ? 's' : ''} to gallery!
                </span>
              </div>
              <button
                onClick={() => setActiveTab('view')}
                className="admin-btn-secondary"
                style={{ fontSize: '0.8rem', padding: '6px 12px' }}
              >
                View Gallery <ArrowRight size={13} />
              </button>
            </div>
          )}

          {/* Bulk Dropzone & Default Event Selection */}
          <div className="admin-card" style={{ padding: 'clamp(14px, 4vw, 24px)' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FolderPlus size={18} style={{ color: 'var(--accent-gold)' }} />
              Upload Photos
            </h2>

            {/* File Dropzone */}
            <div
              onClick={() => fileInputRef.current?.click()}
              style={{
                border: '2px dashed rgba(236, 199, 46, 0.35)',
                borderRadius: '12px',
                padding: '28px 16px',
                textAlign: 'center',
                background: 'rgba(18, 51, 28, 0.5)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px'
              }}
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
                width: '48px',
                height: '48px',
                borderRadius: '50%',
                background: 'rgba(236, 199, 46, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--accent-gold)'
              }}>
                <Upload size={22} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-main)' }}>
                  Tap or Drag photos here to upload
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                  PNG, JPG, WEBP • Resized in your browser, then stored in the photo library
                </div>
              </div>
            </div>

            {/* Default Fixture Selection & Bulk Apply */}
            <div style={{
              marginTop: '16px',
              paddingTop: '16px',
              borderTop: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                  Default Fixture for Uploads:
                </label>
                <select
                  value={defaultEventId}
                  onChange={(e) => setDefaultEventId(e.target.value)}
                  className="admin-input"
                  style={{ width: '100%' }}
                >
                  <option value="">-- General Match Highlight (No specific fixture) --</option>
                  {sortedEvents.map(ev => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title} ({formatDate(ev.event_date)})
                    </option>
                  ))}
                </select>
              </div>

              {stagedImages.length > 0 && (
                <button
                  type="button"
                  onClick={handleApplyDefaultEventToAll}
                  className="admin-btn-secondary"
                  style={{ fontSize: '0.82rem', width: '100%', justifyContent: 'center' }}
                  title="Apply default event tag to all staged items below"
                >
                  <Tag size={14} style={{ color: 'var(--accent-gold)' }} />
                  Apply Default Tag to All Staged ({stagedImages.length})
                </button>
              )}
            </div>
          </div>

          {/* Staged Images List */}
          <div className="admin-card" style={{ padding: 'clamp(14px, 4vw, 24px)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)' }}>
                  Staged Photos ({stagedImages.length})
                </h2>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Tag each photo to its fixture before publishing.
                </p>
              </div>

              {stagedImages.length > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={handleClearStaged}
                    disabled={isSubmitting}
                    style={{ background: 'transparent', color: '#f87171', border: 'none', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600, padding: '4px 8px' }}
                  >
                    Clear All
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmitUploads}
                    disabled={isSubmitting}
                    className="admin-btn-primary"
                    style={{ padding: '8px 16px', fontSize: '0.84rem' }}
                  >
                    <Upload size={14} />
                    {isSubmitting ? 'Uploading...' : `Publish (${stagedImages.length})`}
                  </button>
                </div>
              )}
            </div>

            {stagedImages.length > 0 ? (
              <>
                {/* Desktop View: Table */}
                <div className="desktop-only-block admin-table-container">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th style={{ width: '70px' }}>Preview</th>
                        <th>Image Source</th>
                        <th style={{ minWidth: '260px' }}>Associated Fixture</th>
                        <th style={{ width: '60px', textAlign: 'center' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stagedImages.map((item, index) => (
                        <tr key={item.id}>
                          <td>
                            <div
                              onClick={() => setPreviewPhoto({ url: item.previewUrl, title: item.name })}
                              style={{ width: '56px', height: '42px', borderRadius: '6px', overflow: 'hidden', cursor: 'pointer', border: '1px solid var(--border-subtle)' }}
                            >
                              <img src={item.previewUrl} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            </div>
                          </td>
                          <td>
                            <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-main)' }}>#{index + 1}. {item.name}</div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>{item.sizeStr}</div>
                          </td>
                          <td>
                            <select
                              value={item.event_id}
                              onChange={(e) => handleStagedEventChange(item.id, e.target.value)}
                              className="admin-input"
                              style={{ padding: '7px 10px', fontSize: '0.82rem' }}
                            >
                              <option value="">-- General Match Highlight --</option>
                              {sortedEvents.map(ev => (
                                <option key={ev.id} value={ev.id}>
                                  {ev.title} ({formatDate(ev.event_date)})
                                </option>
                              ))}
                            </select>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <button
                              type="button"
                              onClick={() => handleRemoveStaged(item.id)}
                              style={{ background: 'transparent', color: '#f87171', border: 'none', cursor: 'pointer', padding: '6px' }}
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile View: Clean Card List */}
                <div className="mobile-only-block" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {stagedImages.map((item, index) => (
                    <div
                      key={item.id}
                      style={{
                        background: 'rgba(18, 51, 28, 0.6)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: '10px',
                        padding: '12px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px'
                      }}
                    >
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <div
                          onClick={() => setPreviewPhoto({ url: item.previewUrl, title: item.name })}
                          style={{
                            width: '56px',
                            height: '56px',
                            borderRadius: '8px',
                            overflow: 'hidden',
                            flexShrink: 0,
                            border: '1px solid var(--border-subtle)',
                            cursor: 'pointer'
                          }}
                        >
                          <img src={item.previewUrl} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#ffffff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            #{index + 1}. {item.name}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', marginTop: '2px' }}>
                            {item.sizeStr}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveStaged(item.id)}
                          style={{
                            background: 'rgba(239, 68, 68, 0.12)',
                            color: '#f87171',
                            border: '1px solid rgba(239, 68, 68, 0.25)',
                            borderRadius: '8px',
                            padding: '8px',
                            cursor: 'pointer'
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>

                      {/* Event Tag Select */}
                      <div>
                        <select
                          value={item.event_id}
                          onChange={(e) => handleStagedEventChange(item.id, e.target.value)}
                          className="admin-input"
                          style={{ padding: '8px 10px', fontSize: '0.82rem' }}
                        >
                          <option value="">-- General Match Highlight --</option>
                          {sortedEvents.map(ev => (
                            <option key={ev.id} value={ev.id}>
                              {ev.title} ({formatDate(ev.event_date)})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}

                  {/* Mobile Full-Width Submit Button */}
                  <button
                    type="button"
                    onClick={handleSubmitUploads}
                    disabled={isSubmitting}
                    className="admin-btn-primary"
                    style={{ width: '100%', padding: '12px', marginTop: '6px' }}
                  >
                    <Upload size={16} />
                    {isSubmitting ? 'Uploading...' : `Publish (${stagedImages.length}) Photos`}
                  </button>
                </div>
              </>
            ) : (
              <div style={{
                textAlign: 'center',
                padding: '40px 16px',
                background: 'rgba(18, 51, 28, 0.5)',
                borderRadius: '10px',
                border: '1px dashed var(--border-subtle)'
              }}>
                <Upload size={28} style={{ color: 'var(--text-dim)', marginBottom: '8px' }} />
                <h3 style={{ fontSize: '0.92rem', color: 'var(--text-main)', marginBottom: '4px' }}>
                  No photos staged yet
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Choose photos using the upload button above to prepare them.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: VIEW UPLOADED IMAGES */}
      {activeTab === 'view' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* Controls & Filter Bar */}
          <div className="admin-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Image size={18} style={{ color: 'var(--accent-gold)' }} />
              <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)' }}>
                Published Gallery ({filteredMediaList.length})
              </h2>
            </div>

            {/* Event Filter Dropdown */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Filter size={15} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
              <select
                value={selectedFilterEventId}
                onChange={(e) => setSelectedFilterEventId(e.target.value)}
                className="admin-input"
                style={{ padding: '8px 12px', fontSize: '0.82rem', width: '100%' }}
              >
                <option value="">All Events & Highlights</option>
                {sortedEvents.map(ev => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title} ({formatDate(ev.event_date)})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Media Grid (2-column on mobile, up to 4 on desktop) */}
          {filteredMediaList.length > 0 ? (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 150px), 1fr))',
              gap: '12px'
            }}>
              {filteredMediaList.map((media) => (
                <div key={media.id} className="admin-card" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column', borderRadius: '10px' }}>
                  {/* Image container */}
                  <div
                    onClick={() => setPreviewPhoto({ url: media.media_url, title: media.event_title || 'Match Photo', event_title: media.event_title })}
                    style={{ position: 'relative', aspectRatio: '1/1', overflow: 'hidden', cursor: 'pointer' }}
                  >
                    <img
                      src={media.thumbnail_url || media.media_url}
                      alt={media.event_title || 'Match photo'}
                      decoding="async"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      loading="lazy"
                    />

                    {/* Tag badge */}
                    {media.event_title && (
                      <div style={{
                        position: 'absolute',
                        top: '6px',
                        left: '6px',
                        right: '6px',
                        background: 'rgba(14, 38, 22, 0.92)',
                        backdropFilter: 'blur(6px)',
                        padding: '3px 8px',
                        borderRadius: '12px',
                        border: '1px solid var(--border-subtle)',
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        color: 'var(--accent-gold)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}>
                        {media.event_title}
                      </div>
                    )}

                    {/* Quick view indicator */}
                    <div style={{
                      position: 'absolute',
                      bottom: '6px',
                      right: '6px',
                      background: 'rgba(0,0,0,0.65)',
                      borderRadius: '50%',
                      padding: '5px',
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <Eye size={12} />
                    </div>
                  </div>

                  {/* Card bottom bar */}
                  <div style={{ padding: '8px 10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-subtle)', background: 'rgba(0, 0, 0, 0.2)' }}>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                      {formatDate(media.uploaded_at || Date.now())}
                    </span>
                    <button
                      onClick={() => onDeleteMedia(media.id)}
                      style={{ background: 'transparent', color: '#f87171', border: 'none', cursor: 'pointer', padding: '4px' }}
                      title="Delete photo"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="admin-card" style={{ padding: '40px 16px', textAlign: 'center' }}>
              <Image size={32} style={{ color: 'var(--text-dim)', marginBottom: '8px' }} />
              <h3 style={{ fontSize: '1rem', color: 'var(--text-main)', marginBottom: '4px' }}>
                No uploaded media found
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                {selectedFilterEventId ? 'No photos tagged under this fixture filter.' : 'Upload photos above to build the gallery.'}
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
            background: 'rgba(10, 26, 15, 0.94)',
            backdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '850px', width: '100%', position: 'relative' }}
          >
            {/* Close button with high-contrast circular glass inside view */}
            <button
              onClick={() => setPreviewPhoto(null)}
              style={{
                position: 'absolute',
                top: '12px',
                right: '12px',
                background: 'rgba(0, 0, 0, 0.75)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                borderRadius: '50%',
                width: '36px',
                height: '36px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                cursor: 'pointer',
                zIndex: 10
              }}
              aria-label="Close preview"
            >
              <X size={20} />
            </button>

            <img
              src={previewPhoto.url}
              alt="Full Preview"
              style={{
                width: '100%',
                maxHeight: '75vh',
                objectFit: 'contain',
                borderRadius: '12px',
                border: '1px solid rgba(236, 199, 46, 0.35)',
                backgroundColor: '#000000'
              }}
            />

            {previewPhoto.event_title && (
              <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ padding: '4px 10px', borderRadius: '16px', background: 'rgba(236, 199, 46, 0.2)', color: 'var(--accent-gold)', fontSize: '0.8rem', fontWeight: 700 }}>
                  <Tag size={12} style={{ display: 'inline', marginRight: '4px' }} />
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
