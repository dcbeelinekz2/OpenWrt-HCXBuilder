import {
  BuildConfig,
  FLASH_PROFILES,
  HCX_VERSION_SPECS,
  OPENWRT_VERSION,
  PREBUILT_COMMUNITY_URL,
  REVISION_SPECS,
  TARGET_SPECS,
} from './openwrtData';

export interface GeneratedFile {
  id:
    | 'github-action'
    | 'makefile'
    | 'build-sh'
    | 'dockerfile'
    | 'wrapper'
    | 'gitignore'
    | 'license'
    | 'readme';
  filename: string;
  bundlePath: string;
  label: string;
  language: 'makefile' | 'bash' | 'dockerfile' | 'yaml' | 'markdown' | 'text';
  mode: number;
  description: string;
  content: string;
}

export function generateMakefile(config: BuildConfig): string {
  const target = TARGET_SPECS[config.target];
  const profile = FLASH_PROFILES[config.flashProfile];
  const withLibpcap = config.includeBpfLibpcap ? '1' : '0';
  const disableStatusOut = config.disableStatusOut ? '1' : '0';
  const includeWrapper = config.includeCaptureWrapper ? '1' : '0';
  const stripOpt = config.stripAndOptimizeSize ? '1' : '0';
  const gcSections = config.staticSizeGc ? '1' : '0';

  // Literal TAB characters are strictly required inside GNU Make recipes.
  const lines = [
    `# OpenWrt ${OPENWRT_VERSION} package Makefile for ZerBea/hcxdumptool (${target.arch})`,
    `# Профиль по умолчанию: ${profile.label} | TP-Link TL-WR740N (${REVISION_SPECS[config.revision].label})`,
    '# Поддерживает переопределение переменных через make / build.sh / GitHub Actions.',
    '',
    'include $(TOPDIR)/rules.mk',
    '',
    `HCX_VERSION ?= ${config.version}`,
    `HCX_RELEASE ?= ${config.packageRelease}`,
    `HCX_WITH_LIBPCAP ?= ${withLibpcap}`,
    `HCX_DISABLE_STATUSOUT ?= ${disableStatusOut}`,
    `HCX_INCLUDE_WRAPPER ?= ${includeWrapper}`,
    `HCX_STRIP_OPT ?= ${stripOpt}`,
    `HCX_GC_SECTIONS ?= ${gcSections}`,
    '',
    'PKG_NAME:=hcxdumptool',
    'PKG_VERSION:=$(HCX_VERSION)',
    'PKG_RELEASE:=$(HCX_RELEASE)',
    '',
    'PKG_SOURCE:=$(PKG_NAME)-$(PKG_VERSION).tar.gz',
    'PKG_SOURCE_URL:=https://github.com/ZerBea/hcxdumptool/archive/refs/tags/$(PKG_VERSION).tar.gz?',
    'PKG_HASH:=skip',
    '',
    'PKG_MAINTAINER:=ZeroBeat <zerobeat@gmx.de>',
    'PKG_LICENSE:=MIT',
    'PKG_LICENSE_FILES:=license.txt',
    '',
    'PKG_BUILD_PARALLEL:=1',
    '',
    'include $(INCLUDE_DIR)/package.mk',
    '',
    '# Все условные выражения (ifeq/else/endif) строго ВНЕ define..endef,',
    '# иначе GNU Make передаёт их буквально в /bin/sh (syntax error -> exit code 2).',
    '',
    'ifeq ($(HCX_WITH_LIBPCAP),1)',
    '  HCX_DEPENDS:=+libpcap',
    '  HCX_PCAP_PREPARE_CMD:=true',
    'else',
    '  HCX_DEPENDS:=',
    "  HCX_PCAP_PREPARE_CMD:=$(SED) 's/-lpcap//g' $(PKG_BUILD_DIR)/Makefile",
    'endif',
    '',
    'ifeq ($(HCX_DISABLE_STATUSOUT),1)',
    "  HCX_STATUSOUT_PREPARE_CMD:=$(SED) 's/-DSTATUSOUT//g' $(PKG_BUILD_DIR)/Makefile",
    'else',
    '  HCX_STATUSOUT_PREPARE_CMD:=true',
    'endif',
    '',
    'ifeq ($(HCX_INCLUDE_WRAPPER),1)',
    '  HCX_INSTALL_WRAPPER_CMD:=$(INSTALL_BIN) ./files/hcx-capture.sh $(1)/usr/bin/hcx-capture',
    'else',
    '  HCX_INSTALL_WRAPPER_CMD:=true',
    'endif',
    '',
    'ifeq ($(HCX_STRIP_OPT),1)',
    '  HCX_OPT_FLAG:=-Os',
    '  HCX_STRIP_LDFLAG:=-s',
    'else',
    '  HCX_OPT_FLAG:=-O2',
    '  HCX_STRIP_LDFLAG:=',
    'endif',
    '',
    'ifeq ($(HCX_GC_SECTIONS),1)',
    '  HCX_GC_CFLAGS:=-ffunction-sections -fdata-sections',
    '  HCX_GC_LDFLAGS:=-Wl,--gc-sections',
    'else',
    '  HCX_GC_CFLAGS:=',
    '  HCX_GC_LDFLAGS:=',
    'endif',
    '',
    'define Package/hcxdumptool',
    '  SECTION:=net',
    '  CATEGORY:=Network',
    '  SUBMENU:=Wireless',
    '  TITLE:=Small tool to capture packets from wlan devices',
    '  URL:=https://github.com/ZerBea/hcxdumptool',
    '  DEPENDS:=$(HCX_DEPENDS)',
    'endef',
    '',
    'define Package/hcxdumptool/description',
    '  Small tool to capture packets from wlan devices (PMKID and EAPOL).',
    `  Built for OpenWrt ${OPENWRT_VERSION} (${target.arch}, Linux 4.14).`,
    '  Supports both 4/32 and 8/64 TP-Link TL-WR740N class routers.',
    'endef',
    '',
    'define Build/Prepare',
    '\t$(call Build/Prepare/Default)',
    '\t$(HCX_STATUSOUT_PREPARE_CMD)',
    '\t$(HCX_PCAP_PREPARE_CMD)',
    'endef',
    '',
    'define Build/Compile',
    '\t$(MAKE) -C $(PKG_BUILD_DIR) \\',
    '\t\tCC="$(TARGET_CC)" \\',
    '\t\tCFLAGS="$(TARGET_CFLAGS) $(HCX_OPT_FLAG) $(HCX_GC_CFLAGS) -std=gnu99 -Wall" \\',
    '\t\tLDFLAGS="$(TARGET_LDFLAGS) $(HCX_GC_LDFLAGS) $(HCX_STRIP_LDFLAG)" \\',
    '\t\tPREFIX=/usr \\',
    '\t\thcxdumptool',
    'endef',
    '',
    'define Package/hcxdumptool/install',
    '\t$(INSTALL_DIR) $(1)/usr/bin',
    '\t$(INSTALL_BIN) $(PKG_BUILD_DIR)/hcxdumptool $(1)/usr/bin/hcxdumptool',
    '\t$(HCX_INSTALL_WRAPPER_CMD)',
    'endef',
    '',
    '$(eval $(call BuildPackage,hcxdumptool))',
    '',
  ];

  return lines.join('\n');
}

