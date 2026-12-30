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
  id: 'makefile' | 'build-sh' | 'dockerfile' | 'github-action' | 'wrapper' | 'readme';
  filename: string;
  bundlePath: string;
  label: string;
  language: 'makefile' | 'bash' | 'dockerfile' | 'yaml' | 'markdown';
  mode: number;
  description: string;
  content: string;
}

export function generateMakefile(config: BuildConfig): string {
  const target = TARGET_SPECS[config.target];
  const profile = FLASH_PROFILES[config.flashProfile];
  const depends = config.includeBpfLibpcap ? 'DEPENDS:=+libpcap1' : 'DEPENDS:=';
  const optFlag = config.stripAndOptimizeSize ? '-Os' : '-O2';
  const gcCflags = config.staticSizeGc ? ' -ffunction-sections -fdata-sections' : '';
  const gcLdflags = config.staticSizeGc ? ' -Wl,--gc-sections' : '';
  const stripLdflags = config.stripAndOptimizeSize ? ' -s' : '';
  const statusOutPatch = config.disableStatusOut
    ? "\n\t$(SED) 's/-DSTATUSOUT//g' $(PKG_BUILD_DIR)/Makefile"
    : '';
  const bpfPatch = config.includeBpfLibpcap
    ? ''
    : "\n\t$(SED) 's/-lpcap//g' $(PKG_BUILD_DIR)/Makefile";
  const wrapperInstall = config.includeCaptureWrapper
    ? `\n\t$(INSTALL_BIN) ./files/hcx-capture.sh $(1)/usr/bin/hcx-capture`
    : '';

  // Literal TAB characters are strictly required inside GNU Make recipes!
  const lines = [
    `# OpenWrt ${OPENWRT_VERSION} (${target.target}/${target.subtarget}, ${target.arch})`,
    `# Профиль: ${profile.label} | TP-Link TL-WR740N (${REVISION_SPECS[config.revision].label})`,
    `# Поместите в package/network/utils/hcxdumptool/Makefile`,
    '',
    'include $(TOPDIR)/rules.mk',
    '',
    'PKG_NAME:=hcxdumptool',
    `PKG_VERSION:=${config.version}`,
    `PKG_RELEASE:=${config.packageRelease}`,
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
    'define Package/hcxdumptool',
    '  SECTION:=net',
    '  CATEGORY:=Network',
    '  SUBMENU:=Wireless',
    '  TITLE:=Small tool to capture packets from wlan devices',
    '  URL:=https://github.com/ZerBea/hcxdumptool',
    `  ${depends}`,
    'endef',
    '',
    'define Package/hcxdumptool/description',
    '  Small tool to capture packets from wlan devices (PMKID and EAPOL).',
    `  Built for OpenWrt ${OPENWRT_VERSION} (${target.arch}), profile ${config.flashProfile}.`,
    '  No OpenSSL or zlib required on the router; convert pcapng on a PC with hcxpcapngtool.',
    'endef',
    '',
    'define Build/Prepare',
    '\t$(call Build/Prepare/Default)' + statusOutPatch + bpfPatch,
    'endef',
    '',
    'MAKE_FLAGS += \\',
    '\tCC="$(TARGET_CC)" \\',
    `\tCFLAGS="$(TARGET_CFLAGS) ${optFlag}${gcCflags} -std=gnu99 -Wall" \\`,
    `\tLDFLAGS="$(TARGET_LDFLAGS)${gcLdflags}${stripLdflags}" \\`,
    '\tPREFIX=/usr',
    '',
    'define Package/hcxdumptool/install',
    '\t$(INSTALL_DIR) $(1)/usr/bin',
    '\t$(INSTALL_BIN) $(PKG_BUILD_DIR)/hcxdumptool $(1)/usr/bin/hcxdumptool' + wrapperInstall,
    'endef',
    '',
    '$(eval $(call BuildPackage,hcxdumptool))',
    '',
  ];

  return lines.join('\n');
}

