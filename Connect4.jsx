import React, { useEffect, useMemo, useRef, useState } from "react";

// --- Game constants ---
const ROWS = 6;
const COLS = 7;

// Board cell values: 0 empty, 1 = Player 1 (first), 2 = Player 2 (second)
const createEmptyBoard = () => Array.from({ length: ROWS }, () => Array(COLS).fill(0));

// --- Themes ---
const THEMES = {
  Classic: {
    name: "Classic",
    board: "bg-blue-700",
    frame: "bg-blue-800",
    hole: "bg-blue-950",
    p1: "bg-red-500",
    p1Ring: "ring-red-300",
    p2: "bg-yellow-400",
    p2Ring: "ring-yellow-200",
    text: "text-white",
    accent: "bg-cyan-400",
  },
  Midnight: {
    name: "Midnight",
    board: "bg-slate-800",
    frame: "bg-slate-900",
    hole: "bg-slate-950",
    p1: "bg-fuchsia-500",
    p1Ring: "ring-fuchsia-300",
    p2: "bg-teal-400",
    p2Ring: "ring-teal-200",
    text: "text-slate-100",
    accent: "bg-indigo-400",
  },
  Sunset: {
    name: "Sunset",
    board: "bg-rose-600",
    frame: "bg-rose-700",
    hole: "bg-rose-900",
    p1: "bg-orange-400",
    p1Ring: "ring-orange-200",
    p2: "bg-amber-300",
    p2Ring: "ring-amber-200",
    text: "text-white",
    accent: "bg-pink-400",
  },
  Ocean: {
    name: "Ocean",
    board: "bg-cyan-600",
    frame: "bg-cyan-700",
    hole: "bg-cyan-900",
    p1: "bg-emerald-400",
    p1Ring: "ring-emerald-200",
    p2: "bg-sky-300",
    p2Ring: "ring-sky-200",
    text: "text-white",
    accent: "bg-lime-400",
  },
  Mono: {
    name: "Mono",
    board: "bg-zinc-700",
    frame: "bg-zinc-800",
    hole: "bg-zinc-950",
    p1: "bg-zinc-200",
    p1Ring: "ring-zinc-100",
    p2: "bg-zinc-400",
    p2Ring: "ring-zinc-300",
    text: "text-zinc-50",
    accent: "bg-white",
  },
};

const SPEEDS = [
  { label: "1x", multiplier: 1, ms: 700 },
  { label: "2x", multiplier: 2, ms: 400 },
  { label: "3x", multiplier: 3, ms: 250 },
  { label: "4x", multiplier: 4, ms: 160 },
];

// --- Helpers ---
const cloneBoard = (b) => b.map((r) => r.slice());

function getValidColumns(board) {
  const valid = [];
  for (let c = 0; c < COLS; c++) if (board[0][c] === 0) valid.push(c);
  // Improve pruning by trying center columns first
  const center = Math.floor(COLS / 2);
  return valid.sort((a, b) => Math.abs(a - center) - Math.abs(b - center));
}

function getNextOpenRow(board, col) {
  for (let r = ROWS - 1; r >= 0; r--) if (board[r][col] === 0) return r;
  return null;
}

function dropPiece(board, row, col, piece) {
  board[row][col] = piece;
}

function checkWin(board, piece) {
  const dirs = [
    [0, 1], // horizontal
    [1, 0], // vertical
    [1, 1], // diag down-right
    [1, -1], // diag down-left
  ];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (board[r][c] !== piece) continue;
      for (const [dr, dc] of dirs) {
        const cells = [[r, c]];
        for (let k = 1; k < 4; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) break;
          if (board[nr][nc] !== piece) break;
          cells.push([nr, nc]);
        }
        if (cells.length === 4) return { win: true, cells };
      }
    }
  }
  return { win: false, cells: [] };
}

function isDraw(board) {
  return getValidColumns(board).length === 0;
}

