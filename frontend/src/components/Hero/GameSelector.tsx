import { GAME_META } from '../../games/arcade';
import type { ArcadeGame } from '../../types';

const GAMES: ArcadeGame[] = ['pong', 'snake', 'breakout', 'dodge'];

interface GameSelectorProps {
  activeGame: ArcadeGame;
  playerName: string;
  onSelectGame: (game: ArcadeGame) => void;
  onPlayerNameChange: (name: string) => void;
  onOpenHelp: () => void;
  helpBtnRef: React.RefObject<HTMLButtonElement | null>;
}

/**
 * Cartridge switcher bar with optional leaderboard player name input
 * and accessible How To Play modal trigger.
 */
export default function GameSelector({
  activeGame,
  playerName,
  onSelectGame,
  onPlayerNameChange,
  onOpenHelp,
  helpBtnRef,
}: GameSelectorProps) {
  return (
    <div
      className="mb-3 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 border-b-2 border-ink pb-3"
      role="group"
      aria-label="Select arcade game"
    >
      <span className="mr-1 hidden min-[1100px]:block font-mono text-[10px] font-bold tracking-[0.2em] text-faded">
        CARTRIDGE
      </span>

      {GAMES.map((g) => {
        const item = GAME_META[g];
        const isSelected = activeGame === g;
        return (
          <button
            key={g}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelectGame(g)}
            className={`min-h-[38px] cursor-pointer border-2 border-ink px-3 py-1.5 font-mono text-[11px] font-bold tracking-[0.14em] transition-colors ${
              isSelected ? 'hard-shadow-sm bg-sun' : 'bg-cream hover:bg-white'
            }`}
          >
            {item.num} {item.label}
          </button>
        );
      })}

      <div className="col-span-2 grid grid-cols-2 items-center gap-2 sm:ml-auto sm:flex">
        <label
          htmlFor="hero-player"
          className="hidden sm:block font-mono text-[10px] font-bold tracking-[0.16em] text-faded"
        >
          PLAYER
        </label>
        <input
          id="hero-player"
          value={playerName}
          onChange={(e) => onPlayerNameChange(e.target.value)}
          maxLength={24}
          placeholder="YOUR NAME"
          aria-label="Your player name for the optional leaderboard"
          className="min-h-[38px] w-full min-w-0 border-2 border-ink bg-white px-2.5 py-1 font-mono text-[11px] font-bold uppercase placeholder:text-faded sm:w-36"
        />
        <button
          ref={helpBtnRef}
          type="button"
          onClick={onOpenHelp}
          className="hard-shadow-sm btn-press btn-press-sm min-h-[38px] cursor-pointer border-2 border-ink bg-royal px-1 sm:px-3 py-1.5 font-mono text-[11px] font-bold tracking-[0.14em] text-white"
        >
          ? HOW TO PLAY
        </button>
      </div>
    </div>
  );
}

