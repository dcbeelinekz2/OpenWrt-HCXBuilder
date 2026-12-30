export type FlashProfileId = '4-32' | '8-64';

export type TargetId =
  | 'ar71xx-tiny'
  | 'ar71xx-generic'
  | 'ath79-tiny'
  | 'ath79-generic';

export type RevisionId = 'v1-v2' | 'v3-v4' | 'v5-v6';

export type HcxVersionId = '6.2.7' | '6.1.5' | '6.0.5';

export interface BuildConfig {
  flashProfile: FlashProfileId;
  target: TargetId;
  revision: RevisionId;
  version: HcxVersionId;
  stripAndOptimizeSize: boolean;
  disableStatusOut: boolean;
  includeBpfLibpcap: boolean;
  includeCaptureWrapper: boolean;
  staticSizeGc: boolean;
  packageRelease: number;
}

export interface FlashProfileSpec {
  id: FlashProfileId;
  label: string;
  shortLabel: string;
  flashMB: number;
  ramMB: number;
  /** Approximate free /overlay JFFS2 space on OpenWrt 19.07.10 without LuCI (kB) */
  freeOverlayKB: number;
  /** Approximate free /tmp (tmpfs in RAM) safe for capture without OOM (kB) */
  safeTmpRamKB: number;
  /** Approximate RAM reserved for kernel + procd + dropbear + hostapd/wlan (kB) */
  systemRamUsedKB: number;
  description: string;
  recommendation: string;
}

export interface TargetSpec {
  id: TargetId;
  target: 'ar71xx' | 'ath79';
  subtarget: 'tiny' | 'generic';
  arch: 'mips_24kc';
  sdkDir: string;
  sdkFilename: string;
  sdkUrl: string;
  fallbackSdkUrl: string;
  note: string;
}

export interface RevisionSpec {
  id: RevisionId;
  label: string;
  soc: string;
  radio: string;
  cpuMhz: string;
  defaultFlashRam: string;
  recommendedTarget: TargetId;
  driverNote: string;
}

export interface HcxVersionSpec {
  id: HcxVersionId;
  label: string;
  releaseNote: string;
  baseBinaryKB: number;
  ipkCompressionRatio: number;
  kernelSupport: string;
  wextNote: string;
  archiveUrl: string;
  prebuiltNote?: string;
}

export interface MemoryBudget {
  binaryInstalledKB: number;
  binaryIpkKB: number;
  wrapperKB: number;
  libpcapFlashKB: number;
  totalFlashUsedKB: number;
  freeOverlayKB: number;
  remainingFlashKB: number;
  flashPercent: number;
  flashStatus: 'ok' | 'tight' | 'overflow';
  runtimeRssKB: number;
  systemRamUsedKB: number;
  availableCaptureRamKB: number;
  ramPercent: number;
  ramStatus: 'ok' | 'tight';
}

export interface CompatibilityRow {
  device: string;
  revision: string;
  soc: string;
  flashRam: string;
  target1907: string;
  arch: string;
  wifiChip: string;
  verdict: 'Совместим (без LuCI)' | 'Совместим (запас есть)' | 'Редкий/проверить Flash';
}

export const OPENWRT_VERSION = '19.07.10';
export const KERNEL_VERSION = '4.14.275';
export const GCC_VERSION = '7.5.0';
export const PREBUILT_COMMUNITY_URL =
  'https://github.com/adde88/hcxtools-hcxdumptool-openwrt/releases';

