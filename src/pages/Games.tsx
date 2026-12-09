import { useEffect, useMemo, useState } from 'react';
import { Check, Gamepad2, Grid3X3, Keyboard, RotateCcw, Sparkles, Trophy } from 'lucide-react';

type GameTab = 'wordle' | 'sudoku';
type LetterState = 'empty' | 'correct' | 'present' | 'absent';

const WORDLE_WORDS = ['STUDY', 'FOCUS', 'NOTES', 'BRAIN', 'PLANS'];
const KEYBOARD_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
const SUDOKU_PUZZLE = [0, 3, 0, 6, 0, 8, 0, 0, 2, 6, 0, 2, 0, 9, 0, 3, 0, 0, 0, 9, 8, 0, 0, 2, 0, 6, 7, 8, 0, 9, 7, 0, 1, 4, 0, 3, 0, 2, 6, 0, 5, 0, 7, 9, 0, 7, 0, 3, 9, 0, 4, 0, 5, 6, 9, 6, 0, 5, 3, 0, 2, 8, 0, 0, 8, 7, 0, 1, 9, 6, 0, 5, 3, 0, 5, 2, 0, 6, 1, 7, 0];
const SUDOKU_SOLUTION = [5, 3, 4, 6, 7, 8, 9, 1, 2, 6, 7, 2, 1, 9, 5, 3, 4, 8, 1, 9, 8, 3, 4, 2, 5, 6, 7, 8, 5, 9, 7, 6, 1, 4, 2, 3, 4, 2, 6, 8, 5, 3, 7, 9, 1, 7, 1, 3, 9, 2, 4, 8, 5, 6, 9, 6, 1, 5, 3, 7, 2, 8, 4, 2, 8, 7, 4, 1, 9, 6, 3, 5, 3, 4, 5, 2, 8, 6, 1, 7, 9];

function dailyWord(): string { return WORDLE_WORDS[Math.floor(Date.now() / 86400000) % WORDLE_WORDS.length]; }
function freshSudoku(): number[] { return [...SUDOKU_PUZZLE]; }

function letterState(letter: string, index: number, target: string): LetterState {
  if (!letter) return 'empty';
  if (target[index] === letter) return 'correct';
  if (target.includes(letter)) return 'present';
  return 'absent';
}

const wordTile: Record<LetterState, string> = {
  empty: 'border-white/10 bg-white/[0.02] text-white/40',
  correct: 'border-emerald-300/50 bg-emerald-400/25 text-emerald-50',
  present: 'border-amber-300/50 bg-amber-400/25 text-amber-50',
  absent: 'border-white/5 bg-white/[0.06] text-white/30',
};

