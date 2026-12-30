#!/usr/bin/env bash
set -euo pipefail

# Автосборка hcxdumptool для OpenWrt 19.07.10 (mips_24kc: 4/32 и 8/64)
# Переменные окружения:
#   OPENWRT_VER=19.07.10
#   HCX_VERSION=6.2.7 | 6.1.5 | 6.0.5
#   PKG_RELEASE=1
#   PROFILE=4-32 | 8-64
#   OWRT_TARGET=ar71xx | ath79
#   OWRT_SUBTARGET=tiny | generic
#   WITH_LIBPCAP=0 | 1
#   DISABLE_STATUSOUT=0 | 1
#   INCLUDE_WRAPPER=0 | 1
#   ARTIFACT_LABEL=<суффикс имени файла>

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORK_DIR="$SCRIPT_DIR/work"
OUT_DIR="$SCRIPT_DIR/out"

OPENWRT_VER="${OPENWRT_VER:-19.07.10}"
HCX_VERSION="${HCX_VERSION:-6.2.7}"
PKG_RELEASE="${PKG_RELEASE:-1}"
PROFILE="${PROFILE:-4-32}"
OWRT_TARGET="${OWRT_TARGET:-ar71xx}"

if [ -z "${OWRT_SUBTARGET:-}" ]; then
  if [ "$PROFILE" = "4-32" ]; then
    OWRT_SUBTARGET="tiny"
  else
    OWRT_SUBTARGET="generic"
  fi
fi

WITH_LIBPCAP="${WITH_LIBPCAP:-$([ "$PROFILE" = "8-64" ] && echo 1 || echo 0)}"
DISABLE_STATUSOUT="${DISABLE_STATUSOUT:-$([ "$PROFILE" = "4-32" ] && echo 1 || echo 0)}"
INCLUDE_WRAPPER="${INCLUDE_WRAPPER:-1}"
ARTIFACT_LABEL="${ARTIFACT_LABEL:-${PROFILE}-${OWRT_TARGET}-${OWRT_SUBTARGET}}"

export FORCE_UNSAFE_CONFIGURE=1

SDK_ARCHIVE="openwrt-sdk-${OPENWRT_VER}-${OWRT_TARGET}-${OWRT_SUBTARGET}_gcc-7.5.0_musl.Linux-x86_64.tar.xz"
SDK_URL="https://downloads.openwrt.org/releases/${OPENWRT_VER}/targets/${OWRT_TARGET}/${OWRT_SUBTARGET}/${SDK_ARCHIVE}"

ALT_SUBTARGET="generic"
if [ "$OWRT_SUBTARGET" = "generic" ]; then
  ALT_SUBTARGET="tiny"
fi
SDK_FALLBACK_ARCHIVE="openwrt-sdk-${OPENWRT_VER}-${OWRT_TARGET}-${ALT_SUBTARGET}_gcc-7.5.0_musl.Linux-x86_64.tar.xz"
SDK_FALLBACK_URL="https://downloads.openwrt.org/releases/${OPENWRT_VER}/targets/${OWRT_TARGET}/${ALT_SUBTARGET}/${SDK_FALLBACK_ARCHIVE}"

mkdir -p "$WORK_DIR" "$OUT_DIR"

echo "==> Конфигурация сборки:"
echo "    OpenWrt: ${OPENWRT_VER} (${OWRT_TARGET}/${OWRT_SUBTARGET}, mips_24kc)"
echo "    hcxdumptool: ${HCX_VERSION}-${PKG_RELEASE}"
echo "    Профиль: ${PROFILE} | libpcap=${WITH_LIBPCAP} | disable_statusout=${DISABLE_STATUSOUT} | wrapper=${INCLUDE_WRAPPER}"