// Evaluation function inspired by common Connect-4 heuristics
function scorePosition(board, aiPiece) {
  const oppPiece = aiPiece === 1 ? 2 : 1;
  let score = 0;

  // Center column preference
  const centerCol = Math.floor(COLS / 2);
  let centerCount = 0;
  for (let r = 0; r < ROWS; r++) if (board[r][centerCol] === aiPiece) centerCount++;
  score += centerCount * 3;

  const evaluateWindow = (window) => {
    const aiCount = window.filter((x) => x === aiPiece).length;
    const oppCount = window.filter((x) => x === oppPiece).length;
    const emptyCount = window.filter((x) => x === 0).length;
    if (aiCount === 4) score += 100000;
    else if (aiCount === 3 && emptyCount === 1) score += 100;
    else if (aiCount === 2 && emptyCount === 2) score += 15;

    if (oppCount === 3 && emptyCount === 1) score -= 120; // slightly higher to block
    else if (oppCount === 2 && emptyCount === 2) score -= 12;
  };

  // Horizontal
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS - 3; c++) {
      const window = [board[r][c], board[r][c + 1], board[r][c + 2], board[r][c + 3]];
      evaluateWindow(window);
    }
  }
  // Vertical
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS - 3; r++) {
      const window = [board[r][c], board[r + 1][c], board[r + 2][c], board[r + 3][c]];
      evaluateWindow(window);
    }
  }
  // Diagonal down-right
  for (let r = 0; r < ROWS - 3; r++) {
    for (let c = 0; c < COLS - 3; c++) {
      const window = [
        board[r][c],
        board[r + 1][c + 1],
        board[r + 2][c + 2],
        board[r + 3][c + 3],
      ];
      evaluateWindow(window);
    }
  }
  // Diagonal down-left
  for (let r = 0; r < ROWS - 3; r++) {
    for (let c = 3; c < COLS; c++) {
      const window = [
        board[r][c],
        board[r + 1][c - 1],
        board[r + 2][c - 2],
        board[r + 3][c - 3],
      ];
      evaluateWindow(window);
    }
  }

  return score;
}

function isTerminalNode(board) {
  return checkWin(board, 1).win || checkWin(board, 2).win || isDraw(board);
}

function minimax(board, depth, alpha, beta, maximizingPlayer, aiPiece) {
  const validLocations = getValidColumns(board);
  const terminal = isTerminalNode(board);
  const humanPiece = aiPiece === 1 ? 2 : 1;

  if (depth === 0 || terminal) {
    if (terminal) {
      if (checkWin(board, aiPiece).win) return { col: null, score: Number.POSITIVE_INFINITY };
      else if (checkWin(board, humanPiece).win) return { col: null, score: Number.NEGATIVE_INFINITY };
      else return { col: null, score: 0 }; // draw
    } else {
      return { col: null, score: scorePosition(board, aiPiece) };
    }
  }

  let bestCol = validLocations[Math.floor(Math.random() * validLocations.length)] ?? null;

  if (maximizingPlayer) {
    let value = Number.NEGATIVE_INFINITY;
    for (const col of validLocations) {
      const row = getNextOpenRow(board, col);
      const bCopy = cloneBoard(board);
      dropPiece(bCopy, row, col, aiPiece);
      const newScore = minimax(bCopy, depth - 1, alpha, beta, false, aiPiece).score;
      if (newScore > value) {
        value = newScore;
        bestCol = col;
      }
      alpha = Math.max(alpha, value);
      if (alpha >= beta) break; // alpha-beta pruning
    }
    return { col: bestCol, score: value };
  } else {
    let value = Number.POSITIVE_INFINITY;
    for (const col of validLocations) {
      const row = getNextOpenRow(board, col);
      const bCopy = cloneBoard(board);
      dropPiece(bCopy, row, col, humanPiece);
      const newScore = minimax(bCopy, depth - 1, alpha, beta, true, aiPiece).score;
      if (newScore < value) {
        value = newScore;
        bestCol = col;
      }
      beta = Math.min(beta, value);
      if (alpha >= beta) break; // alpha-beta pruning
    }
    return { col: bestCol, score: value };
  }
}

// --- UI Components ---
function Pill({ selected, label, onClick }) {
  return (
    <button
      onClick={onClick}
      className={
        "px-3 py-1 rounded-full border text-sm transition " +
        (selected
          ? "bg-white/90 text-slate-900 border-white shadow"
          : "bg-white/10 text-white border-white/20 hover:bg-white/20")
      }
    >
      {label}
    </button>
  );
}

function Slider({ value, min, max, step, onChange }) {
  return (
    <input
      type="range"
      min={min}
      max={max}
      step={step ?? 1}
      value={value}
      onChange={(e) => onChange(parseInt(e.target.value))}
      className="w-full accent-white"
    />
  );
}

function LegendDot({ label, className }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <div className={`w-3 h-3 rounded-full ${className} ring-2`} />
      <span>{label}</span>
    </div>
  );
}

