interface PhaseToplineProps {
  level: string;
}

export function PhaseTopline({level}: PhaseToplineProps) {
  return (
    <header className="topline">
      <span className="level">
        <i aria-hidden="true" /> {level}
      </span>
      <span className="wordmark">PALIMPSEST</span>
    </header>
  );
}