export function generateCaptureWrapper(): string {
  return `#!/bin/sh
# Лёгкая обёртка захвата hcxdumptool для OpenWrt ${OPENWRT_VERSION} (mips_24kc: 4/32 и 8/64)
# Не требует aircrack-ng / airmon-ng — использует встроенный iw.
# Использование: hcx-capture [имя_интерфейса] [выходной_файл] [макс_кб]

IFACE="\${1:-wlan0}"
MON_IF="mon0"
OUT_FILE="\${2:-/tmp/capture.pcapng}"

TOTAL_MEM_KB=\$(awk '/MemTotal:/ {print \$2}' /proc/meminfo 2>/dev/null || echo 32768)
if [ "\$TOTAL_MEM_KB" -lt 49152 ]; then
  DEFAULT_MAX_KB=4096
  MIN_FREE_KB=1536
else
  DEFAULT_MAX_KB=20480
  MIN_FREE_KB=4096
fi

MAX_SIZE_KB="\${3:-\$DEFAULT_MAX_KB}"

cleanup() {
  echo "[hcx-capture] Остановка захвата и удаление \${MON_IF}..."
  [ -n "\${HCX_PID:-}" ] && kill "\$HCX_PID" 2>/dev/null || true
  iw dev "\$MON_IF" del 2>/dev/null || true
}
trap cleanup INT TERM EXIT

if ! command -v hcxdumptool >/dev/null 2>&1; then
  echo "Ошибка: hcxdumptool не найден в /usr/bin."
  exit 1
fi

FREE_TMP_KB=\$(df -k /tmp | awk 'NR==2 {print \$4}')
if [ "\$FREE_TMP_KB" -lt "\$MIN_FREE_KB" ]; then
  echo "Ошибка: мало места в /tmp (\${FREE_TMP_KB} КБ < \${MIN_FREE_KB} КБ)."
  exit 1
fi

echo "[hcx-capture] Перевод \${IFACE} -> \${MON_IF} (monitor mode)..."
iw dev "\$MON_IF" del 2>/dev/null || true
iw dev "\$IFACE" interface add "\$MON_IF" type monitor || exit 1
ip link set "\$IFACE" down 2>/dev/null || true
ip link set "\$MON_IF" up || exit 1

echo "[hcx-capture] Запись в \${OUT_FILE} (лимит=\${MAX_SIZE_KB} КБ, минимум свободно=\${MIN_FREE_KB} КБ)"
hcxdumptool -i "\$MON_IF" -o "\$OUT_FILE" --enable_status=1 &
HCX_PID=\$!

while kill -0 "\$HCX_PID" 2>/dev/null; do
  sleep 5
  if [ -f "\$OUT_FILE" ]; then
    CUR_KB=\$(du -k "\$OUT_FILE" | awk '{print \$1}')
    FREE_NOW_KB=\$(df -k /tmp | awk 'NR==2 {print \$4}')
    if [ "\$CUR_KB" -ge "\$MAX_SIZE_KB" ] || [ "\$FREE_NOW_KB" -lt "\$MIN_FREE_KB" ]; then
      echo "[hcx-capture] Достигнут лимит (файл=\${CUR_KB} КБ, свободно=\${FREE_NOW_KB} КБ). Остановка."
      kill "\$HCX_PID" 2>/dev/null || true
      break
    fi
  fi
done

wait "\$HCX_PID" 2>/dev/null || true
echo "[hcx-capture] Готово. Заберите дамп на ПК:"
echo "  scp -O root@192.168.1.1:\${OUT_FILE} ./capture.pcapng"
`;
}

