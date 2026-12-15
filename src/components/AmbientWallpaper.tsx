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
          <linearGradient id="tahoe-sky" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--wall-base-top)" />
            <stop offset="52%" stopColor="var(--wall-base-mid)" />
            <stop offset="100%" stopColor="var(--wall-base-bot)" />
          </linearGradient>

          <linearGradient id="tahoe-ribbon-1" x1="0%" y1="0%" x2="100%" y2="85%">
            <stop offset="0%" stopColor="var(--wall-wave-1)" stopOpacity="0.62" />
            <stop offset="55%" stopColor="var(--wall-wave-2)" stopOpacity="0.48" />
            <stop offset="100%" stopColor="var(--wall-wave-3)" stopOpacity="0.22" />
          </linearGradient>

          <linearGradient id="tahoe-ribbon-2" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="var(--wall-wave-2)" stopOpacity="0.58" />
            <stop offset="60%" stopColor="var(--wall-wave-1)" stopOpacity="0.34" />
            <stop offset="100%" stopColor="var(--wall-wave-4)" stopOpacity="0.38" />
          </linearGradient>

          <linearGradient id="tahoe-ribbon-3" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--wall-wave-4)" stopOpacity="0.46" />
            <stop offset="50%" stopColor="var(--wall-wave-5)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="var(--wall-wave-2)" stopOpacity="0.5" />
          </linearGradient>

          <filter id="tahoe-soft" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="46" />
          </filter>

          <filter id="tahoe-crisp-blur" x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="16" />
          </filter>
        </defs>

        <rect width="1440" height="900" fill="url(#tahoe-sky)" />

        {/* 柔和宽幅风景色带：供液态玻璃透镜产生真实折射与边缘色散 */}
        <path
          d="M -120 260 C 260 60, 560 440, 980 210 C 1220 80, 1410 150, 1580 70 L 1580 560 C 1260 440, 960 680, 520 520 C 240 420, 40 560, -120 490 Z"
          fill="url(#tahoe-ribbon-1)"
          filter="url(#tahoe-soft)"
        />

        <path
          d="M -80 620 C 280 420, 620 790, 1040 510 C 1280 350, 1440 460, 1580 390 L 1580 960 L -80 960 Z"
          fill="url(#tahoe-ribbon-2)"
          filter="url(#tahoe-soft)"
        />

        {/* 较清晰的光带脊线：当液态玻璃卡片/顶栏压过时能清晰看到弯折折射 */}
        <path
          d="M -60 540 C 310 380, 650 630, 1080 430 C 1280 335, 1420 390, 1540 340 L 1540 450 C 1340 495, 1180 515, 960 595 C 580 735, 290 520, -60 640 Z"
          fill="url(#tahoe-ribbon-3)"
          filter="url(#tahoe-crisp-blur)"
        />

        <path
          d="M 760 -40 C 980 120, 1160 60, 1480 210 L 1480 320 C 1180 210, 940 270, 680 90 Z"
          fill="url(#tahoe-ribbon-3)"
          filter="url(#tahoe-crisp-blur)"
        />
      </svg>
    </div>
  );
}
