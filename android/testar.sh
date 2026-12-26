#!/usr/bin/env bash
# Testa a janela Android sem emulador (Robolectric). Rode ./build.sh sem SERVIDOR antes.
set -euo pipefail
cd "$(dirname "$0")"; mkdir -p .cache
cp "$(ls -t build/Lapis-Voador-*.apk | head -1)" build/lapis-voador.apk
aar() { [[ -f .cache/$2.jar ]] || { curl -fsSL -o .cache/$2.aar "https://dl.google.com/dl/android/maven2/$1"; unzip -p .cache/$2.aar classes.jar > .cache/$2.jar; }; }
aar androidx/test/monitor/1.7.2/monitor-1.7.2.aar monitor
aar androidx/test/espresso/espresso-idling-resource/3.6.1/espresso-idling-resource-3.6.1.aar idling
mkdir -p .cache/sdk && ln -sf ../android-all-14.jar .cache/sdk/android-all-14-robolectric-10818077.jar
cd testes && mvn -q -B test -DargLine="-Drobolectric.usePreinstrumentedJars=false -Drobolectric.offline=true -Drobolectric.dependency.dir=$PWD/../.cache/sdk"
