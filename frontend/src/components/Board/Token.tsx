import clsx from "clsx";
import { colorHex, readableColor } from "../../utils/colors";
import type { Token as TokenType } from "../../types/game";

interface Props {
  token: TokenType;
  index: number;
  total: number;
  movable: boolean;
  onClick: () => void;
}

export function Token({ token, index, total, movable, onClick }: Props) {
  const offsets = clusterOffset(index, total);
  return (
    <button
      onClick={onClick}
      disabled={!movable}
      className={clsx(
        "absolute grid place-items-center rounded-full border-2 border-white text-[10px] font-black shadow-token transition",
        movable ? "z-20 animate-pop ring-4 ring-amber-300 hover:scale-110" : "z-10",
      )}
      style={{
        width: total > 1 ? "48%" : "62%",
        height: total > 1 ? "48%" : "62%",
        left: offsets.left,
        top: offsets.top,
        backgroundColor: colorHex[token.color],
        color: readableColor(token.color),
      }}
      title={movable ? "Move token" : `${token.color} token`}
      aria-label={`${token.color} token ${token.token_number + 1}`}
    >
      {token.token_number + 1}
    </button>
  );
}

function clusterOffset(index: number, total: number) {
  if (total <= 1) return { left: "19%", top: "19%" };
  const positions = [
    { left: "6%", top: "6%" },
    { left: "46%", top: "6%" },
    { left: "6%", top: "46%" },
    { left: "46%", top: "46%" },
    { left: "26%", top: "26%" },
  ];
  return positions[index % positions.length];
}

