// DevDeck design tokens, copied from frontend/src/styles.css so the app matches the web.
export const colors = {
  paper: '#f4f3ef',
  ticket: '#fbfaf7',
  ink: '#0e0e0e',
  // The web uses #77756f; the landing page darkens it to #6b6963 so small text meets WCAG AA. The app uses the darker one everywhere.
  grey: '#6b6963',
  line: '#cfcdc6',
  accent: '#ff4d1c',
  accentText: '#c4380f',
  panelText: '#b9b6ae',
};

export const fonts = {
  display: 'SpaceGrotesk_500Medium',
  body: 'SpaceGrotesk_400Regular',
  bodyMedium: 'SpaceGrotesk_500Medium',
  mono: 'JetBrainsMono_400Regular',
  monoMedium: 'JetBrainsMono_500Medium',
};

// The web's display letter-spacing is -0.04em; React Native wants absolute points.
export const track = (size: number, em = -0.04) => size * em;
