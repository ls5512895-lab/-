import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { CHAPTERS, EXTRA_MEDIA, MASTER_SHOTS } from '../data/weihaiShots';
import {
  CAMERA_MOVE_LABELS,
  TARGET_TOTAL_DURATION,
  computeKenBurnsTransform,
  computeTimeline,
  fitShotsToTargetDuration,
  formatTimecode,
  getShotAtTime,
  reorderShots,
  updateShotDuration,
  type ShotItem,
} from '../utils/timeline';

const CANVAS_W = 1280;
const CANVAS_H = 720;
const XFADE_SEC = 1.0;

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  scale: number,
  offsetXRatio: number,
  offsetYRatio: number,
  alpha: number
) {
  if (alpha <= 0) return;
  const iw = img.naturalWidth || CANVAS_W;
  const ih = img.naturalHeight || CANVAS_H;
  const canvasRatio = CANVAS_W / CANVAS_H;
  const imgRatio = iw / ih;

  let drawW = CANVAS_W;
  let drawH = CANVAS_H;
  if (imgRatio > canvasRatio) {
    drawH = CANVAS_H;
    drawW = CANVAS_H * imgRatio;
  } else {
    drawW = CANVAS_W;
    drawH = CANVAS_W / imgRatio;
  }

  drawW *= scale;
  drawH *= scale;

  const dx = (CANVAS_W - drawW) / 2 - offsetXRatio * CANVAS_W;
  const dy = (CANVAS_H - drawH) / 2 - offsetYRatio * CANVAS_H;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, dx, dy, drawW, drawH);
  ctx.restore();
}

