import { useEffect } from 'react';
import { ExternalLink, Play, X } from 'lucide-react';
import { CAMERA_MOVE_LABELS, type ShotItem } from '../utils/timeline';

interface LightboxModalProps {
  shot: ShotItem | null;
  onClose: () => void;
  onJumpToShot?: (shot: ShotItem) => void;
  canJumpToVideo: boolean;
}

export function LightboxModal({
  shot,
  onClose,
  onJumpToShot,
  canJumpToVideo,
}: LightboxModalProps) {
  useEffect(() => {
    if (!shot) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shot, onClose]);

  if (!shot) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={shot.titleCn}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-4 backdrop-blur-sm sm:p-8"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-white/15 bg-[#0C1016]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative bg-black">
          <img
            src={shot.imageSrc}
            alt={shot.titleCn}
            referrerPolicy="no-referrer"
            className="max-h-[70vh] w-full object-contain"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭大图预览"
            className="absolute top-3 right-3 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-black/60 text-white transition-colors hover:bg-white hover:text-[#080B0F]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col justify-between gap-4 px-6 py-5 sm:flex-row sm:items-end">
          <div>
            <h3 className="font-display-serif text-xl font-bold text-white">
              {shot.titleCn}
            </h3>
            <p className="mt-1 text-sm text-slate-300">{shot.caption}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span>{shot.titleEn}</span>
              <span aria-hidden="true">·</span>
              <span>{CAMERA_MOVE_LABELS[shot.cameraMove]}</span>
              <span aria-hidden="true">·</span>
              <span>{shot.credit}</span>
              <span aria-hidden="true">·</span>
              <span>{shot.license}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {canJumpToVideo && onJumpToShot && (
              <button
                type="button"
                onClick={() => {
                  onJumpToShot(shot);
                  onClose();
                }}
                className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-md bg-white px-4 text-xs font-medium text-[#080B0F] hover:bg-slate-200"
              >
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>跳转成片播放</span>
              </button>
            )}
            {shot.sourceUrl && (
              <a
                href={shot.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-md border border-[var(--border-strong)] px-4 text-xs font-medium text-slate-200 hover:bg-white/10"
              >
                <span>查看原始档案</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
