import { useEffect, useState } from 'react';

export interface ViewportLayout {
  width: number;
  height: number;
  /** Phone turned horizontal: landscape orientation with short vertical height (e.g. 844×390, 667×375) */
  isCompactLandscape: boolean;
  /** Narrow upright phone screen (e.g. 390×844) */
  isPhonePortrait: boolean;
  /** Medium screen like iPad / Android tablet in portrait or landscape */
  isTablet: boolean;
  /** Full desktop viewport */
  isDesktop: boolean;
}

function measureViewport(): ViewportLayout {
  if (typeof window === 'undefined') {
    return {
      width: 1280,
      height: 800,
      isCompactLandscape: false,
      isPhonePortrait: false,
      isTablet: false,
      isDesktop: true,
    };
  }
  const width = window.innerWidth;
  const height = window.innerHeight;
  const isCompactLandscape = height <= 520 && width > height;
  const isPhonePortrait = !isCompactLandscape && width < 640;
  const isTablet = !isCompactLandscape && width >= 640 && width < 1024;
  const isDesktop = !isCompactLandscape && width >= 1024;
  return { width, height, isCompactLandscape, isPhonePortrait, isTablet, isDesktop };
}

export function useViewportLayout(): ViewportLayout {
  const [layout, setLayout] = useState<ViewportLayout>(measureViewport);

  useEffect(() => {
    const update = () => setLayout(measureViewport());
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  return layout;
}
