import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.angelino.angelplay',
  appName: 'AngelPlay',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
