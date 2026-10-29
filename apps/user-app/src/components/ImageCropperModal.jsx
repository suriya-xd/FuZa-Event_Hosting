import React, { useState, useCallback, useEffect } from 'react';
import Cropper from 'react-easy-crop';
import 'react-easy-crop/react-easy-crop.css';
import { X, Check, RotateCw, ZoomIn, ZoomOut, Circle, Square, RefreshCcw, Loader2 } from 'lucide-react';
import { getCroppedImg } from '../lib/imageUtils';

export default function ImageCropperModal({
  imageSrc,
  onCropSave,
  onClose,
  title = 'Crop Profile Photo'
}) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [cropShape, setCropShape] = useState('round'); // 'round' | 'rect'
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Handle ESC key to dismiss
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const onCropComplete = useCallback((croppedArea, pixels) => {
    setCroppedAreaPixels(pixels);
  }, []);

  const handleRotate = () => {
    setRotation((prev) => (prev + 90) % 360);
  };

  const handleReset = () => {
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
  };

  const handleSaveCrop = async () => {
    if (!croppedAreaPixels || !imageSrc) return;
    setProcessing(true);
    setErrorMsg('');
    try {
      const croppedImage = await getCroppedImg(imageSrc, croppedAreaPixels, rotation);
      if (croppedImage) {
        onCropSave(croppedImage);
      } else {
        throw new Error('Failed to generate cropped image.');
      }
    } catch (err) {
      console.error('Cropping error:', err);
      setErrorMsg(err.message || 'Error processing cropped image. Please try again.');
      setProcessing(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      style={{
        zIndex: 250, // Stack safely above other modals like AuthModal
        backgroundColor: 'rgba(8, 20, 12, 0.88)'
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !processing) onClose();
      }}
    >
      <div
        className="modal-content-responsive"
        style={{
          width: '100%',
          maxWidth: '520px',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-gold)',
          borderRadius: '24px',
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.65)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        {/* Mobile Grab Handle */}
        <div className="sheet-grab-handle mobile-only" style={{ marginTop: '10px' }} />

        {/* Modal Header */}
        <div
          style={{
            padding: '18px 24px',
            borderBottom: '1px solid var(--border-glass)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'rgba(21, 60, 32, 0.5)'
          }}
        >
          <div>
            <h3
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: '1.2rem',
                fontWeight: 700,
                color: 'var(--text-primary)',
                margin: 0
              }}
            >
              {title}
            </h3>
            <p style={{ margin: '4px 0 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Drag to reposition, pinch or use slider to zoom
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={processing}
            style={{
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid var(--border-glass)',
              borderRadius: '50%',
              width: '36px',
              height: '36px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
            title="Cancel and Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Crop Viewport */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '320px',
            background: '#091b10',
            overflow: 'hidden'
          }}
        >
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            rotation={rotation}
            aspect={1}
            cropShape={cropShape}
            showGrid={true}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onRotationChange={setRotation}
            onCropComplete={onCropComplete}
            classes={{
              containerClassName: 'fuza-cropper-container',
              cropAreaClassName: 'fuza-cropper-area'
            }}
            style={{
              cropAreaStyle: {
                border: '2px solid var(--accent-gold)',
                boxShadow: '0 0 0 9999px rgba(10, 26, 15, 0.78)'
              }
            }}
          />
        </div>

        {/* Controls Toolbar */}
        <div
          style={{
            padding: '18px 24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            background: 'var(--bg-subtle)'
          }}
        >
          {errorMsg && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: '8px',
                background: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                color: '#f87171',
                fontSize: '0.82rem'
              }}
            >
              {errorMsg}
            </div>
          )}

          {/* Zoom Slider */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', minWidth: '42px', fontWeight: 600 }}>
              Zoom
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(1, z - 0.2))}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center'
              }}
              title="Zoom out"
            >
              <ZoomOut size={16} />
            </button>
            <input
              type="range"
              min={1}
              max={3}
              step={0.05}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              style={{
                flex: 1,
                accentColor: 'var(--accent-gold)',
                cursor: 'pointer'
              }}
            />
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(3, z + 0.2))}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center'
              }}
              title="Zoom in"
            >
              <ZoomIn size={16} />
            </button>
            <span
              style={{
                fontSize: '0.78rem',
                color: 'var(--accent-gold)',
                fontWeight: 700,
                minWidth: '34px',
                textAlign: 'right'
              }}
            >
              {zoom.toFixed(1)}x
            </span>
          </div>

          {/* Tools Bar (Rotate, Shape toggle, Reset) */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              flexWrap: 'wrap',
              paddingTop: '6px',
              borderTop: '1px solid var(--border-glass)'
            }}
          >
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <button
                type="button"
                onClick={handleRotate}
                className="btn-secondary"
                style={{
                  padding: '6px 12px',
                  fontSize: '0.8rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  borderRadius: '8px'
                }}
                title="Rotate 90 degrees clockwise"
              >
                <RotateCw size={14} /> Rotate
              </button>

              <button
                type="button"
                onClick={() => setCropShape(cropShape === 'round' ? 'rect' : 'round')}
                className="btn-secondary"
                style={{
                  padding: '6px 12px',
                  fontSize: '0.8rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  borderRadius: '8px'
                }}
                title="Toggle circle or square crop guide"
              >
                {cropShape === 'round' ? (
                  <>
                    <Square size={14} /> Square Mask
                  </>
                ) : (
                  <>
                    <Circle size={14} /> Circle Mask
                  </>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={handleReset}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                fontSize: '0.78rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px'
              }}
              title="Reset position and zoom"
            >
              <RefreshCcw size={12} /> Reset
            </button>
          </div>
        </div>

        {/* Modal Actions */}
        <div
          style={{
            padding: '16px 24px',
            borderTop: '1px solid var(--border-glass)',
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '12px',
            background: 'var(--bg-card)'
          }}
        >
          <button
            type="button"
            onClick={onClose}
            disabled={processing}
            className="btn-secondary"
            style={{
              padding: '10px 18px',
              fontSize: '0.88rem',
              borderRadius: '10px'
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSaveCrop}
            disabled={processing}
            className="btn-primary"
            style={{
              padding: '10px 22px',
              fontSize: '0.88rem',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              borderRadius: '10px'
            }}
          >
            {processing ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Cropping...
              </>
            ) : (
              <>
                <Check size={16} /> Crop & Save Photo
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
