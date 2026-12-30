import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import {
  BuildConfig,
  FLASH_PROFILES,
  MemoryBudget,
  REVISION_SPECS,
  TARGET_SPECS,
} from '../lib/openwrtData';

interface MemoryBudgetPanelProps {
  config: BuildConfig;
  budget: MemoryBudget;
}

export function MemoryBudgetPanel({ config, budget }: MemoryBudgetPanelProps) {
  const profile = FLASH_PROFILES[config.flashProfile];
  const target = TARGET_SPECS[config.target];
  const revision = REVISION_SPECS[config.revision];

  const statusMeta = {
    ok: {
      label: 'Помещается с запасом',
      icon: CheckCircle2,
      textClass: 'text-[#15803D]',
      barClass: 'bg-[#16A34A]',
      bgClass: 'bg-[#F0FDF4]',
      borderClass: 'border-[#BBF7D0]',
    },
    tight: {
      label: 'На грани лимита Flash',
      icon: AlertTriangle,
      textClass: 'text-[#B45309]',
      barClass: 'bg-[#D97706]',
      bgClass: 'bg-[#FFFBEB]',
      borderClass: 'border-[#FDE68A]',
    },
    overflow: {
      label: 'Не поместится в /overlay',
      icon: XCircle,
      textClass: 'text-[#B91C1C]',
      barClass: 'bg-[#DC2626]',
      bgClass: 'bg-[#FEF2F2]',
      borderClass: 'border-[#FECACA]',
    },
  }[budget.flashStatus];

  const StatusIcon = statusMeta.icon;

  return (
    <div className="flex h-full flex-col justify-between gap-6 rounded-xl border border-slate-200 bg-white p-6">
      <div className="space-y-6">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">
            Оценка бюджета памяти
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            OpenWrt 19.07.10 · {target.arch} · {profile.label}
          </p>
        </div>

        {/* Status Verdict */}
        <div
          className={`flex items-start gap-3 rounded-lg border p-3.5 ${statusMeta.bgClass} ${statusMeta.borderClass}`}
        >
          <StatusIcon
            className={`mt-0.5 h-5 w-5 shrink-0 ${statusMeta.textClass}`}
            aria-hidden="true"
          />
          <div className="text-sm leading-snug">
            <p className={`font-semibold ${statusMeta.textClass}`}>
              {statusMeta.label}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-700">
              {budget.flashStatus === 'overflow'
                ? 'Отключите libpcap1 и STATUSOUT, включите -Os и strip, либо перейдите на профиль 8/64 МБ.'
                : budget.flashStatus === 'tight'
                ? 'Рекомендуется оставить ≥ 90 КБ свободными в /overlay для конфигов UCI и пароля root.'
                : profile.recommendation}
            </p>
          </div>
        </div>

        {/* Flash /overlay bar */}
        <div>
          <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
            <span className="font-medium text-slate-900">
              Флеш-память (/overlay JFFS2)
            </span>
            <span className="font-mono text-xs font-medium text-slate-700 tabular-nums">
              {budget.totalFlashUsedKB} / {budget.freeOverlayKB} КБ ({budget.flashPercent}%)
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full transition-transform duration-200 ${statusMeta.barClass}`}
              style={{ width: `${Math.min(100, budget.flashPercent)}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {budget.remainingFlashKB >= 0
              ? `Останется свободно ≈ ${budget.remainingFlashKB} КБ (оценка для сборки без LuCI)`
              : `Превышение ≈ ${Math.abs(budget.remainingFlashKB)} КБ`}
          </p>
        </div>

        {/* RAM bar */}
        <div>
          <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
            <span className="font-medium text-slate-900">
              Оперативная память ({profile.ramMB} МБ RAM)
            </span>
            <span className="font-mono text-xs font-medium text-slate-700 tabular-nums">
              {Math.round((budget.systemRamUsedKB + budget.runtimeRssKB) / 1024 * 10) / 10} /{' '}
              {profile.ramMB} МБ ({budget.ramPercent}%)
            </span>
          </div>
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full bg-slate-400"
              style={{
                width: `${Math.round(
                  (budget.systemRamUsedKB / (profile.ramMB * 1024)) * 100
                )}%`,
              }}
              title="Ядро и базовые сервисы"
            />
            <div
              className="h-full bg-[#1D4ED8]"
              style={{
                width: `${Math.max(
                  2,
                  Math.round((budget.runtimeRssKB / (profile.ramMB * 1024)) * 100)
                )}%`,
              }}
              title="Процесс hcxdumptool"
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            Под буфер захвата в /tmp остаётся ≈{' '}
            {(budget.availableCaptureRamKB / 1024).toFixed(1)} МБ
          </p>
        </div>

        {/* Detailed tabular breakdown */}
        <div className="divide-y divide-slate-100 border-t border-slate-200 text-sm">
          <div className="flex items-center justify-between py-2.5">
            <span className="text-slate-600">Бинарник hcxdumptool (ELF MIPS)</span>
            <span className="font-mono text-xs font-medium text-slate-900 tabular-nums">
              ~{budget.binaryInstalledKB} КБ
            </span>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <span className="text-slate-600">Размер пакета .ipk (сжатый)</span>
            <span className="font-mono text-xs font-medium text-slate-900 tabular-nums">
              ~{budget.binaryIpkKB} КБ
            </span>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <span className="text-slate-600">Зависимости (runtime)</span>
            <span className="font-mono text-xs font-medium text-slate-900 tabular-nums">
              {config.includeBpfLibpcap ? 'libc, libpcap1 (+120 КБ)' : 'только libc'}
            </span>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <span className="text-slate-600">Обёртка hcx-capture.sh</span>
            <span className="font-mono text-xs font-medium text-slate-900 tabular-nums">
              {config.includeCaptureWrapper ? '~4 КБ' : 'не включена'}
            </span>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <span className="text-slate-600">Потребление RAM в работе (RSS)</span>
            <span className="font-mono text-xs font-medium text-slate-900 tabular-nums">
              ~{budget.runtimeRssKB} КБ
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-start gap-2.5 border-t border-slate-200 pt-4 text-xs leading-relaxed text-slate-600">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        <p>
          <span className="font-semibold text-slate-800">{revision.label}:</span>{' '}
          {revision.driverNote}
        </p>
      </div>
    </div>
  );
}
