import { Download } from 'lucide-react';

interface TopBarProps {
  onOpenDownload: () => void;
}

export function TopBar({ onOpenDownload }: TopBarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[#080B0F]/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-8 px-5 sm:px-8">
        <a
          href="#top"
          className="font-display-serif whitespace-nowrap shrink-0 text-lg font-bold tracking-[0.08em] text-white transition-opacity hover:opacity-85"
        >
          威海印象
        </a>

        <nav
          aria-label="主导航"
          className="hidden items-center gap-7 text-sm font-normal text-slate-300 md:flex"
        >
          <a
            href="#player"
            className="whitespace-nowrap shrink-0 border-b border-transparent py-1 transition-colors hover:border-slate-400 hover:text-white"
          >
            成片播放
          </a>
          <a
            href="#storyboard"
            className="whitespace-nowrap shrink-0 border-b border-transparent py-1 transition-colors hover:border-slate-400 hover:text-white"
          >
            分镜脚本
          </a>
          <a
            href="#gallery"
            className="whitespace-nowrap shrink-0 border-b border-transparent py-1 transition-colors hover:border-slate-400 hover:text-white"
          >
            实景素材
          </a>
          <a
            href="#studio"
            className="whitespace-nowrap shrink-0 border-b border-transparent py-1 transition-colors hover:border-slate-400 hover:text-white"
          >
            剪辑台
          </a>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenDownload}
            className="inline-flex h-10 items-center gap-2 whitespace-nowrap shrink-0 rounded-md bg-[#3B82F6] px-4 text-xs font-medium text-white transition-colors hover:bg-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] focus-visible:ring-offset-2 focus-visible:ring-offset-[#080B0F]"
          >
            <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>下载无声成片</span>
          </button>
        </div>
      </div>
    </header>
  );
}
