import type { CapacitorConfig } from "@capacitor/cli";

/**
 * La app web sigue publicándose como PWA en GitHub Pages.
 * Esta configuración solo afecta al build para Android (`npm run build:capacitor`),
 * que exporta el sitio estático a `out/` y lo copia en el proyecto Android.
 */
const config: CapacitorConfig = {
  appId: "com.planix.app",
  appName: "Planix",
  webDir: "out",
  server: {
    // Capacitor 7 usa https://localhost para servir los assets de `out/`.
    androidScheme: "https",
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
