export interface NoteColorMeta {
  id: 'terracotta' | 'yellow' | 'ivory';
  hex: string;
  darkHex: string;
  borderHex: string;
  darkBorderHex: string;
  dotColor: string;
  labelKey: 'terracotta' | 'yellow' | 'ivory';
}

export const STICKY_NOTE_COLORS: NoteColorMeta[] = [
  {
    id: 'terracotta',
    hex: '#F4D0C7',
    darkHex: '#2E201C',
    borderHex: '#E8BBB0',
    darkBorderHex: '#52342C',
    dotColor: '#C97666',
    labelKey: 'terracotta',
  },
  {
    id: 'yellow',
    hex: '#FFF0B8',
    darkHex: '#2B2618',
    borderHex: '#EED896',
    darkBorderHex: '#4E4323',
    dotColor: '#D8B84E',
    labelKey: 'yellow',
  },
  {
    id: 'ivory',
    hex: '#F8F5EF',
    darkHex: '#222226',
    borderHex: '#E5DFD2',
    darkBorderHex: '#3A3A40',
    dotColor: '#A89E90',
    labelKey: 'ivory',
  },
];

export const DEFAULT_NOTE_COLOR = '#FFF0B8';

const COLOR_RGB: Record<string, [number, number, number]> = {
  '#F4D0C7': [244, 208, 199],
  '#FFF0B8': [255, 240, 184],
  '#F8F5EF': [248, 245, 239],
};

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) || 255,
      parseInt(clean[1] + clean[1], 16) || 240,
      parseInt(clean[2] + clean[2], 16) || 184,
    ];
  }
  if (clean.length === 6) {
    return [
      parseInt(clean.slice(0, 2), 16) || 255,
      parseInt(clean.slice(2, 4), 16) || 240,
      parseInt(clean.slice(4, 6), 16) || 184,
    ];
  }
  return [255, 240, 184];
}

export function normalizeNoteColor(colorHex?: string | null): string {
  if (!colorHex || typeof colorHex !== 'string') return DEFAULT_NOTE_COLOR;
  const upper = colorHex.trim().toUpperCase();

  if (upper === '#F4D0C7' || upper === '#FFF0B8' || upper === '#F8F5EF') {
    return upper;
  }

  if (['#F2D6CE', '#F5DDE0', '#FFD1D5', '#FCA5A5', '#F87171', '#EF4444', '#DC2626'].includes(upper)) {
    return '#F4D0C7';
  }
  if (['#FFF1B8', '#FEF08A', '#FDE047', '#FEF9C3', '#F1E4D2'].includes(upper)) {
    return '#FFF0B8';
  }
  if (['#DCEBDD', '#DCEAF5', '#E9E2F4', '#FFFFFF', '#F9FAFB', '#F3F4F6'].includes(upper)) {
    return '#F8F5EF';
  }

  const [r, g, b] = hexToRgb(upper);
  let closestHex = DEFAULT_NOTE_COLOR;
  let minDistance = Infinity;

  for (const [targetHex, [tr, tg, tb]] of Object.entries(COLOR_RGB)) {
    const dist = Math.pow(r - tr, 2) + Math.pow(g - tg, 2) + Math.pow(b - tb, 2);
    if (dist < minDistance) {
      minDistance = dist;
      closestHex = targetHex;
    }
  }

  return closestHex;
}

export function getNoteColorMeta(colorHex?: string | null): NoteColorMeta {
  const normalized = normalizeNoteColor(colorHex);
  return (
    STICKY_NOTE_COLORS.find((c) => c.hex.toLowerCase() === normalized.toLowerCase()) ||
    STICKY_NOTE_COLORS[1]
  );
}
