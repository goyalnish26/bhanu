import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Maximize2, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { useEditorial } from '../context/EditorialContext';
import { formatAudioTime } from '../utils/formatTime';
import { attachLiquidGlass } from '../utils/liquidGlass';
import { releasePetals } from '../utils/petals';

interface FilmReelProps {
  src: string;
  label: string;
  aspectRatio: string;
  /** Second of the clip to show as its still before it first plays. */
  posterAt?: number;
  /** Silent micro-clip that starts by itself and repeats. */
  loopMuted?: boolean;
  onError: () => void;
}

/** Video player: the clip lights the frame around it, and the turntable pauses while it is heard. */
export default function FilmReel({
  src,
  label,
  aspectRatio,
  posterAt = 0,
  loopMuted = false,
  onError,
}: FilmReelProps) {
  const { isPlaying: isMusicPlaying, setIsPlaying: setMusicPlaying } = useEditorial();
  const screenRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const glowRef = useRef<HTMLCanvasElement | null>(null);
  const pausedMusicRef = useRef(false);
  const idleTimerRef = useRef(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(loopMuted);
  const [hasStarted, setHasStarted] = useState(loopMuted);
  const [isAwake, setIsAwake] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const paintGlow = (blend: number) => {
    const video = videoRef.current;
    const canvas = glowRef.current;
    const ctx = canvas?.getContext('2d');
    if (!video || !canvas || !ctx || video.readyState < 2) return;
    ctx.globalAlpha = blend;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  };

  // Controls step aside when the pointer rests, which also covers full screen
  const wakeControls = () => {
    setIsAwake(true);
    window.clearTimeout(idleTimerRef.current);
    idleTimerRef.current = window.setTimeout(() => setIsAwake(false), 2200);
  };
  useEffect(() => () => window.clearTimeout(idleTimerRef.current), []);

  // Let the light around the screen follow the clip while it plays
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => paintGlow(0.3), 160);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  // Give the music back if the chapter closes while a clip is playing
  useEffect(
    () => () => {
      if (pausedMusicRef.current) setMusicPlaying(true);
      pausedMusicRef.current = false;
    },
    [setMusicPlaying],
  );

  const syncMusic = () => {
    const video = videoRef.current;
    if (!video) return;
    const isHeard = !video.paused && !video.muted;
    if (isHeard && isMusicPlaying) {
      pausedMusicRef.current = true;
      setMusicPlaying(false);
    } else if (!isHeard && pausedMusicRef.current) {
      pausedMusicRef.current = false;
      setMusicPlaying(true);
    }
  };

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (!video.paused) {
      video.pause();
      return;
    }
    if (!hasStarted) {
      video.currentTime = 0;
      setHasStarted(true);
    }
    void video.play().catch(() => setIsPlaying(false));
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen?.().catch(() => {});
    } else {
      void screenRef.current?.requestFullscreen?.()?.catch(() => {});
    }
  };

  return (
    <div className="film-reel" data-theme="twilight">
      <canvas ref={glowRef} className="film-reel__glow" width={36} height={64} aria-hidden="true" />
      <div
        ref={screenRef}
        className={`film-reel__screen ${isPlaying && !isAwake ? 'is-resting' : ''}`}
        onPointerMove={wakeControls}
        onPointerLeave={() => setIsAwake(false)}
        style={{ aspectRatio }}
      >
        <video
          ref={videoRef}
          src={posterAt > 0 ? `${src}#t=${posterAt}` : src}
          aria-label={label}
          playsInline
          preload={loopMuted ? 'auto' : 'metadata'}
          loop={loopMuted}
          muted={isMuted}
          autoPlay={loopMuted}
          className="film-reel__video"
          onClick={togglePlay}
          onLoadedData={() => paintGlow(1)}
          onSeeked={() => paintGlow(1)}
          onDurationChange={(e) => setDuration(e.currentTarget.duration || 0)}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
          onPlay={() => {
            setIsPlaying(true);
            syncMusic();
          }}
          onPause={() => {
            setIsPlaying(false);
            syncMusic();
          }}
          onVolumeChange={syncMusic}
          onEnded={() => releasePetals('fall')}
          onError={onError}
        />

        {!isPlaying ? (
          <button
            ref={attachLiquidGlass}
            type="button"
            className="film-reel__play liquid-glass"
            onClick={togglePlay}
            aria-label={`Play ${label}`}
          >
            <Play size={26} fill="currentColor" strokeWidth={1.2} aria-hidden="true" />
          </button>
        ) : null}

        {hasStarted ? (
          <div ref={attachLiquidGlass} className="film-reel__bar liquid-glass">
            <button type="button" onClick={togglePlay} aria-label={isPlaying ? 'Pause video' : 'Play video'}>
              {isPlaying ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
            </button>
            <input
              type="range"
              className="vinyl-seek__slider"
              min={0}
              max={duration || 1}
              step={0.05}
              value={Math.min(time, duration || 1)}
              onChange={(e) => {
                if (videoRef.current) videoRef.current.currentTime = Number(e.currentTarget.value);
              }}
              style={{ '--seek-pct': `${duration ? (time / duration) * 100 : 0}%` } as CSSProperties}
              aria-label={`Seek position in ${label}`}
              aria-valuetext={`${formatAudioTime(time)} of ${formatAudioTime(duration)}`}
            />
            <span className="film-reel__time">{formatAudioTime(time)}</span>
            <button
              type="button"
              onClick={() => setIsMuted((prev) => !prev)}
              aria-label={isMuted ? 'Turn video sound on' : 'Mute video'}
            >
              {isMuted ? <VolumeX size={15} aria-hidden="true" /> : <Volume2 size={15} aria-hidden="true" />}
            </button>
            <button type="button" onClick={toggleFullscreen} aria-label="Toggle full screen">
              <Maximize2 size={14} aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
