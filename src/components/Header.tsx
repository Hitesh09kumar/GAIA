import { Info } from "lucide-react";

interface HeaderProps {
  onOpenAbout: () => void;
}

export function Header({ onOpenAbout }: HeaderProps) {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <div className="brand">
          <span className="brand-name">GAIA</span>
          <span className="brand-divider" aria-hidden="true" />
          <span className="brand-subtitle">General AI Image Analysis</span>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onOpenAbout}
        >
          <Info size={15} aria-hidden="true" />
          <span>About</span>
        </button>
      </div>
    </header>
  );
}
