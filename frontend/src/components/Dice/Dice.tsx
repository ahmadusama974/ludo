import clsx from "clsx";
import { Dices } from "lucide-react";

interface Props {
  value: number | null;
  canRoll: boolean;
  rollingKey: string | number | null;
  onRoll: () => void;
}

const pipMap: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

export function Dice({ value, canRoll, rollingKey, onRoll }: Props) {
  return (
    <button
      onClick={onRoll}
      disabled={!canRoll}
      className={clsx(
        "group grid h-28 w-28 place-items-center rounded-lg border-2 bg-white shadow-token transition",
        canRoll
          ? "border-slate-900 hover:-translate-y-0.5 hover:bg-amber-50"
          : "cursor-not-allowed border-slate-200 opacity-70",
      )}
      aria-label="Roll dice"
      title="Roll dice"
    >
      <div key={rollingKey ?? "empty"} className={clsx("relative grid h-20 w-20 grid-cols-3 gap-2 rounded-lg bg-slate-950 p-3", value && "animate-dice")}>
        {Array.from({ length: 9 }).map((_, index) => (
          <span
            key={index}
            className={clsx(
              "dice-pip rounded-full",
              value && pipMap[value]?.includes(index) ? "bg-white" : "bg-transparent",
            )}
          />
        ))}
        {!value && (
          <Dices className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-slate-300 transition group-hover:text-amber-300" size={28} />
        )}
      </div>
    </button>
  );
}
