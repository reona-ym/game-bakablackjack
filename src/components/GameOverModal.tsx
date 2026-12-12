import { RotateCcw, Trophy } from 'lucide-react';
import { countMatchResults } from '../game/engine';
import type { RoundRecord, RoundWinner } from '../game/types';

interface GameOverModalProps {
  history: RoundRecord[];
  onPlayAgain: () => void;
  onReturnTitle: () => void;
}

export function GameOverModal({
  history,
  onPlayAgain,
  onReturnTitle,
}: GameOverModalProps) {
  const { playerWins, cpuWins, draws } = countMatchResults(history);

  const matchWinner: RoundWinner =
    playerWins > cpuWins ? 'PLAYER' : cpuWins > playerWins ? 'CPU' : 'DRAW';

  const maxPlayerHand = history.reduce((max, r) => Math.max(max, r.playerTotal), 0);
  const maxCpuHand = history.reduce((max, r) => Math.max(max, r.cpuTotal), 0);

  const headline =
    matchWinner === 'PLAYER'
      ? 'あなたの勝利！'
      : matchWinner === 'CPU'
        ? 'CPUの勝利'
        : '引き分け';

  const subtitle =
    matchWinner === 'PLAYER'
      ? '52枚の山札を引き切り、CPUに勝ち越しました。'
      : matchWinner === 'CPU'
        ? '52枚の山札を引き切りましたが、あと一歩及ばず。'
        : '52枚の山札を引き切り、まったくの互角で決着しました。';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-amber-300/30 bg-[#0A2E1D] text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="border-b border-white/10 bg-[#072115] px-6 py-5">
          <div className="flex items-center gap-3">
            <Trophy
              className={`h-7 w-7 shrink-0 ${
                matchWinner === 'PLAYER'
                  ? 'text-amber-400'
                  : matchWinner === 'CPU'
                    ? 'text-slate-400'
                    : 'text-emerald-400'
              }`}
            />
            <div>
              <h2 id="gameover-title" className="font-display text-2xl font-bold text-white">
                {headline}
              </h2>
              <p className="mt-0.5 text-sm text-slate-300">{subtitle}</p>
            </div>
          </div>

          {/* Summary Score Row */}
          <div className="mt-5 grid grid-cols-3 gap-4 border-t border-white/10 pt-4 text-center">
            <div>
              <div className="text-xs text-slate-400">あなた</div>
              <div className="mt-1 font-mono text-2xl font-bold text-emerald-300 tabular-nums">
                {playerWins}勝
              </div>
              <div className="mt-0.5 text-xs text-slate-400 tabular-nums">
                最高 {maxPlayerHand}
              </div>
            </div>
            <div className="border-x border-white/10">
              <div className="text-xs text-slate-400">引き分け</div>
              <div className="mt-1 font-mono text-2xl font-bold text-slate-200 tabular-nums">
                {draws}分
              </div>
              <div className="mt-0.5 text-xs text-slate-400 tabular-nums">
                全 {history.length} ラウンド
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">CPU</div>
              <div className="mt-1 font-mono text-2xl font-bold text-rose-300 tabular-nums">
                {cpuWins}勝
              </div>
              <div className="mt-0.5 text-xs text-slate-400 tabular-nums">
                最高 {maxCpuHand}
              </div>
            </div>
          </div>
        </div>

        {/* Round Breakdown Table */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <h3 className="mb-3 text-xs font-bold tracking-wider text-slate-400">
            ラウンド別スコア内訳
          </h3>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs text-slate-400">
                <th className="py-2 pr-3 font-medium">ラウンド</th>
                <th className="py-2 px-3 font-medium text-right">あなた</th>
                <th className="py-2 px-3 font-medium text-right">CPU</th>
                <th className="py-2 pl-3 font-medium text-right">結果</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {history.map((round) => (
                <tr key={round.roundNumber} className="hover:bg-white/5">
                  <td className="py-2.5 pr-3 font-mono text-slate-300 tabular-nums">
                    R{round.roundNumber}
                    {round.endedByDeckEmpty ? ' (最終)' : ''}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-white tabular-nums">
                    {round.playerTotal}
                    <span className="ml-1.5 text-xs font-normal text-slate-400">
                      ({round.playerCards.length}枚)
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-white tabular-nums">
                    {round.cpuTotal}
                    <span className="ml-1.5 text-xs font-normal text-slate-400">
                      ({round.cpuCards.length}枚)
                    </span>
                  </td>
                  <td
                    className={`py-2.5 pl-3 text-right font-bold whitespace-nowrap ${
                      round.winner === 'PLAYER'
                        ? 'text-emerald-300'
                        : round.winner === 'CPU'
                          ? 'text-rose-300'
                          : 'text-slate-300'
                    }`}
                  >
                    {round.winner === 'PLAYER'
                      ? '勝ち'
                      : round.winner === 'CPU'
                        ? '負け'
                        : '引分'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-white/10 bg-[#072115] px-6 py-4">
          <button
            type="button"
            onClick={onReturnTitle}
            className="min-h-10 rounded-lg border border-white/15 px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
          >
            タイトルへ戻る
          </button>
          <button
            type="button"
            onClick={onPlayAgain}
            className="flex min-h-10 items-center gap-2 rounded-lg bg-amber-400 px-5 py-2 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-300 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-4 w-4" />
            もう一戦遊ぶ
          </button>
        </div>
      </div>
    </div>
  );
}
