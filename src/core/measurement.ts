import type { Calibration, LengthUnit } from './types';

const METRES: Record<LengthUnit, number> = { nm: 1e-9, 'µm': 1e-6, mm: 1e-3, cm: 1e-2, m: 1 };

export const LENGTH_UNITS: LengthUnit[] = ['nm', 'µm', 'mm', 'cm', 'm'];

export function convertLength(value: number, from: LengthUnit, to: LengthUnit): number {
  return (value * METRES[from]) / METRES[to];
}

/** Picks a readable unit for a length given in metres. */
export function autoUnit(metres: number): LengthUnit {
  const abs = Math.abs(metres);
  if (abs < 1e-6) return 'nm';
  if (abs < 1e-3) return 'µm';
  if (abs < 1e-2) return 'mm';
  if (abs < 1) return 'cm';
  return 'm';
}

export type Measurement = {
  value: number;
  unit: string;
  calibrated: boolean;
  text: string;
  note: string;
};

/**
 * Turns a distance in the model's own units into a display value. Without calibration the result
 * is explicitly labelled as model units, never as a physical length.
 */
export function formatMeasurement(modelDistance: number, calibration: Calibration, unit?: LengthUnit): Measurement {
  if (calibration.kind === 'uncalibrated') {
    const value = round(modelDistance);
    return { value, unit: 'model units', calibrated: false, text: `${value} model units`, note: calibration.note };
  }
  const native = modelDistance * calibration.unitsPerModelUnit;
  const target = unit ?? autoUnit(convertLength(native, calibration.unit, 'm'));
  const value = round(convertLength(native, calibration.unit, target));
  return { value, unit: target, calibrated: true, text: `${value} ${target}`, note: `Measured on the digital model. ${calibration.note}` };
}

function round(x: number) {
  if (x === 0) return 0;
  const digits = Math.max(0, 3 - Math.floor(Math.log10(Math.abs(x))));
  return Number(x.toFixed(Math.min(digits, 6)));
}