export function generateBuildScript(config: BuildConfig): string {
  const target = TARGET_SPECS[config.target];
  const withLibpcap = config.includeBpfLibpcap ? '1' : '0';
  const disableStatusOut = config.disableStatusOut ? '1' : '0';
  const includeWrapper = config.includeCaptureWrapper ? '1' : '0';

  return `#!/usr/bin/env bash
set -euo pipefail

# Автосборка hcxdumptool для OpenWrt ${OPENWRT_VERSION} (mips_24kc: 4/32 и 8/64)
# Можно переопределять PROFILE, OWRT_TARGET, OWRT_SUBTARGET, HCX_VERSION, WITH_LIBPCAP, DISABLE_STATUSOUT.

SCRIPT_DIR="$(cd "$(dirname "\${BASH_SOURCE[0]}")" && pwd)"
WORK_DIR="$SCRIPT_DIR/work"
OUT_DIR="$SCRIPT_DIR/out"

OPENWRT_VER="\${OPENWRT_VER:-${OPENWRT_VERSION}}"
HCX_VERSION="\${HCX_VERSION:-${config.version}}"
PKG_RELEASE="\${PKG_RELEASE:-${config.packageRelease}}"
PROFILE="\${PROFILE:-${config.flashProfile}}"
OWRT_TARGET="\${OWRT_TARGET:-${target.target}}"
OWRT_SUBTARGET="\${OWRT_SUBTARGET:-${target.subtarget}}"
WITH_LIBPCAP="\${WITH_LIBPCAP:-${withLibpcap}}"
DISABLE_STATUSOUT="\${DISABLE_STATUSOUT:-${disableStatusOut}}"
INCLUDE_WRAPPER="\${INCLUDE_WRAPPER:-${includeWrapper}}"
ARTIFACT_LABEL="\${ARTIFACT_LABEL:-\${PROFILE}-\${OWRT_TARGET}-\${OWRT_SUBTARGET}}"

export FORCE_UNSAFE_CONFIGURE=1

SDK_ARCHIVE="openwrt-sdk-\${OPENWRT_VER}-\${OWRT_TARGET}-\${OWRT_SUBTARGET}_gcc-7.5.0_musl.Linux-x86_64.tar.xz"
SDK_URL="https://downloads.openwrt.org/releases/\${OPENWRT_VER}/targets/\${OWRT_TARGET}/\${OWRT_SUBTARGET}/\${SDK_ARCHIVE}"

ALT_SUBTARGET="generic"
[ "\$OWRT_SUBTARGET" = "generic" ] && ALT_SUBTARGET="tiny"
SDK_FALLBACK_ARCHIVE="openwrt-sdk-\${OPENWRT_VER}-\${OWRT_TARGET}-\${ALT_SUBTARGET}_gcc-7.5.0_musl.Linux-x86_64.tar.xz"
SDK_FALLBACK_URL="https://downloads.openwrt.org/releases/\${OPENWRT_VER}/targets/\${OWRT_TARGET}/\${ALT_SUBTARGET}/\${SDK_FALLBACK_ARCHIVE}"

mkdir -p "$WORK_DIR" "$OUT_DIR"

echo "==> Конфигурация: OpenWrt \${OPENWRT_VER} (\${OWRT_TARGET}/\${OWRT_SUBTARGET}), hcxdumptool \${HCX_VERSION}-\${PKG_RELEASE}, профиль \${PROFILE}"

for cmd in curl tar xz make gcc g++ python3 file sha256sum wget patch diff awk; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "Ошибка: не найдена утилита '$cmd'."
    echo "Debian/Ubuntu: sudo apt-get update && sudo apt-get install -y build-essential libncurses5-dev gawk git libssl-dev gettext zlib1g-dev swig unzip time rsync python3 python3-distutils curl wget xz-utils file patch diffutils flex bison"
    exit 1
  fi
done

if ! command -v python >/dev/null 2>&1; then
  BIN_SHIM="$WORK_DIR/bin-shim"
  mkdir -p "$BIN_SHIM"
  if command -v python2.7 >/dev/null 2>&1; then
    ln -sf "$(command -v python2.7)" "$BIN_SHIM/python"
  else
    ln -sf "$(command -v python3)" "$BIN_SHIM/python"
  fi
  export PATH="$BIN_SHIM:$PATH"
fi

cd "$WORK_DIR"
ACTIVE_ARCHIVE="$SDK_ARCHIVE"
[ ! -f "$ACTIVE_ARCHIVE" ] && [ -f "$SDK_FALLBACK_ARCHIVE" ] && ACTIVE_ARCHIVE="$SDK_FALLBACK_ARCHIVE"

if [ ! -f "$ACTIVE_ARCHIVE" ]; then
  if curl -fL --retry 3 -o "$SDK_ARCHIVE" "$SDK_URL"; then
    ACTIVE_ARCHIVE="$SDK_ARCHIVE"
  else
    rm -f "$SDK_ARCHIVE"
    curl -fL --retry 3 -o "$SDK_FALLBACK_ARCHIVE" "$SDK_FALLBACK_URL"
    ACTIVE_ARCHIVE="$SDK_FALLBACK_ARCHIVE"
  fi
fi

SDK_DIR="$WORK_DIR/sdk-\${OWRT_TARGET}-\${OWRT_SUBTARGET}"
if [ ! -f "$SDK_DIR/rules.mk" ]; then
  rm -rf "$SDK_DIR" && mkdir -p "$SDK_DIR"
  tar -xf "$ACTIVE_ARCHIVE" --strip-components=1 -C "$SDK_DIR"
fi

cd "$SDK_DIR"
if [ "$WITH_LIBPCAP" = "1" ]; then
  ./scripts/feeds update base
  ./scripts/feeds install libpcap
fi

PKG_DIR="package/network/utils/hcxdumptool"
rm -rf "$PKG_DIR" && mkdir -p "$PKG_DIR"
cp "$SCRIPT_DIR/Makefile" "$PKG_DIR/Makefile"
if [ "$INCLUDE_WRAPPER" = "1" ] && [ -f "$SCRIPT_DIR/hcx-capture.sh" ]; then
  mkdir -p "$PKG_DIR/files"
  cp "$SCRIPT_DIR/hcx-capture.sh" "$PKG_DIR/files/hcx-capture.sh"
  chmod +x "$PKG_DIR/files/hcx-capture.sh"
fi

make defconfig
make package/hcxdumptool/clean || true
make package/hcxdumptool/compile \\
  HCX_VERSION="$HCX_VERSION" \\
  HCX_RELEASE="$PKG_RELEASE" \\
  HCX_WITH_LIBPCAP="$WITH_LIBPCAP" \\
  HCX_DISABLE_STATUSOUT="$DISABLE_STATUSOUT" \\
  HCX_INCLUDE_WRAPPER="$INCLUDE_WRAPPER" \\
  V=s -j1

IPK_PATH="$(find bin/packages -name 'hcxdumptool_*.ipk' -print -quit)"
if [ -z "$IPK_PATH" ]; then
  echo "Ошибка: .ipk пакет не найден"
  exit 1
fi

BUILT_BIN="$(find build_dir -path '*/hcxdumptool-*/hcxdumptool' -type f -print -quit || true)"
[ -n "$BUILT_BIN" ] && echo "ELF: $(file "$BUILT_BIN")"

OUT_NAME="hcxdumptool_\${HCX_VERSION}-\${PKG_RELEASE}_\${ARTIFACT_LABEL}_mips_24kc.ipk"
cp "$IPK_PATH" "$OUT_DIR/$OUT_NAME"
cd "$OUT_DIR"
sha256sum "$OUT_NAME" > "\${OUT_NAME}.sha256"
ls -lh "$OUT_DIR/$OUT_NAME"
`;
}

