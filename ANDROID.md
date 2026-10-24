# Tigrão ENEM no Android (Capacitor)

App Android que empacota o build do Vite **dentro do APK** (funciona offline; o progresso fica no localStorage do WebView). Não carrega o site remoto (`server.url` não é usado).

- App id: `br.arretado.tigraoenem` · nome: Tigrão ENEM · retrato · compileSdk/targetSdk 36 · minSdk 23
- Barra de status `#13294b`; botão voltar do Android fecha janelas/volta de tela (`src/nativo.ts`); na tela inicial, minimiza.
- Contato: profsilasped@gmail.com · Política: https://tigrao-enem.vercel.app/privacidade

## Build
Requer JDK 21 (com javac) e Android SDK (platform 36, build-tools 36).

```bash
npm install
./scripts/android-preparar.sh            # ícones, splash, gradle-wrapper.jar, build web e cap sync
cd android
TIGRAO_KEYSTORE_PROPS=/caminho/keystore.properties ./gradlew assembleRelease bundleRelease
```

`keystore.properties` (fora do Git): `storeFile`, `storePassword`, `keyAlias`, `keyPassword`. Sem ele, o release sai sem assinatura.
Saídas: `android/app/build/outputs/apk/release/app-release.apk` e `android/app/build/outputs/bundle/release/app-release.aab`.

Os PNGs de ícone/splash e o `gradle-wrapper.jar` não estão versionados; o script acima os recria.
