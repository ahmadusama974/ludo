import type { GameState } from "../../types/game";
import { LudoTile } from "./LudoTile";

interface Props {
  state: GameState;
  canAct: boolean;
  onMove: (tokenId: string) => void;
}

export function LudoBoard({ state, canAct, onMove }: Props) {
  const tileMap = new Map(state.board.map((tile) => [`${tile.row}-${tile.col}`, tile]));

  return (
    <section className="mx-auto w-full max-w-[min(82vh,760px)]">
      <div className="aspect-square rounded-lg border-4 border-slate-950 bg-white p-1 shadow-board">
        <div className="grid h-full w-full grid-cols-[repeat(15,minmax(0,1fr))] grid-rows-[repeat(15,minmax(0,1fr))] overflow-hidden rounded-md border border-slate-200">
          {Array.from({ length: 15 }).map((_, row) =>
            Array.from({ length: 15 }).map((__, col) => (
              <LudoTile
                key={`${row}-${col}`}
                row={row}
                col={col}
                tile={tileMap.get(`${row}-${col}`)}
                tokens={state.tokens}
                validMoves={state.valid_moves}
                canAct={canAct}
                onMove={onMove}
              />
            )),
          )}
        </div>
      </div>
    </section>
  );
}

