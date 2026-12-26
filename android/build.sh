#!/usr/bin/env bash
# Gera o APK assinado em Ubuntu/Debian, sem Android Studio.
#   sudo apt install aapt apksigner zipalign dalvik-exchange default-jdk
#   SERVIDOR=https://seu-app.onrender.com VERSAO=2 ./build.sh
set -euo pipefail
cd "$(dirname "$0")"
VERSAO="${VERSAO:-1}"; SERVIDOR="${SERVIDOR:-}"
NOME_VERSAO="1.$((VERSAO-1))"
[[ -z "$SERVIDOR" || "$SERVIDOR" =~ ^https://[A-Za-z0-9.-]+(:[0-9]+)?/?$ ]] || { echo "SERVIDOR precisa ser https://endereco" >&2; exit 1; }
SDK=.cache/android-all-14.jar
KEY="${CHAVE:-chave/lapis-voador.jks}"; PASS="${SENHA_ARQUIVO:-chave/senha.txt}"
if [[ ! -f $SDK ]]; then
  mkdir -p .cache
  curl -fsSL -o $SDK.tmp https://repo1.maven.org/maven2/org/robolectric/android-all/14-robolectric-10818077/android-all-14-robolectric-10818077.jar
  mv $SDK.tmp $SDK
fi
if [[ ! -f $KEY ]]; then
  mkdir -p "$(dirname "$KEY")"
  (umask 077; openssl rand -hex 16 > "$PASS")
  keytool -genkeypair -keystore "$KEY" -storetype PKCS12 -alias lapis -keyalg RSA -keysize 3072 -validity 10950 \
    -dname "CN=Lapis Voador" -storepass:file "$PASS" -keypass:file "$PASS"
  echo "Chave nova em $KEY. Guarde uma cópia: sem ela não dá para atualizar o app."
fi
rm -rf build && mkdir -p build/{gen,classes,res,dex}
cp -r app/src/main/res/. build/res/
sed -i "s#\(name=\"servidor\"[^>]*>\)[^<]*#\1${SERVIDOR%/}#" build/res/values/values.xml
sed -i "s#\(name=\"app_name\"[^>]*>[^<]*\)<#\1 $NOME_VERSAO<#" build/res/values/values.xml
aapt package -f -m -J build/gen -M app/src/main/AndroidManifest.xml -S build/res -I $SDK \
  --min-sdk-version 26 --target-sdk-version 34 --version-code "$VERSAO" --version-name "$NOME_VERSAO" -F build/base.apk
javac -nowarn -Xlint:-options -encoding UTF-8 --release 8 -classpath $SDK -d build/classes $(find app/src/main/java build/gen -name '*.java')
jar cf build/classes.jar -C build/classes .
dalvik-exchange --dex --min-sdk-version=26 --output=build/dex/classes.dex build/classes
(cd build/dex && aapt add ../base.apk classes.dex >/dev/null)
zipalign -f -p 4 build/base.apk build/aligned.apk
apksigner sign --ks "$KEY" --ks-key-alias lapis --ks-pass "file:$PASS" --out "build/Lapis-Voador-$NOME_VERSAO.apk" build/aligned.apk
apksigner verify --min-sdk-version 26 "build/Lapis-Voador-$NOME_VERSAO.apk"
echo "Pronto: $PWD/build/Lapis-Voador-$NOME_VERSAO.apk"
