import clsx from "clsx";
import {
  ArrowDown,
  ArrowDownLeft,
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpLeft,
  ArrowUpRight,
  Star,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import type { Color, Tile } from "../../types/game";
import { colorHex } from "../../utils/colors";

interface Props {
  tile: Tile | undefined;
  row: number;
  col: number;
  preview?: boolean;
  capturePreview?: boolean;
}

export function LudoTile({ tile, row, col, preview = false, capturePreview = false }: Props) {
  const baseColor = homeColorForCell(row, col);
  const hasStack = Boolean(tile && tile.occupants.length > 1);
  const pathArrow = tile ? turnArrowForTile(tile.id) : null;
  const PathArrowIcon = pathArrow?.icon;

  return (
    <div
      className={clsx(
        "ludo-tile board-cell relative overflow-hidden border",
        !tile && "ludo-tile-empty",
        tile?.type === "track" && "ludo-tile-track",
        tile?.type === "safe" && "ludo-tile-safe",
        tile?.type === "final" && "ludo-tile-final",
        tile?.type === "home" && "ludo-tile-home",
        tile?.type === "finish" && "ludo-tile-finish",
        preview && "ludo-tile-preview",
        capturePreview && "ludo-tile-capture-preview",
      )}
      style={{
        backgroundColor:
          tile?.type === "final" || tile?.type === "home"
            ? `${colorHex[tile.color!]}33`
            : baseColor
              ? `${colorHex[baseColor]}22`
              : undefined,
      }}
    >
      {tile?.type === "safe" && (
        <Star className="absolute left-1/2 top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 fill-amber-400 text-amber-500 sm:h-4 sm:w-4" />
      )}
      {tile?.type === "finish" && (
        <Trophy className="absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 text-amber-300" />
      )}
      {PathArrowIcon && (
        <span
          className="ludo-path-arrow"
          style={pathArrow.color ? { color: colorHex[pathArrow.color] } : undefined}
          aria-hidden="true"
        >
          <PathArrowIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={3} />
        </span>
      )}
      {hasStack && (
        <span className="absolute right-0.5 top-0.5 z-10 grid h-4 w-4 place-items-center rounded-full bg-slate-950 text-[10px] font-black text-white shadow-sm">
          {tile!.occupants.length}
        </span>
      )}
      {tile?.color && tile.type !== "home" && tile.type !== "final" && (
        <span
          className="absolute inset-x-1 bottom-1 h-1 rounded-full"
          style={{ backgroundColor: colorHex[tile.color] }}
        />
      )}
    </div>
  );
}

function homeColorForCell(row: number, col: number): Color | null {
  if (row <= 5 && col <= 5) return "red";
  if (row <= 5 && col >= 9) return "blue";
  if (row >= 9 && col >= 9) return "green";
  if (row >= 9 && col <= 5) return "yellow";
  return null;
}

type TurnArrow = {
  icon: LucideIcon;
  color?: Color;
};

const TURN_ARROWS: Record<string, TurnArrow> = {
  "track-4": { icon: ArrowUpRight, color: "red" },
  "track-10": { icon: ArrowRight },
  "track-12": { icon: ArrowDown, color: "blue" },
  "track-17": { icon: ArrowDownRight },
  "track-23": { icon: ArrowDown },
  "track-25": { icon: ArrowLeft, color: "green" },
  "track-30": { icon: ArrowDownLeft },
  "track-36": { icon: ArrowLeft },
  "track-38": { icon: ArrowUp, color: "yellow" },
  "track-43": { icon: ArrowUpLeft },
  "track-49": { icon: ArrowUp },
  "track-51": { icon: ArrowRight, color: "red" },
};

function turnArrowForTile(tileId: string): TurnArrow | null {
  return TURN_ARROWS[tileId] ?? null;
}
