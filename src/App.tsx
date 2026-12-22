import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { CinemaPlayer } from './components/CinemaPlayer';
import { CustomCutStudio } from './components/CustomCutStudio';
import { DownloadModal } from './components/DownloadModal';
import { LightboxModal } from './components/LightboxModal';
import { MediaGallerySection } from './components/MediaGallerySection';
import { StoryboardSection } from './components/StoryboardSection';
import { TopBar } from './components/TopBar';
import { MASTER_SHOTS } from './data/weihaiShots';
import { computeTimeline, type ShotItem } from './utils/timeline';

export default function App() {
  const [seekRequest, setSeekRequest] = useState<{
    timeSec: number;
    nonce: number;
  } | null>(null);
  const [inspectedShot, setInspectedShot] = useState<ShotItem | null>(null);
  const [downloadOpen, setDownloadOpen] = useState(false);

  const { entries } = useMemo(() => computeTimeline(MASTER_SHOTS), []);

  const jumpToTime = (timeSec: number) => {
    setSeekRequest({ timeSec, nonce: Date.now() });
    const playerEl = document.getElementById('player');
    if (playerEl) {
      playerEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleJumpToShot = (shot: ShotItem) => {
    const found = entries.find((e) => e.shot.id === shot.id);
    if (found) {
      jumpToTime(found.startSec);
    }
  };

  const isInspectedInMaster = inspectedShot
    ? entries.some((e) => e.shot.id === inspectedShot.id)
    : false;

  return (
    <div id="top" className="min-h-screen bg-[#080B0F] text-[#F1F5F9]">
      <TopBar onOpenDownload={() => setDownloadOpen(true)} />

      <main>
        <CinemaPlayer seekRequest={seekRequest} />
        <StoryboardSection
          onJumpToTime={jumpToTime}
          onInspectShot={setInspectedShot}
        />
        <MediaGallerySection onInspectShot={setInspectedShot} />
        <CustomCutStudio />
      </main>

      <footer className="border-t border-[var(--border-hairline)] bg-[#06080B]">
        <div className="mx-auto flex max-w-[1360px] flex-col items-start justify-between gap-4 px-5 py-8 text-xs text-slate-400 sm:flex-row sm:items-center sm:px-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display-serif text-sm font-bold text-slate-200">
              威海印象
            </span>
            <span aria-hidden="true">·</span>
            <span>三分钟纯无声大屏迎宾宣传片</span>
            <span aria-hidden="true">·</span>
            <span>1920×1080 H.264 MP4</span>
          </div>

          <button
            type="button"
            onClick={() => setDownloadOpen(true)}
            className="inline-flex items-center gap-1.5 text-slate-300 transition-colors hover:text-white"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>获取 39MB 无声 MP4 直链 / 下载</span>
          </button>
        </div>
      </footer>

      <LightboxModal
        shot={inspectedShot}
        onClose={() => setInspectedShot(null)}
        onJumpToShot={handleJumpToShot}
        canJumpToVideo={isInspectedInMaster}
      />

      <DownloadModal
        open={downloadOpen}
        onClose={() => setDownloadOpen(false)}
      />
    </div>
  );
}
