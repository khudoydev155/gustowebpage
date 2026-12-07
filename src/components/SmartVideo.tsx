import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';

interface SmartVideoProps {
  src: string;
  poster?: string;
  ariaLabel?: string;
  className?: string;
  eager?: boolean;
  showControls?: boolean;
  controlsPosition?: 'top-right' | 'bottom-right' | 'top-left';
  playLabel?: string;
  pauseLabel?: string;
  muteLabel?: string;
  unmuteLabel?: string;
}

const UNMUTE_EVENT = 'gusto-smartvideo-unmute';

export const SmartVideo: React.FC<SmartVideoProps> = ({
  src,
  poster,
  ariaLabel,
  className = '',
  eager = false,
  showControls = false,
  controlsPosition = 'top-right',
  playLabel = 'Play video',
  pauseLabel = 'Pause video',
  muteLabel = 'Mute video',
  unmuteLabel = 'Unmute video',
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const instanceIdRef = useRef(Symbol('smart-video'));
  const [isVisible, setIsVisible] = useState(eager);
  const [userPaused, setUserPaused] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
  }, []);

  useEffect(() => {
    const handleOtherUnmute = (event: Event) => {
      const customEvent = event as CustomEvent<{ id: symbol }>;
      if (customEvent.detail?.id !== instanceIdRef.current) {
        setIsMuted(true);
      }
    };
    window.addEventListener(UNMUTE_EVENT, handleOtherUnmute);
    return () => window.removeEventListener(UNMUTE_EVENT, handleOtherUnmute);
  }, []);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    // Ensure Safari / iOS WebKit recognizes muted & inline playback prior to autoplay
    el.defaultMuted = true;
    el.muted = true;
    el.playsInline = true;
    el.setAttribute('muted', '');
    el.setAttribute('playsinline', '');
    el.setAttribute('webkit-playsinline', '');

    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setIsVisible(entry.isIntersecting);
        }
      },
      { threshold: 0.12 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    el.muted = isMuted;

    const shouldPlay = isVisible && !userPaused && !prefersReducedMotion;
    if (shouldPlay) {
      const playPromise = el.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          setIsPlaying(false);
        });
      }
    } else {
      el.pause();
    }
  }, [isVisible, userPaused, prefersReducedMotion, isMuted]);

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    const el = videoRef.current;
    if (!el) return;

    if (el.paused) {
      setUserPaused(false);
      setPrefersReducedMotion(false);
      el.play().catch(() => {});
    } else {
      setUserPaused(true);
      el.pause();
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const el = videoRef.current;
    if (!el) return;

    const nextMuted = !isMuted;
    if (!nextMuted) {
      window.dispatchEvent(
        new CustomEvent(UNMUTE_EVENT, { detail: { id: instanceIdRef.current } })
      );
      if (el.paused) {
        setUserPaused(false);
        el.play().catch(() => {});
      }
    }
    el.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  const positionClass =
    controlsPosition === 'bottom-right'
      ? 'bottom-4 right-4 sm:bottom-5 sm:right-5'
      : controlsPosition === 'top-left'
      ? 'top-4 left-4 sm:top-5 sm:left-5'
      : 'top-4 right-4 sm:top-5 sm:right-5';

  return (
    <>
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        aria-label={ariaLabel}
        loop
        muted={isMuted}
        playsInline
        preload={eager ? 'auto' : 'metadata'}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        className={className}
      />

      {showControls && (
        <div
          className={`absolute ${positionClass} z-20 flex items-center gap-1.5 pointer-events-auto`}
        >
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? pauseLabel : playLabel}
            title={isPlaying ? pauseLabel : playLabel}
            className="w-9 h-9 rounded-full bg-[#0C0A08]/80 backdrop-blur-md border border-[#C59853]/40 hover:border-[#DDB475] text-[#F5F1EA] hover:text-[#DDB475] transition-colors flex items-center justify-center shadow-md cursor-pointer"
          >
            {isPlaying ? (
              <Pause className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Play className="w-3.5 h-3.5 ml-0.5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? unmuteLabel : muteLabel}
            title={isMuted ? unmuteLabel : muteLabel}
            className="w-9 h-9 rounded-full bg-[#0C0A08]/80 backdrop-blur-md border border-[#C59853]/40 hover:border-[#DDB475] text-[#F5F1EA] hover:text-[#DDB475] transition-colors flex items-center justify-center shadow-md cursor-pointer"
          >
            {isMuted ? (
              <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-[#DDB475]" aria-hidden="true" />
            )}
          </button>
        </div>
      )}
    </>
  );
};
