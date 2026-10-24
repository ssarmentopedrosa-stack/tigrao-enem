#!/usr/bin/env bash
# Restaura os arquivos binários que não vão pro Git (ícones, splash e gradle-wrapper.jar) e sincroniza o app Android.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p assets
python3 scripts/android-icones.py
npx capacitor-assets generate --android --iconBackgroundColor '#13294b' --splashBackgroundColor '#13294b'
[ -f android/gradle/wrapper/gradle-wrapper.jar ] || curl -fsSL -o android/gradle/wrapper/gradle-wrapper.jar https://raw.githubusercontent.com/gradle/gradle/v8.11.1/gradle/wrapper/gradle-wrapper.jar
chmod +x android/gradlew
npm run build
npx cap sync android
