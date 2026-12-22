import { useMemo, useState } from 'react';
import { Expand, Play } from 'lucide-react';
import { CHAPTERS, MASTER_SHOTS } from '../data/weihaiShots';
import {
  CAMERA_MOVE_LABELS,
  computeTimeline,
  formatTimecode,
  type ChapterId,
  type ShotItem,
} from '../utils/timeline';

interface StoryboardSectionProps {
  onJumpToTime: (timeSec: number) => void;
  onInspectShot: (shot: ShotItem) => void;
}

type FilterValue = 'all' | ChapterId;

export function StoryboardSection({
  onJumpToTime,
  onInspectShot,
}: StoryboardSectionProps) {
  const [filter, setFilter] = useState<FilterValue>('all');
  const { entries } = useMemo(() => computeTimeline(MASTER_SHOTS), []);

  const visibleEntries = useMemo(() => {
    if (filter === 'all') return entries;
    return entries.filter((e) => e.shot.chapter === filter);
  }, [entries, filter]);

  const chapterTitleMap = useMemo(() => {
    const map = new Map<ChapterId, string>();
    for (const c of CHAPTERS) map.set(c.id, c.titleCn);
    return map;
  }, []);

  return (
    <section
      id="storyboard"
      className="mx-auto max-w-[1360px] scroll-mt-16 px-5 py-14 sm:px-8"
    >
      <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div>
          <p className="mb-2 text-xs tracking-[0.2em] text-slate-400">
            四篇章叙事结构
          </p>
          <h2 className="font-display-serif text-2xl font-bold tracking-[0.03em] text-white sm:text-3xl">
            分镜脚本与时间轴
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            点击任一分镜卡片可跳转至成片对应时间点播放，或放大查看高清原图与素材来源说明。
          </p>
        </div>

        {/* Interactive Chapter Filter Tabs */}
        <div
          role="tablist"
          aria-label="按篇章筛选分镜"
          className="flex flex-wrap items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[#0F141B] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'all'}
            onClick={() => setFilter('all')}
            className={`whitespace-nowrap shrink-0 rounded px-3 py-1.5 text-xs font-medium transition-colors ${
              filter === 'all'
                ? 'bg-[#1D2838] text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            全部 18 镜
          </button>
          {CHAPTERS.map((ch) => (
            <button
              key={ch.id}
              type="button"
              role="tab"
              aria-selected={filter === ch.id}
              onClick={() => setFilter(ch.id)}
              className={`whitespace-nowrap shrink-0 rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === ch.id
                  ? 'bg-[#1D2838] text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {ch.titleCn}
            </button>
          ))}
        </div>
      </div>

      {/* Editorial Storyboard Grid */}
      <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {visibleEntries.map((entry) => {
          const { shot, index, startSec, endSec } = entry;
          return (
            <article
              key={shot.id}
              className="group flex flex-col border-b border-[var(--border-hairline)] pb-6"
            >
              <div className="relative aspect-video overflow-hidden rounded-md bg-[#11161E]">
                <img
                  src={shot.imageSrc}
                  alt={shot.titleCn}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent opacity-80 transition-opacity group-hover:opacity-100" />

                <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onJumpToTime(startSec)}
                    className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded bg-black/65 px-3 text-xs font-medium text-white backdrop-blur-sm transition-colors hover:bg-[#3B82F6]"
                  >
                    <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                    <span className="font-timecode">
                      {formatTimecode(startSec)} 播放
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspectShot(shot)}
                    aria-label={`放大查看 ${shot.titleCn}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded bg-black/65 text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-[#080B0F]"
                  >
                    <Expand className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="mt-3.5 flex items-center justify-between gap-2 text-xs text-slate-400">
                <span>
                  {String(index + 1).padStart(2, '0')} ·{' '}
                  {chapterTitleMap.get(shot.chapter)}
                </span>
                <span className="font-timecode">
                  {formatTimecode(startSec)}–{formatTimecode(endSec)} ·{' '}
                  {shot.durationSec}s
                </span>
              </div>

              <h3 className="mt-1.5 text-base font-medium text-white">
                {shot.titleCn}
              </h3>

              <p className="mt-1 text-sm text-slate-400">{shot.caption}</p>

              <div className="mt-2.5 flex items-center gap-2 text-xs text-slate-500">
                <span>{CAMERA_MOVE_LABELS[shot.cameraMove]}</span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{shot.credit}</span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