export default function Games() {
  const [tab, setTab] = useState<GameTab>('wordle');
  const [target, setTarget] = useState(dailyWord);
  const [guesses, setGuesses] = useState<string[]>([]);
  const [currentGuess, setCurrentGuess] = useState('');
  const [gameMessage, setGameMessage] = useState('Find the five-letter focus word.');
  const [board, setBoard] = useState<number[]>(freshSudoku);
  const [sudokuMessage, setSudokuMessage] = useState('Fill the grid, then check your solution.');

  const wordleDone = guesses.includes(target) || guesses.length >= 6;
  const keyboardStates = useMemo(() => {
    const states: Record<string, LetterState> = {};
    guesses.forEach(guess => guess.split('').forEach((letter, index) => {
      const state = letterState(letter, index, target);
      if (state === 'correct' || !states[letter] || (states[letter] === 'absent' && state === 'present')) states[letter] = state;
    }));
    return states;
  }, [guesses, target]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (tab !== 'wordle' || wordleDone) return;
      if (event.key === 'Enter') submitGuess();
      else if (event.key === 'Backspace') setCurrentGuess(value => value.slice(0, -1));
      else if (/^[a-zA-Z]$/.test(event.key) && currentGuess.length < 5) setCurrentGuess(value => `${value}${event.key.toUpperCase()}`);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentGuess, tab, wordleDone]);

  function submitGuess() {
    if (currentGuess.length !== 5 || wordleDone) { if (currentGuess.length !== 5) setGameMessage('Use five letters for each guess.'); return; }
    const next = [...guesses, currentGuess];
    setGuesses(next);
    if (currentGuess === target) setGameMessage('Brilliant. You found the focus word.');
    else if (next.length === 6) setGameMessage(`The word was ${target}. Try again when you are ready.`);
    else setGameMessage('Good guess. Keep going.');
    setCurrentGuess('');
  }

  function resetWordle() { setTarget(dailyWord()); setGuesses([]); setCurrentGuess(''); setGameMessage('Find the five-letter focus word.'); }
  function updateSudoku(index: number, value: string) { if (SUDOKU_PUZZLE[index] !== 0) return; setBoard(prev => prev.map((cell, cellIndex) => cellIndex === index ? (value ? Number(value) : 0) : cell)); setSudokuMessage('Fill the grid, then check your solution.'); }
  function checkSudoku() { const complete = board.every(cell => cell > 0); setSudokuMessage(!complete ? 'A few cells are still waiting for you.' : board.every((cell, index) => cell === SUDOKU_SOLUTION[index]) ? 'Solved. Excellent pattern work.' : 'Not quite yet. Check the highlighted rhythm of the rows and columns.'); }
  function resetSudoku() { setBoard(freshSudoku()); setSudokuMessage('Fill the grid, then check your solution.'); }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="relative overflow-hidden rounded-[30px] border border-violet-300/15 bg-gradient-to-br from-violet-500/20 via-fuchsia-500/10 to-transparent p-7 md:p-9"><div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-fuchsia-400/20 blur-3xl" /><div className="relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between"><div><div className="section-title mb-3"><Gamepad2 size={18} /> Life Lab / Games</div><h1 className="text-3xl font-semibold tracking-tight text-white md:text-4xl">Play a little. Reset your brain.</h1><p className="mt-3 max-w-xl text-sm leading-6 text-white/50">Tiny daily puzzles for the space between study sessions.</p></div><div className="flex items-center gap-2 text-xs text-fuchsia-100/55"><Sparkles size={15} /> calm mode</div></div></div>

      <div className="flex flex-wrap gap-2 rounded-2xl border border-white/[0.06] bg-white/[0.025] p-2">{([{ id: 'wordle', label: 'Wordle', icon: Keyboard }, { id: 'sudoku', label: 'Sudoku', icon: Grid3X3 }] as const).map(item => { const Icon = item.icon; return <button key={item.id} onClick={() => setTab(item.id)} className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm transition-all ${tab === item.id ? 'bg-fuchsia-400/20 text-fuchsia-100 shadow-lg shadow-fuchsia-950/20' : 'text-white/40 hover:bg-white/5 hover:text-white/75'}`}><Icon size={15} />{item.label}</button>; })}</div>

      {tab === 'wordle' ? <section className="mx-auto max-w-xl rounded-[30px] border border-white/[0.08] bg-white/[0.035] p-5 shadow-2xl shadow-fuchsia-950/10 sm:p-8"><div className="flex items-center justify-between"><div><div className="section-title mb-1"><Trophy size={14} /> Daily word</div><p className="text-xs text-white/35">Green is the right place. Gold is the right letter.</p></div><button onClick={resetWordle} className="btn-ghost flex items-center gap-2 px-3 py-2 text-xs"><RotateCcw size={13} /> New round</button></div><div className="mt-7 grid grid-cols-5 gap-2 sm:gap-3">{Array.from({ length: 6 }, (_, row) => { const guess = guesses[row] || (row === guesses.length ? currentGuess : ''); return Array.from({ length: 5 }, (_, column) => { const letter = guess[column] || ''; const state = row < guesses.length ? letterState(letter, column, target) : 'empty'; return <div key={`${row}-${column}`} className={`flex aspect-square items-center justify-center rounded-xl border text-xl font-semibold transition-all sm:text-2xl ${wordTile[state]}`}>{letter}</div>; }); })}</div><div className="mt-5 text-center text-sm text-white/55">{gameMessage}</div><div className="mt-6 space-y-2">{KEYBOARD_ROWS.map(row => <div key={row} className="flex justify-center gap-1.5">{row.split('').map(letter => <button key={letter} onClick={() => { if (!wordleDone && currentGuess.length < 5) setCurrentGuess(value => `${value}${letter}`); }} className={`h-10 min-w-[25px] rounded-lg border px-1 text-[11px] font-semibold transition-all sm:min-w-[34px] ${wordTile[keyboardStates[letter] || 'empty']}`} >{letter}</button>)}</div>)}<div className="flex justify-center gap-2 pt-1"><button onClick={() => setCurrentGuess(value => value.slice(0, -1))} className="btn-ghost px-3 py-2 text-xs">Delete</button><button onClick={submitGuess} className="btn-primary px-5 py-2 text-xs">Enter</button></div></div></section> : <section className="grid gap-6 lg:grid-cols-[1fr_280px]"><div className="rounded-[30px] border border-white/[0.08] bg-white/[0.035] p-4 shadow-2xl shadow-fuchsia-950/10 sm:p-7"><div className="mb-5 flex items-center justify-between"><div><div className="section-title mb-1"><Grid3X3 size={14} /> Pattern grid</div><p className="text-xs text-white/35">Tap a cell and type a number.</p></div><button onClick={resetSudoku} className="btn-ghost flex items-center gap-2 px-3 py-2 text-xs"><RotateCcw size={13} /> Reset</button></div><div className="mx-auto grid max-w-[440px] grid-cols-9 overflow-hidden rounded-2xl border-2 border-fuchsia-300/25">{board.map((cell, index) => { const given = SUDOKU_PUZZLE[index] !== 0; const row = Math.floor(index / 9); const column = index % 9; return <input key={index} aria-label={`Sudoku row ${row + 1} column ${column + 1}`} value={cell || ''} readOnly={given} maxLength={1} inputMode="numeric" onChange={event => updateSudoku(index, event.target.value.replace(/[^1-9]/g, ''))} className={`aspect-square w-full border-b border-r border-white/10 bg-transparent text-center text-lg outline-none transition-colors focus:bg-fuchsia-400/15 sm:text-2xl ${given ? 'font-semibold text-fuchsia-100' : 'text-emerald-200'} ${(column + 1) % 3 === 0 && column !== 8 ? 'border-r-fuchsia-300/30' : ''} ${(row + 1) % 3 === 0 && row !== 8 ? 'border-b-fuchsia-300/30' : ''}`} />; })}</div></div><div className="glass-card p-6"><div className="section-title mb-2"><Check size={14} /> Check-in</div><p className="text-sm leading-6 text-white/45">{sudokuMessage}</p><button onClick={checkSudoku} className="btn-primary mt-6 w-full">Check board</button><div className="mt-6 rounded-2xl border border-fuchsia-300/10 bg-fuchsia-300/5 p-4 text-xs leading-5 text-white/35">Use this as a two-minute reset between tasks. There is no timer and no pressure.</div></div></section>}
    </div>
  );
}
