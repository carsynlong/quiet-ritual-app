// Quiet Ritual brand, from CLAUDE.md. Every color, font and surface in the app comes from here.
export const colors = {
  oxblood: '#5E1F35',
  gold: '#C9A86A',
  rose: '#DCB7B0',
  ivory: '#F4ECDD',
  ink: '#1E1B1C',

  // Pills
  active: '#E3A9BC',
  activeEdge: '#D98BA6',
  reminder: '#FBF7F0',
  empty: '#E8DCC9',

  // Supporting tones. The two text tones are darker so small text stays readable.
  card: '#FFFBF5',
  line: '#E4D9C7',
  headerText: '#E9D7C0',
  mutedText: '#6F6154',
  goldText: '#7A6024',

  // Depth for the premium finish
  oxbloodDeep: '#3E1222',
  oxbloodSoft: '#7B3A52',
  goldLight: '#E6CF9C',
  goldDeep: '#9C7A3C',
  paper: '#FBF7F1',
  hairline: 'rgba(201,168,106,0.35)',

  // Flow, light to heavy: one hue, rose to oxblood
  flow: { spotting: '#E8C6C3', light: '#D9A0AC', medium: '#A9566F', heavy: '#5E1F35' },
  predicted: '#B8798D',
};

export const fonts = {
  serif: 'CormorantGaramond_500Medium',
  serifItalic: 'CormorantGaramond_500Medium_Italic',
  serifBold: 'CormorantGaramond_600SemiBold',
  sans: 'Jost_400Regular',
  sansLight: 'Jost_300Light',
  sansMedium: 'Jost_500Medium',
};

// Soft, warm shadows: luxury packaging, not a dashboard.
export const shadow = {
  card: { boxShadow: '0px 14px 34px rgba(94,31,53,0.08), 0px 2px 6px rgba(30,27,28,0.05)' },
  lift: { boxShadow: '0px 18px 40px rgba(62,18,34,0.22), 0px 3px 8px rgba(30,27,28,0.10)' },
};

export const radius = { card: 24, control: 999, small: 14 };
