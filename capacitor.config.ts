import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.porchlight.town', // changeable until the first store release (also in ios/ and android/, see docs/mobile-app.md)
  appName: 'Porchlight',
  webDir: 'dist-native',
  backgroundColor: '#f3e6d3',
  plugins: {
    // Full screen: no status or navigation bar while playing.
    SystemBars: { hidden: true, style: 'LIGHT', initialViewportFitValueHint: 'cover' },
  },
};

export default config;