export function generateDockerfile(config: BuildConfig): string {
  const target = TARGET_SPECS[config.target];

  return `# Docker-сборщик hcxdumptool для OpenWrt ${OPENWRT_VERSION} (${target.arch})
# Запуск:
#   docker build -t openwrt-hcx-builder ./openwrt
#   docker run --rm -e PROFILE=4-32 -e OWRT_TARGET=ar71xx -v "$(pwd)/openwrt/out:/builder/out" openwrt-hcx-builder
#   docker run --rm -e PROFILE=8-64 -e OWRT_TARGET=ath79  -v "$(pwd)/openwrt/out:/builder/out" openwrt-hcx-builder

FROM debian:bullseye-slim

ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \\
    bison build-essential ca-certificates curl diffutils file flex gawk \\
    gettext git libncurses5-dev libssl-dev patch python3 python3-distutils \\
    rsync swig time unzip wget xz-utils zlib1g-dev \\
 && (apt-get install -y --no-install-recommends python2.7 || true) \\
 && rm -rf /var/lib/apt/lists/*

WORKDIR /builder
COPY Makefile build.sh${config.includeCaptureWrapper ? ' hcx-capture.sh' : ''} ./
RUN chmod +x /builder/build.sh${config.includeCaptureWrapper ? ' /builder/hcx-capture.sh' : ''}

ENV OPENWRT_VER=${OPENWRT_VERSION} \\
    HCX_VERSION=${config.version} \\
    PKG_RELEASE=${config.packageRelease} \\
    PROFILE=${config.flashProfile} \\
    OWRT_TARGET=${target.target}

CMD ["/builder/build.sh"]
`;
}