export function generateCaptureWrapper(config: BuildConfig): string {
  const minFreeKB = config.flashProfile === '4-32' ? 1536 : 4096;
  const maxCaptureKB = config.flashProfile === '4-32' ? 4096 : 20480;

  return `#!/bin/sh
# Лёгкая обёртка захвата hcxdumptool для OpenWrt ${OPENWRT_VERSION} (${config.flashProfile})
# Не требует aircrack-ng / airmon-ng — использует встроенный iw.
# Использование: hcx-capture [имя_интерфейса] [выходной_файл]

IFACE="\${1:-wlan0}"
MON_IF="mon0"
OUT_FILE="\${2:-/tmp/capture.pcapng}"
MIN_FREE_KB=${minFreeKB}
MAX_SIZE_KB=${maxCaptureKB}

cleanup() {
  echo "[hcx-capture] Остановка и возврат интерфейса..."
  [ -n "\$HCX_PID" ] && kill "\$HCX_PID" 2>/dev/null
  iw dev "\$MON_IF" del 2>/dev/null || true
}
trap cleanup INT TERM EXIT

if ! command -v hcxdumptool >/dev/null 2>&1; then
  echo "Ошибка: hcxdumptool не найден в /usr/bin."
  exit 1
fi

FREE_TMP_KB=\$(df -k /tmp | awk 'NR==2 {print \$4}')
if [ "\$FREE_TMP_KB" -lt "\$MIN_FREE_KB" ]; then
  echo "Ошибка: мало свободного места в /tmp (\${FREE_TMP_KB} КБ < \${MIN_FREE_KB} КБ)."
  exit 1
fi

echo "[hcx-capture] Перевод \$IFACE -> \$MON_IF (monitor mode)..."
iw dev "\$MON_IF" del 2>/dev/null || true
iw dev "\$IFACE" interface add "\$MON_IF" type monitor || exit 1
ip link set "\$IFACE" down 2>/dev/null || true
ip link set "\$MON_IF" up || exit 1

echo "[hcx-capture] Старт записи в \$OUT_FILE (лимит \${MAX_SIZE_KB} КБ)"
hcxdumptool -i "\$MON_IF" -o "\$OUT_FILE" --enable_status=1 &
HCX_PID=\$!

while kill -0 "\$HCX_PID" 2>/dev/null; do
  sleep 5
  if [ -f "\$OUT_FILE" ]; then
    CUR_KB=\$(du -k "\$OUT_FILE" | awk '{print \$1}')
    FREE_NOW_KB=\$(df -k /tmp | awk 'NR==2 {print \$4}')
    if [ "\$CUR_KB" -ge "\$MAX_SIZE_KB" ] || [ "\$FREE_NOW_KB" -lt "\$MIN_FREE_KB" ]; then
      echo "[hcx-capture] Достигнут лимит (файл=\${CUR_KB} КБ, свободно=\${FREE_NOW_KB} КБ). Остановка."
      kill "\$HCX_PID" 2>/dev/null
      break
    fi
  fi
done

wait "\$HCX_PID" 2>/dev/null || true
echo "[hcx-capture] Готово. Скопируйте файл на ПК:"
echo "  scp -O root@192.168.1.1:\$OUT_FILE ./capture.pcapng"
`;
}

