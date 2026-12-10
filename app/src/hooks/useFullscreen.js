import { useState, useEffect, useCallback } from 'react';

function getFullscreenElement() {
  if (typeof document === 'undefined') return null;
  return (
    document.fullscreenElement ||
    document.webkitFullscreenElement ||
    document.mozFullScreenElement ||
    document.msFullscreenElement ||
    null
  );
}

function canUseNativeFullscreen() {
  if (typeof document === 'undefined') return false;
  const el = document.documentElement;
  return Boolean(
    el &&
      (el.requestFullscreen ||
        el.webkitRequestFullscreen ||
        el.mozRequestFullScreen ||
        el.msRequestFullscreen)
  );
}

export function useFullscreen() {
  const [nativeFullscreen, setNativeFullscreen] = useState(() => Boolean(getFullscreenElement()));
  const [immersiveFallback, setImmersiveFallback] = useState(false);

  useEffect(() => {
    const syncState = () => {
      const active = Boolean(getFullscreenElement());
      setNativeFullscreen(active);
      if (active) {
        setImmersiveFallback(false);
      }
    };

    const events = [
      'fullscreenchange',
      'webkitfullscreenchange',
      'mozfullscreenchange',
      'MSFullscreenChange'
    ];
    events.forEach((evt) => document.addEventListener(evt, syncState));

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && immersiveFallback && !getFullscreenElement()) {
        setImmersiveFallback(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      events.forEach((evt) => document.removeEventListener(evt, syncState));
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [immersiveFallback]);

  const enterFullscreen = useCallback(async () => {
    const el = document.documentElement;
    if (canUseNativeFullscreen()) {
      try {
        if (el.requestFullscreen) {
          await el.requestFullscreen({ navigationUI: 'hide' });
          return;
        }
        if (el.webkitRequestFullscreen) {
          el.webkitRequestFullscreen();
          return;
        }
        if (el.mozRequestFullScreen) {
          el.mozRequestFullScreen();
          return;
        }
        if (el.msRequestFullscreen) {
          el.msRequestFullscreen();
          return;
        }
      } catch {
        // Fall through to immersive viewport mode on restricted mobile WebViews / iOS Safari
      }
    }
    setImmersiveFallback(true);
    try {
      window.scrollTo(0, 1);
    } catch {
      // Ignore scroll restrictions
    }
  }, []);

  const exitFullscreen = useCallback(async () => {
    if (getFullscreenElement()) {
      try {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        } else if (document.mozCancelFullScreen) {
          document.mozCancelFullScreen();
        } else if (document.msExitFullscreen) {
          document.msExitFullscreen();
        }
      } catch {
        // Ignore exit errors
      }
    }
    setImmersiveFallback(false);
  }, []);

  const isFullscreen = nativeFullscreen || immersiveFallback;

  const toggleFullscreen = useCallback(() => {
    if (isFullscreen) {
      exitFullscreen();
    } else {
      enterFullscreen();
    }
  }, [isFullscreen, enterFullscreen, exitFullscreen]);

  return {
    isFullscreen,
    isImmersiveFallback: immersiveFallback,
    toggleFullscreen
  };
}