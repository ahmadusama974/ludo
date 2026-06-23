import clsx from "clsx";
import { Star, Trophy } from "lucide-react";
import type { Color, Tile, Token as TokenType, ValidMove } from "../../types/game";
import { colorHex } from "../../utils/colors";
import { Token } from "./Token";

interface Props {
  tile: Tile | undefined;
  row: number;
  col: number;
  tokens: Record<string, TokenType>;
  validMoves: ValidMove[];
  canAct: boolean;
  onMove: (tokenId: string) => void;
}

export function LudoTile({ tile, row, col, tokens, validMoves, canAct, onMove }: Props) {
  const baseColor = homeColorForCell(row, col);
  const occupants = tile?.occupants ?? [];
  const validTokenIds = new Set(validMoves.map((move) => move.token_id));

  return (
    <div
      className={clsx(
        "board-cell relative overflow-hidden border border-white/70",
        tile ? "bg-white" : "bg-white/25",
        tile?.type === "track" && "bg-white",
        tile?.type === "safe" && "bg-amber-50",
        tile?.type === "final" && "checker",
        tile?.type === "home" && "checker",
        tile?.type === "finish" && "bg-slate-950",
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
      {tile?.color && tile.type !== "home" && tile.type !== "final" && (
        <span
          className="absolute inset-x-1 bottom-1 h-1 rounded-full"
          style={{ backgroundColor: colorHex[tile.color] }}
        />
      )}
      {occupants.map((tokenId, index) => {
        const token = tokens[tokenId];
        if (!token) return null;
        return (
          <Token
            key={tokenId}
            token={token}
            index={index}
            total={occupants.length}
            movable={canAct && validTokenIds.has(tokenId)}
            onClick={() => onMove(tokenId)}
          />
        );
      })}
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