export default function ConnectFourApp() {
  // UI state
  const [themeKey, setThemeKey] = useState("Classic");
  const theme = THEMES[themeKey];
  const [mode, setMode] = useState("HVC"); // "HVC" | "CVC"
  const [speedIdx, setSpeedIdx] = useState(0); // 0..3
  const [depth, setDepth] = useState(6); // global depth for AI(s)
  const [humanStarts, setHumanStarts] = useState(true);
  const [paused, setPaused] = useState(false);

  // Game state
  const [board, setBoard] = useState(createEmptyBoard());
  const [currentPlayer, setCurrentPlayer] = useState(1);
  const [winner, setWinner] = useState(0);
  const [winningCells, setWinningCells] = useState([]);
  const [hoverCol, setHoverCol] = useState(null);

  // Scores for CVC
  const [scores, setScores] = useState({ A: 0, B: 0, ties: 0 });

  const aiTimeoutRef = useRef(null);
  const loopTimeoutRef = useRef(null);

  const aiDelay = SPEEDS[speedIdx].ms;

  const isCvc = mode === "CVC";
  const aiPiece = useMemo(() => {
    if (isCvc) return 1; // A is player 1
    // HVC: if human starts, AI is 2; else AI is 1
    return humanStarts ? 2 : 1;
  }, [isCvc, humanStarts]);

  const isHumanTurn = useMemo(() => {
    if (isCvc) return false;
    const humanPiece = aiPiece === 1 ? 2 : 1;
    return currentPlayer === humanPiece && winner === 0;
  }, [isCvc, aiPiece, currentPlayer, winner]);

  const statusText = useMemo(() => {
    if (winner === 1) return isCvc ? "Computer A wins!" : (aiPiece === 1 ? "Computer wins!" : "You win!");
    if (winner === 2) return isCvc ? "Computer B wins!" : (aiPiece === 2 ? "Computer wins!" : "You win!");
    if (winner === 0 && isDraw(board)) return "It's a tie!";
    if (isCvc) return currentPlayer === 1 ? "Computer A to move" : "Computer B to move";
    return isHumanTurn ? "Your turn" : "Computer thinking…";
  }, [winner, isCvc, aiPiece, currentPlayer, board, isHumanTurn]);

  function clearTimers() {
    if (aiTimeoutRef.current) {
      clearTimeout(aiTimeoutRef.current);
      aiTimeoutRef.current = null;
    }
    if (loopTimeoutRef.current) {
      clearTimeout(loopTimeoutRef.current);
      loopTimeoutRef.current = null;
    }
  }

  function scheduleAiMove(delay = aiDelay) {
    if (paused) return;
    if (winner !== 0) return;
    if (!isCvc && isHumanTurn) return;
    aiTimeoutRef.current = setTimeout(() => {
      doAiMove();
    }, delay);
  }

  function doAiMove() {
    const piece = currentPlayer; // whoever's turn
    const result = minimax(board, depth, Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY, true, piece);
    const col = result.col;
    if (col !== null && col !== undefined) applyMove(col, piece);
  }

  function applyMove(col, piece) {
    setBoard((prev) => {
      const row = getNextOpenRow(prev, col);
      if (row === null) return prev;
      const b = cloneBoard(prev);
      dropPiece(b, row, col, piece);
      return b;
    });
    setCurrentPlayer((p) => (p === 1 ? 2 : 1));
  }

  function resetBoard(newStarts) {
    const hs = newStarts ?? humanStarts;
    setBoard(createEmptyBoard());
    setWinner(0);
    setWinningCells([]);
    setCurrentPlayer(1);
    setHoverCol(null);
    clearTimers();
    if (mode === "HVC") {
      if (!hs) {
        setCurrentPlayer(1); // AI starts
        setTimeout(() => scheduleAiMove(200), 0);
      }
    } else {
      // CVC always starts with A
      setTimeout(() => scheduleAiMove(200), 0);
    }
  }

  function setGameMode(newMode) {
    setMode(newMode);
    setPaused(false);
    setScores((s) => (newMode === "CVC" ? s : { A: 0, B: 0, ties: 0 }));
    setTimeout(() => resetBoard(), 0);
  }

  // After each board change, check for win/draw and loop for CVC
  useEffect(() => {
    const c1 = checkWin(board, 1);
    const c2 = checkWin(board, 2);
    if (c1.win || c2.win) {
      setWinner(c1.win ? 1 : 2);
      setWinningCells(c1.win ? c1.cells : c2.cells);
      clearTimers();
      if (isCvc) {
        setScores((s) => ({ A: s.A + (c1.win ? 1 : 0), B: s.B + (c2.win ? 1 : 0), ties: s.ties }));
        loopTimeoutRef.current = setTimeout(() => {
          setBoard(createEmptyBoard());
          setWinner(0);
          setWinningCells([]);
          setCurrentPlayer(1);
          scheduleAiMove(300);
        }, 900 / (SPEEDS[speedIdx].multiplier * 0.9));
      }
      return;
    }
    if (winner === 0 && isDraw(board)) {
      clearTimers();
      if (isCvc) {
        setScores((s) => ({ ...s, ties: s.ties + 1 }));
        loopTimeoutRef.current = setTimeout(() => {
          setBoard(createEmptyBoard());
          setWinner(0);
          setWinningCells([]);
          setCurrentPlayer(1);
          scheduleAiMove(300);
        }, 700 / (SPEEDS[speedIdx].multiplier * 0.9));
      }
    }
  }, [board]);

  useEffect(() => () => clearTimers(), []);

  // Trigger AI turns automatically when appropriate
  useEffect(() => {
    if (winner !== 0) return;
    if (isCvc) {
      scheduleAiMove();
    } else {
      const humanPiece = aiPiece === 1 ? 2 : 1;
      if (currentPlayer !== humanPiece) scheduleAiMove();
    }
  }, [currentPlayer, isCvc, aiDelay, paused, winner, aiPiece]);

  function handleColumnClick(col) {
    if (winner !== 0) return;
    if (isCvc) return;
    if (!isHumanTurn) return;
    const row = getNextOpenRow(board, col);
    if (row === null) return;
    const humanPiece = aiPiece === 1 ? 2 : 1;
    applyMove(col, humanPiece);
  }

  const p1Class = theme.p1 + " " + theme.p1Ring;
  const p2Class = theme.p2 + " " + theme.p2Ring;

  return (
    <div className={`min-h-screen ${theme.frame} ${theme.text} p-4 md:p-6`}>
      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-[1fr,320px] gap-6">
        {/* Left: Board and status */}
        <div className="space-y-4">
          {/* Header / Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="text-2xl font-bold tracking-tight">Connect 4</div>
              <span className="text-xs opacity-80 px-2 py-0.5 rounded-full border border-white/20">Alpha–Beta AI</span>
            </div>
            <div className="flex items-center gap-2">
              {(["HVC", "CVC"]).map((m) => (
                <Pill key={m} label={m === "HVC" ? "Human vs Computer" : "Computer vs Computer"} selected={mode === m} onClick={() => setGameMode(m)} />
              ))}
            </div>
          </div>

          {/* Status Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="text-lg font-semibold">{statusText}</div>
              <div className="hidden sm:flex items-center gap-2 text-xs opacity-90">
                <LegendDot label="P1" className={`${theme.p1} ring-2 ${theme.p1Ring}`} />
                <LegendDot label="P2" className={`${theme.p2} ring-2 ${theme.p2Ring}`} />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={themeKey}
                onChange={(e) => setThemeKey(e.target.value)}
                className="px-2 py-1 rounded bg-white text-slate-900 text-sm"
              >
                {Object.keys(THEMES).map((k) => (
                  <option key={k} value={k}>
                    {THEMES[k].name}
                  </option>
                ))}
              </select>
              <button
                onClick={() => resetBoard()}
                className="px-3 py-1 rounded bg-white text-slate-900 text-sm font-medium hover:opacity-90"
              >
                New Game
              </button>
              {isCvc && (
                <button
                  onClick={() => setPaused((p) => !p)}
                  className="px-3 py-1 rounded bg-white/10 border border-white/20 text-sm hover:bg-white/20"
                >
                  {paused ? "Resume" : "Pause"}
                </button>
              )}
            </div>
          </div>

          {/* Board */}
          <div
            className={`${theme.board} rounded-3xl p-3 md:p-5 shadow-xl`}
            style={{ boxShadow: "inset 0 0 0 6px rgba(255,255,255,0.08)" }}
          >
            <div className="grid grid-cols-7 gap-2 md:gap-3 select-none">
              {Array.from({ length: COLS }).map((_, c) => (
                <div key={c} className="flex flex-col-reverse gap-2 md:gap-3">
                  {/* Column click area on top */}
                  <button
                    className={`h-8 md:h-10 rounded-md ${hoverCol === c ? "bg-white/15" : "bg-white/5"} transition`}
                    onMouseEnter={() => setHoverCol(c)}
                    onMouseLeave={() => setHoverCol(null)}
                    onClick={() => handleColumnClick(c)}
                    disabled={isCvc || winner !== 0}
                    title={isCvc ? "Disabled in auto battle" : "Drop disc"}
                  />
                  {/* Cells bottom-up visually */}
                  {Array.from({ length: ROWS }).map((_, rIdx) => {
                    const r = ROWS - 1 - rIdx; // render from bottom
                    const cell = board[r][c];
                    const isWinCell = winningCells.some(([wr, wc]) => wr === r && wc === c);
                    const discClass =
                      cell === 1 ? p1Class : cell === 2 ? p2Class : theme.hole + " ring-2 ring-black/20";
                    return (
                      <div key={r} className="aspect-square w-full flex items-center justify-center">
                        <div
                          className={`w-full h-full rounded-full ring-4 ${discClass} transition-transform duration-200 ${cell !== 0 ? "scale-100" : "scale-95"} ${isWinCell ? "outline outline-4 outline-white shadow-[0_0_20px_rgba(255,255,255,0.8)]" : ""}`}
                        />
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Controls */}
        <aside className="space-y-5">
          <div className="rounded-2xl border border-white/15 p-4 backdrop-blur bg-white/5">
            <div className="text-sm uppercase tracking-wider opacity-80 mb-2">Settings</div>
            <div className="space-y-4 text-sm">
              <div>
                <div className="font-semibold mb-1">AI Depth</div>
                <Slider value={depth} min={3} max={11} onChange={setDepth} />
                <div className="flex justify-between text-xs opacity-80"><span>3</span><span>{depth}</span><span>11</span></div>
                <div className="mt-1 text-xs opacity-70">Higher = smarter (slower). Uses Alpha–Beta pruning.</div>
              </div>

              {mode === "HVC" && (
                <div>
                  <div className="font-semibold mb-1">Who starts?</div>
                  <div className="flex gap-2">
                    <Pill label="You" selected={humanStarts} onClick={() => { setHumanStarts(true); resetBoard(true); }} />
                    <Pill label="Computer" selected={!humanStarts} onClick={() => { setHumanStarts(false); resetBoard(false); }} />
                  </div>
                </div>
              )}

              <div>
                <div className="font-semibold mb-1">Speed</div>
                <div className="flex gap-2">
                  {SPEEDS.map((s, i) => (
                    <Pill key={s.label} label={s.label} selected={speedIdx === i} onClick={() => setSpeedIdx(i)} />
                  ))}
                </div>
                <div className="mt-1 text-xs opacity-70">Affects AI cadence & replay speed.</div>
              </div>
            </div>
          </div>

          {mode === "CVC" ? (
            <div className="rounded-2xl border border-white/15 p-4 backdrop-blur bg-white/5">
              <div className="text-sm uppercase tracking-wider opacity-80 mb-2">Auto Battle Score</div>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl p-3 bg-white/10">
                  <div className="text-xs opacity-80">Computer A</div>
                  <div className="text-2xl font-bold">{scores.A}</div>
                </div>
                <div className="rounded-xl p-3 bg-white/10">
                  <div className="text-xs opacity-80">Ties</div>
                  <div className="text-2xl font-bold">{scores.ties}</div>
                </div>
                <div className="rounded-xl p-3 bg-white/10">
                  <div className="text-xs opacity-80">Computer B</div>
                  <div className="text-2xl font-bold">{scores.B}</div>
                </div>
              </div>
              <button
                onClick={() => setScores({ A: 0, B: 0, ties: 0 })}
                className="mt-3 w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-sm hover:bg-white/20"
              >
                Reset Scores
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-white/15 p-4 backdrop-blur bg-white/5">
              <div className="text-sm uppercase tracking-wider opacity-80 mb-2">Legend</div>
              <div className="space-y-2">
                <LegendDot label="Player 1" className={`${theme.p1} ${theme.p1Ring}`} />
                <LegendDot label="Player 2" className={`${theme.p2} ${theme.p2Ring}`} />
                <div className="text-xs opacity-70">In Human vs Computer, your color depends on who starts.</div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
