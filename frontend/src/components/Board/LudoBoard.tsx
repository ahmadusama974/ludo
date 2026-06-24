import { useEffect, useMemo, useRef, useState } from "react";
import type { Color, GameState, Token as GameToken } from "../../types/game";
import { LudoTile } from "./LudoTile";
import { Token } from "./Token";

interface Props {
  state: GameState;
  canAct: boolean;
  onMove: (tokenId: string) => void;
}

export function LudoBoard({ state, canAct, onMove }: Props) {
  const tileMap = useMemo(() => new Map(state.board.map((tile) => [`${tile.row}-${tile.col}`, tile])), [state.board]);
  const tileById = useMemo(() => new Map(state.board.map((tile) => [tile.id, tile])), [state.board]);
  const validTokenIds = useMemo(() => new Set(state.valid_moves.map((move) => move.token_id)), [state.valid_moves]);
  const tokenTiles = useMemo(() => {
    const positions = new Map<string, string>();
    state.board.forEach((tile) => {
      tile.occupants.forEach((tokenId) => positions.set(tokenId, tile.id));
    });
    return positions;
  }, [state.board]);
  const previousTokens = useRef<Map<string, GameToken> | null>(null);
  const animationTimers = useRef<number[]>([]);
  const displayTilesRef = useRef<Record<string, string>>({});
  const [displayTiles, setDisplayTiles] = useState<Record<string, string>>({});
  const [movingTokens, setMovingTokens] = useState<Set<string>>(new Set());

  useEffect(() => {
    animationTimers.current.forEach((timer) => window.clearTimeout(timer));
    animationTimers.current = [];

    const currentTokens = snapshotTokens(state.tokens);
    const previous = previousTokens.current;
    const nextDisplayTiles: Record<string, string> = {};
    const currentDisplayTiles = displayTilesRef.current;
    tokenTiles.forEach((tileId, tokenId) => {
      nextDisplayTiles[tokenId] = currentDisplayTiles[tokenId] ?? tileId;
    });

    if (!previous) {
      const initialDisplayTiles = Object.fromEntries(tokenTiles) as Record<string, string>;
      displayTilesRef.current = initialDisplayTiles;
      setDisplayTiles(initialDisplayTiles);
      previousTokens.current = currentTokens;
      return;
    }

    const changedTokens = new Set<string>();
    Object.values(state.tokens).forEach((token) => {
      const previousToken = previous.get(token.id);
      const currentTileId = tokenTiles.get(token.id) ?? tileIdForToken(token);
      if (!currentTileId) {
        return;
      }
      if (!previousToken) {
        nextDisplayTiles[token.id] = currentTileId;
        return;
      }

      const previousTileId = tileIdForToken(previousToken);
      if (!previousTileId || previousTileId === currentTileId) {
        nextDisplayTiles[token.id] = currentTileId;
        return;
      }

      changedTokens.add(token.id);
      nextDisplayTiles[token.id] = currentDisplayTiles[token.id] ?? previousTileId;
      const route = buildTokenRoute(previousToken, token).filter((tileId) => tileById.has(tileId));
      const steps = route.length ? route : [currentTileId];
      const stepMs = steps.length <= 1 ? 180 : 132;

      steps.forEach((tileId, index) => {
        const timer = window.setTimeout(() => {
          setDisplayTiles((current) => {
            const next = { ...current, [token.id]: tileId };
            displayTilesRef.current = next;
            return next;
          });
        }, 40 + index * stepMs);
        animationTimers.current.push(timer);
      });

      const endTimer = window.setTimeout(() => {
        setDisplayTiles((current) => {
          const next = { ...current, [token.id]: currentTileId };
          displayTilesRef.current = next;
          return next;
        });
        setMovingTokens((current) => {
          const next = new Set(current);
          next.delete(token.id);
          return next;
        });
      }, 120 + steps.length * stepMs);
      animationTimers.current.push(endTimer);
    });

    displayTilesRef.current = nextDisplayTiles;
    setDisplayTiles(nextDisplayTiles);
    if (changedTokens.size) {
      setMovingTokens((current) => new Set([...current, ...changedTokens]));
    }
    previousTokens.current = currentTokens;

    return () => {
      animationTimers.current.forEach((timer) => window.clearTimeout(timer));
      animationTimers.current = [];
    };
  }, [state.tokens, tokenTiles, tileById]);

  const positionedTokens = useMemo(
    () =>
      state.board.flatMap((tile) =>
        tile.occupants.map((tokenId, index) => ({
          token: state.tokens[tokenId],
          tile,
          index,
          total: tile.occupants.length,
        })),
      ).filter((item) => Boolean(item.token)),
    [state.board, state.tokens],
  );

  return (
    <section className="mx-auto w-full max-w-[min(82vh,760px)]">
      <div className="board-shell aspect-square rounded-lg border-4 border-slate-950 bg-white p-1 shadow-board">
        <div className="relative h-full w-full overflow-hidden rounded-md border border-slate-200">
          <div className="grid h-full w-full grid-cols-[repeat(15,minmax(0,1fr))] grid-rows-[repeat(15,minmax(0,1fr))]">
          {Array.from({ length: 15 }).map((_, row) =>
            Array.from({ length: 15 }).map((__, col) => (
              <LudoTile
                key={`${row}-${col}`}
                row={row}
                col={col}
                tile={tileMap.get(`${row}-${col}`)}
              />
            )),
          )}
          </div>
          <div className="pointer-events-none absolute inset-0 z-20">
            {positionedTokens.map(({ token, tile, index, total }) => {
              const displayTile = tileById.get(displayTiles[token.id] ?? tile.id) ?? tile;
              return (
                <Token
                  key={token.id}
                  token={token}
                  row={displayTile.row}
                  col={displayTile.col}
                  index={index}
                  total={total}
                  movable={canAct && validTokenIds.has(token.id)}
                  moving={movingTokens.has(token.id)}
                  onClick={() => onMove(token.id)}
                />
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

const START_INDEX: Record<Color, number> = {
  red: 0,
  blue: 13,
  green: 26,
  yellow: 39,
};

const TRACK_LENGTH = 52;
const FINISH_PROGRESS = 58;

function snapshotTokens(tokens: Record<string, GameToken>) {
  return new Map(Object.values(tokens).map((token) => [token.id, { ...token }]));
}

function buildTokenRoute(previous: GameToken, current: GameToken) {
  const currentTileId = tileIdForToken(current);
  if (!currentTileId) return [];

  const isForwardMove =
    previous.color === current.color &&
    previous.position >= 0 &&
    current.position > previous.position &&
    current.position <= FINISH_PROGRESS;

  if (!isForwardMove) {
    return [currentTileId];
  }

  const route: string[] = [];
  for (let progress = previous.position + 1; progress <= current.position; progress += 1) {
    route.push(tileIdForProgress(current.color, progress));
  }
  return route;
}

function tileIdForToken(token: GameToken) {
  if (token.state === "home") return `${token.color}-home-${token.token_number}`;
  if (token.state === "active" && token.path_index !== null) return `track-${token.path_index}`;
  if (token.state === "final_path" && token.final_path_index !== null) return `${token.color}-final-${token.final_path_index}`;
  if (token.state === "finished") return "finish";
  return null;
}

function tileIdForProgress(color: Color, progress: number) {
  if (progress < TRACK_LENGTH) {
    return `track-${(START_INDEX[color] + progress) % TRACK_LENGTH}`;
  }
  if (progress < FINISH_PROGRESS) {
    return `${color}-final-${progress - TRACK_LENGTH}`;
  }
  return "finish";
}
