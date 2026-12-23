import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ChevronDown, ChevronUp, Disc3, Pause, Play } from 'lucide-react';
import { getVinylTrack, VINYL_TRACKS } from '../config/mediaManifest';
import { useEditorial } from '../context/EditorialContext';
import type { TrackId, VinylTrack } from '../types/editorial';
import { formatAudioTime } from '../utils/formatTime';
import { attachLiquidGlass } from '../utils/liquidGlass';
import '../styles/acts45.css';

export default function VinylPlayer() {
  const {
    activeTrackId,
    isPlaying,
    audioCurrentTime,
    audioDuration,
    seekRequest,
    setActiveTrack,
    togglePlay,
    setIsPlaying,
    reportAudioProgress,
    seekTo,
    showToast,
  } = useEditorial();

  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [isSeeking, setIsSeeking] = useState<boolean>(false);
  const [seekValue, setSeekValue] = useState<number>(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const loadedTrackIdRef = useRef<TrackId | null>(null);
  const lastSeekSeqRef = useRef<number>(0);
  const pendingSeekRef = useRef<{ time: number; trackId: TrackId } | null>(null);

  const activeTrack = getVinylTrack(activeTrackId);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const cleanSrc = activeTrack.src.trim();

    if (!cleanSrc) {
      audio.pause();
      if (audio.getAttribute('src')) {
        audio.removeAttribute('src');
        audio.load();
      }
      loadedTrackIdRef.current = null;
      reportAudioProgress(0, 0);
      return;
    }

    if (loadedTrackIdRef.current !== activeTrackId || audio.getAttribute('src') !== cleanSrc) {
      audio.src = cleanSrc;
      audio.load();
      loadedTrackIdRef.current = activeTrackId;
    }

    if (isPlaying) {
      void audio.play().catch(() => {
        setIsPlaying(false);
      });
    } else {
      audio.pause();
    }
  }, [activeTrackId, activeTrack.src, isPlaying, setIsPlaying, reportAudioProgress]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !seekRequest) return;
    if (seekRequest.seq === lastSeekSeqRef.current) return;

    lastSeekSeqRef.current = seekRequest.seq;

    if (loadedTrackIdRef.current === seekRequest.trackId && audio.readyState >= 1) {
      const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
      const clamped = dur > 0 ? Math.min(dur, Math.max(0, seekRequest.time)) : Math.max(0, seekRequest.time);
      audio.currentTime = clamped;
      pendingSeekRef.current = null;
      reportAudioProgress(clamped, dur);
    } else {
      pendingSeekRef.current = { time: seekRequest.time, trackId: seekRequest.trackId };
    }
  }, [seekRequest, reportAudioProgress]);

  const handleSelectTrack = (track: VinylTrack) => {
    if (track.id === activeTrack.id) {
      togglePlay();
      return;
    }
    pendingSeekRef.current = null;
    setActiveTrack(track.id, true);
    if (track.toastOnSelect) {
      showToast(track.toastOnSelect);
    }
  };

  const displayTime = isSeeking ? seekValue : audioCurrentTime;
  const progressPct =
    audioDuration > 0 ? Math.min(100, Math.max(0, (displayTime / audioDuration) * 100)) : 0;

  const handleSeekStart = () => {
    setIsSeeking(true);
    setSeekValue(audioCurrentTime);
  };

  const handleSeekChange = (nextTime: number) => {
    setSeekValue(nextTime);
    seekTo(nextTime);
  };

  const handleSeekEnd = () => {
    setIsSeeking(false);
  };

  return (
    <aside
      className="vinyl-dock"
      aria-label="Persistent Turntable Player"
      data-testid="vinyl-player"
    >
      <audio
        ref={audioRef}
        preload="auto"
        onLoadedMetadata={(e) => {
          const audio = e.currentTarget;
          const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
          if (pendingSeekRef.current && pendingSeekRef.current.trackId === activeTrackId) {
            const clamped =
              dur > 0
                ? Math.min(dur, Math.max(0, pendingSeekRef.current.time))
                : Math.max(0, pendingSeekRef.current.time);
            audio.currentTime = clamped;
            pendingSeekRef.current = null;
            reportAudioProgress(clamped, dur);
          } else {
            reportAudioProgress(audio.currentTime, dur);
          }
        }}
        onDurationChange={(e) => {
          const audio = e.currentTarget;
          const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
          const time =
            pendingSeekRef.current && pendingSeekRef.current.trackId === activeTrackId
              ? pendingSeekRef.current.time
              : audio.currentTime;
          reportAudioProgress(time, dur);
        }}
        onTimeUpdate={(e) => {
          if (pendingSeekRef.current && pendingSeekRef.current.trackId === activeTrackId) {
            return;
          }
          if (!isSeeking) {
            const audio = e.currentTarget;
            const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
            reportAudioProgress(audio.currentTime, dur);
          }
        }}
        onEnded={() => {
          setIsPlaying(false);
          const audio = audioRef.current;
          const dur = audio && Number.isFinite(audio.duration) ? audio.duration : audioDuration;
          reportAudioProgress(0, dur);
        }}
        onError={() => {
          if (!audioRef.current?.getAttribute('src')) return;
          setIsPlaying(false);
          reportAudioProgress(0, 0);
          showToast(`Couldn't play "${activeTrack.title}" in this browser.`);
        }}
      />

      {isExpanded ? (
        <div
          ref={attachLiquidGlass}
          className="vinyl-drawer liquid-glass"
          role="region"
          aria-label="Tracklist"
        >
          <div className="vinyl-drawer__head">
            <span className="vinyl-drawer__title font-meta">
              <Disc3 size={12} aria-hidden="true" />
              Bhondu&apos;s Turntable
            </span>
            <span className="vinyl-drawer__hint font-meta">
              {VINYL_TRACKS.length} Tracks
            </span>
          </div>

          <div className="vinyl-track-list">
            {VINYL_TRACKS.map((track, index) => {
              const isSelected = track.id === activeTrack.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => handleSelectTrack(track)}
                  className={`vinyl-track-btn ${isSelected ? 'is-selected' : ''}`}
                  data-testid={`vinyl-track-${track.id}`}
                >
                  <div className="vinyl-track-btn__meta">
                    <span className="vinyl-track-btn__name">
                      {index + 1}. {track.title}
                    </span>
                    <span className="vinyl-track-btn__sub">{track.artist}</span>
                  </div>
                  <span className="vinyl-track-btn__mood">{track.mood}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <div ref={attachLiquidGlass} className="vinyl-bar liquid-glass">
        <div className="vinyl-bar__main">
          <button
            type="button"
            className="vinyl-disc-btn"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause vinyl disc' : 'Spin vinyl disc'}
            title={isPlaying ? 'Pause' : 'Play'}
          >
            <svg
              viewBox="0 0 48 48"
              className={`vinyl-disc-svg ${isPlaying ? 'is-spinning' : ''}`}
              aria-hidden="true"
            >
              <circle
                cx="24"
                cy="24"
                r="22"
                fill="#160D14"
                stroke="#F3C6D3"
                strokeOpacity="0.45"
                strokeWidth="1"
              />
              <circle
                cx="24"
                cy="24"
                r="18"
                fill="none"
                stroke="rgba(251,245,238,0.16)"
                strokeWidth="0.9"
              />
              <circle
                cx="24"
                cy="24"
                r="14"
                fill="none"
                stroke="rgba(251,245,238,0.14)"
                strokeWidth="0.9"
              />
              <circle cx="24" cy="24" r="8.5" fill="#9E2A4B" />
              <circle cx="24" cy="24" r="2.2" fill="#FBF5EE" />
              <path
                d="M 11 15 A 16 16 0 0 1 19 9"
                fill="none"
                stroke="rgba(251,245,238,0.34)"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            </svg>
            <span
              className={`vinyl-tonearm ${isPlaying ? 'is-engaged' : ''}`}
              aria-hidden="true"
            />
          </button>

          <div className="vinyl-bar__info">
            <span className="vinyl-bar__title">{activeTrack.title}</span>
            <span className="vinyl-bar__status">
              {isPlaying ? (
                <span className="vinyl-eq" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                  <span />
                </span>
              ) : null}
              {isPlaying ? 'Playing' : 'Paused'} &bull; {activeTrack.mood}
            </span>
          </div>

          <button
            type="button"
            className="vinyl-icon-btn vinyl-icon-btn--play"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause track' : 'Play track'}
            data-testid="vinyl-play-toggle"
          >
            {isPlaying ? (
              <Pause size={14} aria-hidden="true" />
            ) : (
              <Play size={14} aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            className="vinyl-icon-btn"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-expanded={isExpanded}
            aria-label={isExpanded ? 'Collapse tracklist' : 'Expand tracklist'}
            data-testid="vinyl-expand-toggle"
          >
            {isExpanded ? (
              <ChevronDown size={15} aria-hidden="true" />
            ) : (
              <ChevronUp size={15} aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="vinyl-seek">
          <span className="vinyl-seek__time">{formatAudioTime(displayTime)}</span>
          <input
            type="range"
            min={0}
            max={audioDuration > 0 ? audioDuration : 100}
            step={0.1}
            value={audioDuration > 0 ? Math.min(displayTime, audioDuration) : 0}
            disabled={audioDuration <= 0}
            onPointerDown={handleSeekStart}
            onChange={(e) => handleSeekChange(Number(e.currentTarget.value))}
            onPointerUp={handleSeekEnd}
            onPointerCancel={handleSeekEnd}
            onBlur={handleSeekEnd}
            onKeyUp={handleSeekEnd}
            aria-label={`Seek position in ${activeTrack.title}`}
            aria-valuetext={`${formatAudioTime(displayTime)} of ${audioDuration > 0 ? formatAudioTime(audioDuration) : 'unknown duration'}`}
            className="vinyl-seek__slider"
            style={{ '--seek-pct': `${progressPct}%` } as CSSProperties}
            data-testid="vinyl-seek-slider"
          />
          <span className="vinyl-seek__time">
            {audioDuration > 0 ? formatAudioTime(audioDuration) : '--:--'}
          </span>
        </div>
      </div>
    </aside>
  );
}