export function generateGithubAction(config: BuildConfig): string {
  const target = TARGET_SPECS[config.target];

  return `name: Build OpenWrt ${OPENWRT_VERSION} hcxdumptool (.ipk)

on:
  workflow_dispatch:
    inputs:
      hcx_version:
        description: 'Версия ZerBea/hcxdumptool (для ядра Linux 4.14)'
        required: true
        default: '${config.version}'
        type: choice
        options:
          - '6.2.7'
          - '6.1.5'
          - '6.0.5'
      target_family:
        description: 'Ветка OpenWrt ${OPENWRT_VERSION}'
        required: true
        default: 'both'
        type: choice
        options:
          - 'both'
          - 'ar71xx'
          - 'ath79'
      pkg_release:
        description: 'Номер релиза пакета (PKG_RELEASE)'
        required: true
        default: '${config.packageRelease}'
        type: string
  push:
    branches:
      - main
      - master
    tags:
      - 'v*'
    paths:
      - 'openwrt/**'
      - '.github/workflows/build-openwrt-ipk.yml'

permissions:
  contents: write

jobs:
  prepare-matrix:
    runs-on: ubuntu-22.04
    outputs:
      matrix: \${{ steps.set-matrix.outputs.matrix }}
      hcx_version: \${{ steps.set-matrix.outputs.hcx_version }}
      pkg_release: \${{ steps.set-matrix.outputs.pkg_release }}
    steps:
      - id: set-matrix
        shell: bash
        run: |
          if [[ "\${{ github.event_name }}" == "workflow_dispatch" ]]; then
            HCX_VER="\${{ inputs.hcx_version }}"
            PKG_REL="\${{ inputs.pkg_release }}"
            TARGET_OPT="\${{ inputs.target_family }}"
          else
            HCX_VER="${config.version}"
            PKG_REL="${config.packageRelease}"
            TARGET_OPT="${target.target}"
            if [[ "\${{ github.ref }}" == refs/tags/v* ]]; then
              TAG_NAME="\${GITHUB_REF#refs/tags/v}"
              if [[ "$TAG_NAME" =~ ^([0-9]+\\.[0-9]+\\.[0-9]+)-([0-9]+)$ ]]; then
                HCX_VER="\${BASH_REMATCH[1]}"
                PKG_REL="\${BASH_REMATCH[2]}"
              elif [[ "$TAG_NAME" =~ ^([0-9]+\\.[0-9]+\\.[0-9]+)$ ]]; then
                HCX_VER="\${BASH_REMATCH[1]}"
              fi
              TARGET_OPT="both"
            fi
          fi

          if [[ "$TARGET_OPT" == "both" ]]; then
            MATRIX='{"include":[
              {"profile":"4-32","target":"ar71xx","subtarget":"tiny","libpcap":"0","no_statusout":"1","label":"4-32-ar71xx-tiny"},
              {"profile":"8-64","target":"ar71xx","subtarget":"generic","libpcap":"1","no_statusout":"0","label":"8-64-ar71xx-generic"},
              {"profile":"4-32","target":"ath79","subtarget":"tiny","libpcap":"0","no_statusout":"1","label":"4-32-ath79-tiny"},
              {"profile":"8-64","target":"ath79","subtarget":"generic","libpcap":"1","no_statusout":"0","label":"8-64-ath79-generic"}
            ]}'
          elif [[ "$TARGET_OPT" == "ath79" ]]; then
            MATRIX='{"include":[
              {"profile":"4-32","target":"ath79","subtarget":"tiny","libpcap":"0","no_statusout":"1","label":"4-32-ath79-tiny"},
              {"profile":"8-64","target":"ath79","subtarget":"generic","libpcap":"1","no_statusout":"0","label":"8-64-ath79-generic"}
            ]}'
          else
            MATRIX='{"include":[
              {"profile":"4-32","target":"ar71xx","subtarget":"tiny","libpcap":"0","no_statusout":"1","label":"4-32-ar71xx-tiny"},
              {"profile":"8-64","target":"ar71xx","subtarget":"generic","libpcap":"1","no_statusout":"0","label":"8-64-ar71xx-generic"}
            ]}'
          fi

          COMPACT_MATRIX="$(echo "$MATRIX" | tr -d '\\n' | sed 's/  */ /g')"
          echo "matrix=\${COMPACT_MATRIX}" >> "$GITHUB_OUTPUT"
          echo "hcx_version=\${HCX_VER}" >> "$GITHUB_OUTPUT"
          echo "pkg_release=\${PKG_REL}" >> "$GITHUB_OUTPUT"

  build-ipk:
    needs: prepare-matrix
    runs-on: ubuntu-22.04
    strategy:
      fail-fast: false
      matrix: \${{ fromJson(needs.prepare-matrix.outputs.matrix) }}
    env:
      OPENWRT_VER: '${OPENWRT_VERSION}'
      HCX_VERSION: \${{ needs.prepare-matrix.outputs.hcx_version }}
      PKG_RELEASE: \${{ needs.prepare-matrix.outputs.pkg_release }}
      PROFILE: \${{ matrix.profile }}
      OWRT_TARGET: \${{ matrix.target }}
      OWRT_SUBTARGET: \${{ matrix.subtarget }}
      WITH_LIBPCAP: \${{ matrix.libpcap }}
      DISABLE_STATUSOUT: \${{ matrix.no_statusout }}
      ARTIFACT_LABEL: \${{ matrix.label }}
    steps:
      - name: Checkout repository
        uses: actions/checkout@v5

      - name: Install OpenWrt ${OPENWRT_VERSION} SDK build dependencies
        run: |
          sudo apt-get update
          sudo apt-get install -y --no-install-recommends \\
            build-essential bison flex gawk gettext git \\
            libncurses5-dev libssl-dev zlib1g-dev swig unzip \\
            time rsync python3 python3-distutils curl wget \\
            xz-utils file patch diffutils ca-certificates \\
            gcc-multilib g++-multilib
          sudo apt-get install -y --no-install-recommends python2.7 || true

      - name: Cache OpenWrt ${OPENWRT_VERSION} SDK archive
        uses: actions/cache@v5
        with:
          path: openwrt/work/*.tar.xz
          key: openwrt-sdk-${OPENWRT_VERSION}-\${{ matrix.target }}-\${{ matrix.subtarget }}
          restore-keys: |
            openwrt-sdk-${OPENWRT_VERSION}-\${{ matrix.target }}-

      - name: Compile hcxdumptool (\${{ matrix.label }})
        run: |
          chmod +x openwrt/build.sh${config.includeCaptureWrapper ? ' openwrt/hcx-capture.sh' : ''}
          cd openwrt
          ./build.sh

      - name: Verify package contents and checksum
        run: |
          cd openwrt/out
          ls -lh
          sha256sum -c ./*.sha256

      - name: Upload .ipk artifact (\${{ matrix.label }})
        uses: actions/upload-artifact@v5
        with:
          name: hcxdumptool-\${{ needs.prepare-matrix.outputs.hcx_version }}-\${{ matrix.label }}-mips_24kc
          path: openwrt/out/*
          if-no-files-found: error
          retention-days: 30

  release:
    needs: [prepare-matrix, build-ipk]
    if: startsWith(github.ref, 'refs/tags/v')
    runs-on: ubuntu-22.04
    permissions:
      contents: write
    steps:
      - name: Download all compiled artifacts
        uses: actions/download-artifact@v5
        with:
          path: dist-ipk
          merge-multiple: true

      - name: Prepare combined SHA256SUMS
        run: |
          cd dist-ipk
          rm -f SHA256SUMS
          sha256sum *.ipk > SHA256SUMS
          ls -lh

      - name: Publish GitHub Release
        uses: softprops/action-gh-release@v2
        with:
          generate_release_notes: true
          name: "hcxdumptool \${{ needs.prepare-matrix.outputs.hcx_version }} (OpenWrt ${OPENWRT_VERSION} mips_24kc)"
          files: |
            dist-ipk/*.ipk
            dist-ipk/SHA256SUMS
`;
}

