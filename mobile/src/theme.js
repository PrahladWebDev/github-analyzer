// Creamy modern palette — warm oat paper, espresso ink, matcha accent.
// Key names are unchanged from the dark theme so every component keeps working;
// `inset` is new (recessed surface inside a card) and `onAccent` is text on accent fills.
export const colors = {
  base: '#F5EFE3',      // page: oat cream
  panel: '#FFFCF6',     // cards: milk cream
  inset: '#F3ECDD',     // recessed tiles inside cards
  border: '#E9E0CD',
  text: '#2C2620',      // warm espresso instead of black
  textMuted: '#6F6555',
  textFaint: '#8C8170',
  accent: '#4E6E52',    // matcha
  accent2: '#5F9160',   // fresh sage (good / positive)
  onAccent: '#FFFBF2',
  yellow: '#C8952E',    // honey
  red: '#C0604E',       // clay
  pink: '#C9848F',      // dusty rose
  purple: '#8B6FA8',    // lilac
  cyan: '#5F8FA8',      // dusty blue
  green2: '#8FAE6B',    // pistachio
};

export const chartPalette = [
  colors.accent, colors.pink, colors.yellow, colors.cyan,
  colors.purple, colors.red, colors.green2, '#A88B6A',
];

export function scoreColor(score) {
  if (score >= 80) return colors.accent2;
  if (score >= 60) return colors.cyan;
  if (score >= 40) return colors.yellow;
  return colors.red;
}

export const radius = { sm: 12, md: 16, lg: 24, pill: 999 };

// Warm, low-contrast lift (brown-tinted, not grey) so cards float on the cream page.
export const softShadow = {
  shadowColor: '#7A5C2E',
  shadowOpacity: 0.10,
  shadowRadius: 18,
  shadowOffset: { width: 0, height: 8 },
  elevation: 2,
};

export const card = {
  backgroundColor: colors.panel,
  borderColor: colors.border,
  borderWidth: 1,
  borderRadius: radius.lg,
  padding: 18,
  ...softShadow,
};
