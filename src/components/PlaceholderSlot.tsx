import { useEffect, useState } from 'react';
import { AlertCircle, Camera, Film, Mic } from 'lucide-react';
import { MEDIA_SLOTS, type MediaSlotKey } from '../config/mediaManifest';
import type { MediaKind } from '../types/editorial';

export interface PlaceholderSlotProps {
  slotKey?: string;
  kind: MediaKind;
  label: string;
  src?: string;
  aspectRatio?: string;
  caption?: string;
  className?: string;
  dark?: boolean;
  /** Optional CSS object-position for image framing (e.g. 'center 22%'). */
  objectPosition?: string;
  /** Renders vertical 9:16 videos cleanly inside a centered matte theater frame without cropping. */
  portraitReel?: boolean;
  /** Autoplay muted loop for tiny silent GIF-like micro-clips. */
  loopMuted?: boolean;
}

const KIND_META: Record<
  MediaKind,
  { badge: string; defaultRatio: string; Icon: typeof Camera }
> = {
  image: { badge: 'ARCHIVE PLATE', defaultRatio: '4 / 3', Icon: Camera },
  video: { badge: 'MOTION REEL', defaultRatio: '16 / 9', Icon: Film },
  audio: { badge: 'AUDIO TAPE', defaultRatio: 'auto', Icon: Mic },
};

export default function PlaceholderSlot({
  slotKey,
  kind,
  label,
  src,
  aspectRatio,
  caption,
  className = '',
  dark = false,
  objectPosition,
  portraitReel = false,
  loopMuted = false,
}: PlaceholderSlotProps) {
  const manifestEntry =
    slotKey && slotKey in MEDIA_SLOTS
      ? MEDIA_SLOTS[slotKey as MediaSlotKey]
      : undefined;

  const resolvedSrc = (src ?? manifestEntry?.src ?? '').trim();
  const resolvedHint =
    manifestEntry?.hint ?? 'Add file path in src/config/mediaManifest.ts';

  const { badge, defaultRatio, Icon } = KIND_META[kind];
  const frameRatio = aspectRatio ?? defaultRatio;
  const hasMedia = resolvedSrc.length > 0;
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [resolvedSrc]);

  return (
    <figure
      className={[
        'placeholder-slot',
        `placeholder-slot--${kind}`,
        dark ? 'placeholder-slot--dark' : '',
        portraitReel ? 'placeholder-slot--portrait-reel' : '',
        hasMedia ? 'placeholder-slot--loaded' : 'placeholder-slot--empty',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      data-slot-key={slotKey}
    >
      <div
        className="placeholder-slot__frame"
        style={
          kind !== 'audio' && frameRatio !== 'auto' && !portraitReel
            ? { aspectRatio: frameRatio }
            : undefined
        }
      >
        {hasMedia && !hasError ? (
          kind === 'image' ? (
            <img
              src={resolvedSrc}
              alt={label}
              className="placeholder-slot__media"
              style={objectPosition ? { objectPosition } : undefined}
              loading="lazy"
              decoding="async"
              onError={() => setHasError(true)}
            />
          ) : kind === 'video' ? (
            portraitReel ? (
              <div className="placeholder-slot__reel-stage">
                <video
                  src={resolvedSrc}
                  aria-label={label}
                  controls
                  playsInline
                  preload="metadata"
                  loop={loopMuted}
                  muted={loopMuted}
                  autoPlay={loopMuted}
                  className="placeholder-slot__reel-video"
                  onError={() => setHasError(true)}
                />
              </div>
            ) : (
              <video
                src={resolvedSrc}
                aria-label={label}
                controls
                playsInline
                preload="metadata"
                loop={loopMuted}
                muted={loopMuted}
                autoPlay={loopMuted}
                className="placeholder-slot__media"
                onError={() => setHasError(true)}
              />
            )
          ) : (
            <div className="placeholder-slot__audio-wrap">
              <div className="placeholder-slot__audio-meta">
                <Icon size={15} strokeWidth={1.6} aria-hidden="true" />
                <span>{label}</span>
              </div>
              <audio
                src={resolvedSrc}
                controls
                preload="metadata"
                className="placeholder-slot__audio"
                onError={() => setHasError(true)}
              />
            </div>
          )
        ) : hasError ? (
          <div
            className="placeholder-slot__empty-inner"
            role="alert"
            aria-label={`Unable to load ${label}`}
          >
            <div className="placeholder-slot__icon-wrap">
              <AlertCircle size={18} strokeWidth={1.5} aria-hidden="true" />
            </div>
            <span className="placeholder-slot__badge">MEDIA UNAVAILABLE</span>
            <p className="placeholder-slot__label">{label}</p>
            <p className="placeholder-slot__hint">
              Could not load <code>{resolvedSrc}</code>. Check the file path in{' '}
              <code>public/media/</code> and reload.
            </p>
          </div>
        ) : (
          <div
            className="placeholder-slot__empty-inner"
            aria-label={`Placeholder for ${label}`}
          >
            <span className="placeholder-slot__corner placeholder-slot__corner--tl" />
            <span className="placeholder-slot__corner placeholder-slot__corner--tr" />
            <span className="placeholder-slot__corner placeholder-slot__corner--bl" />
            <span className="placeholder-slot__corner placeholder-slot__corner--br" />

            <div className="placeholder-slot__icon-wrap">
              <Icon
                size={kind === 'audio' ? 17 : 20}
                strokeWidth={1.5}
                aria-hidden="true"
              />
            </div>

            <span className="placeholder-slot__badge">{badge}</span>
            <p className="placeholder-slot__label">[PLACEHOLDER: {label}]</p>
            <p className="placeholder-slot__hint">{resolvedHint}</p>
          </div>
        )}
      </div>

      {caption ? (
        <figcaption className="placeholder-slot__caption">{caption}</figcaption>
      ) : null}
    </figure>
  );
}