echo "==> [1/5] Проверка утилит..."
for cmd in curl tar xz make gcc g++ python3 file sha256sum wget patch diff awk; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "Ошибка: не найдена утилита '$cmd'."
    echo "Для Debian/Ubuntu: sudo apt-get update && sudo apt-get install -y build-essential libncurses5-dev gawk git libssl-dev gettext zlib1g-dev swig unzip time rsync python3 python3-distutils curl wget xz-utils file patch diffutils flex bison"
    exit 1
  fi
done

# OpenWrt 19.07 prereq-build.mk ищет бинарник python (желательно python2.7, иначе python3)
if ! command -v python >/dev/null 2>&1; then
  BIN_SHIM="$WORK_DIR/bin-shim"
  mkdir -p "$BIN_SHIM"
  if command -v python2.7 >/dev/null 2>&1; then
    ln -sf "$(command -v python2.7)" "$BIN_SHIM/python"
    echo "    Используется python -> python2.7"
  else
    ln -sf "$(command -v python3)" "$BIN_SHIM/python"
    echo "    Предупреждение: python2.7 не найден, используется python -> python3"
  fi
  export PATH="$BIN_SHIM:$PATH"
fi

cd "$WORK_DIR"
ACTIVE_ARCHIVE="$SDK_ARCHIVE"
if [ ! -f "$ACTIVE_ARCHIVE" ] && [ -f "$SDK_FALLBACK_ARCHIVE" ]; then
  ACTIVE_ARCHIVE="$SDK_FALLBACK_ARCHIVE"
fi

if [ ! -f "$ACTIVE_ARCHIVE" ]; then
  echo "==> [2/5] Скачивание OpenWrt SDK: ${SDK_ARCHIVE}"
  if curl -fL --retry 3 -o "$SDK_ARCHIVE" "$SDK_URL"; then
    ACTIVE_ARCHIVE="$SDK_ARCHIVE"
  else
    echo "Предупреждение: ${SDK_ARCHIVE} недоступен, загружаем ABI-совместимый mips_24kc SDK: ${SDK_FALLBACK_ARCHIVE}"
    rm -f "$SDK_ARCHIVE"
    curl -fL --retry 3 -o "$SDK_FALLBACK_ARCHIVE" "$SDK_FALLBACK_URL"
    ACTIVE_ARCHIVE="$SDK_FALLBACK_ARCHIVE"
  fi
else
  echo "==> [2/5] Используется кешированный SDK: ${ACTIVE_ARCHIVE}"
fi

SDK_DIR="$WORK_DIR/sdk-${OWRT_TARGET}-${OWRT_SUBTARGET}"
if [ ! -f "$SDK_DIR/rules.mk" ]; then
  echo "==> [3/5] Распаковка ${ACTIVE_ARCHIVE}..."
  rm -rf "$SDK_DIR"
  mkdir -p "$SDK_DIR"
  tar -xf "$ACTIVE_ARCHIVE" --strip-components=1 -C "$SDK_DIR"
else
  echo "==> [3/5] SDK уже распакован: ${SDK_DIR}"
fi

cd "$SDK_DIR"

echo "==> Подключение ветки OpenWrt 19.07 feed 'packages'..."
if [ -f feeds.conf.default ]; then
  cp feeds.conf.default feeds.conf
fi
sed -i '/^src-git packages /c\src-git packages https://github.com/openwrt/packages.git;openwrt-19.07' feeds.conf
./scripts/feeds update packages
echo "==> Установка libopenssl..."
./scripts/feeds install libopenssl
if [ "$WITH_LIBPCAP" = "1" ]; then
  echo "==> Подключение feed 'packages' и установка libpcap..."
  ./scripts/feeds install libpcap
fi

touch .config
sed -i '/^CONFIG_PACKAGE_libopenssl=/d' .config
echo 'CONFIG_PACKAGE_libopenssl=m' >> .config
if [ "$WITH_LIBPCAP" = "1" ]; then
  sed -i '/^CONFIG_PACKAGE_libpcap=/d' .config
  echo 'CONFIG_PACKAGE_libpcap=m' >> .config