export const FLASH_PROFILES: Record<FlashProfileId, FlashProfileSpec> = {
  '4-32': {
    id: '4-32',
    label: '4 / 32 МБ (штатный)',
    shortLabel: '4/32 МБ',
    flashMB: 4,
    ramMB: 32,
    freeOverlayKB: 256,
    safeTmpRamKB: 8192,
    systemRamUsedKB: 20480,
    description:
      'Типовой TP-Link TL-WR740N без пайки. После прошивки OpenWrt 19.07.10 tiny без LuCI остаётся ~200–320 КБ в /overlay.',
    recommendation:
      'Обязательно -Os, strip, без STATUSOUT и без libpcap. Захват .pcapng писать только в /tmp с авто-остановкой.',
  },
  '8-64': {
    id: '8-64',
    label: '8 / 64 МБ (модифицированный)',
    shortLabel: '8/64 МБ',
    flashMB: 8,
    ramMB: 64,
    freeOverlayKB: 3840,
    safeTmpRamKB: 30720,
    systemRamUsedKB: 22528,
    description:
      'Мод с перепаянной SPI Flash (8 МБ) и SDRAM (64 МБ) — либо аналоги вроде WR841N/WR741ND после апгрейда памяти.',
    recommendation:
      'Один и тот же mips_24kc .ipk работает на обоих профилях. На 8/64 можно смело включить BPF (+libpcap) и STATUSOUT.',
  },
};

export const TARGET_SPECS: Record<TargetId, TargetSpec> = {
  'ar71xx-tiny': {
    id: 'ar71xx-tiny',
    target: 'ar71xx',
    subtarget: 'tiny',
    arch: 'mips_24kc',
    sdkDir: 'openwrt-sdk-19.07.10-ar71xx-tiny_gcc-7.5.0_musl.Linux-x86_64',
    sdkFilename:
      'openwrt-sdk-19.07.10-ar71xx-tiny_gcc-7.5.0_musl.Linux-x86_64.tar.xz',
    sdkUrl:
      'https://downloads.openwrt.org/releases/19.07.10/targets/ar71xx/tiny/openwrt-sdk-19.07.10-ar71xx-tiny_gcc-7.5.0_musl.Linux-x86_64.tar.xz',
    fallbackSdkUrl:
      'https://downloads.openwrt.org/releases/19.07.10/targets/ar71xx/generic/openwrt-sdk-19.07.10-ar71xx-generic_gcc-7.5.0_musl.Linux-x86_64.tar.xz',
    note: 'Основной официальный профиль 19.07.10 для TP-Link TL-WR740N 4/32.',
  },
  'ar71xx-generic': {
    id: 'ar71xx-generic',
    target: 'ar71xx',
    subtarget: 'generic',
    arch: 'mips_24kc',
    sdkDir: 'openwrt-sdk-19.07.10-ar71xx-generic_gcc-7.5.0_musl.Linux-x86_64',
    sdkFilename:
      'openwrt-sdk-19.07.10-ar71xx-generic_gcc-7.5.0_musl.Linux-x86_64.tar.xz',
    sdkUrl:
      'https://downloads.openwrt.org/releases/19.07.10/targets/ar71xx/generic/openwrt-sdk-19.07.10-ar71xx-generic_gcc-7.5.0_musl.Linux-x86_64.tar.xz',
    fallbackSdkUrl:
      'https://downloads.openwrt.org/releases/19.07.10/targets/ar71xx/tiny/openwrt-sdk-19.07.10-ar71xx-tiny_gcc-7.5.0_musl.Linux-x86_64.tar.xz',
    note: 'Подходит для 8/64 с прошивкой generic; userland ABI идентичен mips_24kc.',
  },
  'ath79-tiny': {
    id: 'ath79-tiny',
    target: 'ath79',
    subtarget: 'tiny',
    arch: 'mips_24kc',
    sdkDir: 'openwrt-sdk-19.07.10-ath79-tiny_gcc-7.5.0_musl.Linux-x86_64',
    sdkFilename:
      'openwrt-sdk-19.07.10-ath79-tiny_gcc-7.5.0_musl.Linux-x86_64.tar.xz',
    sdkUrl:
      'https://downloads.openwrt.org/releases/19.07.10/targets/ath79/tiny/openwrt-sdk-19.07.10-ath79-tiny_gcc-7.5.0_musl.Linux-x86_64.tar.xz',
    fallbackSdkUrl:
      'https://downloads.openwrt.org/releases/19.07.10/targets/ath79/generic/openwrt-sdk-19.07.10-ath79-generic_gcc-7.5.0_musl.Linux-x86_64.tar.xz',
    note: 'Device-Tree преемник ar71xx для 4/32 в OpenWrt 19.07.10 (если роутер прошит на ath79).',
  },
  'ath79-generic': {
    id: 'ath79-generic',
    target: 'ath79',
    subtarget: 'generic',
    arch: 'mips_24kc',
    sdkDir: 'openwrt-sdk-19.07.10-ath79-generic_gcc-7.5.0_musl.Linux-x86_64',
    sdkFilename:
      'openwrt-sdk-19.07.10-ath79-generic_gcc-7.5.0_musl.Linux-x86_64.tar.xz',
    sdkUrl:
      'https://downloads.openwrt.org/releases/19.07.10/targets/ath79/generic/openwrt-sdk-19.07.10-ath79-generic_gcc-7.5.0_musl.Linux-x86_64.tar.xz',
    fallbackSdkUrl:
      'https://downloads.openwrt.org/releases/19.07.10/targets/ath79/tiny/openwrt-sdk-19.07.10-ath79-tiny_gcc-7.5.0_musl.Linux-x86_64.tar.xz',
    note: 'Актуальная ветка 19.07 для ath79 8/64 и модов с расширенной Flash.',
  },
};

