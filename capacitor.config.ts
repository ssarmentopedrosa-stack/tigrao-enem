import type { CapacitorConfig } from "@capacitor/cli";
const config: CapacitorConfig = {
  appId: "br.arretado.tigraoenem",
  appName: "Tigrão ENEM",
  webDir: "dist",
  android: { backgroundColor: "#13294b", adjustMarginsForEdgeToEdge: "force" },
  plugins: {
    SplashScreen: { launchAutoHide: false, backgroundColor: "#13294b", showSpinner: false, androidScaleType: "CENTER_CROP" },
    StatusBar: { backgroundColor: "#13294b", style: "DARK", overlaysWebView: false },
  },
};
export default config;
