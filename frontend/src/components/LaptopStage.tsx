import React, { useCallback, useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Maximize2, Minimize2 } from 'lucide-react';
import { LAPTOP_SCENE_IMAGE } from '../config/config';

interface LaptopStageProps {
  children: React.ReactNode;
  topBackdrop?: React.ReactNode;
  leftPanel?: React.ReactNode;
  rightPanel?: React.ReactNode;
  footer?: React.ReactNode;
}

type ViewportTier = 'wide' | 'laptop' | 'mobile';

function getViewportTier(): ViewportTier {
  if (typeof window === 'undefined') return 'wide';
  if (window.matchMedia('(min-width: 1280px)').matches) return 'wide';
  if (window.matchMedia('(min-width: 1024px)').matches) return 'laptop';
  return 'mobile';
}

function useViewportTier(): ViewportTier {
  const [tier, setTier] = useState<ViewportTier>(getViewportTier);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mqWide = window.matchMedia('(min-width: 1280px)');
    const mqLaptop = window.matchMedia('(min-width: 1024px)');
    const update = () => setTier(getViewportTier());
    update();
    mqWide.addEventListener('change', update);
    mqLaptop.addEventListener('change', update);
    return () => {
      mqWide.removeEventListener('change', update);
      mqLaptop.removeEventListener('change', update);
    };
  }, []);

  return tier;
}

// "Acercar pantalla": la pantalla de la laptop crece hasta ocupar casi todo el alto disponible y se
// ocultan la foto y el título de fondo. El contenido usa unidades cqw, así que escala en proporción
// sin rediseñarse. La elección se recuerda entre visitas.
export const SCREEN_ZOOM_STORAGE_KEY = 'triaje.analitica.zoom';
/** Proporción ancho/alto de la pantalla dentro de la foto (40.6% x 49.3% de un lienzo 16:9). */
export const LAPTOP_SCREEN_ASPECT = 1.465;

function readZoom(): boolean {
  try {
    return window.localStorage.getItem(SCREEN_ZOOM_STORAGE_KEY) === 'cerca';
  } catch {
    return false;
  }
}

function useScreenZoom() {
  const [zoomed, setZoomed] = useState<boolean>(() =>
    typeof window === 'undefined' ? false : readZoom()
  );
  const toggle = useCallback(() => {
    setZoomed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SCREEN_ZOOM_STORAGE_KEY, next ? 'cerca' : 'escritorio');
      } catch {
        // Sin almacenamiento: la elección dura lo que dure la visita.
      }
      return next;
    });
  }, []);
  return { zoomed, toggle };
}

function ZoomToggle({ zoomed, onToggle }: { zoomed: boolean; onToggle: () => void }) {
  const Icon = zoomed ? Minimize2 : Maximize2;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={zoomed}
      className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#0A0F1E]/80 px-3 py-1.5 font-sans text-[13px] font-medium text-slate-200 backdrop-blur-md transition-colors hover:border-white/30 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--lamp-color)]"
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {zoomed ? 'Volver al escritorio' : 'Acercar pantalla'}
    </button>
  );
}

/**
 * Escenario fotográfico de Analítica:
 * - >= 1280px ('wide'): título gigante "Analítica" al fondo superior recortado por la tapa del laptop;
 *   izquierda 22% (sugerencias/notas adhesivas), centro 56% (laptop con dolly-in y pantalla
 *   container-type: inline-size sin scroll interno), derecha 22% (casos estancados).
 * - 1024px..1279px ('laptop'): laptop centrado arriba y ambos paneles laterales en una fila inferior.
 * - < 1024px ('mobile'): contenedor de pantalla legible (#0A0F1E) sin dolly-in + fila inferior de paneles.
 */
