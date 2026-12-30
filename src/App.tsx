import { useMemo, useState } from 'react';
import { Info } from 'lucide-react';
import { ArtifactsWorkbench } from './components/ArtifactsWorkbench';
import { ConfigPanel } from './components/ConfigPanel';
import { InstallAndMatrix } from './components/InstallAndMatrix';
import { MemoryBudgetPanel } from './components/MemoryBudgetPanel';
import { TopNav } from './components/TopNav';
import { generateAllFiles } from './lib/generators';
import {
  BuildConfig,
  DEFAULT_CONFIG,
  KERNEL_VERSION,
  OPENWRT_VERSION,
  TARGET_SPECS,
  calculateMemoryBudget,
} from './lib/openwrtData';
import { downloadBundleTarGz } from './lib/tarPacker';

export default function App() {
  const [config, setConfig] = useState<BuildConfig>(DEFAULT_CONFIG);
  const [isDownloading, setIsDownloading] = useState(false);
  const [lastBundleFormat, setLastBundleFormat] = useState<'tar.gz' | 'tar' | null>(null);

  const budget = useMemo(() => calculateMemoryBudget(config), [config]);
  const files = useMemo(() => generateAllFiles(config), [config]);

  const activeTarget = TARGET_SPECS[config.target];
  const bundleName = `hcxdumptool-${config.version}-openwrt-${OPENWRT_VERSION}-${activeTarget.arch}-${config.flashProfile}`;

  const handleDownloadBundle = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      const ext = await downloadBundleTarGz(files, bundleName);
      setLastBundleFormat(ext);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div id="top" className="min-h-screen bg-[#F6F7F9] text-[#0F172A]">
      <TopNav
        onDownloadBundle={handleDownloadBundle}
        isDownloading={isDownloading}
      />

      <main className="mx-auto max-w-[1200px] space-y-12 px-4 py-10 sm:px-6">
        {/* Hero heading */}
        <section className="space-y-5">
          <div className="max-w-3xl space-y-3">
            <p className="text-sm font-medium text-slate-500">
              OpenWrt {OPENWRT_VERSION} · Ядро Linux {KERNEL_VERSION} · Архитектура mips_24kc
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 headline-balance sm:text-[40px] sm:leading-[1.12]">
              Сборка hcxdumptool для TP-Link TL-WR740N (4/32 и 8/64)
            </h1>
            <p className="text-[15px] leading-relaxed text-slate-600 sm:text-base">
              Один оптимизированный пакет <span className="font-mono text-sm text-slate-800">mips_24kc.ipk</span> подходит сразу для штатного роутера 4/32 МБ и модифицированного 8/64 МБ — подберите флаги под объём Flash/RAM и скачайте готовый комплект сборки.
            </p>
          </div>

          {/* Honest environment boundary notice */}
          <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm text-slate-700">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
            <p className="leading-relaxed">
              В браузерной песочнице нельзя запустить кросс-компилятор <span className="font-mono text-xs text-slate-900">gcc-7.5.0_musl (mips_24kc)</span> и выдать готовый бинарный <span className="font-mono text-xs text-slate-900">.ipk</span> напрямую. Вместо заглушки здесь сформирован рабочий архив с <span className="font-mono text-xs text-slate-900">Makefile</span>, <span className="font-mono text-xs text-slate-900">build.sh</span>, <span className="font-mono text-xs text-slate-900">Dockerfile</span> и workflow GitHub Actions, а ниже дана ссылка на готовый community-пакет <span className="font-mono text-xs text-slate-900">6.1.5-3_mips_24kc.ipk</span>.
            </p>
          </div>
        </section>

        {/* 2-Column Configurator + Live Memory Budget */}
        <section
          id="config"
          className="scroll-mt-20 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12"
        >
          <div className="lg:col-span-7">
            <ConfigPanel config={config} onChange={setConfig} />
          </div>
          <div className="lg:col-span-5">
            <MemoryBudgetPanel config={config} budget={budget} />
          </div>
        </section>

        {/* Generated Build Files Workbench */}
        <ArtifactsWorkbench
          files={files}
          bundleName={bundleName}
          onDownloadBundle={handleDownloadBundle}
          isDownloading={isDownloading}
          lastBundleFormat={lastBundleFormat}
        />

        {/* Installation & Compatibility Matrix */}
        <InstallAndMatrix config={config} />
      </main>

      <footer className="mt-16 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-2 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            Конфигуратор сборки для ZerBea/hcxdumptool и OpenWrt {OPENWRT_VERSION} (архивный релиз EOL).
          </p>
          <p>
            Используйте только для тестирования собственных сетей Wi-Fi.
          </p>
        </div>
      </footer>
    </div>
  );
}
