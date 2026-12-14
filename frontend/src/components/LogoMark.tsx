import React from 'react';

// Logo de la app dibujado en SVG (≈1 KB, sin imágenes ni secuencias de fotogramas).
// Sus barras roja, amarilla y verde con el punto azul ya leen como progreso, así que las
// animaciones solo mueven esas piezas con transform/opacity (CSS en index.css).
//
//   still     logo quieto (marca)
//   thinking  la IA está trabajando: las barras laten en secuencia, en bucle
//   resolve   un caso se resolvió: la barra verde se llena y el punto la recorre, una sola vez
//
// Con "reducir movimiento" todas las variantes se ven quietas.

export type LogoMarkVariant = 'still' | 'thinking' | 'resolve';

interface LogoMarkProps {
  size?: number;
  variant?: LogoMarkVariant;
  className?: string;
  /** Texto accesible; vacío = decorativo. */
  title?: string;
}

export function LogoMark({ size = 32, variant = 'still', className = '', title = '' }: LogoMarkProps) {
  const decorative = title === '';
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={`logo-mark logo-mark--${variant} ${className}`}
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : title}
      focusable="false"
    >
      <defs>
        <linearGradient id="logo-flap" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#C9CDD3" />
        </linearGradient>
      </defs>
      {/* Placa */}
      <rect x="0" y="0" width="100" height="100" rx="23" fill="#141B2B" />
      <rect x="3.5" y="3.5" width="93" height="93" rx="19.5" fill="none" stroke="#4F8C9A" strokeOpacity="0.75" strokeWidth="1.2" />
      {/* Esquina doblada (nota adhesiva) */}
      <path d="M58 0 H77 Q100 0 100 23 V42 Z" fill="#2C2E26" />
      <path
        className="logo-mark__flap"
        d="M58 0 L100 42 C82 39 66 35 61.5 25 C58.8 18 58 9 58 0 Z"
        fill="url(#logo-flap)"
        stroke="#F2D57E"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      {/* Barras de prioridad: alta, media, baja */}
      <rect className="logo-mark__bar logo-mark__bar--1" x="21" y="31.5" width="31.7" height="7.6" rx="3.8" fill="#FF5E62" />
      <rect className="logo-mark__bar logo-mark__bar--2" x="21" y="48.6" width="45" height="7.8" rx="3.9" fill="#FFB81C" />
      <rect className="logo-mark__bar logo-mark__bar--3" x="21" y="66" width="57" height="7.8" rx="3.9" fill="#2FCB8C" />
      {/* Punto de avance */}
      <g className="logo-mark__dot">
        <circle cx="79.3" cy="69.9" r="5.8" fill="#2F7BFF" />
        <circle cx="79.3" cy="69.9" r="3" fill="none" stroke="#A9CBFF" strokeWidth="1.3" />
      </g>
    </svg>
  );
}