export const REVISION_SPECS: Record<RevisionId, RevisionSpec> = {
  'v1-v2': {
    id: 'v1-v2',
    label: 'TL-WR740N v1 / v2',
    soc: 'Atheros AR7130',
    radio: 'AR9285 (ath9k, 2.4 ГГц)',
    cpuMhz: '300 МГц',
    defaultFlashRam: '4 / 32 МБ',
    recommendedTarget: 'ar71xx-tiny',
    driverNote: 'Драйвер ath9k поддерживает monitor mode и инъекцию пакетов в OpenWrt 19.07.',
  },
  'v3-v4': {
    id: 'v3-v4',
    label: 'TL-WR740N v3 / v4',
    soc: 'Atheros AR7240 / AR9331',
    radio: 'AR9285 / встроенный AR9331 (ath9k)',
    cpuMhz: '400 МГц',
    defaultFlashRam: '4 / 32 МБ',
    recommendedTarget: 'ar71xx-tiny',
    driverNote: 'Самые распространённые ревизии. ath9k работает стабильно; у v4 SPI Flash часто меняют на 8 МБ (25Q64).',
  },
  'v5-v6': {
    id: 'v5-v6',
    label: 'TL-WR740N v5 / v6',
    soc: 'Qualcomm Atheros QCA9533',
    radio: 'Встроенный QCA9533 (ath9k, 2.4 ГГц)',
    cpuMhz: '550–650 МГц',
    defaultFlashRam: '4 / 32 МБ',
    recommendedTarget: 'ath79-tiny',
    driverNote: 'Более быстрый CPU — меньше потерь пакетов при захвате. В OpenWrt 19.07 есть сборки под ar71xx и ath79.',
  },
};

