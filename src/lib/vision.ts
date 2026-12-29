import { fromLinear, hexToRgb, rgbToHex, toLinear } from './color';
import { luminance } from './contrast';

export type VisionMode = 'normal' | 'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia';

/* Machado, Oliveira & Fernandes (2009), severity 1.0, applied in linear RGB. */
export const MATRICES: Record<'protanopia' | 'deuteranopia' | 'tritanopia', number[]> = {
  protanopia: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deuteranopia: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  tritanopia: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
};

export const VISION_MODES: { id: VisionMode; label: string; note: string }[] = [
  { id: 'normal', label: 'Original', note: 'Colours as defined.' },
  { id: 'protanopia', label: 'Protanopia', note: 'Missing long-wavelength (red) cone response.' },
  { id: 'deuteranopia', label: 'Deuteranopia', note: 'Missing medium-wavelength (green) cone response.' },
  { id: 'tritanopia', label: 'Tritanopia', note: 'Missing short-wavelength (blue) cone response.' },
  { id: 'achromatopsia', label: 'Achromatopsia', note: 'No colour perception; shown as relative luminance.' },
];

export function simulate(hex: string, mode: VisionMode): string {
  if (mode === 'normal') return hex;
  if (mode === 'achromatopsia') {
    const v = fromLinear(luminance(hex));
    return rgbToHex({ r: v, g: v, b: v });
  }
  const { r, g, b } = hexToRgb(hex);
  const v = [toLinear(r), toLinear(g), toLinear(b)];
  const m = MATRICES[mode];
  const row = (i: number) => fromLinear(m[i] * v[0] + m[i + 1] * v[1] + m[i + 2] * v[2]);
  return rgbToHex({ r: row(0), g: row(3), b: row(6) });
}
