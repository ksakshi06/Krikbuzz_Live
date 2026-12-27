import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

export default function GlobalVideoBackground() {
  const videoRef = useRef(null);
  const { pathname } = useLocation();

  const isHome = pathname === '/';
  const isAuth = pathname === '/login' || pathname === '/signup';

  // Pause when user prefers reduced motion or tab is hidden
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncPlayback = () => {
      if (motionQuery.matches || document.hidden) {
        video.pause();
      } else {
        video.play().catch(() => {});
      }
    };

    syncPlayback();
    motionQuery.addEventListener?.('change', syncPlayback);
    document.addEventListener('visibilitychange', syncPlayback);

    return () => {
      motionQuery.removeEventListener?.('change', syncPlayback);
      document.removeEventListener('visibilitychange', syncPlayback);
    };
  }, []);

  // Lighter overlay on Home to showcase stadium footage; slightly stronger on inner/auth pages for readability
  const overlayStyle = isHome
    ? {
        background:
          'linear-gradient(to bottom, rgba(0,0,0,0.52) 0%, rgba(0,0,0,0.34) 45%, rgba(0,0,0,0.72) 100%)',
      }
    : isAuth
      ? {
          background:
            'linear-gradient(to bottom, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.74) 50%, rgba(0,0,0,0.84) 100%)',
        }
      : {
          background:
            'linear-gradient(to bottom, rgba(0,0,0,0.70) 0%, rgba(0,0,0,0.62) 50%, rgba(0,0,0,0.78) 100%)',
        };

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-black"
    >
      <video
        ref={videoRef}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        poster="/hero-cricket-poster.jpg"
        className="h-full w-full object-cover"
      >
        <source src="/hero-cricket.mp4" type="video/mp4" />
      </video>

      {/* Neutral black readability overlay (no dark-blue wash) */}
      <div
        className="absolute inset-0 transition-all duration-500"
        style={overlayStyle}
      />

      {/* Subtle cinematic vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 48%, rgba(0,0,0,0.62) 100%)',
        }}
      />
    </div>
  );
}