export const HCX_VERSION_SPECS: Record<HcxVersionId, HcxVersionSpec> = {
  '6.2.7': {
    id: '6.2.7',
    label: '6.2.7 (рекомендуется)',
    releaseNote:
      'Последний зрелый релиз ветки 6.2 до миграции 6.3.0 на RTNETLINK/NL80211 и epoll. Совместим с ядром 4.14 в OpenWrt 19.07.',
    baseBinaryKB: 108,
    ipkCompressionRatio: 0.49,
    kernelSupport: 'Linux 4.14 (OpenWrt 19.07)',
    wextNote: 'Работает со стеком mac80211/WEXT без libopenssl и zlib.',
    archiveUrl: 'https://github.com/ZerBea/hcxdumptool/archive/refs/tags/6.2.7.tar.gz',
  },
  '6.1.5': {
    id: '6.1.5',
    label: '6.1.5 (есть community .ipk)',
    releaseNote:
      'Проверенная сборка для OpenWrt 19.07 / mips_24kc; совпадает с версией в публичном репозитории adde88.',
    baseBinaryKB: 94,
    ipkCompressionRatio: 0.48,
    kernelSupport: 'Linux 4.14 (OpenWrt 19.07)',
    wextNote: 'Минимальные зависимости (только libc).',
    archiveUrl: 'https://github.com/ZerBea/hcxdumptool/archive/refs/tags/6.1.5.tar.gz',
    prebuiltNote: 'Готовый hcxdumptool-custom_6.1.5-3_mips_24kc.ipk доступен на GitHub (adde88).',
  },
  '6.0.5': {
    id: '6.0.5',
    label: '6.0.5 (ультракомпактная)',
    releaseNote:
      'Компактный ранний релиз ветки 6.x для самых тесных разделов /overlay на 4 МБ Flash.',
    baseBinaryKB: 82,
    ipkCompressionRatio: 0.48,
    kernelSupport: 'Linux 4.14 (OpenWrt 19.07)',
    wextNote: 'Работает только с базовой libc (musl).',
    archiveUrl: 'https://github.com/ZerBea/hcxdumptool/archive/refs/tags/6.0.5.tar.gz',
  },
};

export const COMPATIBILITY_MATRIX: CompatibilityRow[] = [
  {
    device: 'TP-Link TL-WR740N',
    revision: 'v1 / v2',
    soc: 'AR7130 (300 МГц)',
    flashRam: '4 / 32 МБ',
    target1907: 'ar71xx/tiny',
    arch: 'mips_24kc',
    wifiChip: 'AR9285 (ath9k)',
    verdict: 'Совместим (без LuCI)',
  },
  {
    device: 'TP-Link TL-WR740N',
    revision: 'v3 / v4',
    soc: 'AR7240 / AR9331 (400 МГц)',
    flashRam: '4 / 32 МБ',
    target1907: 'ar71xx/tiny',
    arch: 'mips_24kc',
    wifiChip: 'AR9285 / AR9331',
    verdict: 'Совместим (без LuCI)',
  },
  {
    device: 'TP-Link TL-WR740N (мод)',
    revision: 'v4 (25Q64 + SDRAM)',
    soc: 'AR9331 (400 МГц)',
    flashRam: '8 / 64 МБ',
    target1907: 'ar71xx/generic · ath79',
    arch: 'mips_24kc',
    wifiChip: 'AR9331 (ath9k)',
    verdict: 'Совместим (запас есть)',
  },
  {
    device: 'TP-Link TL-WR740N',
    revision: 'v5 / v6',
    soc: 'QCA9533 (550 МГц)',
    flashRam: '4 / 32 МБ',
    target1907: 'ath79/tiny · ar71xx/tiny',
    arch: 'mips_24kc',
    wifiChip: 'QCA9533 (ath9k)',
    verdict: 'Совместим (без LuCI)',
  },
  {
    device: 'TP-Link TL-WR741ND',
    revision: 'v1–v5',
    soc: 'AR7240 / AR9331 / QCA9533',
    flashRam: '4 / 32 МБ',
    target1907: 'ar71xx/tiny · ath79/tiny',
    arch: 'mips_24kc',
    wifiChip: 'ath9k',
    verdict: 'Совместим (без LuCI)',
  },
  {
    device: 'TP-Link TL-WR841N',
    revision: 'v8–v12',
    soc: 'AR9341 / QCA9533',
    flashRam: '4 / 32 МБ',
    target1907: 'ar71xx/tiny · ath79/tiny',
    arch: 'mips_24kc',
    wifiChip: 'ath9k (2×2 MIMO)',
    verdict: 'Совместим (без LuCI)',
  },
  {
    device: 'TP-Link TL-WR841N (мод)',
    revision: 'v8–v12 (мод Flash/RAM)',
    soc: 'AR9341 / QCA9533',
    flashRam: '8 / 64 МБ',
    target1907: 'ath79/generic',
    arch: 'mips_24kc',
    wifiChip: 'ath9k (2×2 MIMO)',
    verdict: 'Совместим (запас есть)',
  },
];

