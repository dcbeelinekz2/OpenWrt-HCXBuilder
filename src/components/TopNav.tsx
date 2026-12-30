import { Download } from 'lucide-react';

interface TopNavProps {
  onDownloadBundle: () => void;
  isDownloading: boolean;
}

export function TopNav({ onDownloadBundle, isDownloading }: TopNavProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-4 sm:px-6">
        {/* Zone 1: Single-line brand wordmark */}
        <a
          href="#top"
          className="whitespace-nowrap shrink-0 text-[17px] font-bold tracking-tight text-slate-900"
        >
          OpenWrt Buildkit
        </a>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
          <a
            href="#config"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900"
          >
            Конфигуратор
          </a>
          <a
            href="#artifacts"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900"
          >
            Файлы сборки
          </a>
          <a
            href="#install"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900"
          >
            Установка
          </a>
          <a
            href="#compatibility"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900"
          >
            Совместимость
          </a>
        </nav>

        {/* Zone 3: 1 primary CTA */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onDownloadBundle}
            disabled={isDownloading}
            className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] disabled:cursor-wait disabled:opacity-70"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{isDownloading ? 'Упаковка...' : 'Скачать архив'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
