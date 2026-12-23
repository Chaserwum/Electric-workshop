import React, { useEffect } from 'react';
import { Keyboard, Smartphone, X, Zap } from 'lucide-react';

interface GuideModalProps {
  open: boolean;
  onClose: () => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({ open, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 sm:p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl rounded-t-3xl sm:rounded-2xl border-t sm:border border-slate-200 bg-white px-5 pt-2 pb-6 sm:p-6 shadow-xl space-y-5 max-h-[88dvh] overflow-y-auto pb-safe animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto my-2" />
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 id="guide-title" className="text-lg font-bold text-slate-900">
            電學工坊操作指南
          </h2>
          <button
            onClick={onClose}
            aria-label="關閉指南"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer -mr-2"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
          <div className="space-y-1.5">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-blue-700" />
              手機觸控與滑鼠雙端操作
            </h3>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>單指滑動佈線：</strong>選取下方「導線」工具，在方格上按住滑動即可自動串連直線、轉角與 T 字分岔節點。
              </li>
              <li>
                <strong>放置與旋轉元件：</strong>點選電池、燈泡、電阻或開關後輕點方格放置；點選已放置元件可按「旋轉 90°」調整方向或極性。
              </li>
              <li>
                <strong>輕點切換開關：</strong>直接點擊板上的「開關」元件即可即時切換 ON / OFF，觀察該迴路或支路的電流變化。
              </li>
              <li>
                <strong>移除元件：</strong>使用「移除工具」滑動擦除，或選取單一元件後按「移除」。有小鎖頭記號的元件為關卡固定設備。
              </li>
            </ul>
          </div>

          <div className="space-y-1.5">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-600" />
              如何判讀即時物理現象
            </h3>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>電流粒子流速：</strong>導線上的流動光點代表傳統電流方向（由＋流向－），流速越快代表電流安培數越大！
              </li>
              <li>
                <strong>紅框與診斷提示：</strong>若發生短路、燈泡燒毀、保險絲熔斷或電池極性相抵，系統會立即標出異常位置並提供物理引導與知識庫連結。
              </li>
              <li>
                <strong>星等與計分規則：</strong>依「關卡基礎分 ＋ 電路精簡加成 ＋ 首次驗證獎勵 － 提示使用扣分」計算，並在學習資料庫完成隨堂測驗賺取額外知識分。
              </li>
            </ul>
          </div>

          <div className="hidden sm:block space-y-1.5 rounded-xl bg-slate-50 border border-slate-200 p-3.5">
            <h3 className="font-bold text-slate-900 flex items-center gap-2 text-xs">
              <Keyboard className="w-4 h-4 text-slate-600" />
              電腦版快捷鍵
            </h3>
            <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
              <div>
                <kbd className="font-mono-tech rounded border border-slate-300 bg-white px-1.5 py-0.5 text-slate-900 mr-1.5">
                  R
                </kbd>
                旋轉選取元件 90°
              </div>
              <div>
                <kbd className="font-mono-tech rounded border border-slate-300 bg-white px-1.5 py-0.5 text-slate-900 mr-1.5">
                  Space
                </kbd>
                切換選取開關
              </div>
              <div>
                <kbd className="font-mono-tech rounded border border-slate-300 bg-white px-1.5 py-0.5 text-slate-900 mr-1.5">
                  Del
                </kbd>
                移除選取元件
              </div>
              <div>
                <kbd className="font-mono-tech rounded border border-slate-300 bg-white px-1.5 py-0.5 text-slate-900 mr-1.5">
                  Ctrl+Z
                </kbd>
                復原上一步
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            onClick={onClose}
            className="w-full sm:w-auto min-h-[44px] rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 cursor-pointer"
          >
            我瞭解了，開始實驗
          </button>
        </div>
      </div>
    </div>
  );
};