export const DEFAULT_CONFIG: BuildConfig = {
  flashProfile: '4-32',
  target: 'ar71xx-tiny',
  revision: 'v3-v4',
  version: '6.2.7',
  stripAndOptimizeSize: true,
  disableStatusOut: true,
  includeBpfLibpcap: false,
  includeCaptureWrapper: true,
  staticSizeGc: true,
  packageRelease: 1,
};

/**
 * Estimates installed flash footprint and runtime RAM headroom for OpenWrt 19.07.10 (mips_24kc).
 * All numbers are engineering estimates based on stripped musl MIPS32 binaries and OpenWrt 19.07 packages.
 */
export function calculateMemoryBudget(config: BuildConfig): MemoryBudget {
  const profile = FLASH_PROFILES[config.flashProfile];
  const version = HCX_VERSION_SPECS[config.version];

  let binaryInstalledKB = version.baseBinaryKB;
  if (!config.stripAndOptimizeSize) {
    binaryInstalledKB += 78;
  }
  if (config.staticSizeGc) {
    binaryInstalledKB -= 14;
  }
  if (config.disableStatusOut) {
    binaryInstalledKB -= 16;
  }
  binaryInstalledKB = Math.max(44, Math.round(binaryInstalledKB));

  const binaryIpkKB = Math.max(
    24,
    Math.round(binaryInstalledKB * version.ipkCompressionRatio)
  );
  const wrapperKB = config.includeCaptureWrapper ? 4 : 0;
  // OpenWrt 19.07 libpcap1 mips_24kc .ipk is ~100 kB compressed, ~185 kB installed
  const libpcapFlashKB = config.includeBpfLibpcap ? 120 : 0;

  // JFFS2 overlay stores compressed blocks (~0.55x of raw ELF, so we approximate using .ipk size + overhead)
  const totalFlashUsedKB = binaryIpkKB + wrapperKB + libpcapFlashKB;
  const freeOverlayKB = profile.freeOverlayKB;
  const remainingFlashKB = freeOverlayKB - totalFlashUsedKB;
  const flashPercent = Math.min(
    100,
    Math.round((totalFlashUsedKB / freeOverlayKB) * 100)
  );

  let flashStatus: 'ok' | 'tight' | 'overflow' = 'ok';
  if (remainingFlashKB < 0) {
    flashStatus = 'overflow';
  } else if (remainingFlashKB < 90 || flashPercent > 65) {
    flashStatus = 'tight';
  }

  const runtimeRssKB = config.disableStatusOut
    ? 640
    : 920;
  const extraBpfRssKB = config.includeBpfLibpcap ? 380 : 0;
  const totalRssKB = runtimeRssKB + extraBpfRssKB;
  const availableCaptureRamKB = Math.max(
    1024,
    profile.safeTmpRamKB - totalRssKB
  );
  const totalRamKB = profile.ramMB * 1024;
  const ramPercent = Math.min(
    100,
    Math.round(((profile.systemRamUsedKB + totalRssKB) / totalRamKB) * 100)
  );
  const ramStatus: 'ok' | 'tight' =
    config.flashProfile === '4-32' && ramPercent >= 65 ? 'tight' : 'ok';

  return {
    binaryInstalledKB,
    binaryIpkKB,
    wrapperKB,
    libpcapFlashKB,
    totalFlashUsedKB,
    freeOverlayKB,
    remainingFlashKB,
    flashPercent,
    flashStatus,
    runtimeRssKB: totalRssKB,
    systemRamUsedKB: profile.systemRamUsedKB,
    availableCaptureRamKB,
    ramPercent,
    ramStatus,
  };
}