export function LaptopStage({
  children,
  topBackdrop,
  leftPanel,
  rightPanel,
  footer,
}: LaptopStageProps) {
  const prefersReducedMotion = useReducedMotion();
  const tier = useViewportTier();
  const { zoomed: zoomPreferred, toggle: toggleZoom } = useScreenZoom();
  // En móvil la pantalla ya ocupa todo el ancho: no hay nada que acercar.
  const canZoom = tier !== 'mobile';
  const zoomed = canZoom && zoomPreferred;

  useEffect(() => {
    if (!zoomed) return;
    const onKey = (event: KeyboardEvent) => {
      // Esc vuelve al escritorio, salvo que haya un diálogo abierto (la guía usa Esc para cerrarse).
      if (event.key === 'Escape' && !document.querySelector('[role="dialog"]')) toggleZoom();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomed, toggleZoom]);

  return (
    <div className="relative min-h-[calc(100vh-65px)] w-full overflow-x-clip pb-4">
      {/* Título gigante al fondo superior, detrás del laptop (oculto al acercar la pantalla) */}
      {!zoomed && topBackdrop}

      {canZoom && (
        <div className="absolute right-6 top-4 z-40 lg:right-8">
          <ZoomToggle zoomed={zoomed} onToggle={toggleZoom} />
        </div>
      )}

      {zoomed ? (
        <div
          className={`relative z-10 px-8 pt-16 ${
            tier === 'wide' ? 'flex items-center gap-6' : ''
          }`}
        >
          {tier === 'wide' && (
            <div className="relative z-30 w-[20%] shrink-0 self-center">{leftPanel}</div>
          )}

          <div className="relative z-10 flex min-w-0 flex-1 justify-center">
            <motion.div
              initial={
                prefersReducedMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.94 }
              }
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.4, ease: [0.16, 1, 0.3, 1] }}
              data-laptop-screen-body="true"
              className="relative overflow-hidden rounded-xl bg-[#0A0F1E] text-slate-100 shadow-[0_30px_80px_-20px_rgba(77,163,255,0.25)]"
              style={{
                containerType: 'inline-size',
                width: `min(100%, calc((100vh - 190px) * ${LAPTOP_SCREEN_ASPECT}))`,
                aspectRatio: String(LAPTOP_SCREEN_ASPECT),
                border: '1px solid rgba(148, 163, 184, 0.22)',
              }}
            >
              {children}
            </motion.div>
          </div>

          {tier === 'wide' ? (
            <div className="relative z-30 w-[20%] shrink-0 self-center">{rightPanel}</div>
          ) : (
            <div className="mx-auto mt-6 grid w-full max-w-[960px] grid-cols-1 items-start gap-6 md:grid-cols-2">
              <div>{leftPanel}</div>
              <div>{rightPanel}</div>
            </div>
          )}
        </div>
      ) : tier === 'wide' ? (
        <div className="relative z-10 flex items-center gap-6 px-8 pt-[clamp(84px,7.5vw,144px)]">
          {/* Columna izquierda (22%): Sugerencias IA / Notas adhesivas */}
          <div className="relative z-30 w-[22%] shrink-0 self-center">{leftPanel}</div>

          {/* Columna central (56%): Laptop con dolly-in */}
          <div className="relative z-10 min-w-0 flex-1">
            <motion.div
              initial={
                prefersReducedMotion
                  ? { opacity: 1, scale: 1, y: 0 }
                  : { opacity: 0, scale: 0.88, y: 24 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{
                duration: prefersReducedMotion ? 0 : 0.55,
                ease: [0.16, 1, 0.3, 1],
              }}
              style={{ transformOrigin: '50% 60%' }}
              className="relative w-full"
            >
              <div
                className="relative left-1/2 -translate-x-1/2"
                style={{ width: 'min(198%, 176vh)' }}
              >
                <div
                  className="relative aspect-[16/9] w-full"
                  style={{ marginTop: '-22.6%' }}
                >
                  {/* Fotografía real con recorte limpio fuera de la tapa y el escritorio */}
                  <img
                    src={LAPTOP_SCENE_IMAGE}
                    alt="Estación de trabajo nocturna con laptop abierta sobre el escritorio"
                    referrerPolicy="no-referrer"
                    style={{
                      clipPath:
                        'polygon(0% 92%, 28.7% 92%, 28.7% 40.4%, 71.3% 40.4%, 71.3% 92%, 100% 92%, 100% 100%, 0% 100%)',
                    }}
                    className="h-full w-full select-none object-cover"
                  />

                  {/* Resplandor sutil del monitor encendido */}
                  <motion.div
                    aria-hidden="true"
                    initial={{ opacity: prefersReducedMotion ? 1 : 0 }}
                    animate={{ opacity: 1 }}
                    transition={{
                      duration: prefersReducedMotion ? 0 : 0.45,
                      delay: prefersReducedMotion ? 0 : 0.18,
                    }}
                    className="pointer-events-none absolute"
                    style={{
                      left: '29.7%',
                      right: '29.7%',
                      top: '42.7%',
                      bottom: '8.0%',
                      borderRadius: '8px',
                      boxShadow:
                        '0 0 90px 10px rgba(77, 163, 255, 0.16), 0 24px 60px -12px rgba(139, 124, 255, 0.18)',
                    }}
                  />

                  {/* Región de pantalla HTML real con container-type: inline-size y sin scroll */}
                  <motion.div
                    initial={{ opacity: prefersReducedMotion ? 1 : 0 }}
                    animate={{ opacity: 1 }}
                    transition={{
                      duration: prefersReducedMotion ? 0 : 0.4,
                      delay: prefersReducedMotion ? 0 : 0.16,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="absolute overflow-hidden bg-[#0A0F1E] text-slate-100"
                    style={{
                      containerType: 'inline-size',
                      left: '29.7%',
                      right: '29.7%',
                      top: '42.7%',
                      bottom: '8.0%',
                      borderRadius: '8px',
                      border: '1px solid rgba(148, 163, 184, 0.2)',
                    }}
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-10"
                      style={{
                        background:
                          'linear-gradient(125deg, rgba(255,255,255,0.045) 0%, transparent 34%, transparent 100%)',
                      }}
                    />
                    <div
                      data-laptop-screen-body="true"
                      className="relative z-0 h-full w-full overflow-hidden"
                    >
                      {children}
                    </div>
                  </motion.div>

                  {/* Fundido lateral de la mesa para integrarse al fondo #04060c */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 left-0 top-[92%] z-20 w-36 bg-gradient-to-r from-[#04060c] via-[#04060c]/85 to-transparent"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 right-0 top-[92%] z-20 w-36 bg-gradient-to-l from-[#04060c] via-[#04060c]/85 to-transparent"
                  />
                </div>
              </div>
            </motion.div>
          </div>

          {/* Columna derecha (22%): Casos estancados alineados al centro vertical */}
          <div className="relative z-30 w-[22%] shrink-0 self-center">{rightPanel}</div>
        </div>
      ) : (
        <div className="relative z-10 px-4 pt-6 sm:px-6">
          {tier === 'laptop' ? (
            <motion.div
              initial={
                prefersReducedMotion
                  ? { opacity: 1, scale: 1, y: 0 }
                  : { opacity: 0, scale: 0.9, y: 20 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{
                duration: prefersReducedMotion ? 0 : 0.5,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="mx-auto w-full max-w-[920px] pt-14"
            >
              <div className="relative left-1/2 w-[180%] -translate-x-1/2">
                <div
                  className="relative aspect-[16/9] w-full"
                  style={{ marginTop: '-22.6%' }}
                >
                  <img
                    src={LAPTOP_SCENE_IMAGE}
                    alt="Estación de trabajo nocturna con laptop abierta sobre el escritorio"
                    referrerPolicy="no-referrer"
                    style={{
                      clipPath:
                        'polygon(0% 92%, 28.7% 92%, 28.7% 40.4%, 71.3% 40.4%, 71.3% 92%, 100% 92%, 100% 100%, 0% 100%)',
                    }}
                    className="h-full w-full select-none object-cover"
                  />
                  <div
                    data-laptop-screen-body="true"
                    className="absolute overflow-hidden bg-[#0A0F1E] text-slate-100"
                    style={{
                      containerType: 'inline-size',
                      left: '29.7%',
                      right: '29.7%',
                      top: '42.7%',
                      bottom: '8.0%',
                      borderRadius: '8px',
                      border: '1px solid rgba(148, 163, 184, 0.2)',
                    }}
                  >
                    {children}
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <div>
              <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#04060c]"
              >
                <img
                  src={LAPTOP_SCENE_IMAGE}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover opacity-30"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-[#04060c]/85 via-[#04060c]/75 to-[#04060c]/95" />
              </div>

              <div
                data-laptop-screen-body="true"
                style={{ containerType: 'inline-size' }}
                className="mx-auto w-full max-w-[760px] overflow-hidden rounded-2xl border border-white/15 bg-[#0A0F1E]/95 shadow-2xl"
              >
                {children}
              </div>
            </div>
          )}

          {/* Paneles laterales en una fila bajo el laptop en < 1280px */}
          <div className="mx-auto mt-6 grid w-full max-w-[960px] grid-cols-1 items-start gap-6 md:grid-cols-2">
            <div>{leftPanel}</div>
            <div>{rightPanel}</div>
          </div>
        </div>
      )}

      {footer && (
        <div className="relative z-10 mx-auto mt-4 w-full max-w-[1280px] px-6 lg:px-10">
          {footer}
        </div>
      )}
    </div>
  );
}
