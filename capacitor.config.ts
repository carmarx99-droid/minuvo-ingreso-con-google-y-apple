import type { CapacitorConfig } from '@capacitor/cli';
import { APP_ID, APP_NAME } from './src/config/brand.ts';

/**
 * La app de App Store y Google Play. Todo va dentro: no carga ninguna página de internet.
 * `androidScheme` y el nombre `localhost` no se cambian nunca: lo guardado en el teléfono depende de ellos.
 */
export default {
  appId: APP_ID,
  appName: APP_NAME,
  webDir: 'dist-tienda',
  loggingBehavior: 'debug',
  android: { minWebViewVersion: 111 },
  ios: { contentInset: 'never' },
  plugins: {
    SystemBars: { initialViewportFitValueHint: 'cover' },
    SplashScreen: { launchAutoHide: true, launchShowDuration: 3000, launchFadeOutDuration: 200, backgroundColor: '#CBE7F3', showSpinner: false },
    LocalNotifications: { smallIcon: 'ic_stat_aviso', iconColor: '#2F6B4F', presentationOptions: ['banner', 'sound', 'list'] },
  },
} satisfies CapacitorConfig;
