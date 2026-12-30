import { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import {
  BuildConfig,
  COMPATIBILITY_MATRIX,
  HCX_VERSION_SPECS,
  OPENWRT_VERSION,
  PREBUILT_COMMUNITY_URL,
  TARGET_SPECS,
} from '../lib/openwrtData';

interface InstallAndMatrixProps {
  config: BuildConfig;
}

interface CommandStep {
  id: string;
  title: string;
  note: string;
  command: string;
}

export function InstallAndMatrix({ config }: InstallAndMatrixProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const target = TARGET_SPECS[config.target];
  const ipkName = `hcxdumptool_${config.version}-${config.packageRelease}_${target.arch}.ipk`;

  const steps: CommandStep[] = [
    {
      id: 'github-push',
      title: '1. Выгрузить в GitHub и выпустить .ipk через Actions',
      note: 'Workflow сам соберёт 4 пакета (4/32 и 8/64 для ar71xx и ath79), посчитает SHA256SUMS и прикрепит их к GitHub Release.',
      command: `git tag v${config.version}-${config.packageRelease}\ngit push origin main\ngit push origin v${config.version}-${config.packageRelease}`,
    },
    {
      id: 'build-local',
      title: '2. Или собрать локально (Linux / WSL2 / Docker)',
      note: 'Флаг PROFILE переключает профиль между минимальным 4/32 и полным 8/64 (+libpcap1).',
      command: `chmod +x openwrt/build.sh${config.includeCaptureWrapper ? ' openwrt/hcx-capture.sh' : ''}\nPROFILE=${config.flashProfile} OWRT_TARGET=${target.target} HCX_VERSION=${config.version} ./openwrt/build.sh`,
    },
    {
      id: 'install-ipk',
      title: '3. Проверить место и установить на TL-WR740N',
      note: 'Флаг -O в scp обязателен для Dropbear в OpenWrt 19.07. Перед установкой убедитесь, что в /overlay хватает места.',
      command: `scp -O openwrt/out/${ipkName} root@192.168.1.1:/tmp/\nssh root@192.168.1.1 "df -h /overlay /tmp && free && opkg install /tmp/${ipkName}"`,
    },
    {
      id: 'run-capture',
      title: '4. Запустить захват и забрать дамп на ПК',
      note: 'Конвертация в .hc22000 выполняется только на компьютере — hcxtools слишком тяжёлый для 4/32 и 8/64.',
      command: config.includeCaptureWrapper
        ? `hcx-capture wlan0 /tmp/capture.pcapng\n# На ПК:\nscp -O root@192.168.1.1:/tmp/capture.pcapng ./capture.pcapng\nhcxpcapngtool -o hashes.hc22000 capture.pcapng`
        : `iw dev wlan0 interface add mon0 type monitor\nip link set mon0 up\nhcxdumptool -i mon0 -o /tmp/capture.pcapng --enable_status=1\n# На ПК:\nscp -O root@192.168.1.1:/tmp/capture.pcapng ./capture.pcapng\nhcxpcapngtool -o hashes.hc22000 capture.pcapng`,
    },
  ];

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
  };

  return (
    <div className="space-y-12">
      {/* Install & Usage */}
      <section id="install" className="scroll-mt-20 space-y-5">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900 headline-balance">
            Сборка, установка и захват на роутере
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Команды автоматически подставляют выбранную версию ({config.version}) и архитектуру ({target.arch}).
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {steps.map((step) => (
            <div
              key={step.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-base font-semibold text-slate-900">
                    {step.title}
                  </h3>
                  <button
                    type="button"
                    onClick={() => handleCopy(step.id, step.command)}
                    className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap shrink-0 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
                  >
                    {copiedId === step.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
                        <span className="text-[#15803D]">Готово</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Копия</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600">
                  {step.note}
                </p>
              </div>
              <pre className="code-scroll mt-4 overflow-x-auto rounded-lg bg-[#0F172A] px-3.5 py-3 font-mono text-xs leading-relaxed text-slate-100">
                <code>{step.command}</code>
              </pre>
            </div>
          ))}
        </div>

        {/* Direct Reference Links */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-base font-semibold text-slate-900">
            Проверенные источники и готовый community-пакет
          </h3>
          <div className="mt-3 divide-y divide-slate-100 text-sm">
            <div className="flex flex-col justify-between gap-2 py-2.5 sm:flex-row sm:items-center">
              <div>
                <p className="font-medium text-slate-900">
                  Официальный OpenWrt SDK {OPENWRT_VERSION} ({target.target}/{target.subtarget})
                </p>
                <p className="font-mono text-xs text-slate-500 break-all">
                  {target.sdkFilename}
                </p>
              </div>
              <a
                href={target.sdkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 font-medium text-[#1D4ED8] hover:underline"
              >
                <span>Скачать SDK</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>

            <div className="flex flex-col justify-between gap-2 py-2.5 sm:flex-row sm:items-center">
              <div>
                <p className="font-medium text-slate-900">
                  Исходники ZerBea/hcxdumptool v{config.version}
                </p>
                <p className="text-xs text-slate-500">
                  {HCX_VERSION_SPECS[config.version].kernelSupport} · {HCX_VERSION_SPECS[config.version].wextNote}
                </p>
              </div>
              <a
                href={HCX_VERSION_SPECS[config.version].archiveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 font-medium text-[#1D4ED8] hover:underline"
              >
                <span>Архив tar.gz</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>

            <div className="flex flex-col justify-between gap-2 py-2.5 sm:flex-row sm:items-center">
              <div>
                <p className="font-medium text-slate-900">
                  Готовый community .ipk для mips_24kc (adde88)
                </p>
                <p className="text-xs text-slate-500">
                  hcxdumptool-custom_6.1.5-3_mips_24kc.ipk — собран сторонним разработчиком под OpenWrt 19.07.
                </p>
              </div>
              <a
                href={PREBUILT_COMMUNITY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 font-medium text-[#1D4ED8] hover:underline"
              >
                <span>Открыть GitHub Releases</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Compatibility Matrix */}
      <section id="compatibility" className="scroll-mt-20 space-y-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900 headline-balance">
            Совместимость роутеров 4/32 и 8/64
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Все модели ниже используют процессор MIPS 24Kc (big-endian) — для них собирается один общий пакет <span className="font-mono text-slate-800">mips_24kc.ipk</span>.
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-4 py-3">Устройство</th>
                  <th className="px-4 py-3">Ревизия</th>
                  <th className="px-4 py-3">SoC</th>
                  <th className="px-4 py-3">Flash / RAM</th>
                  <th className="px-4 py-3">Цель OpenWrt 19.07</th>
                  <th className="px-4 py-3">Wi-Fi чип</th>
                  <th className="px-4 py-3">Оценка</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {COMPATIBILITY_MATRIX.map((row) => (
                  <tr
                    key={`${row.device}-${row.revision}`}
                    className="transition-colors hover:bg-slate-50"
                  >
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">
                      {row.device}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-700 tabular-nums">
                      {row.revision}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-700 tabular-nums">
                      {row.soc}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-900 tabular-nums">
                      {row.flashRam}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-700">
                      {row.target1907}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                      {row.wifiChip}
                    </td>
                    <td
                      className={`whitespace-nowrap px-4 py-3 text-xs font-semibold ${
                        row.verdict.includes('запас')
                          ? 'text-[#15803D]'
                          : 'text-[#B45309]'
                      }`}
                    >
                      {row.verdict}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
