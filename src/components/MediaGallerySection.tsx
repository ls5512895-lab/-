import { ExternalLink } from 'lucide-react';
import { EXTRA_MEDIA, MASTER_SHOTS } from '../data/weihaiShots';
import type { ShotItem } from '../utils/timeline';

interface MediaGallerySectionProps {
  onInspectShot: (shot: ShotItem) => void;
}

export function MediaGallerySection({
  onInspectShot,
}: MediaGallerySectionProps) {
  const realWikimediaMaster = MASTER_SHOTS.filter(
    (s) => s.sourceType === 'wikimedia'
  );
  const editorialPlates = MASTER_SHOTS.filter(
    (s) => s.sourceType === 'editorial_photo'
  );

  return (
    <section
      id="gallery"
      className="mx-auto max-w-[1360px] scroll-mt-16 border-t border-[var(--border-hairline)] px-5 py-14 sm:px-8"
    >
      <div className="max-w-2xl">
        <p className="mb-2 text-xs tracking-[0.2em] text-slate-400">
          写实来源与版权署名
        </p>
        <h2 className="font-display-serif text-2xl font-bold tracking-[0.03em] text-white sm:text-3xl">
          实景素材库
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          所有画面均已本地打包为无水印高清横屏素材，避免网络波动导致播放中断。其中 20 幅实景照片采自 Wikimedia Commons 开放版权图库，6 幅高清航拍级写实风景用于补充成山头晨曦、火炬八街与千里山海公路等代表性机位。
        </p>
      </div>

      {/* Bonus Wikimedia Shots Ready for Custom Cut */}
      <div className="mt-10">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h3 className="text-base font-medium text-white">
            备选实景素材（8 幅）
          </h3>
          <span className="text-xs text-slate-400">
            可在下方剪辑台中一键加入自定义成片
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {EXTRA_MEDIA.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onInspectShot(item)}
              className="group flex flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
            >
              <div className="aspect-[16/10] w-full overflow-hidden rounded-md bg-[#11161E]">
                <img
                  src={item.imageSrc}
                  alt={item.titleCn}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                />
              </div>
              <span className="mt-2 text-sm font-medium text-slate-100">
                {item.titleCn}
              </span>
              <span className="mt-0.5 text-xs text-slate-500">
                {item.credit.split(' · ')[0]} · {item.license}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Attribution Table */}
      <div className="mt-12 overflow-x-auto border-t border-[var(--border-hairline)] pt-8">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h3 className="text-base font-medium text-white">
            成片素材来源清单
          </h3>
          <span className="text-xs text-slate-400">
            实景摄影 {realWikimediaMaster.length} 幅 · 航拍级写实{' '}
            {editorialPlates.length} 幅
          </span>
        </div>

        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="border-b border-[var(--border-hairline)] text-xs text-slate-400">
            <tr>
              <th className="py-2.5 pr-4 font-medium">镜头</th>
              <th className="py-2.5 pr-4 font-medium">景致名称</th>
              <th className="py-2.5 pr-4 font-medium">来源与作者</th>
              <th className="py-2.5 pr-4 font-medium">授权协议</th>
              <th className="py-2.5 font-medium text-right">原始档案</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)] text-slate-300">
            {MASTER_SHOTS.map((shot, idx) => (
              <tr key={shot.id} className="hover:bg-white/[0.02]">
                <td className="font-timecode py-2.5 pr-4 text-xs text-slate-400">
                  {String(idx + 1).padStart(2, '0')}
                </td>
                <td className="py-2.5 pr-4 text-white">{shot.titleCn}</td>
                <td className="py-2.5 pr-4 text-slate-400">{shot.credit}</td>
                <td className="py-2.5 pr-4 text-xs text-slate-400">
                  {shot.license}
                </td>
                <td className="py-2.5 text-right">
                  {shot.sourceUrl ? (
                    <a
                      href={shot.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-[#60A5FA] hover:text-[#93C5FD]"
                    >
                      <span>查看出处</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="text-xs text-slate-500">本地写实原片</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
