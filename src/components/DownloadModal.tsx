import { useEffect, useState } from 'react';
import { Check, Copy, Download, ExternalLink, X } from 'lucide-react';
import { VIDEO_MASTER_URL } from '../data/weihaiShots';

interface DownloadModalProps {
  open: boolean;
  onClose: () => void;
}

const FILE_NAME = 'weihai-3min-silent.mp4';
const TOTAL_MB = '38.9';

export function DownloadModal({ open, onClose }: DownloadModalProps) {
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState<'idle' | 'downloading' | 'done' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [receivedMB, setReceivedMB] = useState('0.0');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) {
      setCopied(false);
      if (status !== 'downloading') {
        setStatus('idle');
        setProgress(0);
        setReceivedMB('0.0');
      }
    }
  }, [open, status]);

  if (!open) return null;

  const directUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${VIDEO_MASTER_URL}`
      : VIDEO_MASTER_URL;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(directUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const input = document.getElementById('mp4-direct-url') as HTMLInputElement | null;
      if (input) {
        input.select();
        document.execCommand('copy');
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }
    }
  };

  const handleBlobDownload = async () => {
    setStatus('downloading');
    setProgress(0);
    setReceivedMB('0.0');
    try {
      const res = await fetch(VIDEO_MASTER_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const contentLength = Number(res.headers.get('content-length') || 0);
      const reader = res.body?.getReader();

      let blob: Blob;
      if (reader && contentLength > 0) {
        const chunks: BlobPart[] = [];
        let loaded = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            loaded += value.byteLength;
            setReceivedMB((loaded / 1024 / 1024).toFixed(1));
            setProgress(Math.min(100, Math.round((loaded / contentLength) * 100)));
          }
        }
        blob = new Blob(chunks, { type: 'video/mp4' });
      } else {
        blob = await res.blob();
        setProgress(100);
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = FILE_NAME;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10000);
      setStatus('done');
    } catch {
      setStatus('error');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="下载威海三分钟无声 MP4 成片"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-lg border border-white/15 bg-[#0E131A] p-6 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display-serif text-xl font-bold text-white">
              下载无声成片（MP4）
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              1920×1080 · H.264 · 03:00 · 无音频流 · {TOTAL_MB} MB
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭下载窗口"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Option 1: Direct Blob Download */}
        <div className="mt-5 border-t border-[var(--border-hairline)] pt-5">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleBlobDownload}
              disabled={status === 'downloading'}
              className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-md bg-[#3B82F6] px-4 text-sm font-medium text-white transition-colors hover:bg-[#2563EB] disabled:opacity-60"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>
                {status === 'downloading'
                  ? `正在下载 ${progress}%`
                  : '保存 MP4 到本地'}
              </span>
            </button>

            <a
              href={VIDEO_MASTER_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-md border border-[var(--border-strong)] px-4 text-sm text-slate-200 transition-colors hover:bg-white/10"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span>在新标签页打开 MP4</span>
            </a>
          </div>

          {status === 'downloading' && (
            <div className="mt-3">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full bg-[#3B82F6] transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="font-timecode mt-1.5 text-xs text-slate-400">
                已接收 {receivedMB} MB / {TOTAL_MB} MB
              </p>
            </div>
          )}

          {status === 'done' && (
            <p className="mt-3 text-xs text-[#93C5FD]">
              文件数据已发送至浏览器下载器；若预览窗格拦截了自动保存，请使用下方直链在新标签页打开并右键另存为。
            </p>
          )}

          {status === 'error' && (
            <p className="mt-3 text-xs text-amber-300">
              当前窗口限制了流式保存，请复制下方直链在浏览器新标签页中打开并保存。
            </p>
          )}
        </div>

        {/* Option 2: Direct Link Copy */}
        <div className="mt-5 border-t border-[var(--border-hairline)] pt-4">
          <label
            htmlFor="mp4-direct-url"
            className="block text-xs text-slate-400"
          >
            MP4 文件直链（可粘贴到浏览器地址栏下载）
          </label>
          <div className="mt-2 flex items-center gap-2">
            <input
              id="mp4-direct-url"
              type="text"
              readOnly
              value={directUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="font-timecode h-9 flex-1 rounded-md border border-[var(--border-hairline)] bg-[#080B0F] px-3 text-xs text-slate-200 focus:border-[#3B82F6] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[var(--border-strong)] bg-[#151C26] px-3 text-xs font-medium text-white transition-colors hover:bg-[#1E293B]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  <span>已复制</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>复制链接</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Option 3: Right-click hint */}
        <p className="mt-4 text-xs leading-relaxed text-slate-400">
          提示：在浏览器中也可以直接在主播放器视频画面上
          <span className="text-slate-200">右键 → 视频另存为…</span>
          保存 <span className="font-timecode text-slate-300">{FILE_NAME}</span>。
        </p>
      </div>
    </div>
  );
}