export function generateGitignore(): string {
  return `openwrt/work/
openwrt/out/
dist-ipk/
*.ipk
*.tar.xz
*.sha256
.DS_Store
`;
}

export function generateLicense(): string {
  return `MIT License

Copyright (c) 2026 OpenWrt Buildkit Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`;
}

export function generateReadme(config: BuildConfig): string {
  const target = TARGET_SPECS[config.target];
  const profile = FLASH_PROFILES[config.flashProfile];
  const rev = REVISION_SPECS[config.revision];
  const ver = HCX_VERSION_SPECS[config.version];

  return `# hcxdumptool ${config.version} для OpenWrt ${OPENWRT_VERSION} (4/32 и 8/64)

- **Устройство:** TP-Link ${rev.label} (${rev.soc})
- **Профиль по умолчанию:** ${profile.label}
- **Цель / архитектура:** \`${target.target}/${target.subtarget}\` (\`${target.arch}\`)
- **Ядро OpenWrt 19.07.10:** Linux 4.14 (\`gcc-7.5.0_musl\`)
- **Исходники ZerBea/hcxdumptool:** \`${config.version}\` (${ver.archiveUrl})

## Структура репозитория

\`\`\`text
.github/workflows/build-openwrt-ipk.yml   # Матричная сборка 4/32 и 8/64 + GitHub Releases
openwrt/
  Makefile                                # Параметризованный OpenWrt 19.07.10 Makefile
  build.sh                                # Скачивание SDK, сборка, проверка ELF и SHA256
  hcx-capture.sh                          # Лёгкая обёртка захвата через iw
  Dockerfile                              # Сборка в контейнере Debian Bullseye
.gitignore
LICENSE
README.md
\`\`\`

## Автосборка и релиз на GitHub

\`\`\`bash
git init
git add .
git commit -m "Add OpenWrt 19.07.10 hcxdumptool buildkit"
git branch -M main
git remote add origin https://github.com/<USER>/<REPO>.git
git push -u origin main

# Чтобы автоматически собрать все 4 пакета и опубликовать GitHub Release:
git tag v${config.version}-${config.packageRelease}
git push origin v${config.version}-${config.packageRelease}
\`\`\`

## Локальная сборка (Linux / WSL2)

\`\`\`bash
chmod +x openwrt/build.sh${config.includeCaptureWrapper ? ' openwrt/hcx-capture.sh' : ''}
PROFILE=4-32 OWRT_TARGET=ar71xx HCX_VERSION=${config.version} ./openwrt/build.sh
PROFILE=8-64 OWRT_TARGET=ath79  HCX_VERSION=${config.version} ./openwrt/build.sh
\`\`\`

## Готовый community-пакет

\`hcxdumptool-custom_6.1.5-3_mips_24kc.ipk\`: ${PREBUILT_COMMUNITY_URL}

## Установка на роутер

\`\`\`bash
scp -O openwrt/out/hcxdumptool_${config.version}-${config.packageRelease}_4-32-ar71xx-tiny_mips_24kc.ipk root@192.168.1.1:/tmp/
ssh root@192.168.1.1 "df -h /overlay /tmp && opkg install /tmp/hcxdumptool_${config.version}-${config.packageRelease}_4-32-ar71xx-tiny_mips_24kc.ipk"
\`\`\`
`;
}

