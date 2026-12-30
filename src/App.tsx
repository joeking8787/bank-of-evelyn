import { type CSSProperties, type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { playSound } from './audio';
import { PiggyBankFigure } from './components/PiggyBankFigure';
import { SceneBackgroundSvg } from './components/SceneBackgroundSvg';
import {
  type AppState,
  CURRENCIES,
  CURRENCY_ORDER,
  type CurrencyCode,
  createDefaultState,
  fmtAgo,
  fmtMoney,
  loadState,
  saveState,
} from './types';

type GirlPose = 'stand' | 'deposit' | 'celebrate';
type GirlMotion = 'idle' | 'running' | 'depositing' | 'celebrate' | 'cheer';

const GIRL_SPRITE_SRC: Record<GirlPose, string> = {
  stand: '/assets/girl_stand.png',
  deposit: '/assets/girl_deposit.png',
  celebrate: '/assets/girl_celebrate.png',
};

const PIG_SPRITE_SRC: Record<CurrencyCode, string> = {
  AUD: '/assets/pig_AUD.png',
  SGD: '/assets/pig_SGD.png',
  JPY: '/assets/pig_JPY.png',
};

interface ParticleItem {
  id: number;
  x: number;
  y: number;
  symbol: string;
  size: number;
  dx: number;
  dy: number;
  rot: number;
  dur: number;
}

interface FloatDeltaItem {
  id: number;
  x: number;
  y: number;
  text: string;
  type: 'plus' | 'minus';
}

interface ConfirmDialogState {
  title: string;
  text: string;
  onConfirm: () => void;
}

function cloneState(s: AppState): AppState {
  return {
    ...s,
    banks: {
      AUD: { ...s.banks.AUD, history: [...s.banks.AUD.history] },
      SGD: { ...s.banks.SGD, history: [...s.banks.SGD.history] },
      JPY: { ...s.banks.JPY, history: [...s.banks.JPY.history] },
    },
    avatar: {
      ...s.avatar,
      accessories: [...s.avatar.accessories],
    },
  };
}

function triggerClass(el: HTMLElement | null, cls: string, removeFirst: string[] = []): void {
  if (!el) return;
  removeFirst.forEach((c) => el.classList.remove(c));
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

export default function App() {
  const initialStateRef = useRef<AppState | null>(null);
  if (initialStateRef.current === null) {
    initialStateRef.current = loadState();
  }

  const stateRef = useRef<AppState>(initialStateRef.current);
  const [state, setState] = useState<AppState>(() => cloneState(initialStateRef.current!));
  const [girlPose, setGirlPose] = useState<GirlPose>('stand');
  const [girlMotion, setGirlMotion] = useState<GirlMotion>('idle');
  const [customAmount, setCustomAmount] = useState('');
  const [particles, setParticles] = useState<ParticleItem[]>([]);
  const [floatDeltas, setFloatDeltas] = useState<FloatDeltaItem[]>([]);
  const [toast, setToast] = useState<{ msg: string; visible: boolean }>({
    msg: '',
    visible: false,
  });

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [goalDrafts, setGoalDrafts] = useState<Record<CurrencyCode, string>>({
    AUD: String(state.banks.AUD.goal),
    SGD: String(state.banks.SGD.goal),
    JPY: String(state.banks.JPY.goal),
  });
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const girlRef = useRef<HTMLDivElement | null>(null);
  const slotRefs = useRef<Record<CurrencyCode, HTMLDivElement | null>>({
    AUD: null,
    SGD: null,
    JPY: null,
  });
  const balPillRefs = useRef<Record<CurrencyCode, HTMLDivElement | null>>({
    AUD: null,
    SGD: null,
    JPY: null,
  });
  const customGoBtnRef = useRef<HTMLButtonElement | null>(null);

  const animTimersRef = useRef<number[]>([]);
  const extraTimersRef = useRef<number[]>([]);
  const toastTimerRef = useRef<number | null>(null);
  const isRunningRef = useRef(false);
  const nextIdRef = useRef(1);

  const syncView = useCallback(() => {
    setState(cloneState(stateRef.current));
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast({ msg, visible: true });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 2200);
  }, []);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    extraTimersRef.current.push(id);
    return id;
  }, []);

  const clearRunTimers = useCallback(() => {
    animTimersRef.current.forEach((id) => window.clearTimeout(id));
    animTimersRef.current = [];
  }, []);

  useEffect(() => {
    // Preload all girl pose and piggy bank sprites for instant zero-flicker rendering
    [...(Object.values(GIRL_SPRITE_SRC) as string[]), ...(Object.values(PIG_SPRITE_SRC) as string[])].forEach(
      (src) => {
        const img = new Image();
        img.src = src;
      }
    );

    return () => {
      clearRunTimers();
      extraTimersRef.current.forEach((id) => window.clearTimeout(id));
      extraTimersRef.current = [];
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [clearRunTimers]);

  // Generate crisp PNG apple-touch-icon & Web App Manifest via Blob URL
  useEffect(() => {
    let blobUrl: string | null = null;
    try {
      const c = document.createElement('canvas');
      c.width = 180;
      c.height = 180;
      const ctx = c.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#FFE8F0';
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(0, 0, 180, 180, 38);
      } else {
        ctx.rect(0, 0, 180, 180);
      }
      ctx.fill();

      ctx.fillStyle = '#FFE07A';
      ctx.strokeStyle = '#C99636';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(90, 48, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F7B7C9';
      ctx.beginPath();
      ctx.arc(54, 72, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(126, 72, 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FCD2DF';
      ctx.strokeStyle = '#B97D8E';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(90, 106, 56, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFEBF1';
      ctx.beginPath();
      ctx.ellipse(90, 114, 22, 15, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#B97D8E';
      ctx.beginPath();
      ctx.arc(83, 114, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(97, 114, 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#5D475B';
      ctx.beginPath();
      ctx.arc(69, 95, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(111, 95, 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(71, 93, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(113, 93, 2, 0, Math.PI * 2);
      ctx.fill();

      const pngUrl = c.toDataURL('image/png');
      document.getElementById('apple-touch-icon-link')?.setAttribute('href', pngUrl);

      const manifest = {
        name: 'Kawaii Piggy Bank',
        short_name: 'Kawaii Piggy',
        display: 'standalone',
        background_color: '#FFFCF5',
        theme_color: '#FFFCF5',
        start_url: './',
        icons: [{ src: pngUrl, sizes: '180x180', type: 'image/png' }],
      };
      const blob = new Blob([JSON.stringify(manifest)], {
        type: 'application/manifest+json',
      });
      blobUrl = URL.createObjectURL(blob);
      document.getElementById('pwa-manifest-link')?.setAttribute('href', blobUrl);
    } catch {
      // ignore if canvas or blob URL is unavailable
    }

    return () => {
      if (blobUrl) {
        URL.revokeObjectURL(blobUrl);
      }
    };
  }, []);

  const getBankStageCenter = useCallback((cur: CurrencyCode) => {
    const stageEl = stageRef.current;
    const bankEl = slotRefs.current[cur];
    if (!stageEl || !bankEl) return { x: 200, y: 120 };
    const stage = stageEl.getBoundingClientRect();
    const bank = bankEl.getBoundingClientRect();
    return {
      x: bank.left - stage.left + bank.width * 0.5,
      y: bank.top - stage.top + bank.height * 0.42,
    };
  }, []);

  const spawnBurst = useCallback(
    (x: number, y: number, count = 12) => {
      const symbols = ['✨', '💖', '⭐', '🌸'];
      const batch: ParticleItem[] = [];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const dist = 34 + Math.random() * 58;
        batch.push({
          id: nextIdRef.current++,
          x,
          y,
          symbol: symbols[i % symbols.length],
          size: 15 + Math.random() * 10,
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist - 22,
          rot: (Math.random() - 0.5) * 160,
          dur: 0.68 + Math.random() * 0.4,
        });
      }
      const batchIds = new Set(batch.map((p) => p.id));
      setParticles((prev) => [...prev, ...batch]);
      scheduleTimer(() => {
        setParticles((prev) => prev.filter((p) => !batchIds.has(p.id)));
      }, 1200);
    },
    [scheduleTimer]
  );

  const spawnFloatDelta = useCallback(
    (cur: CurrencyCode, text: string, type: 'plus' | 'minus') => {
      const pos = getBankStageCenter(cur);
      const id = nextIdRef.current++;
      const item: FloatDeltaItem = {
        id,
        x: pos.x,
        y: Math.max(18, pos.y - 26),
        text,
        type,
      };
      setFloatDeltas((prev) => [...prev, item]);
      scheduleTimer(() => {
        setFloatDeltas((prev) => prev.filter((d) => d.id !== id));
      }, 1200);
    },
    [getBankStageCenter, scheduleTimer]
  );

  const triggerGoalCelebration = useCallback(
    (cur: CurrencyCode) => {
      const girl = girlRef.current;
      const stageEl = stageRef.current;
      clearRunTimers();
      isRunningRef.current = true;

      setGirlPose('celebrate');
      setGirlMotion('celebrate');

      const pos = getBankStageCenter(cur);
      spawnBurst(pos.x, pos.y, 18);
      if (stageEl) {
        const stageRect = stageEl.getBoundingClientRect();
        spawnBurst(stageRect.width * 0.41, stageRect.height * 0.56, 16);
      }

      animTimersRef.current.push(
        window.setTimeout(() => {
          if (girl) {
            girl.style.left = '41%';
            girl.style.bottom = '4%';
          }
          setGirlPose('stand');
          setGirlMotion('running');

          animTimersRef.current.push(
            window.setTimeout(() => {
              setGirlPose('stand');
              setGirlMotion('idle');
              isRunningRef.current = false;
            }, 560)
          );
        }, 1500)
      );
    },
    [clearRunTimers, getBankStageCenter, spawnBurst]
  );

  const runUpToBank = useCallback(
    (
      cur: CurrencyCode,
      action: 'select' | 'deposit',
      goalReached: boolean,
      onArrive?: () => void
    ) => {
      const girl = girlRef.current;
      const slot = slotRefs.current[cur];
      const stageEl = stageRef.current;
      if (!girl || !slot || !stageEl) return;

      const pos = getBankStageCenter(cur);
      const stageW = stageEl.getBoundingClientRect().width || 1;
      // Offset slightly right of the piggy bank center when depositing so her raised left-hand savings jar reaches right into the bank
      const bankPct = (pos.x / stageW) * 100;
      const targetLeftPct =
        action === 'deposit'
          ? Math.max(16, Math.min(84, bankPct + 4.5))
          : Math.max(12, Math.min(88, bankPct));

      clearRunTimers();
      isRunningRef.current = true;

      setGirlPose('stand');
      setGirlMotion('running');

      girl.style.left = `${targetLeftPct.toFixed(1)}%`;
      girl.style.bottom = '20%';

      animTimersRef.current.push(
        window.setTimeout(() => {
          if (action === 'deposit') {
            setGirlPose('deposit');
            setGirlMotion('depositing');
          } else {
            setGirlPose('stand');
            setGirlMotion('cheer');
          }

          if (onArrive) onArrive();

          triggerClass(slot, 'bounce', ['takeout-wobble']);
          spawnBurst(pos.x, pos.y, 12);

          if (goalReached) {
            animTimersRef.current.push(
              window.setTimeout(() => {
                triggerGoalCelebration(cur);
              }, 480)
            );
            return;
          }

          animTimersRef.current.push(
            window.setTimeout(() => {
              setGirlPose('stand');
              setGirlMotion('running');
              girl.style.left = '41%';
              girl.style.bottom = '4%';

              animTimersRef.current.push(
                window.setTimeout(() => {
                  setGirlPose('stand');
                  setGirlMotion('idle');
                  isRunningRef.current = false;
                }, 560)
              );
            }, action === 'deposit' ? 520 : 340)
          );
        }, 560)
      );
    },
    [clearRunTimers, getBankStageCenter, spawnBurst, triggerGoalCelebration]
  );

  const applyTransaction = useCallback(
    (rawAmount: number) => {
      const s = stateRef.current;
      const mode = s.mode;
      const cur = s.activeCurrency;
      const cfg = CURRENCIES[cur];
      const bank = s.banks[cur];

      let amount = Number(rawAmount);
      if (!Number.isFinite(amount) || amount <= 0) {
        playSound(s.soundOn, 'error');
        showToast('Pick an amount first!');
        return;
      }
      amount = cfg.decimals === 0 ? Math.round(amount) : Math.round(amount * 100) / 100;

      if (mode === 'sub') {
        if (bank.balance <= 0) {
          playSound(s.soundOn, 'error');
          showToast(`${cfg.label} piggy is empty!`);
          triggerClass(slotRefs.current[cur], 'shake');
          return;
        }
        if (amount > bank.balance) {
          playSound(s.soundOn, 'error');
          showToast(`Only ${fmtMoney(cur, bank.balance)} inside!`);
          triggerClass(slotRefs.current[cur], 'shake');
          return;
        }
        const prevBal = bank.balance;
        bank.balance = Math.max(0, Math.round((bank.balance - amount) * 100) / 100);
        bank.history.unshift({ type: 'sub', amount, ts: Date.now(), prevBal });
        if (bank.history.length > 30) bank.history.pop();
        saveState(s);
        syncView();
        playSound(s.soundOn, 'sub');
        spawnFloatDelta(cur, `−${fmtMoney(cur, amount)}`, 'minus');
        triggerClass(slotRefs.current[cur], 'takeout-wobble', ['bounce']);
        const pos = getBankStageCenter(cur);
        spawnBurst(pos.x, pos.y, 5);
        return;
      }

      // Add mode
      const oldPct = bank.goal > 0 ? (bank.balance / bank.goal) * 100 : 0;
      const prevBal = bank.balance;
      bank.balance = Math.round((bank.balance + amount) * 100) / 100;
      bank.history.unshift({ type: 'add', amount, ts: Date.now(), prevBal });
      if (bank.history.length > 30) bank.history.pop();
      saveState(s);

      const newPct = bank.goal > 0 ? (bank.balance / bank.goal) * 100 : 0;
      const goalReached = oldPct < 100 && newPct >= 100;
      const hitMilestone = [25, 50, 75, 100].some((t) => oldPct < t && newPct >= t);

      const finishUpdate = () => {
        syncView();
        const pill = balPillRefs.current[cur];
        if (pill) {
          pill.classList.add('pop');
          scheduleTimer(() => pill.classList.remove('pop'), 220);
        }
        spawnFloatDelta(cur, `+${fmtMoney(cur, amount)}`, 'plus');
        if (hitMilestone) {
          playSound(stateRef.current.soundOn, 'milestone');
          showToast(newPct >= 100 ? 'Goal reached! Amazing!' : 'Milestone sparkle!');
          const p = getBankStageCenter(cur);
          scheduleTimer(() => spawnBurst(p.x, p.y, 14), 160);
        } else {
          playSound(stateRef.current.soundOn, 'add');
        }
      };

      if (isRunningRef.current) {
        finishUpdate();
        triggerClass(slotRefs.current[cur], 'bounce');
        const p = getBankStageCenter(cur);
        spawnBurst(p.x, p.y, 10);
        if (goalReached) {
          triggerGoalCelebration(cur);
        }
      } else {
        runUpToBank(cur, 'deposit', goalReached, finishUpdate);
      }
    },
    [
      getBankStageCenter,
      runUpToBank,
      scheduleTimer,
      showToast,
      spawnBurst,
      spawnFloatDelta,
      syncView,
      triggerGoalCelebration,
    ]
  );

  const undoLast = useCallback(() => {
    const s = stateRef.current;
    const cur = s.activeCurrency;
    const bank = s.banks[cur];
    if (!bank.history.length) return;
    const last = bank.history.shift()!;
    bank.balance = Math.max(
      0,
      typeof last.prevBal === 'number'
        ? last.prevBal
        : last.type === 'add'
          ? bank.balance - last.amount
          : bank.balance + last.amount
    );
    saveState(s);
    playSound(s.soundOn, 'undo');
    syncView();
    showToast(`Undid ${last.type === 'add' ? '+' : '−'}${fmtMoney(cur, last.amount)}`);
  }, [showToast, syncView]);

  const selectCurrency = useCallback(
    (cur: CurrencyCode) => {
      const s = stateRef.current;
      const changed = s.activeCurrency !== cur;
      s.activeCurrency = cur;
      saveState(s);
      playSound(s.soundOn, 'tap');
      syncView();
      triggerClass(slotRefs.current[cur], 'bounce');
      if (changed && !isRunningRef.current) {
        runUpToBank(cur, 'select', false);
      }
    },
    [runUpToBank, syncView]
  );

  const toggleSound = useCallback(() => {
    const s = stateRef.current;
    s.soundOn = !s.soundOn;
    saveState(s);
    syncView();
    if (s.soundOn) playSound(true, 'tap');
  }, [syncView]);

  const setMode = useCallback(
    (mode: 'add' | 'sub') => {
      const s = stateRef.current;
      s.mode = mode;
      saveState(s);
      playSound(s.soundOn, 'tap');
      syncView();
    },
    [syncView]
  );

  const handleCustomSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    triggerClass(customGoBtnRef.current, 'paper-press');
    const val = parseFloat(customAmount);
    if (Number.isFinite(val) && val > 0) {
      applyTransaction(val);
      setCustomAmount('');
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    } else {
      playSound(stateRef.current.soundOn, 'error');
      showToast('Enter a number bigger than 0');
    }
  };

  const openGoalsModal = () => {
    playSound(stateRef.current.soundOn, 'tap');
    setGoalDrafts({
      AUD: String(stateRef.current.banks.AUD.goal),
      SGD: String(stateRef.current.banks.SGD.goal),
      JPY: String(stateRef.current.banks.JPY.goal),
    });
    setSettingsOpen(true);
  };

  const handleSaveGoals = () => {
    const s = stateRef.current;
    CURRENCY_ORDER.forEach((code) => {
      const val = parseFloat(goalDrafts[code]);
      if (Number.isFinite(val) && val >= 1) {
        s.banks[code].goal = Math.round(val);
      }
    });
    saveState(s);
    playSound(s.soundOn, 'add');
    syncView();
    setSettingsOpen(false);
    showToast('Savings goals updated!');
  };

  const handleGirlTap = () => {
    if (isRunningRef.current) return;
    setGirlMotion('cheer');
    playSound(stateRef.current.soundOn, 'tap');
    scheduleTimer(() => {
      if (!isRunningRef.current) {
        setGirlMotion('idle');
      }
    }, 480);
  };

  const handleResetCurrent = () => {
    const cur = stateRef.current.activeCurrency;
    setConfirmState({
      title: `Reset ${cur} Piggy?`,
      text: `This will set the ${cur} balance to ${fmtMoney(cur, 0)} and clear its history.`,
      onConfirm: () => {
        const s = stateRef.current;
        s.banks[cur].balance = 0;
        s.banks[cur].history = [];
        saveState(s);
        syncView();
        setSettingsOpen(false);
        showToast(`${cur} piggy bank reset.`);
      },
    });
  };

  const handleResetAll = () => {
    setConfirmState({
      title: 'Reset Everything?',
      text: 'This clears all 3 piggy banks, history, and goals.',
      onConfirm: () => {
        stateRef.current = createDefaultState();
        saveState(stateRef.current);
        syncView();
        setSettingsOpen(false);
        showToast('All data reset.');
      },
    });
  };

  const activeCur = state.activeCurrency;
  const activeCfg = CURRENCIES[activeCur];
  const activeBank = state.banks[activeCur];
  const pct =
    activeBank.goal > 0
      ? Math.min(100, Math.round((activeBank.balance / activeBank.goal) * 100))
      : 0;

  return (
    <>
      <div className="app-shell" id="app" data-theme={activeCur}>
        {/* Header Bar */}
        <header className="top-bar">
          <div className="brand">
            <svg viewBox="0 0 40 36" width="36" height="32" aria-hidden="true">
              <circle cx="11" cy="11" r="6" fill="#F9B8CA" stroke="#B97D8E" strokeWidth="2" />
              <circle cx="29" cy="11" r="6" fill="#F9B8CA" stroke="#B97D8E" strokeWidth="2" />
              <ellipse cx="20" cy="20" rx="15" ry="12.5" fill="#FCD6E2" stroke="#B97D8E" strokeWidth="2" />
              <ellipse cx="20" cy="22.5" rx="6.5" ry="4.5" fill="#FFE6EE" stroke="#C98D9F" strokeWidth="1.6" />
              <circle cx="17.8" cy="22.5" r="1.2" fill="#B97D8E" />
              <circle cx="22.2" cy="22.5" r="1.2" fill="#B97D8E" />
              <circle cx="14.2" cy="17.5" r="2" fill="#6B4E5C" />
              <circle cx="25.8" cy="17.5" r="2" fill="#6B4E5C" />
              <circle cx="14.9" cy="16.8" r="0.7" fill="#FFFFFF" />
              <circle cx="26.5" cy="16.8" r="0.7" fill="#FFFFFF" />
              <ellipse cx="10.5" cy="21" rx="2.6" ry="1.4" fill="#F59AB8" opacity="0.6" />
              <ellipse cx="29.5" cy="21" rx="2.6" ry="1.4" fill="#F59AB8" opacity="0.6" />
            </svg>
            <span>Kawaii Piggy Bank</span>
          </div>

          <div className="header-actions">
            <button
              type="button"
              className={`hdr-pill${!state.soundOn ? ' muted' : ''}`}
              aria-label="Toggle audio"
              onClick={toggleSound}
            >
              <span className="inline-flex">
                {state.soundOn ? (
                  <svg
                    viewBox="0 0 24 24"
                    width="18"
                    height="18"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  </svg>
                ) : (
                  <svg
                    viewBox="0 0 24 24"
                    width="18"
                    height="18"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                    <line x1="23" y1="9" x2="17" y2="15" />
                    <line x1="17" y1="9" x2="23" y2="15" />
                  </svg>
                )}
              </span>
              <span className="hide-sm">Audio</span>
            </button>

            <button
              type="button"
              className="hdr-pill icon-only"
              aria-label="Goals & Settings"
              title="Goals & Settings"
              onClick={openGoalsModal}
            >
              <svg
                viewBox="0 0 24 24"
                width="19"
                height="19"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33 1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82 1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
            </button>

            <button
              type="button"
              className="hdr-pill"
              disabled={activeBank.history.length === 0}
              aria-label="Undo last action"
              onClick={undoLast}
            >
              <span>Undo</span>
              <svg
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 14L4 9l5-5" />
                <path d="M20 20v-7a4 4 0 0 0-4-4H4" />
              </svg>
            </button>
          </div>
        </header>

        {/* Main Storybook Scene Card */}
        <section className="scene-card" aria-label="Piggy Bank Shelf Scene">
          <div className="scene-stage" ref={stageRef}>
            <SceneBackgroundSvg />

            {/* Three-Bank Pastel Meadow Row */}
            <div className="shelf-zone">
              <div className="banks-row">
                {CURRENCY_ORDER.map((cur) => {
                  const cfg = CURRENCIES[cur];
                  const bank = state.banks[cur];
                  const isActive = activeCur === cur;
                  return (
                    <div
                      key={cur}
                      ref={(el) => {
                        slotRefs.current[cur] = el;
                      }}
                      className={`bank-slot ${isActive ? 'active' : 'inactive'}`}
                      data-cur={cur}
                      role="button"
                      tabIndex={0}
                      aria-label={`${cur} piggy bank`}
                      onClick={() => selectCurrency(cur)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          selectCurrency(cur);
                        }
                      }}
                    >
                      <div className="bank-figure">
                        <div className="bank-figure-inner">
                          <PiggyBankFigure
                            currency={cur}
                            balance={bank.balance}
                            goal={bank.goal}
                          />
                        </div>
                      </div>
                      <div className="bank-badge-group">
                        <div className="bank-label">{cfg.label}</div>
                        <div
                          ref={(el) => {
                            balPillRefs.current[cur] = el;
                          }}
                          className="bank-bal-pill"
                          data-cur={cur}
                        >
                          {fmtMoney(cur, bank.balance)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Kawaii Girl Sprite Actor on Winding Path */}
            <div
              ref={girlRef}
              className={`girl-actor ${girlMotion}`}
              title="Tap to say hi!"
              onClick={handleGirlTap}
            >
              <div className="girl-shadow" aria-hidden="true" />
              <div className="girl-sprite-wrap">
                <img
                  src={GIRL_SPRITE_SRC[girlPose]}
                  alt="Kawaii saver girl"
                  className={`girl-sprite pose-${girlPose}`}
                  draggable={false}
                />
              </div>
            </div>

            {/* Particle & Floating Text Layer */}
            <div className="particle-layer">
              {particles.map((p) => (
                <span
                  key={p.id}
                  className="particle"
                  style={
                    {
                      left: `${p.x}px`,
                      top: `${p.y}px`,
                      fontSize: `${p.size}px`,
                      '--dx': `${p.dx}px`,
                      '--dy': `${p.dy}px`,
                      '--rot': `${p.rot}deg`,
                      '--dur': `${p.dur}s`,
                    } as CSSProperties
                  }
                >
                  {p.symbol}
                </span>
              ))}
              {floatDeltas.map((d) => (
                <div
                  key={d.id}
                  className={`float-delta ${d.type}`}
                  style={{ left: `${d.x}px`, top: `${d.y}px` }}
                >
                  {d.text}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Clean Control Cards Below Scene */}
        <div className="controls-area">
          <div className="controls-top-row">
            <div
              className="soft-card goal-card"
              role="button"
              tabIndex={0}
              aria-label="Edit savings goal"
              onClick={openGoalsModal}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  openGoalsModal();
                }
              }}
            >
              <div className="goal-text-row">
                <span>
                  Goal: {fmtMoney(activeCur, activeBank.goal)} · {pct}% filled
                </span>
                <span className="goal-edit-btn-2d">
                  <img src="/assets/btn_edit_goal.png" alt="" aria-hidden="true" draggable={false} />
                  <span>Edit Goal</span>
                </span>
              </div>
              <div className="goal-track-wrap">
                <div
                  className="goal-track"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={pct}
                >
                  <div className="goal-fill" style={{ width: `${pct}%` }} />
                </div>
                <svg
                  className="goal-star-marker"
                  viewBox="0 0 32 32"
                  aria-hidden="true"
                  style={{ left: `${Math.max(4, Math.min(98, pct))}%` }}
                >
                  <path
                    d="M16 2.5 L20.1 10.9 L29.4 12.2 L22.7 18.7 L24.3 27.9 L16 23.5 L7.7 27.9 L9.3 18.7 L2.6 12.2 L11.9 10.9 Z"
                    fill="#FFE07A"
                    stroke="#C99636"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <circle cx="13.5" cy="13" r="2.2" fill="#FFFFFF" opacity="0.8" />
                </svg>
              </div>
            </div>

            <div className="soft-card mode-card">
              <div className="mode-switch" role="group" aria-label="Add or take out money">
                <button
                  type="button"
                  className={`mode-btn-2d add-btn${state.mode === 'add' ? ' active' : ''}`}
                  data-mode="add"
                  aria-pressed={state.mode === 'add'}
                  onClick={() => setMode('add')}
                >
                  <img src="/assets/btn_add_money.png" alt="Add Money" draggable={false} />
                </button>
                <button
                  type="button"
                  className={`mode-btn-2d${state.mode === 'sub' ? ' active' : ''}`}
                  data-mode="sub"
                  aria-pressed={state.mode === 'sub'}
                  onClick={() => setMode('sub')}
                >
                  <img src="/assets/btn_take_out.png" alt="Take Out" draggable={false} />
                </button>
              </div>
            </div>
          </div>

          <div className="soft-card action-card">
            <div className="quick-pills-row">
              {activeCfg.quick.map((amt, idx) => (
                <button
                  key={amt}
                  type="button"
                  className={`amt-pill-2d tone-${idx}${state.mode === 'sub' ? ' sub-mode' : ''}`}
                  onClick={(e) => {
                    triggerClass(e.currentTarget, 'paper-press');
                    applyTransaction(amt);
                  }}
                >
                  <img
                    src={`/assets/btn_pill_${idx}.png`}
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                  />
                  <span>
                    {state.mode === 'add' ? '+' : '−'}
                    {fmtMoney(activeCur, amt)}
                  </span>
                </button>
              ))}
            </div>

            <div className="bottom-row">
              <form className="custom-form" autoComplete="off" onSubmit={handleCustomSubmit}>
                <div className="custom-input-wrap">
                  <span>{activeCfg.symbol}</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min="0"
                    placeholder="Custom Amount"
                    aria-label="Custom amount"
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                  />
                </div>
                <button type="submit" ref={customGoBtnRef} className="custom-go-btn-2d">
                  <img
                    src="/assets/btn_custom_go.png"
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                  />
                  <span>{state.mode === 'add' ? 'Add!' : 'Take'}</span>
                </button>
              </form>

              <div className="recent-strip" aria-label="Recent activity">
                <div className="recent-strip-main">
                  <span className="recent-label">Recent Activity</span>
                  <div className="recent-items">
                    {!activeBank.history.length ? (
                      <span>No deposits yet — tap an amount to start!</span>
                    ) : (
                      activeBank.history.slice(0, 3).map((item, idx) => (
                        <span
                          key={`${item.ts}-${idx}`}
                          className={`recent-chip ${item.type === 'add' ? 'plus' : 'minus'}`}
                        >
                          <span>{item.type === 'add' ? '✨' : '💫'}</span>
                          <span className="amt">
                            {item.type === 'add' ? '+' : '−'}
                            {fmtMoney(activeCur, item.amount)}
                          </span>
                          <span>
                            {item.type === 'add' ? 'Saved' : 'Took out'} · {fmtAgo(item.ts)}
                          </span>
                        </span>
                      ))
                    )}
                  </div>
                </div>
                <img
                  src="/assets/icon_recent_piggy.png"
                  alt=""
                  aria-hidden="true"
                  className="recent-piggy-icon"
                  draggable={false}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Settings / Goals Modal */}
      {settingsOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSettingsOpen(false);
          }}
        >
          <div className="modal-card">
            <div className="modal-header">
              <h2 id="settings-modal-title">🎯 Goals &amp; Parent Settings</h2>
              <button
                type="button"
                className="close-btn"
                aria-label="Close"
                onClick={() => setSettingsOpen(false)}
              >
                ✕
              </button>
            </div>

            <div className="style-section">
              <div className="style-label">Savings Goals</div>
              {CURRENCY_ORDER.map((code) => (
                <div className="goal-row" key={code}>
                  <label htmlFor={`goal-input-${code}`}>{CURRENCIES[code].label}</label>
                  <input
                    id={`goal-input-${code}`}
                    type="number"
                    min={code === 'JPY' ? 100 : 1}
                    step={code === 'JPY' ? 100 : 1}
                    inputMode="numeric"
                    value={goalDrafts[code]}
                    onChange={(e) =>
                      setGoalDrafts((prev) => ({ ...prev, [code]: e.target.value }))
                    }
                  />
                </div>
              ))}
            </div>

            <button type="button" className="primary-btn" onClick={handleSaveGoals}>
              Save Goals
            </button>

            <div className="danger-zone">
              <div className="style-label">Parent Zone</div>
              <button type="button" className="danger-btn" onClick={handleResetCurrent}>
                Reset Active Piggy Bank
              </button>
              <button type="button" className="danger-btn" onClick={handleResetAll}>
                Reset All Data &amp; History
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmState && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmState(null);
          }}
        >
          <div className="modal-card confirm-card">
            <h2 id="confirm-title" className="m-0 pt-1 text-[1.24rem] font-black text-[#5C4762]">
              {confirmState.title}
            </h2>
            <p className="m-0 font-semibold text-[#8E7E91]">{confirmState.text}</p>
            <div className="confirm-actions">
              <button
                type="button"
                className="style-chip"
                onClick={() => setConfirmState(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="danger-btn"
                onClick={() => {
                  const action = confirmState.onConfirm;
                  setConfirmState(null);
                  action();
                }}
              >
                Yes, Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      <div
        className={`toast${toast.visible ? ' show' : ''}`}
        role="status"
        aria-live="polite"
      >
        {toast.msg}
      </div>
    </>
  );
}