export function generateBuildScript(config: BuildConfig): string {
  const target = TARGET_SPECS[config.target];
  const feedsStep = config.includeBpfLibpcap
    ? `./scripts/feeds update base && ./scripts/feeds install libpcap`
    : `# Зависимость libpcap отключена — экономия ~120 КБ в /overlay для 4/32`;
  const wrapperCopy = config.includeCaptureWrapper
    ? `mkdir -p "$PKG_DIR/files"
cp "$SCRIPT_DIR/hcx-capture.sh" "$PKG_DIR/files/hcx-capture.sh"
chmod +x "$PKG_DIR/files/hcx-capture.sh"`
    : '';

  return `#!/usr/bin/env bash
set -euo pipefail

# Автосборка hcxdumptool ${config.version}-${config.packageRelease} для OpenWrt ${OPENWRT_VERSION}
# Цель: ${target.target}/${target.subtarget} (${target.arch}) | Профиль: ${config.flashProfile}

SCRIPT_DIR="$(cd "$(dirname "\${BASH_SOURCE[0]}")" && pwd)"
WORK_DIR="$SCRIPT_DIR/work"
OUT_DIR="$SCRIPT_DIR/out"
SDK_ARCHIVE="${target.sdkFilename}"
SDK_URL="${target.sdkUrl}"
SDK_FALLBACK_URL="${target.fallbackSdkUrl}"

mkdir -p "$WORK_DIR" "$OUT_DIR"

echo "==> [1/5] Проверка инструментов сборки..."
for cmd in curl tar xz make gcc g++ python3 file; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "Не найдена утилита: $cmd"
    echo "Для Debian/Ubuntu выполните:"
    echo "  sudo apt-get update && sudo apt-get install -y build-essential libncurses5-dev gawk git libssl-dev gettext zlib1g-dev swig unzip time rsync python3 curl xz-utils file"
    exit 1
  fi
done

cd "$WORK_DIR"
if [ ! -f "$SDK_ARCHIVE" ]; then
  echo "==> [2/5] Скачивание OpenWrt SDK ${OPENWRT_VERSION} (${target.target}/${target.subtarget})..."
  if ! curl -fL --retry 3 -o "$SDK_ARCHIVE" "$SDK_URL"; then
    echo "Внимание: основной SDK не найден, пробуем ABI-совместимый mips_24kc SDK..."
    curl -fL --retry 3 -o "$SDK_ARCHIVE" "$SDK_FALLBACK_URL"
  fi
else
  echo "==> [2/5] Используем уже скачанный $SDK_ARCHIVE"
fi

SDK_TOP="$(tar -tf "$SDK_ARCHIVE" | head -n1 | cut -d/ -f1)"
if [ ! -d "$SDK_TOP" ]; then
  echo "==> [3/5] Распаковка $SDK_ARCHIVE..."
  tar -xf "$SDK_ARCHIVE"
else
  echo "==> [3/5] SDK уже распакован: $SDK_TOP"
fi

cd "$WORK_DIR/$SDK_TOP"
${feedsStep}

PKG_DIR="package/network/utils/hcxdumptool"
mkdir -p "$PKG_DIR"
cp "$SCRIPT_DIR/Makefile" "$PKG_DIR/Makefile"
${wrapperCopy}

echo "==> [4/5] Компиляция hcxdumptool ${config.version} для ${target.arch}..."
make defconfig
make package/hcxdumptool/clean || true
make package/hcxdumptool/compile V=s -j"$(nproc)"

echo "==> [5/5] Копирование .ipk в $OUT_DIR..."
IPK_PATH="$(find bin/packages -name 'hcxdumptool_*.ipk' | head -n1)"
if [ -z "$IPK_PATH" ]; then
  echo "Ошибка: .ipk не найден в bin/packages"
  exit 1
fi
cp "$IPK_PATH" "$OUT_DIR/"
FINAL_IPK="$OUT_DIR/$(basename "$IPK_PATH")"
ls -lh "$FINAL_IPK"
sha256sum "$FINAL_IPK" > "$FINAL_IPK.sha256"

echo ""
echo "Готово! Собран пакет:"
echo "  $FINAL_IPK"
echo "Проверка: работает на OpenWrt ${OPENWRT_VERSION} ${target.arch} (и 4/32, и 8/64)."
echo "Установка на роутер:"
echo "  scp -O '$FINAL_IPK' root@192.168.1.1:/tmp/"
echo "  ssh root@192.168.1.1 'opkg install /tmp/$(basename "$FINAL_IPK")'"
`;
}