export function generateAllFiles(config: BuildConfig): GeneratedFile[] {
  const files: GeneratedFile[] = [
    {
      id: 'github-action',
      filename: 'build-openwrt-ipk.yml',
      bundlePath: '.github/workflows/build-openwrt-ipk.yml',
      label: 'GitHub Actions',
      language: 'yaml',
      mode: 0o644,
      description:
        'Матричная сборка 4/32 и 8/64 (ar71xx/ath79), кеш SDK и авто-релизы по тегу v*.',
      content: generateGithubAction(config),
    },
    {
      id: 'makefile',
      filename: 'Makefile',
      bundlePath: 'openwrt/Makefile',
      label: 'Makefile',
      language: 'makefile',
      mode: 0o644,
      description: 'Параметризованный OpenWrt 19.07.10 Makefile (4/32 и 8/64).',
      content: generateMakefile(config),
    },
    {
      id: 'build-sh',
      filename: 'build.sh',
      bundlePath: 'openwrt/build.sh',
      label: 'build.sh',
      language: 'bash',
      mode: 0o755,
      description: 'Автоскачивание SDK 19.07.10, сборка .ipk, проверка ELF и SHA256.',
      content: generateBuildScript(config),
    },
    {
      id: 'dockerfile',
      filename: 'Dockerfile',
      bundlePath: 'openwrt/Dockerfile',
      label: 'Dockerfile',
      language: 'dockerfile',
      mode: 0o644,
      description: 'Изолированный контейнер Debian Bullseye для сборки на любой ОС.',
      content: generateDockerfile(config),
    },
  ];

  if (config.includeCaptureWrapper) {
    files.push({
      id: 'wrapper',
      filename: 'hcx-capture.sh',
      bundlePath: 'openwrt/hcx-capture.sh',
      label: 'hcx-capture.sh',
      language: 'bash',
      mode: 0o755,
      description: 'Обёртка захвата через iw с автоопределением лимита 32/64 МБ RAM.',
      content: generateCaptureWrapper(),
    });
  }

  files.push(
    {
      id: 'gitignore',
      filename: '.gitignore',
      bundlePath: '.gitignore',
      label: '.gitignore',
      language: 'text',
      mode: 0o644,
      description: 'Исключает SDK, work/, out/ и временные .ipk/.sha256 из Git.',
      content: generateGitignore(),
    },
    {
      id: 'license',
      filename: 'LICENSE',
      bundlePath: 'LICENSE',
      label: 'LICENSE',
      language: 'text',
      mode: 0o644,
      description: 'Лицензия MIT для публикации репозитория на GitHub.',
      content: generateLicense(),
    },
    {
      id: 'readme',
      filename: 'README.md',
      bundlePath: 'README.md',
      label: 'README.md',
      language: 'markdown',
      mode: 0o644,
      description: 'Документация репозитория, команды push/tag, сборка и установка.',
      content: generateReadme(config),
    }
  );

  return files;
}
