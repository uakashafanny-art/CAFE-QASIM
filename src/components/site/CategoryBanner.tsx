import { useEffect, useRef, useState } from 'react';
import { CATEGORY_IMAGES, HERO_IMAGE } from '../../data/seedData';
import {
  getDefaultBanner,
  normalizeBannerType,
  parseSafeCaption,
} from '../../lib/bannerConfig';
import type { BannerType } from '../../types/db';

interface CategoryBannerProps {
  categoryName: string;
  bannerType?: BannerType | string | null;
  videoUrl?: string | null;
  posterUrl?: string | null;
  imageUrl?: string | null;
  caption?: string | null;
  fallbackImageUrl?: string | null;
}

function getIsSaveDataEnabled(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as { connection?: { saveData?: boolean } }).connection;
  return Boolean(conn?.saveData);
}

function isLowResProxyThumbnail(url?: string | null): boolean {
  const trimmed = url?.trim() ?? '';
  if (!trimmed) return false;
  return /encrypted-tbn\d*\.gstatic\.com/i.test(trimmed);
}

export function CategoryBanner({
  categoryName,
  bannerType,
  videoUrl,
  posterUrl,
  imageUrl,
  caption,
  fallbackImageUrl,
}: CategoryBannerProps) {
  const effectiveType = normalizeBannerType(bannerType);
  const def = getDefaultBanner(categoryName);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [inView, setInView] = useState(false);
  const [hasEnteredView, setHasEnteredView] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [saveData] = useState<boolean>(() => getIsSaveDataEnabled());

  const resolvedFallback =
    CATEGORY_IMAGES[categoryName] ||
    fallbackImageUrl ||
    HERO_IMAGE;

  const activeVideoSrc =
    effectiveType === 'video'
      ? videoUrl?.trim() || def.src
      : effectiveType === 'default'
        ? def.src
        : null;

  const activePoster =
    (effectiveType === 'video' ? posterUrl?.trim() : null) || resolvedFallback;

  useEffect(() => {
    setVideoReady(false);
    setVideoFailed(false);
  }, [categoryName, effectiveType, activeVideoSrc]);

  useEffect(() => {
    setImageFailed(false);
  }, [categoryName, imageUrl]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setInView(entry.isIntersecting);
          if (entry.isIntersecting) setHasEnteredView(true);
        }
      },
      { threshold: 0.15, rootMargin: '120px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [effectiveType, activeVideoSrc]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (inView && !reducedMotion && !saveData && videoReady && !videoFailed) {
      vid.play().catch(() => {
        // Ignore browser autoplay policy promise rejection
      });
    } else {
      vid.pause();
    }
  }, [inView, reducedMotion, saveData, videoReady, videoFailed, activeVideoSrc]);

  if (effectiveType === 'none') {
    return null;
  }

  const trimmedCaption = caption?.trim() ?? '';

  const renderCaptionNode = () => {
    if (trimmedCaption) {
      const segments = parseSafeCaption(trimmedCaption);
      return (
        <div className="cap">
          {segments.map((seg, idx) =>
            seg.highlight ? <span key={idx}>{seg.text}</span> : seg.text
          )}
        </div>
      );
    }
    if (effectiveType === 'image') {
      return null;
    }
    return (
      <div className="cap">
        {def.before}
        <span>{def.highlight}</span>
        {def.after}
      </div>
    );
  };

  if (effectiveType === 'image') {
    const cleanImageUrl = imageUrl?.trim();
    const usableCustom =
      cleanImageUrl && !isLowResProxyThumbnail(cleanImageUrl) ? cleanImageUrl : '';
    const imgSrc = !imageFailed && usableCustom ? usableCustom : resolvedFallback;
    return (
      <div ref={containerRef} className="scene" data-testid="category-banner">
        <img
          src={imgSrc}
          alt={`${categoryName} banner`}
          width={1200}
          height={230}
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
          className="fallback on"
        />
        <div className="scshade" />
        {renderCaptionNode()}
      </div>
    );
  }

  const canPlayVideo = Boolean(activeVideoSrc && !reducedMotion && !saveData && !videoFailed);
  const showFallback = !canPlayVideo || !videoReady;

  return (
    <div ref={containerRef} className="scene" data-testid="category-banner">
      <img
        src={activePoster}
        alt={categoryName}
        width={1200}
        height={230}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        className={`fallback${showFallback ? ' on' : ''}`}
      />

      {canPlayVideo && hasEnteredView && activeVideoSrc && (
        <video
          ref={videoRef}
          src={activeVideoSrc}
          poster={activePoster}
          muted
          loop
          playsInline
          preload="none"
          aria-label={`${categoryName} real cooking footage`}
          onCanPlay={() => {
            setVideoReady(true);
            if (!reducedMotion && !saveData && inView) {
              videoRef.current?.play().catch(() => {});
            }
          }}
          onError={() => {
            setVideoReady(false);
            setVideoFailed(true);
          }}
          className={videoReady ? 'on' : ''}
        />
      )}

      <div className="scshade" />
      <div className="live">● REAL FOOTAGE</div>
      {renderCaptionNode()}
    </div>
  );
}
