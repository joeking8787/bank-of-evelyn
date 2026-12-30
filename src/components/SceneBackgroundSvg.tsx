export function SceneBackgroundSvg() {
  return (
    <svg
      className="scene-bg-svg"
      viewBox="0 0 1000 510"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      {/* Flat matte warm paper sky */}
      <rect width="1000" height="510" fill="#FDF7F0" />

      {/* Flat matte cut-paper clouds */}
      <g className="cloud-drift">
        <path
          d="M22 140 h120 a24 24 0 0 0 0-48 a30 30 0 0 0-54-16 a22 22 0 0 0-38 14 a20 20 0 0 0-28 50z"
          fill="#FFFFFF"
          stroke="#EFE5EC"
          strokeWidth="2"
        />
      </g>
      <g className="cloud-drift slow">
        <path
          d="M360 74 h84 a16 16 0 0 0 0-32 a22 22 0 0 0-40-10 a16 16 0 0 0-44 42z"
          fill="#FFFFFF"
          stroke="#EFE5EC"
          strokeWidth="2"
        />
      </g>
      <g className="cloud-drift mid">
        <path
          d="M845 130 h130 a26 26 0 0 0 0-52 a34 34 0 0 0-62-12 a24 24 0 0 0-68 64z"
          fill="#FFFFFF"
          stroke="#EFE5EC"
          strokeWidth="2"
        />
      </g>

      {/* Matte cut-paper distant pastel hills */}
      <path
        d="M-20 355 Q120 278 270 330 Q390 295 520 340 L520 510 L-20 510 Z"
        fill="#EFE6F6"
      />
      <path
        d="M460 345 Q620 282 780 326 Q890 290 1020 335 L1020 510 L460 510 Z"
        fill="#F3ECF8"
      />

      {/* Midground flat paper bushes */}
      <path
        d="M-10 385 Q50 320 120 350 Q190 315 260 375 L260 440 L-10 440 Z"
        fill="#E3EDD9"
      />
      <path
        d="M760 380 Q835 318 905 348 Q965 318 1015 370 L1015 440 L760 440 Z"
        fill="#E3EDD9"
      />

      {/* Main matte rolling meadow */}
      <path
        d="M-20 378 Q220 332 500 356 Q780 330 1020 372 L1020 520 L-20 520 Z"
        fill="#DCECC5"
      />

      {/* Flat cream paper path */}
      <path
        d="M468 352 C540 372, 660 386, 610 434 C570 472, 510 486, 560 516 L245 516 C315 468, 430 440, 495 408 C535 388, 492 368, 442 356 Z"
        fill="#F8EFE4"
        stroke="#DFCBB5"
        strokeWidth="2.5"
      />

      {/* Foreground matte meadow edges */}
      <path
        d="M-20 422 Q115 398 220 452 Q165 490 -20 512 Z"
        fill="#CBE2B4"
      />
      <path
        d="M1020 412 Q880 388 765 446 Q825 488 1020 512 Z"
        fill="#CBE2B4"
      />

      {/* Tiny cut-paper daisies */}
      <g transform="translate(88,460)">
        <circle cx="0" cy="-7" r="5" fill="#fff" />
        <circle cx="7" cy="-2" r="5" fill="#fff" />
        <circle cx="4" cy="6" r="5" fill="#fff" />
        <circle cx="-4" cy="6" r="5" fill="#fff" />
        <circle cx="-7" cy="-2" r="5" fill="#fff" />
        <circle cx="0" cy="0" r="4.2" fill="#F6D565" />
      </g>
      <g transform="translate(178,425) scale(0.76)">
        <circle cx="0" cy="-7" r="5" fill="#fff" />
        <circle cx="7" cy="-2" r="5" fill="#fff" />
        <circle cx="4" cy="6" r="5" fill="#fff" />
        <circle cx="-4" cy="6" r="5" fill="#fff" />
        <circle cx="-7" cy="-2" r="5" fill="#fff" />
        <circle cx="0" cy="0" r="4.2" fill="#F6D565" />
      </g>
      <g transform="translate(692,452) scale(0.84)">
        <circle cx="0" cy="-7" r="5" fill="#fff" />
        <circle cx="7" cy="-2" r="5" fill="#fff" />
        <circle cx="4" cy="6" r="5" fill="#fff" />
        <circle cx="-4" cy="6" r="5" fill="#fff" />
        <circle cx="-7" cy="-2" r="5" fill="#fff" />
        <circle cx="0" cy="0" r="4.2" fill="#F6D565" />
      </g>
      <g transform="translate(918,458) scale(0.92)">
        <circle cx="0" cy="-7" r="5" fill="#fff" />
        <circle cx="7" cy="-2" r="5" fill="#fff" />
        <circle cx="4" cy="6" r="5" fill="#fff" />
        <circle cx="-4" cy="6" r="5" fill="#fff" />
        <circle cx="-7" cy="-2" r="5" fill="#fff" />
        <circle cx="0" cy="0" r="4.2" fill="#F6D565" />
      </g>
      <g transform="translate(790,418) scale(0.65)">
        <circle cx="0" cy="-7" r="5" fill="#fff" />
        <circle cx="7" cy="-2" r="5" fill="#fff" />
        <circle cx="4" cy="6" r="5" fill="#fff" />
        <circle cx="-4" cy="6" r="5" fill="#fff" />
        <circle cx="-7" cy="-2" r="5" fill="#fff" />
        <circle cx="0" cy="0" r="4.2" fill="#F6D565" />
      </g>

      {/* Little Four-Leaf Clovers */}
      <g transform="translate(144,442)" fill="#96C79E">
        <circle cx="-4" cy="-4" r="4.2" />
        <circle cx="4" cy="-4" r="4.2" />
        <circle cx="-4" cy="4" r="4.2" />
        <circle cx="4" cy="4" r="4.2" />
        <path
          d="M0 6 L-2 15"
          stroke="#78AE82"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
      <g transform="translate(862,434)" fill="#96C79E">
        <circle cx="-4" cy="-4" r="4.2" />
        <circle cx="4" cy="-4" r="4.2" />
        <circle cx="-4" cy="4" r="4.2" />
        <circle cx="4" cy="4" r="4.2" />
        <path
          d="M0 6 L2 15"
          stroke="#78AE82"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
