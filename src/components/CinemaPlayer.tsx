import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  VolumeX,
} from 'lucide-react';
import {
  CHAPTERS,
  MASTER_SHOTS,
  VIDEO_MASTER_URL,
  VIDEO_POSTER_URL,
} from '../data/weihaiShots';
import {
  computeTimeline,
  formatTimecode,
  getChapterStartSec,
  getShotAtTime,
  type ChapterId,
} from '../utils/timeline';

interface CinemaPlayerProps {
  seekRequest: { timeSec: number; nonce: number } | null;
}

export function CinemaPlayer({ seekRequest }: CinemaPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isLooping, setIsLooping] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(180);
  const [showOverlayControls, setShowOverlayControls] = useState(true);
  const [clockText, setClockText] = useState('');
  const [videoError, setVideoError] = useState(false);

  const { entries } = useMemo(() => computeTimeline(MASTER_SHOTS), []);
  const activeState = useMemo(
    () => getShotAtTime(entries, currentTime),
    [entries, currentTime]
  );

  const activeChapterMeta = useMemo(() => {
    const chId = activeState.entry?.shot.chapter ?? 'dawn';
    return CHAPTERS.find((c) => c.id === chId) ?? CHAPTERS[0];
  }, [activeState.entry]);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setClockText(
        now.toLocaleTimeString('zh-CN', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        })
      );
    };
    updateClock();
    const timer = window.setInterval(updateClock, 15000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (!seekRequest) return;
    const video = videoRef.current;
    if (!video) return;
    const target = Math.max(0, Math.min(duration, seekRequest.timeSec));
    video.currentTime = target;
    setCurrentTime(target);
    video
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => setIsPlaying(false));
  }, [seekRequest, duration]);

  useEffect(() => {
    if (!isFullscreen) {
      setShowOverlayControls(true);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.fullscreenElement) {
        setIsFullscreen(false);
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused || video.ended) {
      video
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const handleRestart = () => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = 0;
    setCurrentTime(0);
    video
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => setIsPlaying(false));
  };

  const handleScrub = (value: number) => {
    const video = videoRef.current;
    setCurrentTime(value);
    if (video) {
      video.currentTime = value;
    }
  };

  const handleJumpChapter = (chapterId: ChapterId) => {
    const target = getChapterStartSec(entries, chapterId);
    handleScrub(target);
    const video = videoRef.current;
    if (video && video.paused) {
      video
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  };

  const toggleFullscreen = async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
      return;
    }
    if (isFullscreen) {
      setIsFullscreen(false);
      return;
    }
    const el = stageRef.current;
    if (el && typeof el.requestFullscreen === 'function') {
      try {
        await el.requestFullscreen();
        setIsFullscreen(true);
        return;
      } catch {
        // Fallback to frameless fixed viewport mode inside iframe sandboxes
      }
    }
    setIsFullscreen(true);
  };

  return (
    <section
      id="player"
      className="mx-auto max-w-[1360px] scroll-mt-16 px-5 pt-6 pb-10 sm:px-8 sm:pt-7"
    >
      {/* Editorial Title Block */}
      <div className="mb-5 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div className="max-w-3xl">
          <p className="mb-1.5 text-xs tracking-[0.2em] text-slate-400">
            接待展示 · 大屏纯画面循环成片
          </p>
          <h1
            className="font-display-serif text-3xl font-bold tracking-[0.04em] text-white sm:text-4xl"
            style={{ textWrap: 'balance' }}
          >
            山海之间 · 精致威海
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
            精选 18 组威海写实实景与航拍镜头，精确时长 3 分钟，已移除全部音轨，可直接用于迎宾大厅与 LED 大屏静默循环播放。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={togglePlay}
            className="inline-flex h-10 items-center gap-2 whitespace-nowrap shrink-0 rounded-md bg-white px-5 text-sm font-medium text-[#080B0F] transition-colors hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
          >
            {isPlaying ? (
              <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            )}
            <span>{isPlaying ? '暂停播放' : '开始播放'}</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex h-10 items-center gap-2 whitespace-nowrap shrink-0 rounded-md border border-[var(--border-strong)] bg-[#0F141B] px-5 text-sm font-medium text-slate-100 transition-colors hover:bg-[#151C26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
          >
            <Maximize2 className="h-4 w-4" aria-hidden="true" />
            <span>全屏大屏播放</span>
          </button>
        </div>
      </div>

      {/* Main Cinema Stage */}
      <div className="mx-auto max-w-[1040px]">
      <div
        ref={stageRef}
        data-testid="cinema-stage"
        onMouseMove={() => isFullscreen && setShowOverlayControls(true)}
        className={
          isFullscreen
            ? 'fixed inset-0 z-50 flex flex-col justify-center bg-black'
            : 'relative overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-black'
        }
      >
        <div
          className={
            isFullscreen
              ? 'relative h-full w-full flex items-center justify-center bg-black'
              : 'relative aspect-video w-full bg-black'
          }
        >
          <video
            ref={videoRef}
            src={VIDEO_MASTER_URL}
            poster={VIDEO_POSTER_URL}
            muted
            loop={isLooping}
            playsInline
            preload="metadata"
            data-testid="master-video"
            onClick={togglePlay}
            onLoadedMetadata={(e) => {
              const d = e.currentTarget.duration;
              if (Number.isFinite(d) && d > 0) setDuration(d);
            }}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onEnded={() => {
              if (!isLooping) setIsPlaying(false);
            }}
            onError={() => setVideoError(true)}
            className={
              isFullscreen
                ? 'h-full w-full cursor-pointer object-contain'
                : 'h-full w-full cursor-pointer object-cover'
            }
          />

          {/* Video Load Error Fallback */}
          {videoError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B0F15] p-6 text-center">
              <p className="font-display-serif text-xl text-white">
                成片文件暂时无法加载
              </p>
              <p className="mt-2 max-w-md text-sm text-slate-400">
                您仍可点击上方按钮下载 MP4 成片，或在下方“剪辑台”使用本地实景素材实时预览。
              </p>
            </div>
          )}

          {/* Subtle center play button when paused (does not block right-click Save Video As) */}
          {!isPlaying && !videoError && (
            <button
              type="button"
              onClick={togglePlay}
              aria-label="播放威海三分钟无声宣传片"
              className="group absolute top-1/2 left-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-black/50 text-white backdrop-blur-sm transition-transform duration-200 hover:scale-105 hover:bg-black/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] sm:h-20 sm:w-20"
            >
              <Play className="ml-0.5 h-6 w-6 fill-current sm:ml-1 sm:h-8 sm:w-8" aria-hidden="true" />
            </button>
          )}

          {/* Reception Fullscreen Top Bar Overlay */}
          {isFullscreen && (
            <div
              className={`pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/70 to-transparent px-8 py-6 transition-opacity duration-300 ${
                showOverlayControls ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <div className="flex items-center gap-3 text-sm text-white/90">
                <span className="font-display-serif text-base font-bold tracking-[0.08em]">
                  威海印象
                </span>
                <span aria-hidden="true" className="text-white/40">
                  ·
                </span>
                <span>{activeChapterMeta.titleCn}</span>
                <span aria-hidden="true" className="text-white/40">
                  ·
                </span>
                <span className="font-timecode text-white/80">{clockText}</span>
              </div>
              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label="退出全屏大屏播放"
                className="pointer-events-auto inline-flex h-10 items-center gap-2 rounded-md border border-white/30 bg-black/50 px-4 text-xs font-medium text-white backdrop-blur-sm transition-colors hover:bg-black/75"
              >
                <Minimize2 className="h-4 w-4" aria-hidden="true" />
                <span>退出全屏</span>
              </button>
            </div>
          )}
        </div>

        {/* Clean Transport Controls Bar */}
        <div
          className={
            isFullscreen
              ? 'border-t border-white/10 bg-[#080B0F]/95 px-6 py-3.5 backdrop-blur-md'
              : 'border-t border-[var(--border-hairline)] bg-[#0F141B] px-5 py-3.5'
          }
        >
          <div className="flex items-center gap-3">
            <span className="font-timecode w-11 shrink-0 text-xs text-slate-300">
              {formatTimecode(currentTime)}
            </span>

            <div className="relative flex flex-1 items-center">
              <label htmlFor="master-timeline-scrubber" className="sr-only">
                成片播放进度
              </label>
              <input
                id="master-timeline-scrubber"
                type="range"
                min={0}
                max={duration}
                step={0.1}
                value={Math.min(currentTime, duration)}
                onChange={(e) => handleScrub(Number(e.target.value))}
                className="cinema-scrubber w-full"
              />
            </div>

            <span className="font-timecode w-11 shrink-0 text-right text-xs text-slate-400">
              {formatTimecode(duration)}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? '暂停播放' : '继续播放'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-100 transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
                ) : (
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={handleRestart}
                aria-label="从头播放"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="ml-2 flex items-center gap-2 text-xs text-slate-300">
                <span className="hidden text-slate-400 sm:inline">
                  {activeChapterMeta.titleCn}
                </span>
                <span
                  aria-hidden="true"
                  className="hidden text-slate-600 sm:inline"
                >
                  ·
                </span>
                <span className="max-w-[200px] truncate text-white sm:max-w-xs">
                  {activeState.entry?.shot.titleCn ?? '成山头 · 天尽头晨曦'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs">
              <span className="hidden items-center gap-1.5 text-slate-400 sm:inline-flex">
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                <span>无声母版</span>
              </span>

              <button
                type="button"
                onClick={() => setIsLooping((prev) => !prev)}
                aria-pressed={isLooping}
                className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] ${
                  isLooping
                    ? 'bg-[#3B82F6]/18 text-[#93C5FD]'
                    : 'text-slate-400 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isLooping ? '循环已开启' : '单次播放'}</span>
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-3 text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{isFullscreen ? '退出全屏' : '全屏'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
      </div>

      {/* Chapter Cue Bar */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {CHAPTERS.map((ch) => {
          const startSec = getChapterStartSec(entries, ch.id);
          const isActive = activeChapterMeta.id === ch.id;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => handleJumpChapter(ch.id)}
              className={`flex flex-col items-start rounded-md border px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] ${
                isActive
                  ? 'border-[#3B82F6]/60 bg-[#3B82F6]/10 text-white'
                  : 'border-[var(--border-hairline)] bg-[#0F141B] text-slate-300 hover:border-[var(--border-strong)] hover:bg-[#151C26]'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2 text-xs text-slate-400">
                <span>{ch.indexLabel}</span>
                <span className="font-timecode">{formatTimecode(startSec)}</span>
              </div>
              <span className="mt-1 text-sm font-medium text-white">
                {ch.titleCn}
              </span>
            </button>
          );
        })}
      </div>

      {/* 4-Column Technical Spec Strip */}
      <div className="mt-10 grid grid-cols-2 gap-6 border-y border-[var(--border-hairline)] py-6 md:grid-cols-4">
        <div>
          <div className="text-xs text-slate-400">成片精确时长</div>
          <div className="font-timecode mt-1.5 text-2xl font-medium text-white">
            03:00
          </div>
          <div className="mt-1 text-xs text-slate-500">180.0 秒 · 淡入淡出转场</div>
        </div>
        <div>
          <div className="text-xs text-slate-400">视频规格与编码</div>
          <div className="font-timecode mt-1.5 text-2xl font-medium text-white">
            1080P
          </div>
          <div className="mt-1 text-xs text-slate-500">1920×1080 · H.264 MP4</div>
        </div>
        <div>
          <div className="text-xs text-slate-400">音轨配置</div>
          <div className="mt-1.5 text-2xl font-medium text-white">纯无声</div>
          <div className="mt-1 text-xs text-slate-500">无音频流 · 适合前台静默循环</div>
        </div>
        <div>
          <div className="text-xs text-slate-400">分镜镜头数量</div>
          <div className="font-timecode mt-1.5 text-2xl font-medium text-white">
            18 镜
          </div>
          <div className="mt-1 text-xs text-slate-500">12 实景摄影 · 6 航拍级写实画面</div>
        </div>
      </div>
    </section>
  );
}
