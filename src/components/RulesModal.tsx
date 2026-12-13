import { useEffect } from 'react';
import { X } from 'lucide-react';

interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function RulesModal({ isOpen, onClose }: RulesModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-modal-title"
    >
      <div
        className="w-full max-w-md rounded-xl border border-emerald-200/20 bg-[#0A2E1D] p-5 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h2 id="rules-modal-title" className="font-display text-base font-bold text-amber-300">
            ルール
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="ルールを閉じる"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ol className="mt-4 space-y-2.5 text-xs leading-relaxed text-slate-200">
          <li>
            <span className="font-bold text-amber-300">01. 21超えOK：</span>
            バーストなし。互いに引けなくなった時点の合計が大きい方が勝ち。
          </li>
          <li>
            <span className="font-bold text-amber-300">02. スタンド＆22以上で停止：</span>
            21以下ならカードを引くか「ここで降りる」を選べます。22以上になるとそれ以上引けません。
          </li>
          <li>
            <span className="font-bold text-amber-300">03. カード点数：</span>
            A(1)＝11固定、J/Q/K＝10、2〜10＝そのまま。ジョーカーなし52枚。
          </li>
          <li>
            <span className="font-bold text-amber-300">04. 山札切れ決着：</span>
            52枚を引き切ったら勝利数が多い方の勝ち。最終戦も数が大きい方が勝ち。
          </li>
        </ol>

        <div className="mt-5 flex justify-end border-t border-white/10 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-lg bg-amber-400 px-5 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-300 whitespace-nowrap shrink-0"
          >
            閉じる
          </button>
        </div>
      </div>
    </div>
  );
}
