"use client";

import { useEffect, useRef, useState } from "react";

export function useFullView() {
  const [fullView, setFullView] = useState(false);
  const wasBrowserFullscreen = useRef(false);

  useEffect(() => {
    function handleFullscreenChange() {
      if (document.fullscreenElement === document.documentElement) {
        wasBrowserFullscreen.current = true;
        setFullView(true);
      } else if (wasBrowserFullscreen.current) {
        wasBrowserFullscreen.current = false;
        setFullView(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !document.fullscreenElement) setFullView(false);
    }

    handleFullscreenChange();
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  function toggleFullView() {
    if (fullView) {
      if (wasBrowserFullscreen.current && document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }
      wasBrowserFullscreen.current = false;
      setFullView(false);
      return;
    }

    setFullView(true);
    if (document.fullscreenEnabled && !document.fullscreenElement) {
      void document.documentElement.requestFullscreen().then(() => {
        wasBrowserFullscreen.current = true;
      }).catch(() => {
        // The portal still expands in the browser window when fullscreen is unavailable.
      });
    }
  }

  return { fullView, toggleFullView };
}
