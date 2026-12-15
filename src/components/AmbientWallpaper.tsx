export function AmbientWallpaper() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
      >
        <defs>
          <linearGradient id="titanium-base" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--wall-base-top)" />
            <stop offset="50%" stopColor="var(--wall-base-mid)" />
            <stop offset="100%" stopColor="var(--wall-base-bot)" />
          </linearGradient>

          <linearGradient id="silk-fold-1" x1="0%" y1="0%" x2="100%" y2="85%">
            <stop offset="0%" stopColor="var(--wall-wave-1)" stopOpacity="0.62" />
            <stop offset="50%" stopColor="var(--wall-wave-2)" stopOpacity="0.45" />
            <stop offset="100%" stopColor="var(--wall-wave-3)" stopOpacity="0.28" />
          </linearGradient>

          <linearGradient id="silk-fold-2" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="var(--wall-wave-2)" stopOpacity="0.54" />
            <stop offset="55%" stopColor="var(--wall-wave-4)" stopOpacity="0.42" />
            <stop offset="100%" stopColor="var(--wall-wave-1)" stopOpacity="0.32" />
          </linearGradient>

          <linearGradient id="silk-ridge" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--wall-wave-3)" stopOpacity="0.34" />
            <stop offset="48%" stopColor="var(--wall-wave-5)" stopOpacity="0.55" />
            <stop offset="100%" stopColor="var(--wall-wave-1)" stopOpacity="0.28" />
          </linearGradient>

          <filter id="silk-soft" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="42" />
          </filter>

          <filter id="silk-sheen" x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="14" />
          </filter>
        </defs>

        <rect width="1440" height="900" fill="url(#titanium-base)" />

        {/* 雕塑感钛银 / 深空灰丝绸光影褶皱，为液态玻璃提供高级中性色折射层次 */}
        <path
          d="M -120 220 C 280 20, 620 420, 1020 180 C 1260 40, 1440 120, 1580 50 L 1580 520 C 1240 400, 920 640, 480 480 C 200 380, 20 520, -120 450 Z"
          fill="url(#silk-fold-1)"
          filter="url(#silk-soft)"
        />

        <path
          d="M -80 610 C 300 410, 640 770, 1080 490 C 1300 350, 1450 440, 1580 370 L 1580 960 L -80 960 Z"
          fill="url(#silk-fold-2)"
          filter="url(#silk-soft)"
        />

        {/* 高光丝绸脊线：穿行在玻璃顶栏与面板背后，产生纯粹明暗折射 */}
        <path
          d="M -60 535 C 320 385, 660 615, 1100 425 C 1300 335, 1430 385, 1540 340 L 1540 435 C 1340 480, 1180 505, 960 580 C 580 715, 290 515, -60 620 Z"
          fill="url(#silk-ridge)"
          filter="url(#silk-sheen)"
        />

        <path
          d="M 740 -40 C 980 110, 1160 55, 1480 195 L 1480 290 C 1180 195, 930 250, 660 80 Z"
          fill="url(#silk-ridge)"
          filter="url(#silk-sheen)"
        />
      </svg>
    </div>
  );
}