function drawCaptionOverlay(
  ctx: CanvasRenderingContext2D,
  shot: ShotItem,
  chapterLabel: string
) {
  const grad = ctx.createLinearGradient(0, CANVAS_H - 210, 0, CANVAS_H);
  grad.addColorStop(0, 'rgba(6, 10, 16, 0)');
  grad.addColorStop(0.55, 'rgba(6, 10, 16, 0.36)');
  grad.addColorStop(1, 'rgba(6, 10, 16, 0.78)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, CANVAS_H - 210, CANVAS_W, 210);

  ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
  ctx.font = '400 15px "Noto Sans SC", sans-serif';
  ctx.fillText(chapterLabel, 54, CANVAS_H - 94);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 32px "Noto Serif SC", serif';
  ctx.fillText(shot.titleCn, 54, CANVAS_H - 56);

  ctx.fillStyle = 'rgba(241, 245, 249, 0.86)';
  ctx.font = '300 15px "Noto Sans SC", sans-serif';
  ctx.fillText(`${shot.caption} · ${shot.titleEn}`, 54, CANVAS_H - 28);
}

export function CustomCutStudio() {
  const [shots, setShots] = useState<ShotItem[]>(MASTER_SHOTS);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [exportStatus, setExportStatus] = useState<
    'idle' | 'recording' | 'done' | 'error'
  >('idle');
  const [exportUrl, setExportUrl] = useState<string | null>(null);
  const [loadedCount, setLoadedCount] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);
  const timeRef = useRef(0);
  const recorderRef = useRef<MediaRecorder | null>(null);

  const { entries, totalDurationSec } = useMemo(
    () => computeTimeline(shots),
    [shots]
  );

  const chapterTitleMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of CHAPTERS) {
      map.set(c.id, `${c.indexLabel} / ${c.titleCn}`);
    }
    return map;
  }, []);

  // Preload all unique image assets into cache
  useEffect(() => {
    const allItems = [...shots, ...EXTRA_MEDIA];
    let cancelled = false;
    allItems.forEach((item) => {
      if (imgCacheRef.current.has(item.imageSrc)) return;
      const img = new Image();
      img.onload = () => {
        imgCacheRef.current.set(item.imageSrc, img);
        if (!cancelled) setLoadedCount((c) => c + 1);
      };
      img.src = item.imageSrc;
    });
    return () => {
      cancelled = true;
    };
  }, [shots]);

  // Render canvas frame at a given timeSec
  const drawFrame = (timeSec: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#080B0F';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const { entry, progress, nextEntry, localTime } = getShotAtTime(
      entries,
      timeSec
    );
    if (!entry) return;

    const currentImg = imgCacheRef.current.get(entry.shot.imageSrc);
    const kb = computeKenBurnsTransform(entry.shot.cameraMove, progress);
    if (currentImg) {
      drawImageCover(
        ctx,
        currentImg,
        kb.scale,
        kb.offsetXRatio,
        kb.offsetYRatio,
        1
      );
    }

    const remaining = entry.shot.durationSec - localTime;
    if (nextEntry && remaining < XFADE_SEC) {
      const fadeProgress = Math.min(1, Math.max(0, (XFADE_SEC - remaining) / XFADE_SEC));
      const nextImg = imgCacheRef.current.get(nextEntry.shot.imageSrc);
      const nextKb = computeKenBurnsTransform(nextEntry.shot.cameraMove, 0);
      if (nextImg) {
        drawImageCover(
          ctx,
          nextImg,
          nextKb.scale,
          nextKb.offsetXRatio,
          nextKb.offsetYRatio,
          fadeProgress
        );
      }
    }

    if (showCaptions) {
      const label = chapterTitleMap.get(entry.shot.chapter) ?? '';
      drawCaptionOverlay(ctx, entry.shot, label);
    }
  };

  useEffect(() => {
    drawFrame(currentTime);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTime, showCaptions, shots, loadedCount]);

  useEffect(() => {
    if (!isPlaying && exportStatus !== 'recording') {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastTsRef.current = null;
      return;
    }

    const step = (ts: number) => {
      if (lastTsRef.current === null) lastTsRef.current = ts;
      const dt = (ts - lastTsRef.current) / 1000;
      lastTsRef.current = ts;

      let nextTime = timeRef.current + dt;
      if (nextTime >= totalDurationSec) {
        if (exportStatus === 'recording') {
          nextTime = totalDurationSec;
          timeRef.current = nextTime;
          setCurrentTime(nextTime);
          drawFrame(nextTime);
          recorderRef.current?.stop();
          setIsPlaying(false);
          return;
        }
        nextTime = 0;
      }

      timeRef.current = nextTime;
      setCurrentTime(nextTime);
      drawFrame(nextTime);
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  });

  useEffect(() => {
    return () => {
      if (exportUrl) URL.revokeObjectURL(exportUrl);
    };
  }, [exportUrl]);

  const handleTogglePlay = () => {
    if (!isPlaying && timeRef.current >= totalDurationSec) {
      timeRef.current = 0;
      setCurrentTime(0);
    }
    setIsPlaying((p) => !p);
  };

  const handleResetMaster = () => {
    setIsPlaying(false);
    setShots(MASTER_SHOTS);
    timeRef.current = 0;
    setCurrentTime(0);
  };

  const handleFitThreeMinutes = () => {
    setShots((prev) => fitShotsToTargetDuration(prev, TARGET_TOTAL_DURATION));
  };

  const handleMoveShot = (index: number, delta: number) => {
    setShots((prev) => reorderShots(prev, index, index + delta));
  };

  const handleAdjustDuration = (shotId: string, delta: number) => {
    setShots((prev) => updateShotDuration(prev, shotId, delta));
  };

  const handleRemoveShot = (shotId: string) => {
    setShots((prev) => (prev.length <= 2 ? prev : prev.filter((s) => s.id !== shotId)));
  };

  const handleAddExtra = (extra: ShotItem) => {
    setShots((prev) => {
      if (prev.some((s) => s.id === extra.id)) return prev;
      return [...prev, extra];
    });
  };

  const handleStartSilentExport = () => {
    const canvas = canvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined') {
      setExportStatus('error');
      return;
    }

    if (exportUrl) {
      URL.revokeObjectURL(exportUrl);
      setExportUrl(null);
    }

    try {
      const stream = canvas.captureStream(25);
      // Explicitly guarantee zero audio tracks in exported file
      stream.getAudioTracks().forEach((track) => stream.removeTrack(track));

      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';

      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 4500000,
      });

      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        setExportUrl(url);
        setExportStatus('done');
      };
      recorder.onerror = () => {
        setExportStatus('error');
        setIsPlaying(false);
      };

      recorderRef.current = recorder;
      timeRef.current = 0;
      setCurrentTime(0);
      setExportStatus('recording');
      setIsPlaying(true);
      recorder.start(1000);
    } catch {
      setExportStatus('error');
    }
  };

  const handleStopExport = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setIsPlaying(false);
  };

  const availableExtras = EXTRA_MEDIA.filter(
    (ex) => !shots.some((s) => s.id === ex.id)
  );

  const isExactThreeMin = totalDurationSec === TARGET_TOTAL_DURATION;

  return (
    <section
      id="studio"
      className="mx-auto max-w-[1360px] scroll-mt-16 border-t border-[var(--border-hairline)] px-5 py-14 sm:px-8"
    >
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="mb-2 text-xs tracking-[0.2em] text-slate-400">
            自由编排与重导出
          </p>
          <h2 className="font-display-serif text-2xl font-bold tracking-[0.03em] text-white sm:text-3xl">
            自定义剪辑台
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            如需调整镜头顺序、增删备选实景或开关字幕，可在此实时预览无声动态画面并导出为自定义 WebM 无声视频文件。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleFitThreeMinutes}
            className="inline-flex h-9 items-center whitespace-nowrap rounded-md border border-[var(--border-strong)] bg-[#0F141B] px-3.5 text-xs font-medium text-slate-200 transition-colors hover:bg-[#151C26]"
          >
            一键对齐 03:00
          </button>
          <button
            type="button"
            onClick={handleResetMaster}
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md border border-[var(--border-hairline)] bg-[#0F141B] px-3.5 text-xs font-medium text-slate-300 transition-colors hover:bg-[#151C26] hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>恢复默认母版</span>
          </button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Live Canvas Preview & Export Controls */}
        <div className="lg:col-span-7">
          <div className="overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-black">
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              data-testid="studio-canvas"
              className="aspect-video w-full bg-black"
            />
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] bg-[#0F141B] px-4 py-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  aria-label={isPlaying ? '暂停预览' : '开始预览'}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md bg-white px-3.5 text-xs font-medium text-[#080B0F] hover:bg-slate-200"
                >
                  {isPlaying ? (
                    <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  ) : (
                    <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  )}
                  <span>{isPlaying ? '暂停' : '预览'}</span>
                </button>

                <span className="font-timecode ml-1 text-xs text-slate-300">
                  {formatTimecode(currentTime)} / {formatTimecode(totalDurationSec)}
                </span>
                <span className="text-xs text-slate-500">
                  {isExactThreeMin ? '精确 3 分钟' : '已自定义时长'}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={showCaptions}
                    onChange={(e) => setShowCaptions(e.target.checked)}
                    className="h-4 w-4 accent-[#3B82F6]"
                  />
                  <span>显示景致字幕</span>
                </label>

                {exportStatus === 'recording' ? (
                  <button
                    type="button"
                    onClick={handleStopExport}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md bg-red-600 px-3.5 text-xs font-medium text-white hover:bg-red-500"
                  >
                    <span>停止并生成文件</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleStartSilentExport}
                    disabled={loadedCount === 0}
                    className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md bg-[#3B82F6] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#2563EB] disabled:opacity-50"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>录制导出无声 WebM</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {exportStatus === 'recording' && (
            <p className="mt-3 text-xs text-[#93C5FD]">
              正在实时录制无声画布（约需 {totalDurationSec} 秒）… 请勿切换当前标签页，或随时点击“停止并生成文件”。
            </p>
          )}
          {exportStatus === 'done' && exportUrl && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#3B82F6]/40 bg-[#3B82F6]/10 px-4 py-3 text-xs text-slate-100">
              <span>自定义无声视频已生成（不含音频流）。</span>
              <a
                href={exportUrl}
                download="威海宣传片_自定义无声版.webm"
                className="font-medium text-[#93C5FD] underline underline-offset-4 hover:text-white"
              >
                立即下载 WebM 文件
              </a>
            </div>
          )}
          {exportStatus === 'error' && (
            <p className="mt-3 text-xs text-amber-300">
              当前浏览器不支持实时画布录制，建议直接使用页首“下载无声成片”获取预渲染的 1080P MP4 文件。
            </p>
          )}

          {/* Add Bonus Real Photos */}
          {availableExtras.length > 0 && (
            <div className="mt-6">
              <div className="mb-2.5 text-xs text-slate-400">
                可追加至序列的备选实景素材（点击添加）：
              </div>
              <div className="flex flex-wrap gap-2">
                {availableExtras.map((extra) => (
                  <button
                    key={extra.id}
                    type="button"
                    onClick={() => handleAddExtra(extra)}
                    className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded border border-[var(--border-hairline)] bg-[#0F141B] px-2.5 text-xs text-slate-300 transition-colors hover:border-[var(--border-strong)] hover:text-white"
                  >
                    <Plus className="h-3 w-3" aria-hidden="true" />
                    <span>{extra.titleCn}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Ordered Shot List */}
        <div className="lg:col-span-5">
          <div className="max-h-[490px] overflow-y-auto rounded-lg border border-[var(--border-hairline)] bg-[#0F141B]">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--border-hairline)] bg-[#0F141B] px-4 py-2.5 text-xs text-slate-400">
              <span>当前剪辑序列（{shots.length} 镜）</span>
              <span className="font-timecode text-white">
                总计 {formatTimecode(totalDurationSec)}
              </span>
            </div>

            <ul className="divide-y divide-[var(--border-hairline)]">
              {entries.map((entry, idx) => {
                const { shot, startSec } = entry;
                return (
                  <li
                    key={shot.id}
                    className="flex items-center gap-3 px-3 py-2.5 hover:bg-white/[0.02]"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        timeRef.current = startSec;
                        setCurrentTime(startSec);
                      }}
                      className="h-10 w-16 shrink-0 overflow-hidden rounded bg-[#151C26]"
                      aria-label={`预览镜头 ${shot.titleCn}`}
                    >
                      <img
                        src={shot.imageSrc}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-medium text-white">
                        {String(idx + 1).padStart(2, '0')}. {shot.titleCn}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        <span className="font-timecode">
                          {formatTimecode(startSec)}
                        </span>{' '}
                        · {CAMERA_MOVE_LABELS[shot.cameraMove]}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleAdjustDuration(shot.id, -1)}
                        aria-label={`缩短 ${shot.titleCn} 时长`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-white/10 hover:text-white"
                      >
                        <Minus className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <span className="font-timecode w-7 text-center text-xs text-slate-200">
                        {shot.durationSec}s
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAdjustDuration(shot.id, 1)}
                        aria-label={`延长 ${shot.titleCn} 时长`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-white/10 hover:text-white"
                      >
                        <Plus className="h-3 w-3" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleMoveShot(idx, -1)}
                        disabled={idx === 0}
                        aria-label={`上移 ${shot.titleCn}`}
                        className="ml-1 inline-flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-25"
                      >
                        <ArrowUp className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveShot(idx, 1)}
                        disabled={idx === shots.length - 1}
                        aria-label={`下移 ${shot.titleCn}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-25"
                      >
                        <ArrowDown className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveShot(shot.id)}
                        disabled={shots.length <= 2}
                        aria-label={`移除 ${shot.titleCn}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-500 hover:bg-red-500/15 hover:text-red-300 disabled:opacity-25"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
