import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeKenBurnsTransform,
  computeTimeline,
  fitShotsToTargetDuration,
  formatTimecode,
  getChapterStartSec,
  getShotAtTime,
  reorderShots,
  updateShotDuration,
  type ShotItem,
} from './timeline';

const sampleShots: ShotItem[] = [
  {
    id: 'a',
    chapter: 'dawn',
    titleCn: '成山头',
    titleEn: 'Chengshantou',
    caption: '晨曦',
    durationSec: 10,
    cameraMove: 'zoom_in',
    imageSrc: '/a.jpg',
    sourceType: 'wikimedia',
    credit: 'Author A',
    license: 'CC BY 3.0',
  },
  {
    id: 'b',
    chapter: 'landmarks',
    titleCn: '幸福门',
    titleEn: 'Happy Gate',
    caption: '地标',
    durationSec: 15,
    cameraMove: 'pan_right',
    imageSrc: '/b.jpg',
    sourceType: 'editorial_photo',
    credit: 'Weihai Studio',
    license: 'Editorial',
  },
  {
    id: 'c',
    chapter: 'ecology',
    titleCn: '天鹅湖',
    titleEn: 'Swan Lake',
    caption: '落日',
    durationSec: 20,
    cameraMove: 'zoom_out',
    imageSrc: '/c.jpg',
    sourceType: 'wikimedia',
    credit: 'Author C',
    license: 'CC BY 3.0',
  },
];

test('formatTimecode pads minutes and seconds accurately', () => {
  assert.equal(formatTimecode(0), '00:00');
  assert.equal(formatTimecode(9.9), '00:09');
  assert.equal(formatTimecode(65), '01:05');
  assert.equal(formatTimecode(180), '03:00');
  assert.equal(formatTimecode(-4), '00:00');
});

test('computeTimeline builds contiguous intervals and total duration', () => {
  const { entries, totalDurationSec } = computeTimeline(sampleShots);
  assert.equal(totalDurationSec, 45);
  assert.equal(entries[0].startSec, 0);
  assert.equal(entries[0].endSec, 10);
  assert.equal(entries[1].startSec, 10);
  assert.equal(entries[1].endSec, 25);
  assert.equal(entries[2].startSec, 25);
  assert.equal(entries[2].endSec, 45);
});

test('getShotAtTime resolves boundaries and next shot cleanly', () => {
  const { entries } = computeTimeline(sampleShots);
  const start = getShotAtTime(entries, 0);
  assert.equal(start.entry?.shot.id, 'a');
  assert.equal(start.progress, 0);
  assert.equal(start.nextEntry?.shot.id, 'b');

  const mid = getShotAtTime(entries, 17.5);
  assert.equal(mid.entry?.shot.id, 'b');
  assert.equal(mid.progress, 0.5);
  assert.equal(mid.nextEntry?.shot.id, 'c');

  const end = getShotAtTime(entries, 999);
  assert.equal(end.entry?.shot.id, 'c');
  assert.equal(end.progress, 1);
  assert.equal(end.nextEntry, null);
});

test('reorderShots moves items immutably and ignores invalid indices', () => {
  const moved = reorderShots(sampleShots, 0, 2);
  assert.deepEqual(moved.map((s) => s.id), ['b', 'c', 'a']);
  assert.deepEqual(sampleShots.map((s) => s.id), ['a', 'b', 'c']);
  assert.equal(reorderShots(sampleShots, -1, 1), sampleShots);
});

test('updateShotDuration clamps between 4s and 25s', () => {
  const lowered = updateShotDuration(sampleShots, 'a', -20);
  assert.equal(lowered[0].durationSec, 4);
  const raised = updateShotDuration(sampleShots, 'c', 20);
  assert.equal(raised[2].durationSec, 25);
});

test('fitShotsToTargetDuration hits exact requested total', () => {
  const expanded = Array.from({ length: 18 }, (_, i) => ({
    ...sampleShots[i % 3],
    id: `s${i + 1}`,
    durationSec: 8 + (i % 4),
  }));
  const fitted = fitShotsToTargetDuration(expanded, 180);
  const total = fitted.reduce((sum, s) => sum + s.durationSec, 0);
  assert.equal(total, 180);
});

test('computeKenBurnsTransform interpolates smoothly and clamps progress', () => {
  const ziStart = computeKenBurnsTransform('zoom_in', -0.5);
  const ziEnd = computeKenBurnsTransform('zoom_in', 1.5);
  assert.equal(ziStart.scale, 1.0);
  assert.equal(ziEnd.scale, 1.1);

  const prStart = computeKenBurnsTransform('pan_right', 0);
  const prEnd = computeKenBurnsTransform('pan_right', 1);
  assert.equal(prStart.offsetXRatio, -0.04);
  assert.equal(prEnd.offsetXRatio, 0.04);
});

test('getChapterStartSec locates chapter entry timestamp', () => {
  const { entries } = computeTimeline(sampleShots);
  assert.equal(getChapterStartSec(entries, 'dawn'), 0);
  assert.equal(getChapterStartSec(entries, 'landmarks'), 10);
  assert.equal(getChapterStartSec(entries, 'ecology'), 25);
  assert.equal(getChapterStartSec(entries, 'heritage'), 0);
});
