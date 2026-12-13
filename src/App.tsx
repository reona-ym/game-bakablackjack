import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GameOverModal } from './components/GameOverModal';
import { PlayingCard } from './components/PlayingCard';
import { RulesModal } from './components/RulesModal';
import {
  calculateHandTotal,
  canDrawMore,
  countMatchResults,
  createShuffledDeck,
  dealInitialRoundHands,
  determineRoundWinner,
  loadCareerStats,
  OVER_LIMIT,
  TOTAL_DECK_SIZE,
  updateCareerStatsAfterMatch,
} from './game/engine';
import { soundFX } from './game/sound';
import type {
  Card,
  CareerStats,
  GameState,
  PaceMode,
  RoundRecord,
  RoundWinner,
  TurnPhase,
} from './game/types';

const TABLE_FELT_URL = '/src/assets/images/game_card_table_felt_1797081285112.jpg';

const SAMPLE_PREVIEW_CARDS: Card[] = [
  { id: 'preview-a1', suit: 'spades', rank: 1 },
  { id: 'preview-k', suit: 'hearts', rank: 13 },
  { id: 'preview-a2', suit: 'diamonds', rank: 1 },
];

export default function App() {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [deck, setDeck] = useState<Card[]>([]);
  const [roundNumber, setRoundNumber] = useState(1);
  const [playerCards, setPlayerCards] = useState<Card[]>([]);
  const [cpuCards, setCpuCards] = useState<Card[]>([]);
  const [turnPhase, setTurnPhase] = useState<TurnPhase>('PLAYER_TURN');
  const [playerStood, setPlayerStood] = useState(false);
  const [cpuStood, setCpuStood] = useState(false);
  const [history, setHistory] = useState<RoundRecord[]>([]);
  const [paceMode, setPaceMode] = useState<PaceMode>('normal');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const [careerStats, setCareerStats] = useState<CareerStats>(() => loadCareerStats());
  const [tableImgFailed, setTableImgFailed] = useState(false);

  const timerRef = useRef<number | null>(null);
  const matchRecordedRef = useRef(false);

  const clearPendingTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    soundFX.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    return () => clearPendingTimer();
  }, [clearPendingTimer]);

  const playerTotal = useMemo(() => calculateHandTotal(playerCards), [playerCards]);
  const cpuTotal = useMemo(() => calculateHandTotal(cpuCards), [cpuCards]);
  const matchCounts = useMemo(() => countMatchResults(history), [history]);

  const playerOver = playerTotal > OVER_LIMIT;
  const cpuOver = cpuTotal > OVER_LIMIT;
  const playerCanDraw =
    gameState === 'PLAYING' &&
    turnPhase === 'PLAYER_TURN' &&
    !playerStood &&
    canDrawMore(playerCards, deck.length);

  const latestRound = history.length > 0 ? history[history.length - 1] : null;

  const finalizeRound = useCallback(
    (
      finalPlayerCards: Card[],
      finalCpuCards: Card[],
      remainingDeck: Card[],
      currentRound: number
    ) => {
      clearPendingTimer();
      const pTotal = calculateHandTotal(finalPlayerCards);
      const cTotal = calculateHandTotal(finalCpuCards);
      const winner = determineRoundWinner(pTotal, cTotal);
      const endedByDeckEmpty = remainingDeck.length === 0;

      const record: RoundRecord = {
        roundNumber: currentRound,
        playerCards: finalPlayerCards,
        cpuCards: finalCpuCards,
        playerTotal: pTotal,
        cpuTotal: cTotal,
        winner,
        endedByDeckEmpty,
      };

      setHistory((prev) => [...prev, record]);
      setTurnPhase('ROUND_END');
      setGameState('ROUND_SUMMARY');

      if (winner === 'PLAYER') soundFX.playRoundWin();
      else if (winner === 'CPU') soundFX.playRoundLose();
      else soundFX.playRoundDraw();
    },
    [clearPendingTimer]
  );

  const startRoundFromDeck = useCallback(
    (sourceDeck: Card[], nextRoundNum: number) => {
      clearPendingTimer();
      const { playerCards: pCards, cpuCards: cCards, remainingDeck } =
        dealInitialRoundHands(sourceDeck);

      setDeck(remainingDeck);
      setPlayerCards(pCards);
      setCpuCards(cCards);
      setPlayerStood(false);
      setCpuStood(false);
      setRoundNumber(nextRoundNum);

      soundFX.playCardDeal();

      const pCan = canDrawMore(pCards, remainingDeck.length);
      const cCan = canDrawMore(cCards, remainingDeck.length);

      if (!pCan && !cCan) {
        finalizeRound(pCards, cCards, remainingDeck, nextRoundNum);
      } else if (pCan) {
        setTurnPhase('PLAYER_TURN');
        setGameState('PLAYING');
      } else {
        setTurnPhase('CPU_TURN');
        setGameState('PLAYING');
      }
    },
    [clearPendingTimer, finalizeRound]
  );

  const startNewMatch = useCallback(() => {
    clearPendingTimer();
    matchRecordedRef.current = false;
    const freshDeck = createShuffledDeck();
    setHistory([]);
    startRoundFromDeck(freshDeck, 1);
  }, [clearPendingTimer, startRoundFromDeck]);

  const handlePlayerDraw = useCallback(() => {
    if (gameState !== 'PLAYING' || turnPhase !== 'PLAYER_TURN' || playerStood) return;
    if (!canDrawMore(playerCards, deck.length)) return;

    const [drawn, ...nextDeck] = deck;
    if (!drawn) return;

    const nextPlayerCards = [...playerCards, { ...drawn, owner: 'player' as const }];
    const nextPlayerTotal = calculateHandTotal(nextPlayerCards);

    setDeck(nextDeck);
    setPlayerCards(nextPlayerCards);
    soundFX.playCardDeal();

    if (nextPlayerTotal > OVER_LIMIT) {
      soundFX.playLockOver21();
    }

    const pCan = !playerStood && canDrawMore(nextPlayerCards, nextDeck.length);
    const cCan = !cpuStood && canDrawMore(cpuCards, nextDeck.length);

    if (!pCan && !cCan) {
      finalizeRound(nextPlayerCards, cpuCards, nextDeck, roundNumber);
    } else if (cCan) {
      setTurnPhase('CPU_TURN');
    } else {
      setTurnPhase('PLAYER_TURN');
    }
  }, [
    cpuCards,
    cpuStood,
    deck,
    finalizeRound,
    gameState,
    playerCards,
    playerStood,
    roundNumber,
    turnPhase,
  ]);

  const handlePlayerStand = useCallback(() => {
    if (gameState !== 'PLAYING' || turnPhase !== 'PLAYER_TURN' || playerStood) return;
    if (playerTotal > OVER_LIMIT) return;

    setPlayerStood(true);
    soundFX.playStand();

    const cCan = !cpuStood && canDrawMore(cpuCards, deck.length);
    if (!cCan) {
      finalizeRound(playerCards, cpuCards, deck, roundNumber);
    } else {
      setTurnPhase('CPU_TURN');
    }
  }, [
    cpuCards,
    cpuStood,
    deck,
    finalizeRound,
    gameState,
    playerCards,
    playerStood,
    playerTotal,
    roundNumber,
    turnPhase,
  ]);

  // CPU Turn Stepper
  useEffect(() => {
    if (gameState !== 'PLAYING') return;

    if (turnPhase === 'CPU_TURN') {
      const delay = paceMode === 'fast' ? 190 : 420;
      timerRef.current = window.setTimeout(() => {
        if (playerStood && cpuTotal > playerTotal) {
          setCpuStood(true);
          soundFX.playStand();
          finalizeRound(playerCards, cpuCards, deck, roundNumber);
          return;
        }

        if (cpuStood || !canDrawMore(cpuCards, deck.length)) {
          const pCan = !playerStood && canDrawMore(playerCards, deck.length);
          if (pCan) {
            setTurnPhase('PLAYER_TURN');
          } else {
            finalizeRound(playerCards, cpuCards, deck, roundNumber);
          }
          return;
        }

        const [drawn, ...nextDeck] = deck;
        if (!drawn) return;

        const nextCpuCards = [...cpuCards, { ...drawn, owner: 'cpu' as const }];
        const nextCpuTotal = calculateHandTotal(nextCpuCards);

        setDeck(nextDeck);
        setCpuCards(nextCpuCards);
        soundFX.playCardDeal();

        if (nextCpuTotal > OVER_LIMIT) {
          soundFX.playLockOver21();
        }

        if (playerStood && nextCpuTotal > playerTotal) {
          if (nextCpuTotal <= OVER_LIMIT) {
            setCpuStood(true);
          }
          finalizeRound(playerCards, nextCpuCards, nextDeck, roundNumber);
          return;
        }

        const pCan = !playerStood && canDrawMore(playerCards, nextDeck.length);
        const cCan = !cpuStood && canDrawMore(nextCpuCards, nextDeck.length);

        if (!pCan && !cCan) {
          finalizeRound(playerCards, nextCpuCards, nextDeck, roundNumber);
        } else if (pCan) {
          setTurnPhase('PLAYER_TURN');
        } else {
          setTurnPhase('CPU_TURN');
        }
      }, delay);

      return () => clearPendingTimer();
    }
  }, [
    clearPendingTimer,
    cpuCards,
    cpuStood,
    cpuTotal,
    deck,
    finalizeRound,
    gameState,
    paceMode,
    playerCards,
    playerStood,
    playerTotal,
    roundNumber,
    turnPhase,
  ]);

  const handleOpenGameOver = useCallback(() => {
    if (!matchRecordedRef.current) {
      matchRecordedRef.current = true;
      const { playerWins, cpuWins } = countMatchResults(history);
      const matchWinner: RoundWinner =
        playerWins > cpuWins ? 'PLAYER' : cpuWins > playerWins ? 'CPU' : 'DRAW';
      const maxPlayerHand = history.reduce((m, r) => Math.max(m, r.playerTotal), 0);
      const nextStats = updateCareerStatsAfterMatch(
        careerStats,
        matchWinner,
        maxPlayerHand
      );
      setCareerStats(nextStats);
      if (matchWinner === 'PLAYER') {
        soundFX.playMatchWin();
      }
    }
    setGameState('GAME_OVER');
  }, [careerStats, history]);

  const handleNextStep = useCallback(() => {
    if (gameState !== 'ROUND_SUMMARY') return;
    if (deck.length === 0) {
      handleOpenGameOver();
    } else {
      startRoundFromDeck(deck, roundNumber + 1);
    }
  }, [deck, gameState, handleOpenGameOver, roundNumber, startRoundFromDeck]);

  const handleReturnTitle = useCallback(() => {
    clearPendingTimer();
    setGameState('TITLE_MENU');
  }, [clearPendingTimer]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isRulesOpen) return;
      if (e.code === 'Space' || e.code === 'Enter') {
        if (
          document.activeElement instanceof HTMLButtonElement ||
          document.activeElement instanceof HTMLAnchorElement
        ) {
          return;
        }
        if (gameState === 'PLAYING' && turnPhase === 'PLAYER_TURN' && playerCanDraw) {
          e.preventDefault();
          handlePlayerDraw();
        } else if (gameState === 'ROUND_SUMMARY') {
          e.preventDefault();
          handleNextStep();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    gameState,
    handleNextStep,
    handlePlayerDraw,
    isRulesOpen,
    playerCanDraw,
    turnPhase,
  ]);

  const playerMeterPct = Math.min(100, Math.round((playerTotal / 32) * 100));
  const thresholdPct = Math.round((OVER_LIMIT / 32) * 100);

  return (
    <div className="felt-fallback relative flex min-h-dvh flex-col overflow-x-hidden text-[#F8FAFC]">
      {/* Table Felt Surface Background */}
      {!tableImgFailed && (
        <img
          src={TABLE_FELT_URL}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setTableImgFailed(true)}
          className="pointer-events-none fixed inset-0 h-full w-full object-cover opacity-55"
        />
      )}
      <div
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_center,rgba(6,40,24,0.28)_0%,rgba(4,22,13,0.84)_100%)]"
        aria-hidden="true"
      />

      {/* Compact Top Header */}
      <header className="relative z-20 border-b border-white/10 bg-[#051B11]/85 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-1.5 sm:gap-8 sm:px-6 sm:py-2.5">
          <button
            type="button"
            onClick={handleReturnTitle}
            className="font-display text-left text-sm font-bold tracking-tight text-amber-300 transition-colors hover:text-amber-200 sm:text-lg whitespace-nowrap shrink-0"
          >
            バカブラックジャック
          </button>

          {gameState !== 'TITLE_MENU' ? (
            <div className="hidden md:flex items-center gap-3 text-xs text-slate-200 tabular-nums">
              <span className="font-medium text-white">R{roundNumber}</span>
              <span aria-hidden="true" className="text-slate-500">
                ·
              </span>
              <span>
                山札 <strong className="font-mono text-amber-300">{deck.length}</strong>/{TOTAL_DECK_SIZE}
              </span>
              <span aria-hidden="true" className="text-slate-500">
                ·
              </span>
              <span>
                <strong className="font-mono text-emerald-300">{matchCounts.playerWins}勝</strong>{' '}
                <strong className="font-mono text-rose-300">{matchCounts.cpuWins}敗</strong>
                {matchCounts.draws > 0 && (
                  <span className="text-slate-300"> {matchCounts.draws}分</span>
                )}
              </span>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-3 text-xs text-slate-300">
              <span>52枚1デッキ</span>
              <span aria-hidden="true" className="text-slate-500">
                ·
              </span>
              <span>CPU 1on1</span>
              <span aria-hidden="true" className="text-slate-500">
                ·
              </span>
              <span>21超えOK</span>
            </div>
          )}

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsRulesOpen(true)}
              className="flex min-h-10 items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-slate-100 transition-colors hover:bg-white/15 sm:px-3 sm:text-xs whitespace-nowrap shrink-0"
            >
              <BookOpen className="h-3.5 w-3.5 text-amber-300" />
              ルール
            </button>
            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              aria-label={soundEnabled ? '効果音をオフにする' : '効果音をオンにする'}
              className="flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-white/15 bg-white/5 px-2 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:bg-white/15 whitespace-nowrap shrink-0"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-emerald-300" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-400" />
              )}
            </button>
            {gameState !== 'TITLE_MENU' && (
              <button
                type="button"
                onClick={startNewMatch}
                className="flex min-h-10 items-center gap-1 rounded-lg border border-amber-300/30 bg-amber-400/15 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200 transition-colors hover:bg-amber-400/25 sm:px-3 sm:text-xs whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                最初から
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Viewport */}
      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-between px-3 py-2 sm:justify-center sm:px-6 sm:py-5">
        {gameState === 'TITLE_MENU' ? (
          /* COMPACT TITLE SCREEN (Fits 1 Mobile Screen) */
          <section className="my-auto grid grid-cols-1 items-stretch gap-3 sm:gap-6 lg:grid-cols-12">
            <div className="flex flex-col justify-between rounded-xl border border-white/15 bg-[#062214]/88 p-4 shadow-2xl sm:rounded-2xl sm:p-7 lg:col-span-7">
              <div>
                <p className="text-[10px] font-semibold tracking-wider text-amber-300 sm:text-xs">
                  1 ON 1 カードバトル
                </p>
                <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-white [text-wrap:balance] sm:text-4xl">
                  バカブラックジャック
                </h1>

                <ul className="mt-3 space-y-1.5 border-t border-white/10 pt-3 text-xs text-slate-200 sm:mt-5 sm:space-y-2 sm:pt-4 sm:text-sm">
                  <li>
                    <span className="font-mono font-bold text-amber-300">01.</span>{' '}
                    21超えOK・合計が大きい方が勝ち（21以下は途中で降りることも可）
                  </li>
                  <li>
                    <span className="font-mono font-bold text-amber-300">02.</span>{' '}
                    A＝11固定 / J・Q・K＝10（ジョーカーなし52枚）
                  </li>
                  <li>
                    <span className="font-mono font-bold text-amber-300">03.</span>{' '}
                    山札を引き切った時点で勝利数が多い方が勝者
                  </li>
                </ul>
              </div>

              <div className="mt-4 flex flex-col gap-2.5 border-t border-white/10 pt-3 sm:mt-6 sm:flex-row sm:items-center sm:justify-between sm:pt-5">
                <div className="flex items-center justify-between gap-2 sm:justify-start">
                  <span className="text-[11px] font-medium text-slate-300 sm:text-xs">
                    CPUテンポ
                  </span>
                  <div className="flex items-center gap-1 rounded-lg bg-black/35 p-0.5">
                    <button
                      type="button"
                      onClick={() => setPaceMode('normal')}
                      className={`min-h-8 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors sm:text-xs whitespace-nowrap shrink-0 ${
                        paceMode === 'normal'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      標準
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaceMode('fast')}
                      className={`min-h-8 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors sm:text-xs whitespace-nowrap shrink-0 ${
                        paceMode === 'fast'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      高速
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={startNewMatch}
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-6 py-2.5 text-sm font-bold text-slate-950 shadow-lg transition-colors hover:bg-amber-300 sm:w-auto sm:text-base whitespace-nowrap shrink-0"
                >
                  <Play className="h-4 w-4 fill-current" />
                  対戦スタート
                </button>
              </div>
            </div>

            {/* Right: Card Preview (with Custom Back) + Compact Career Stats */}
            <div className="flex flex-col justify-between rounded-xl border border-white/15 bg-[#062214]/88 p-4 shadow-2xl sm:rounded-2xl sm:p-7 lg:col-span-5">
              <div>
                <div className="flex items-center justify-between text-[11px] text-slate-300 sm:text-xs">
                  <span className="font-bold text-amber-300">カード例（最高打点）</span>
                  <span className="font-mono text-amber-200 tabular-nums">11+10+11 = 32</span>
                </div>

                <div className="mt-2.5 flex items-center justify-center gap-2 sm:mt-4 sm:gap-3">
                  <PlayingCard faceDown size="xs" className="sm:hidden" />
                  <PlayingCard faceDown size="md" className="hidden sm:flex" />
                  {SAMPLE_PREVIEW_CARDS.map((card) => (
                    <div key={card.id}>
                      <PlayingCard card={card} size="xs" className="sm:hidden" />
                      <PlayingCard card={card} size="md" className="hidden sm:flex" />
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-3 border-t border-white/10 pt-3 sm:mt-5 sm:pt-4">
                <div className="flex items-center justify-between text-[11px] text-slate-300">
                  <span className="font-bold">通算戦績</span>
                  <span className="text-slate-400 tabular-nums">
                    {careerStats.matchesPlayed} 試合
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-black/25 px-2 py-1.5 sm:py-2">
                    <div className="text-[10px] text-slate-400">通算勝</div>
                    <div className="font-mono text-sm font-bold text-emerald-300 tabular-nums sm:text-base">
                      {careerStats.matchesWon}
                    </div>
                  </div>
                  <div className="rounded-lg bg-black/25 px-2 py-1.5 sm:py-2">
                    <div className="text-[10px] text-slate-400">最高点</div>
                    <div className="font-mono text-sm font-bold text-amber-300 tabular-nums sm:text-base">
                      {careerStats.highestHand > 0 ? careerStats.highestHand : '—'}
                    </div>
                  </div>
                  <div className="rounded-lg bg-black/25 px-2 py-1.5 sm:py-2">
                    <div className="text-[10px] text-slate-400">最多連勝</div>
                    <div className="font-mono text-sm font-bold text-white tabular-nums sm:text-base">
                      {careerStats.bestStreak}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : (
          /* ACTIVE CARD TABLE (Fits 1 Mobile Screen) */
          <div className="flex flex-1 flex-col justify-between gap-2 sm:gap-3.5">
            {/* Mobile Compact HUD */}
            <div className="flex items-center justify-between rounded-lg border border-white/10 bg-black/35 px-3 py-1 text-[11px] text-slate-200 md:hidden tabular-nums">
              <span>R{roundNumber}</span>
              <span>
                山札 <strong className="font-mono text-amber-300">{deck.length}</strong>/{TOTAL_DECK_SIZE}
              </span>
              <span>
                <strong className="text-emerald-300">{matchCounts.playerWins}勝</strong> -{' '}
                <strong className="text-rose-300">{matchCounts.cpuWins}敗</strong>
                {matchCounts.draws > 0 ? ` ${matchCounts.draws}分` : ''}
              </span>
            </div>

            {/* TOP ZONE: CPU HAND */}
            <section
              aria-label="CPUの手札"
              className="rounded-xl border border-white/10 bg-[#051E12]/78 px-3 py-1.5 sm:rounded-2xl sm:px-5 sm:py-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-200 sm:text-sm">CPU</span>
                  <span aria-hidden="true" className="text-slate-500">
                    ·
                  </span>
                  <span className="text-[11px] text-slate-300 sm:text-xs">
                    {gameState === 'PLAYING' && turnPhase === 'CPU_TURN'
                      ? 'ドロー中...'
                      : cpuStood
                        ? 'スタンド・確定'
                        : cpuOver
                          ? '21超過・停止'
                          : deck.length === 0
                            ? '確定'
                            : '待機中'}
                  </span>
                </div>

                <div className="flex items-baseline gap-1.5 tabular-nums">
                  <span className="text-[11px] text-slate-400">合計</span>
                  <span
                    className={`font-mono text-lg font-bold sm:text-2xl ${
                      cpuOver ? 'text-amber-300' : 'text-white'
                    }`}
                  >
                    {cpuTotal}
                  </span>
                  <span className="text-[10px] text-slate-400 sm:text-xs">
                    ({cpuCards.length}枚)
                  </span>
                </div>
              </div>

              <div className="mt-1.5 flex items-center gap-1.5 overflow-x-auto py-1 sm:mt-2 sm:gap-2.5">
                {cpuCards.map((card) => (
                  <PlayingCard key={card.id} card={card} size="table" />
                ))}
              </div>
            </section>

            {/* CENTER ZONE: DECK + VERDICT */}
            <section className="grid grid-cols-[auto_1fr] items-center gap-2.5 sm:gap-4 lg:grid-cols-12">
              {/* Draw Deck Stack */}
              <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#051E12]/80 px-2.5 py-1.5 sm:px-4 sm:py-2.5 lg:col-span-3">
                {deck.length > 0 ? (
                  <button
                    type="button"
                    onClick={handlePlayerDraw}
                    disabled={!playerCanDraw}
                    aria-label="山札からカードを1枚引く"
                    className={`relative transition-transform duration-150 ${
                      playerCanDraw
                        ? 'cursor-pointer hover:-translate-y-0.5 active:translate-y-0'
                        : 'cursor-default opacity-90'
                    }`}
                  >
                    {deck.length > 6 && (
                      <div className="absolute top-1 left-1 h-[70px] w-12 rounded-md border border-amber-200/30 bg-[#5C0D16]" />
                    )}
                    <PlayingCard faceDown size="sm" className="relative z-10" />
                  </button>
                ) : (
                  <div className="flex h-[70px] w-12 items-center justify-center rounded-md border border-dashed border-white/25 text-[10px] text-slate-400">
                    0枚
                  </div>
                )}

                <div className="mt-1 font-mono text-[11px] font-bold text-amber-300 tabular-nums sm:text-xs">
                  残 {deck.length}枚
                </div>
              </div>

              {/* Center Turn Prompt / Round Verdict */}
              <div className="flex w-full max-w-[230px] flex-col items-center justify-center justify-self-center rounded-xl border border-amber-300/20 bg-[#04180E]/90 px-3 py-1.5 text-center shadow-lg sm:max-w-[340px] sm:px-4 sm:py-2.5 lg:col-span-6">
                {gameState === 'ROUND_SUMMARY' && latestRound ? (
                  <div className="flex w-full flex-col items-center">
                    <div className="text-[10px] font-semibold text-slate-300 sm:text-xs">
                      {latestRound.endedByDeckEmpty
                        ? `R${latestRound.roundNumber} 最終勝負（山札0枚）`
                        : `R${latestRound.roundNumber} 結果`}
                    </div>

                    <div
                      className={`mt-0.5 font-display text-lg font-bold sm:text-2xl ${
                        latestRound.winner === 'PLAYER'
                          ? 'text-emerald-300'
                          : latestRound.winner === 'CPU'
                            ? 'text-rose-300'
                            : 'text-amber-300'
                      }`}
                    >
                      {latestRound.winner === 'PLAYER'
                        ? 'あなたの勝ち！'
                        : latestRound.winner === 'CPU'
                          ? 'CPUの勝ち'
                          : '引き分け'}
                    </div>

                    <div className="mt-0.5 flex items-center justify-center gap-3 font-mono text-xs text-slate-200 tabular-nums sm:text-sm">
                      <span>
                        あなた <strong className="text-sm text-white sm:text-lg">{latestRound.playerTotal}</strong>
                      </span>
                      <span className="text-slate-500">vs</span>
                      <span>
                        CPU <strong className="text-sm text-white sm:text-lg">{latestRound.cpuTotal}</strong>
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleNextStep}
                      className="mt-2 min-h-10 rounded-lg bg-amber-400 px-5 py-1.5 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-300 sm:mt-3 sm:text-sm whitespace-nowrap shrink-0"
                    >
                      {deck.length === 0 ? '最終結果を見る' : '次のラウンドへ'}
                    </button>
                  </div>
                ) : (
                  <div className="w-full">
                    <div className="text-xs font-bold text-amber-300 sm:text-sm">
                      {turnPhase === 'PLAYER_TURN' ? 'あなたのターン' : 'CPUのターン'}
                    </div>
                    <div className="mt-1 flex items-center justify-center gap-4 font-mono text-xs tabular-nums sm:mt-2 sm:text-sm">
                      <span className="text-slate-300">
                        あなた <strong className="text-base text-emerald-300 sm:text-lg">{playerTotal}</strong>
                      </span>
                      <span className="text-slate-500">vs</span>
                      <span className="text-slate-300">
                        CPU <strong className="text-base text-rose-300 sm:text-lg">{cpuTotal}</strong>
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Desktop Side Legend & History */}
              <div className="hidden rounded-xl border border-white/10 bg-[#051E12]/80 px-4 py-3 lg:col-span-3 lg:block">
                <div className="text-[11px] font-bold text-amber-300">A=11 / J・Q・K=10</div>
                <div className="mt-0.5 text-[11px] text-slate-300">22以上でストップ</div>
                {history.length > 0 && (
                  <div className="mt-2 space-y-0.5 border-t border-white/10 pt-2 text-[11px] tabular-nums">
                    {history.slice(-3).map((r) => (
                      <div key={r.roundNumber} className="flex items-center justify-between">
                        <span className="font-mono text-slate-400">R{r.roundNumber}</span>
                        <span className="font-mono text-slate-200">
                          {r.playerTotal}-{r.cpuTotal}
                        </span>
                        <span
                          className={`font-bold ${
                            r.winner === 'PLAYER'
                              ? 'text-emerald-300'
                              : r.winner === 'CPU'
                                ? 'text-rose-300'
                                : 'text-slate-300'
                          }`}
                        >
                          {r.winner === 'PLAYER' ? '勝' : r.winner === 'CPU' ? '負' : '分'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* BOTTOM ZONE: PLAYER HAND & THUMB ACTION BAR */}
            <section
              aria-label="あなたの手札"
              className="rounded-xl border border-emerald-300/20 bg-[#051E12]/88 px-3 py-2 shadow-xl sm:rounded-2xl sm:px-5 sm:py-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-emerald-300 sm:text-sm">あなた</span>
                  <span aria-hidden="true" className="text-slate-500">
                    ·
                  </span>
                  <span
                    className={`text-[11px] font-semibold sm:text-xs ${
                      playerStood
                        ? 'text-sky-300'
                        : playerOver
                          ? 'text-amber-300'
                          : 'text-slate-200'
                    }`}
                  >
                    {playerStood
                      ? 'スタンド・確定'
                      : playerOver
                        ? '21超過・停止'
                        : `21まであと${OVER_LIMIT - playerTotal}`}
                  </span>
                </div>

                <div className="flex items-baseline gap-1.5 tabular-nums">
                  <span className="text-[11px] text-slate-400">合計</span>
                  <span
                    className={`font-mono text-lg font-bold sm:text-2xl ${
                      playerOver ? 'text-amber-300' : 'text-emerald-300'
                    }`}
                  >
                    {playerTotal}
                  </span>
                  <span className="text-[10px] text-slate-400 sm:text-xs">
                    ({playerCards.length}枚)
                  </span>
                </div>
              </div>

              {/* 21 Threshold Bar */}
              <div className="relative mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-black/40">
                <div
                  className={`h-full transition-all duration-200 ${
                    playerOver ? 'bg-amber-400' : 'bg-emerald-400'
                  }`}
                  style={{ width: `${playerMeterPct}%` }}
                />
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-white/70"
                  style={{ left: `${thresholdPct}%` }}
                />
              </div>

              <div className="mt-2 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
                <div className="flex items-center gap-1.5 overflow-x-auto py-1 sm:gap-2.5">
                  {playerCards.map((card) => (
                    <PlayingCard key={card.id} card={card} size="table" />
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2 md:flex md:items-center shrink-0">
                  <button
                    type="button"
                    onClick={handlePlayerStand}
                    disabled={!playerCanDraw}
                    className={`flex min-h-11 items-center justify-center rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors sm:px-5 sm:text-sm whitespace-nowrap shrink-0 ${
                      playerCanDraw
                        ? 'border-white/25 bg-white/10 text-slate-100 hover:bg-white/20 active:translate-y-px'
                        : 'cursor-not-allowed border-white/10 bg-white/5 text-slate-500'
                    }`}
                  >
                    {playerStood ? 'スタンド済み' : 'ここで降りる'}
                  </button>

                  <button
                    type="button"
                    onClick={handlePlayerDraw}
                    disabled={!playerCanDraw}
                    className={`flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors sm:px-7 sm:text-sm whitespace-nowrap shrink-0 ${
                      playerCanDraw
                        ? 'bg-amber-400 text-slate-950 shadow-lg hover:bg-amber-300 active:translate-y-px'
                        : 'cursor-not-allowed bg-white/10 text-slate-400'
                    }`}
                  >
                    {playerStood
                      ? 'スタンド済み'
                      : playerOver
                        ? '21超過・引けません'
                        : deck.length === 0
                          ? '山札なし'
                          : turnPhase === 'CPU_TURN'
                            ? 'CPUのターン'
                            : 'カードを引く'}
                    {playerCanDraw && (
                      <span className="hidden rounded bg-black/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold sm:inline">
                        Space
                      </span>
                    )}
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>

      <RulesModal isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />

      {gameState === 'GAME_OVER' && (
        <GameOverModal
          history={history}
          onPlayAgain={startNewMatch}
          onReturnTitle={handleReturnTitle}
        />
      )}
    </div>
  );
}
