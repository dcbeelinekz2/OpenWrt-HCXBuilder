import {
  BuildConfig,
  FLASH_PROFILES,
  FlashProfileId,
  HCX_VERSION_SPECS,
  HcxVersionId,
  REVISION_SPECS,
  RevisionId,
  TARGET_SPECS,
  TargetId,
} from '../lib/openwrtData';

interface ConfigPanelProps {
  config: BuildConfig;
  onChange: (next: BuildConfig) => void;
}

const FLASH_ORDER: FlashProfileId[] = ['4-32', '8-64'];
const TARGET_ORDER: TargetId[] = [
  'ar71xx-tiny',
  'ar71xx-generic',
  'ath79-tiny',
  'ath79-generic',
];
const REVISION_ORDER: RevisionId[] = ['v1-v2', 'v3-v4', 'v5-v6'];
const VERSION_ORDER: HcxVersionId[] = ['6.2.7', '6.1.5', '6.0.5'];

export function ConfigPanel({ config, onChange }: ConfigPanelProps) {
  const activeRevision = REVISION_SPECS[config.revision];
  const activeTarget = TARGET_SPECS[config.target];
  const activeVersion = HCX_VERSION_SPECS[config.version];

  const handleProfileChange = (flashProfile: FlashProfileId) => {
    if (flashProfile === '4-32') {
      onChange({
        ...config,
        flashProfile,
        target: config.target.startsWith('ath79') ? 'ath79-tiny' : 'ar71xx-tiny',
        stripAndOptimizeSize: true,
        disableStatusOut: true,
        includeBpfLibpcap: false,
        staticSizeGc: true,
      });
    } else {
      onChange({
        ...config,
        flashProfile,
        target: config.target.startsWith('ath79') ? 'ath79-generic' : 'ar71xx-generic',
      });
    }
  };

  const handleRevisionChange = (revision: RevisionId) => {
    const rev = REVISION_SPECS[revision];
    const baseTarget = rev.recommendedTarget.startsWith('ath79') ? 'ath79' : 'ar71xx';
    const subtarget = config.flashProfile === '4-32' ? 'tiny' : 'generic';
    onChange({
      ...config,
      revision,
      target: `${baseTarget}-${subtarget}` as TargetId,
    });
  };

  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
      <div className="space-y-6">
        {/* Flash / RAM Profile */}
        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-900">
            Профиль памяти роутера
          </label>
          <div className="grid grid-cols-1 gap-2 rounded-lg bg-slate-100 p-1 sm:grid-cols-2">
            {FLASH_ORDER.map((id) => {
              const spec = FLASH_PROFILES[id];
              const isActive = config.flashProfile === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleProfileChange(id)}
                  className={`cursor-pointer rounded-md px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] ${
                    isActive
                      ? 'bg-white font-semibold text-slate-900 shadow-xs'
                      : 'font-medium text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span className="block whitespace-nowrap">{spec.label}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-slate-600">
            {FLASH_PROFILES[config.flashProfile].description}
          </p>
        </div>

        {/* Revision & Target */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="revision-select"
              className="mb-1.5 block text-sm font-semibold text-slate-900"
            >
              Ревизия TP-Link TL-WR740N
            </label>
            <select
              id="revision-select"
              value={config.revision}
              onChange={(e) => handleRevisionChange(e.target.value as RevisionId)}
              className="h-10 w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 transition-colors hover:border-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            >
              {REVISION_ORDER.map((id) => (
                <option key={id} value={id}>
                  {REVISION_SPECS[id].label}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              {activeRevision.soc} · {activeRevision.cpuMhz} · {activeRevision.radio}
            </p>
          </div>

          <div>
            <label
              htmlFor="target-select"
              className="mb-1.5 block text-sm font-semibold text-slate-900"
            >
              Цель OpenWrt 19.07.10
            </label>
            <select
              id="target-select"
              value={config.target}
              onChange={(e) =>
                onChange({ ...config, target: e.target.value as TargetId })
              }
              className="h-10 w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm font-medium text-slate-900 transition-colors hover:border-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            >
              {TARGET_ORDER.map((id) => (
                <option key={id} value={id}>
                  {TARGET_SPECS[id].target}/{TARGET_SPECS[id].subtarget} (mips_24kc)
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              {activeTarget.note}
            </p>
          </div>
        </div>

        {/* hcxdumptool version */}
        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-900">
            Версия ZerBea/hcxdumptool
          </label>
          <div className="flex flex-wrap gap-1.5 rounded-lg bg-slate-100 p-1">
            {VERSION_ORDER.map((id) => {
              const ver = HCX_VERSION_SPECS[id];
              const isActive = config.version === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChange({ ...config, version: id })}
                  className={`flex-1 cursor-pointer whitespace-nowrap rounded-md px-3 py-2 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] sm:text-sm ${
                    isActive
                      ? 'bg-white font-semibold text-slate-900 shadow-xs'
                      : 'font-medium text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {ver.label}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-slate-600">
            {activeVersion.releaseNote}
          </p>
        </div>

        {/* Build flags */}
        <div className="border-t border-slate-200 pt-5">
          <p className="mb-3 text-sm font-semibold text-slate-900">
            Опции компиляции и состава пакета
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 transition-colors hover:bg-slate-50">
              <input
                type="checkbox"
                checked={config.stripAndOptimizeSize}
                onChange={(e) =>
                  onChange({ ...config, stripAndOptimizeSize: e.target.checked })
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
              />
              <span className="text-sm leading-snug">
                <span className="block font-medium text-slate-900">
                  Оптимизация -Os и strip
                </span>
                <span className="mt-0.5 block text-xs text-slate-500">
                  Убирает отладочные символы (−78 КБ)
                </span>
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 transition-colors hover:bg-slate-50">
              <input
                type="checkbox"
                checked={config.staticSizeGc}
                onChange={(e) =>
                  onChange({ ...config, staticSizeGc: e.target.checked })
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
              />
              <span className="text-sm leading-snug">
                <span className="block font-medium text-slate-900">
                  gc-sections при линковке
                </span>
                <span className="mt-0.5 block text-xs text-slate-500">
                  Удаляет неиспользуемые функции (−14 КБ)
                </span>
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 transition-colors hover:bg-slate-50">
              <input
                type="checkbox"
                checked={config.disableStatusOut}
                onChange={(e) =>
                  onChange({ ...config, disableStatusOut: e.target.checked })
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
              />
              <span className="text-sm leading-snug">
                <span className="block font-medium text-slate-900">
                  Убрать -DSTATUSOUT
                </span>
                <span className="mt-0.5 block text-xs text-slate-500">
                  Экономит CPU и RAM на слабом MIPS
                </span>
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 transition-colors hover:bg-slate-50">
              <input
                type="checkbox"
                checked={config.includeBpfLibpcap}
                onChange={(e) =>
                  onChange({ ...config, includeBpfLibpcap: e.target.checked })
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
              />
              <span className="text-sm leading-snug">
                <span className="block font-medium text-slate-900">
                  BPF-компилятор (+libpcap1)
                </span>
                <span className="mt-0.5 block text-xs text-slate-500">
                  Добавляет ~120 КБ к расходу Flash
                </span>
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 transition-colors hover:bg-slate-50 sm:col-span-2">
              <input
                type="checkbox"
                checked={config.includeCaptureWrapper}
                onChange={(e) =>
                  onChange({ ...config, includeCaptureWrapper: e.target.checked })
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
              />
              <span className="text-sm leading-snug">
                <span className="block font-medium text-slate-900">
                  Включить скрипт hcx-capture.sh (+4 КБ)
                </span>
                <span className="mt-0.5 block text-xs text-slate-500">
                  Переводит wlan0 в monitor mode через встроенный iw и останавливает запись до переполнения /tmp (RAM)
                </span>
              </span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
