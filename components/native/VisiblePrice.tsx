'use client';

import {useEffect, useRef} from 'react';

// The funnel checks layout, but a laid-out price may still be below the fold.
export function VisiblePrice({marks, price}: {marks: Record<string,string>; price: string}) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && entry.intersectionRatio > 0) {
        node.setAttribute('data-shipsite-paywall', 'true');
        // Marker mutations alone aren't watched by the shared delegate.
        (window as Window & {__shipsiteFunnel?: {refresh?: () => void}}).__shipsiteFunnel?.refresh?.();
      } else {
        node.removeAttribute('data-shipsite-paywall');
      }
    }, {threshold: [0, 0.001]});
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <span ref={ref} {...marks}>{price}</span>;
}