fi

OPENSSL_MAKEFILE="$(grep -rl 'Package/libopenssl' package/feeds/packages --include=Makefile | head -n1 || true)"
if [ -z "$OPENSSL_MAKEFILE" ]; then
  echo "Ошибка: пакет libopenssl не найден после установки feed 'packages'"
  find package/feeds/packages -maxdepth 4 -type f -name Makefile | sort | grep -E '(openssl|pcap)' || true
  exit 1
fi
OPENSSL_PKG_DIR="$(dirname "$OPENSSL_MAKEFILE")"
echo "==> Сборка libopenssl: ${OPENSSL_PKG_DIR}"
make "${OPENSSL_PKG_DIR}/compile" V=s -j1

if [ "$WITH_LIBPCAP" = "1" ]; then
  PCAP_MAKEFILE="$(grep -rl 'Package/libpcap' package/feeds/packages --include=Makefile | head -n1 || true)"
  if [ -z "$PCAP_MAKEFILE" ]; then
    echo "Ошибка: пакет libpcap не найден после установки feed 'packages'"
    exit 1
  fi
  PCAP_PKG_DIR="$(dirname "$PCAP_MAKEFILE")"
  echo "==> Сборка libpcap: ${PCAP_PKG_DIR}"
  make "${PCAP_PKG_DIR}/compile" V=s -j1
fi

PKG_DIR="package/network/utils/hcxdumptool"
rm -rf "$PKG_DIR"
mkdir -p "$PKG_DIR"
cp "$SCRIPT_DIR/Makefile" "$PKG_DIR/Makefile"
if [ "$INCLUDE_WRAPPER" = "1" ] && [ -f "$SCRIPT_DIR/hcx-capture.sh" ]; then
  mkdir -p "$PKG_DIR/files"
  cp "$SCRIPT_DIR/hcx-capture.sh" "$PKG_DIR/files/hcx-capture.sh"
  chmod +x "$PKG_DIR/files/hcx-capture.sh"
fi

echo "==> [4/5] Конфигурация SDK и компиляция hcxdumptool ${HCX_VERSION}-${PKG_RELEASE}..."
make defconfig
make package/hcxdumptool/clean V=s || true
# Собираем с -j1 и V=s, чтобы любая ошибка компилятора была сразу видна в логе CI
make package/hcxdumptool/compile \
  HCX_VERSION="$HCX_VERSION" \
  HCX_RELEASE="$PKG_RELEASE" \
  HCX_WITH_LIBPCAP="$WITH_LIBPCAP" \
  HCX_DISABLE_STATUSOUT="$DISABLE_STATUSOUT" \
  HCX_INCLUDE_WRAPPER="$INCLUDE_WRAPPER" \
  V=s -j1

echo "==> [5/5] Проверка бинарника и сохранение .ipk..."
IPK_PATH="$(find bin/packages -name 'hcxdumptool_*.ipk' -print -quit)"
if [ -z "$IPK_PATH" ]; then
  echo "Ошибка: .ipk пакет не найден в bin/packages"
  find bin/packages -maxdepth 4 || true
  exit 1
fi

BUILT_BIN="$(find build_dir -path '*/hcxdumptool-*/hcxdumptool' -type f -print -quit || true)"
if [ -n "$BUILT_BIN" ]; then
  echo "ELF: $(file "$BUILT_BIN")"
fi

OUT_NAME="hcxdumptool_${HCX_VERSION}-${PKG_RELEASE}_${ARTIFACT_LABEL}_mips_24kc.ipk"
cp "$IPK_PATH" "$OUT_DIR/$OUT_NAME"
cd "$OUT_DIR"
sha256sum "$OUT_NAME" > "${OUT_NAME}.sha256"

echo ""
echo "Готово!"
ls -lh "$OUT_DIR/$OUT_NAME"
cat "${OUT_NAME}.sha256"
