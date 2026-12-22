import { Camera, Film, Mic } from 'lucide-react';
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

  return (
    <figure
      className={[
        'placeholder-slot',
        `placeholder-slot--${kind}`,
        dark ? 'placeholder-slot--dark' : '',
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
          kind !== 'audio' && frameRatio !== 'auto'
            ? { aspectRatio: frameRatio }
            : undefined
        }
      >
        {hasMedia ? (
          kind === 'image' ? (
            <img
              src={resolvedSrc}
              alt={label}
              className="placeholder-slot__media"
              loading="lazy"
            />
          ) : kind === 'video' ? (
            <video
              src={resolvedSrc}
              controls
              playsInline
              preload="metadata"
              className="placeholder-slot__media"
            />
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
              />
            </div>
          )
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
