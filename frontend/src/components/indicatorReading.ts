// Lectura en lenguaje llano de cada indicador: una frase desde el punto de vista del operador y
// una señal (bien / atento / revisar). La señal siempre va con texto, nunca solo con color.
// Funciones puras: se prueban sin navegador.

export type ReadingTone = 'good' | 'watch' | 'alert' | 'neutral';

export interface IndicatorReading {
  text: string;
  tone: ReadingTone;
  /** Texto corto de la señal; vacío cuando el tono es neutral. */
  toneLabel: string;
}

/** Hasta cuántos tramos dispersos se consideran normales en una jornada. */
export const DISPERSION_IDEAL_MAX = 2;

const TONE_LABEL: Record<ReadingTone, string> = {
  good: 'Bien',
  watch: 'Atento',
  alert: 'Revisar',
  neutral: '',
};

function reading(text: string, tone: ReadingTone): IndicatorReading {
  return { text, tone, toneLabel: TONE_LABEL[tone] };
}

function plural(n: number, one: string, many: string): string {
  return n === 1 ? one : many;
}

export function readResolved(resolved: number): IndicatorReading {
  if (resolved === 0) return reading('Aún no cierras ningún caso.', 'neutral');
  return reading(
    `${resolved} ${plural(resolved, 'caso cerrado', 'casos cerrados')} en total.`,
    'neutral'
  );
}

export function readStalled(stalled: number, thresholdMinutes: number): IndicatorReading {
  if (stalled === 0) {
    return reading(`Ningún caso lleva más de ${thresholdMinutes} min sin avance.`, 'good');
  }
  return reading(
    `${stalled} ${plural(stalled, 'caso lleva', 'casos llevan')} más de ${thresholdMinutes} min sin avance.`,
    'alert'
  );
}

export function readDispersion(windows: number, insufficientData: boolean): IndicatorReading {
  if (insufficientData) {
    return reading('Aún no cambias de caso hoy: no hay nada que medir.', 'neutral');
  }
  const ideal = `Lo ideal: 0–${DISPERSION_IDEAL_MAX}.`;
  if (windows === 0) {
    return reading(`Hoy no saltaste entre más de 3 casos en 20 min. ${ideal}`, 'good');
  }
  const tone: ReadingTone = windows <= DISPERSION_IDEAL_MAX ? 'good' : windows <= 5 ? 'watch' : 'alert';
  return reading(
    `${windows} ${plural(windows, 'vez', 'veces')} saltaste entre más de 3 casos en 20 min. ${ideal}`,
    tone
  );
}

export function readFocus(
  focusBlocks: number,
  subtasksInBlocks: number,
  insufficientData: boolean
): IndicatorReading {
  if (insufficientData) {
    return reading('Completa al menos 2 tareas para medir tu enfoque.', 'neutral');
  }
  if (focusBlocks === 0) {
    return reading('Aún no terminas 2 tareas seguidas del mismo caso.', 'watch');
  }
  // Frase corta a propósito: la tarjeta es baja y a 1280-1440 px no cabían 3 líneas.
  return reading(
    `${subtasksInBlocks} ${plural(subtasksInBlocks, 'tarea hecha', 'tareas hechas')} en ${focusBlocks} ${plural(focusBlocks, 'racha', 'rachas')} sin cambiar de caso.`,
    'good'
  );
}

/**
 * "Cambios de contexto" (todas las veces que pasaste de un caso a otro hoy) no es lo mismo que
 * "Dispersión" (tramos de 20 min con más de 3 casos). Esta frase lo aclara en el panel lateral.
 */
export function contextSwitchesHint(total: number): string {
  if (total === 0) return 'Hoy no pasaste de un caso a otro.';
  return `${total} ${plural(total, 'vez', 'veces')} pasaste de un caso a otro hoy. La dispersión solo cuenta los tramos con más de 3 casos en 20 min.`;
}
