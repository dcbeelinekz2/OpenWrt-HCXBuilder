import { useState } from 'react';
import { Check, Copy, Download, FileCode2, FolderArchive } from 'lucide-react';
import type { GeneratedFile } from '../lib/generators';
import { downloadTextFile } from '../lib/tarPacker';

interface ArtifactsWorkbenchProps {
  files: GeneratedFile[];
  bundleName: string;
  onDownloadBundle: () => void;
  isDownloading: boolean;
  lastBundleFormat: 'tar.gz' | 'tar' | null;
}

export function ArtifactsWorkbench({
  files,
  bundleName,
  onDownloadBundle,
  isDownloading,
  lastBundleFormat,
}: ArtifactsWorkbenchProps) {
  const [activeId, setActiveId] = useState<GeneratedFile['id']>('github-action');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeFile = files.find((f) => f.id === activeId) ?? files[0];

  const handleCopy = async (file: GeneratedFile) => {
    try {
      await navigator.clipboard.writeText(file.content);
      setCopiedId(file.id);
      setTimeout(() => setCopiedId((prev) => (prev === file.id ? null : prev)), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = file.content;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedId(file.id);
      setTimeout(() => setCopiedId((prev) => (prev === file.id ? null : prev)), 2000);
    }
  };

  return (
    <section id="artifacts" className="scroll-mt-20 space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900 headline-balance">
            Готовые файлы для сборки .ipk
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Файлы пересчитываются мгновенно при смене профиля, цели или опций. Можно скачать весь комплект одним архивом.
          </p>
        </div>

        <button
          type="button"
          onClick={onDownloadBundle}
          disabled={isDownloading}
          className="inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] disabled:cursor-wait disabled:opacity-70"
        >
          <FolderArchive className="h-4 w-4 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
          <span>
            {isDownloading
              ? 'Формирование архива...'
              : `Скачать ${bundleName}.tar.gz`}
          </span>
        </button>
      </div>

      {lastBundleFormat && (
        <p className="text-xs font-medium text-[#15803D]">
          Архив {bundleName}.{lastBundleFormat} сформирован и загружен. Для распаковки на Linux/WSL: tar -xf {bundleName}.{lastBundleFormat}
        </p>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {/* File tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2">
          <div className="flex flex-wrap items-center gap-1" role="tablist">
            {files.map((file) => {
              const isSelected = file.id === activeFile.id;
              return (
                <button
                  key={file.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveId(file.id)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] sm:text-sm ${
                    isSelected
                      ? 'bg-white font-semibold text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
                  }`}
                >
                  <FileCode2 className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden="true" />
                  <span>{file.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleCopy(activeFile)}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              {copiedId === activeFile.id ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
                  <span className="text-[#15803D]">Скопировано</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Копировать</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => downloadTextFile(activeFile.filename, activeFile.content)}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Скачать файл</span>
            </button>
          </div>
        </div>

        {/* File description bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#0F172A] px-4 py-2.5 text-xs text-slate-300">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono font-medium text-white">
              {activeFile.bundlePath}
            </span>
            <span aria-hidden="true" className="text-slate-500">
              ·
            </span>
            <span>{activeFile.description}</span>
          </div>
          <span className="font-mono text-slate-400 tabular-nums">
            {activeFile.content.split('\n').length} строк · права{' '}
            {activeFile.mode === 0o755 ? '0755' : '0644'}
          </span>
        </div>

        {/* Code surface */}
        <div className="code-scroll max-h-[500px] overflow-auto bg-[#0B1120] p-4 sm:p-5">
          <pre className="font-mono text-[12.5px] leading-6 text-slate-100">
            <code>{activeFile.content}</code>
          </pre>
        </div>
      </div>
    </section>
  );
}
