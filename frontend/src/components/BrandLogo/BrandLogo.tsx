import logoUrl from "../../utils/ludo-royale-logo.png";

interface Props {
  size?: "large" | "medium" | "small";
}

export function BrandLogo({ size = "medium" }: Props) {
  return (
    <div className={`brand-logo brand-logo-${size}`} aria-label="Ludo Royale">
      <img src={logoUrl} alt="Ludo Royale" className="brand-logo-image" draggable={false} />
    </div>
  );
}
