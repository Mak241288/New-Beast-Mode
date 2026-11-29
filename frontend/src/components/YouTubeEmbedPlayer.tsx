import React, { useState, useEffect } from 'react';
import { Youtube, ExternalLink, RefreshCw, Play } from 'lucide-react';

interface YouTubeEmbedPlayerProps {
  videoUrl: string;
  title?: string;
  lang?: 'ar' | 'en';
  autoPlay?: boolean;
}

/**
 * Robust YouTube Embed Player with support for watch, youtu.be, shorts, and embed URLs,
 * Error 150/101 resilience, and a clean 1-tap YouTube form tutorial launcher for search links.
 */
export const YouTubeEmbedPlayer: React.FC<YouTubeEmbedPlayerProps> = ({
  videoUrl,
  title = 'Exercise Tutorial',
  lang = 'ar',
  autoPlay = false,
}) => {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [retryKey, setRetryKey] = useState(0);

  const isAr = lang === 'ar';

  // Extract YouTube Video ID (supports watch?v=, youtu.be/, embed/, shorts/)
  const extractVideoId = (url: string): string | null => {
    if (!url || typeof url !== 'string') return null;
    const regExp = /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|shorts\/|watch\?v=|watch\?.+&v=))([A-Za-z0-9_-]{11})/;
    const match = url.match(regExp);
    return match ? match[1] : null;
  };

  const videoId = extractVideoId(videoUrl);
  const embedUrl = videoId
    ? `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=${autoPlay ? 1 : 0}&rel=0&modestbranding=1&enablejsapi=1&origin=${typeof window !== 'undefined' ? window.location.origin : ''}`
    : null;

  const isSearchUrl = !videoId && Boolean(videoUrl && videoUrl.includes('youtube.com/results'));

  const directYouTubeUrl = videoId
    ? `https://www.youtube.com/watch?v=${videoId}`
    : isSearchUrl
    ? videoUrl
    : `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} proper form tutorial`)}`;

  useEffect(() => {
    setHasError(false);
    setIsLoading(true);
  }, [videoUrl, retryKey]);

  if (!embedUrl || hasError) {
    return (
      <div
        style={{
          width: '100%',
          minHeight: '165px',
          background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.92), rgba(24, 16, 36, 0.92))',
          borderRadius: '16px',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          textAlign: 'center',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              background: 'rgba(239, 68, 68, 0.14)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1px solid rgba(239, 68, 68, 0.3)',
            }}
          >
            <Youtube size={22} color="#ef4444" />
          </div>
          <div style={{ textAlign: isAr ? 'right' : 'left' }}>
            <h4 style={{ margin: 0, fontSize: '14.5px', color: '#fff', fontWeight: 800 }}>
              {isAr ? `فيديو الأداء الصحيح: ${title}` : `Form Video: ${title}`}
            </h4>
            <p style={{ margin: '2px 0 0 0', fontSize: '11.5px', color: '#94a3b8' }}>
              {hasError
                ? isAr
                  ? 'التضمين مقيد من صاحب الفيديو — افتحه مباشرة على YouTube بدقة HD'
                  : 'Embedded playback restricted by owner — open directly on YouTube HD'
                : isAr
                ? 'شاهد أفضل شروحات الأداء الصحيح لهذا التمرين مباشرة على YouTube'
                : 'Watch top proper-form tutorials for this exercise directly on YouTube'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
          <a
            href={directYouTubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="glow-btn"
            style={{
              padding: '9px 18px',
              fontSize: '12.5px',
              fontWeight: 'bold',
              borderRadius: '10px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              textDecoration: 'none',
              background: 'linear-gradient(135deg, #ef4444, #dc2626)',
              boxShadow: '0 4px 16px rgba(239, 68, 68, 0.35)',
              color: '#fff',
            }}
          >
            <Play size={14} fill="#fff" />
            <span>{isAr ? 'مشاهدة الشرح على YouTube' : 'Watch on YouTube'}</span>
            <ExternalLink size={12} />
          </a>

          {hasError && (
            <button
              type="button"
              onClick={() => {
                setHasError(false);
                setRetryKey((k) => k + 1);
              }}
              className="secondary-btn"
              style={{ padding: '9px 14px', fontSize: '12px', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <RefreshCw size={13} />
              <span>{isAr ? 'إعادة المحاولة' : 'Retry'}</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        paddingBottom: '56.25%',
        height: 0,
        borderRadius: '16px',
        overflow: 'hidden',
        background: '#090d16',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
      }}
    >
      {isLoading && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#090d16',
            zIndex: 2,
            gap: '10px',
          }}
        >
          <Youtube size={32} color="#ef4444" style={{ opacity: 0.7, animation: 'pulse 1.5s infinite' }} />
          <span style={{ fontSize: '12px', color: '#94a3b8' }}>
            {isAr ? 'جاري تحميل الفيديو...' : 'Loading tutorial video...'}
          </span>
        </div>
      )}

      <iframe
        key={`${videoId}-${retryKey}`}
        src={embedUrl}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        onLoad={() => setIsLoading(false)}
        onError={() => {
          setIsLoading(false);
          setHasError(true);
        }}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          border: 'none',
        }}
      />
    </div>
  );
};
