export type ChapterId = 'dawn' | 'landmarks' | 'heritage' | 'ecology';

export type CameraMove =
  | 'zoom_in'
  | 'zoom_in_center'
  | 'zoom_out'
  | 'pan_right'
  | 'pan_left';

export interface ShotItem {
  id: string;
  chapter: ChapterId;
  titleCn: string;
  titleEn: string;
  caption: string;
  durationSec: number;
  cameraMove: CameraMove;
  imageSrc: string;
  sourceType: 'wikimedia' | 'editorial_photo';
  credit: string;
  license: string;
  sourceUrl?: string;
  isOpening?: boolean;
  isClosing?: boolean;
}

export interface TimelineEntry {
  shot: ShotItem;
  index: number;
  startSec: number;
  endSec: number;
}

export interface ChapterMeta {
  id: ChapterId;
  indexLabel: string;
  titleCn: string;
  titleEn: string;
  summary: string;
}

export const CAMERA_MOVE_LABELS: Record<CameraMove, string> = {
  zoom_in: '缓推聚焦',
  zoom_in_center: '纵深缓推',
  zoom_out: '缓拉全景',
  pan_right: '向右横移',
  pan_left: '向左横移',
};

export const MIN_SHOT_DURATION = 4;
export const MAX_SHOT_DURATION = 25;
export const TARGET_TOTAL_DURATION = 180;

export function formatTimecode(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const totalSec = Math.floor(safe);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function computeTimeline(shots: ShotItem[]): {
  entries: TimelineEntry[];
  totalDurationSec: number;
} {
  let cursor = 0;
  const entries: TimelineEntry[] = shots.map((shot, index) => {
    const startSec = cursor;
    const endSec = cursor + shot.durationSec;
    cursor = endSec;
    return { shot, index, startSec, endSec };
  });
  return { entries, totalDurationSec: cursor };
}

export function getShotAtTime(
  entries: TimelineEntry[],
  timeSec: number
): {
  entry: TimelineEntry | null;
  progress: number;
  nextEntry: TimelineEntry | null;
  localTime: number;
} {
  if (entries.length === 0) {
    return { entry: null, progress: 0, nextEntry: null, localTime: 0 };
  }
  const safeTime = Math.max(0, timeSec);
  const last = entries[entries.length - 1];
  if (safeTime >= last.endSec) {
    return {
      entry: last,
      progress: 1,
      nextEntry: null,
      localTime: last.shot.durationSec,
    };
  }
  const idx = entries.findIndex((e) => safeTime >= e.startSec && safeTime < e.endSec);
  const resolvedIdx = idx >= 0 ? idx : 0;
  const entry = entries[resolvedIdx];
  const localTime = Math.max(0, safeTime - entry.startSec);
  const progress =
    entry.shot.durationSec > 0
      ? Math.min(1, Math.max(0, localTime / entry.shot.durationSec))
      : 0;
  const nextEntry = resolvedIdx + 1 < entries.length ? entries[resolvedIdx + 1] : null;
  return { entry, progress, nextEntry, localTime };
}

export function reorderShots(
  shots: ShotItem[],
  fromIndex: number,
  toIndex: number
): ShotItem[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= shots.length ||
    toIndex >= shots.length ||
    fromIndex === toIndex
  ) {
    return shots;
  }
  const next = shots.slice();
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function updateShotDuration(
  shots: ShotItem[],
  shotId: string,
  deltaSec: number
): ShotItem[] {
  return shots.map((shot) => {
    if (shot.id !== shotId) return shot;
    const clamped = Math.min(
      MAX_SHOT_DURATION,
      Math.max(MIN_SHOT_DURATION, Math.round(shot.durationSec + deltaSec))
    );
    return { ...shot, durationSec: clamped };
  });
}

export function fitShotsToTargetDuration(
  shots: ShotItem[],
  targetSec: number = TARGET_TOTAL_DURATION
): ShotItem[] {
  if (shots.length === 0) return shots;
  const currentTotal = shots.reduce((sum, s) => sum + s.durationSec, 0);
  if (currentTotal <= 0) return shots;

  const rawScaled = shots.map((s) =>
    Math.max(MIN_SHOT_DURATION, Math.min(MAX_SHOT_DURATION, Math.round((s.durationSec / currentTotal) * targetSec)))
  );

  let diff = targetSec - rawScaled.reduce((sum, v) => sum + v, 0);
  let cursor = 0;
  let guard = 0;
  while (diff !== 0 && guard < 1000) {
    const i = cursor % rawScaled.length;
    if (diff > 0 && rawScaled[i] < MAX_SHOT_DURATION) {
      rawScaled[i] += 1;
      diff -= 1;
    } else if (diff < 0 && rawScaled[i] > MIN_SHOT_DURATION) {
      rawScaled[i] -= 1;
      diff += 1;
    }
    cursor += 1;
    guard += 1;
  }

  return shots.map((shot, idx) => ({ ...shot, durationSec: rawScaled[idx] }));
}

export function computeKenBurnsTransform(
  move: CameraMove,
  progress: number
): { scale: number; offsetXRatio: number; offsetYRatio: number } {
  const t = Math.min(1, Math.max(0, progress));
  switch (move) {
    case 'zoom_in':
      return { scale: 1.0 + 0.1 * t, offsetXRatio: 0, offsetYRatio: 0 };
    case 'zoom_in_center':
      return { scale: 1.0 + 0.12 * t, offsetXRatio: 0, offsetYRatio: 0.02 * t };
    case 'zoom_out':
      return { scale: 1.1 - 0.1 * t, offsetXRatio: 0, offsetYRatio: 0 };
    case 'pan_right':
      return { scale: 1.1, offsetXRatio: -0.04 + 0.08 * t, offsetYRatio: 0 };
    case 'pan_left':
      return { scale: 1.1, offsetXRatio: 0.04 - 0.08 * t, offsetYRatio: 0 };
    default:
      return { scale: 1.0, offsetXRatio: 0, offsetYRatio: 0 };
  }
}

export function getChapterStartSec(
  entries: TimelineEntry[],
  chapter: ChapterId
): number {
  const found = entries.find((e) => e.shot.chapter === chapter);
  return found ? found.startSec : 0;
}