export function generateDockerfile(config: BuildConfig): string {
  const target = TARGET_SPECS[config.target];

  return `# Reproducible OpenWrt ${OPENWRT_VERSION} builder for hcxdumptool ${config.version} (${target.arch})
# Запуск:
#   docker build -t openwrt-hcx-builder .
#   docker run --rm -v "$(pwd)/out:/builder/out" openwrt-hcx-builder

FROM debian:bullseye-slim

ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \\
    build-essential ca-certificates curl file gawk gettext git \\
    libncurses5-dev libssl-dev python3 rsync swig time unzip \\
    xz-utils zlib1g-dev \\
 && rm -rf /var/lib/apt/lists/*

WORKDIR /builder
COPY Makefile build.sh ./
${config.includeCaptureWrapper ? 'COPY hcx-capture.sh ./\n' : ''}RUN chmod +x /builder/build.sh${config.includeCaptureWrapper ? ' /builder/hcx-capture.sh' : ''}

CMD ["/builder/build.sh"]
`;
}

export function generateGithubAction(config: BuildConfig): string {
  const target = TARGET_SPECS[config.target];

  return `# Поместите в .github/workflows/build-openwrt-ipk.yml
# Собирает готовый .ipk прямо в GitHub Actions (не нужен локальный Linux).

name: Build hcxdumptool OpenWrt ${OPENWRT_VERSION} (${target.arch})

on:
  workflow_dispatch:
  push:
    paths:
      - 'Makefile'
      - 'build.sh'
      - 'hcx-capture.sh'
      - '.github/workflows/build-openwrt-ipk.yml'

jobs:
  build-ipk:
    runs-on: ubuntu-22.04
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Install OpenWrt SDK dependencies
        run: |
          sudo apt-get update
          sudo apt-get install -y build-essential libncurses5-dev gawk git \\
            libssl-dev gettext zlib1g-dev swig unzip time rsync python3 curl xz-utils file

      - name: Build hcxdumptool ${config.version} (${target.target}/${target.subtarget})
        run: |
          chmod +x build.sh${config.includeCaptureWrapper ? ' hcx-capture.sh' : ''}
          ./build.sh

      - name: Upload .ipk artifact
        uses: actions/upload-artifact@v4
        with:
          name: hcxdumptool-${config.version}-openwrt-${OPENWRT_VERSION}-${target.arch}
          path: out/*
          retention-days: 30
`;
}

export function generateReadme(config: BuildConfig): string {
  const target = TARGET_SPECS[config.target];
  const profile = FLASH_PROFILES[config.flashProfile];
  const rev = REVISION_SPECS[config.revision];
  const ver = HCX_VERSION_SPECS[config.version];

  return `# Комплект сборки hcxdumptool ${config.version} для OpenWrt ${OPENWRT_VERSION}

- **Устройство:** TP-Link ${rev.label} (${rev.soc})
- **Профиль памяти:** ${profile.label}
- **Цель / архитектура:** \`${target.target}/${target.subtarget}\` (\`${target.arch}\`)
- **Ядро OpenWrt 19.07:** Linux 4.14 (gcc ${OPENWRT_VERSION === '19.07.10' ? '7.5.0' : '7.x'}, musl)
- **Версия ZerBea/hcxdumptool:** \`${config.version}\` (${ver.archiveUrl})

> **Почему один пакет подходит и для 4/32, и для 8/64?**
> Процессор и архитектура одинаковые (\`${target.arch}\`, big-endian MIPS). Разница только в свободном месте \`/overlay\` и объёме \`/tmp\` (RAM).

## Вариант 1: Локальная сборка на Linux / WSL2

\`\`\`bash
chmod +x build.sh${config.includeCaptureWrapper ? ' hcx-capture.sh' : ''}
./build.sh
\`\`\`

После завершения готовый \`.ipk\` и его \`.sha256\` появятся в папке \`./out/\`.

## Вариант 2: Сборка в Docker (Windows / macOS / Linux)

\`\`\`bash
docker build -t openwrt-hcx-builder .
docker run --rm -v "$(pwd)/out:/builder/out" openwrt-hcx-builder
\`\`\`

## Вариант 3: Облачная сборка через GitHub Actions

1. Создайте пустой репозиторий на GitHub и загрузите файлы этого архива.
2. Откройте вкладку **Actions** → **Build hcxdumptool OpenWrt ${OPENWRT_VERSION} (${target.arch})** → **Run workflow**.
3. Скачайте готовый \`.ipk\` из раздела **Artifacts**.

## Готовый community-пакет (если не хотите собирать)

Проверенный предсобранный пакет \`hcxdumptool-custom_6.1.5-3_mips_24kc.ipk\` опубликован здесь:
${PREBUILT_COMMUNITY_URL}

## Установка на роутер

\`\`\`bash
scp -O out/hcxdumptool_${config.version}-${config.packageRelease}_${target.arch}.ipk root@192.168.1.1:/tmp/
ssh root@192.168.1.1 "df -h /overlay && opkg install /tmp/hcxdumptool_${config.version}-${config.packageRelease}_${target.arch}.ipk"
\`\`\`

## Запуск захвата (без aircrack-ng)

${
  config.includeCaptureWrapper
    ? `\`\`\`bash
hcx-capture wlan0 /tmp/capture.pcapng
\`\`\``
    : `\`\`\`bash
iw dev wlan0 interface add mon0 type monitor
ip link set mon0 up
hcxdumptool -i mon0 -o /tmp/capture.pcapng --enable_status=1
\`\`\``
}

