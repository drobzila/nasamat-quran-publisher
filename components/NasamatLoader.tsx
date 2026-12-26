"use client";

type NasamatLoaderProps = {
  title?: string;
  message?: string;
  fullScreen?: boolean;
  compact?: boolean;
  variant?: "book" | "orbit";
};

export default function NasamatLoader({
  title = "جارٍ التجهيز",
  message = "نهيّئ لك كل شيء، وقد يستغرق ذلك لحظات.",
  fullScreen = false,
  compact = false,
  variant = "book",
}: NasamatLoaderProps) {
  return (
    <div
      className={[
        "nasamat-loader",
        fullScreen ? "nasamat-loader-screen" : "",
        compact ? "nasamat-loader-compact" : "",
      ].filter(Boolean).join(" ")}
      role="status"
      aria-live="polite"
      aria-label={title}
    >
      <div className={`nasamat-loader-art nasamat-loader-${variant}`} aria-hidden="true">
        {variant === "book" ? (
          <svg viewBox="0 0 180 132" className="nasamat-book-svg" fill="none">
            <path className="nasamat-book-glow" d="M90 108C69 91 39 91 17 99V27C42 18 68 23 90 40V108Z" />
            <path className="nasamat-book-glow" d="M90 108C111 91 141 91 163 99V27C138 18 112 23 90 40V108Z" />
            <path d="M90 39C68 21 40 18 15 27V101C42 92 68 96 90 113V39Z" className="nasamat-book-cover" />
            <path d="M90 39C112 21 140 18 165 27V101C138 92 112 96 90 113V39Z" className="nasamat-book-cover nasamat-book-cover-right" />
            <path d="M90 40V113" className="nasamat-book-spine" />
            <path d="M27 42C46 37 65 41 79 50M27 55C46 50 65 54 79 63M27 68C46 63 65 67 79 76" className="nasamat-book-lines" />
            <path d="M101 50C115 41 134 37 153 42M101 63C115 54 134 50 153 55M101 76C115 67 134 63 153 68" className="nasamat-book-lines" />
            <path d="M90 15V7M48 17L43 10M132 17L137 10" className="nasamat-book-spark" />
            <path className="nasamat-page-turn" d="M91 39C108 26 126 23 146 27V92C124 87 107 91 91 104V39Z" />
          </svg>
        ) : (
          <div className="nasamat-orbit-rings"><span /><span /><span /><img src="/nasamat-icon.png" alt="" /></div>
        )}
      </div>
      <div className="nasamat-loader-copy">
        <p className="nasamat-loader-title">{title}</p>
        {!compact && <p className="nasamat-loader-message">{message}</p>}
        <span className="nasamat-loader-dots" aria-hidden="true"><i /><i /><i /></span>
      </div>
    </div>
  );
}
