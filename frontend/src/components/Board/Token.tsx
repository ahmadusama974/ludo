import clsx from "clsx";
import type { CSSProperties } from "react";
import { colorHex, readableColor } from "../../utils/colors";
import type { Token as TokenType } from "../../types/game";

interface Props {
  token: TokenType;
  row: number;
  col: number;
  index: number;
  total: number;
  movable: boolean;
  moving: boolean;
  stepMs: number;
  onPreviewStart: () => void;
  onPreviewEnd: () => void;
  onClick: () => void;
}

export function Token({ token, row, col, index, total, movable, moving, stepMs, onPreviewStart, onPreviewEnd, onClick }: Props) {
  const position = tokenPosition(row, col, index, total);
  const style = {
    width: `${position.size}%`,
    height: `${position.size}%`,
    left: `${position.left}%`,
    top: `${position.top}%`,
    backgroundColor: colorHex[token.color],
    color: readableColor(token.color),
    "--token-step-ms": `${stepMs}ms`,
  } as CSSProperties;

  return (
    <button
      onClick={onClick}
      onFocus={onPreviewStart}
      onBlur={onPreviewEnd}
      onMouseEnter={onPreviewStart}
      onMouseLeave={onPreviewEnd}
      onTouchStart={onPreviewStart}
      disabled={!movable}
      className={clsx(
        "ludo-token pointer-events-auto absolute grid place-items-center rounded-full border-2 border-white text-[10px] font-black shadow-token",
        movable ? "z-30 token-movable ring-4 ring-amber-300" : "z-20",
        moving && "token-moving",
      )}
      style={style}
      title={movable ? "Move token" : `${token.color} token`}
      aria-label={`${token.color} token ${token.token_number + 1}`}
    >
      {token.token_number + 1}
    </button>
  );
}

function tokenPosition(row: number, col: number, index: number, total: number) {
  const cell = 100 / 15;
  const size = total > 1 ? cell * 0.48 : cell * 0.62;
  const offset = clusterOffset(index, total);
  return {
    left: col * cell + offset.x * cell,
    top: row * cell + offset.y * cell,
    size,
  };
}

function clusterOffset(index: number, total: number) {
  if (total <= 1) return { x: 0.19, y: 0.19 };
  const positions = [
    { x: 0.06, y: 0.06 },
    { x: 0.46, y: 0.06 },
    { x: 0.06, y: 0.46 },
    { x: 0.46, y: 0.46 },
    { x: 0.26, y: 0.26 },
  ];
  return positions[index % positions.length];
}