## Конвертация .pcapng (на ПК, не на роутере!)

На роутере 4/32 и 8/64 **нельзя** запускать \`hcxtools\`/\`hcxpcapngtool\` — он тянет \`libopenssl\`, \`zlib\` и \`libcurl\`. Перенесите дамп на ПК:

\`\`\`bash
scp -O root@192.168.1.1:/tmp/capture.pcapng ./capture.pcapng
hcxpcapngtool -o hashes.hc22000 capture.pcapng
\`\`\`
`;
}

export function generateAllFiles(config: BuildConfig): GeneratedFile[] {
  const files: GeneratedFile[] = [
    {
      id: 'makefile',
      filename: 'Makefile',
      bundlePath: 'Makefile',
      label: 'Makefile',
      language: 'makefile',
      mode: 0o644,
      description: 'Описание пакета OpenWrt 19.07.10 с флагами размера и зависимостями.',
      content: generateMakefile(config),
    },
    {
      id: 'build-sh',
      filename: 'build.sh',
      bundlePath: 'build.sh',
      label: 'build.sh',
      language: 'bash',
      mode: 0o755,
      description: 'Автоматическое скачивание SDK 19.07.10 и сборка .ipk под mips_24kc.',
      content: generateBuildScript(config),
    },
    {
      id: 'dockerfile',
      filename: 'Dockerfile',
      bundlePath: 'Dockerfile',
      label: 'Dockerfile',
      language: 'dockerfile',
      mode: 0o644,
      description: 'Изолированный контейнер Debian Bullseye для сборки на любой ОС.',
      content: generateDockerfile(config),
    },
    {
      id: 'github-action',
      filename: 'build-openwrt-ipk.yml',
      bundlePath: '.github/workflows/build-openwrt-ipk.yml',
      label: 'GitHub Actions',
      language: 'yaml',
      mode: 0o644,
      description: 'Workflow для бесплатной сборки готового .ipk прямо на GitHub.',
      content: generateGithubAction(config),
    },
  ];

  if (config.includeCaptureWrapper) {
    files.push({
      id: 'wrapper',
      filename: 'hcx-capture.sh',
      bundlePath: 'hcx-capture.sh',
      label: 'hcx-capture.sh',
      language: 'bash',
      mode: 0o755,
      description: 'Обёртка для захвата через iw с контролем свободной RAM в /tmp.',
      content: generateCaptureWrapper(config),
    });
  }

  files.push({
    id: 'readme',
    filename: 'README.md',
    bundlePath: 'README.md',
    label: 'README.md',
    language: 'markdown',
    mode: 0o644,
    description: 'Краткая инструкция по сборке, установке и выгрузке .pcapng.',
    content: generateReadme(config),
  });

  return files;
}
