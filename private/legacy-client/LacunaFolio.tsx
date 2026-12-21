interface LacunaFolioProps {
  folio: '01' | '02' | '03' | '04';
}

const FOLIO_DATA: Record<
  LacunaFolioProps['folio'],
  | {kind: 'register'; label: string; register: string; chars: ReadonlyArray<string>}
  | {kind: 'key'; label: string; sequence: string; note: string}
> = {
  '01': {
    kind: 'register',
    label: 'FOLIO 01',
    register: 'REGISTER I',
    chars: ['Q', 'B', 'V', 'N', 'K', 'T', 'I', 'X', 'S'],
  },
  '02': {
    kind: 'register',
    label: 'FOLIO 02',
    register: 'REGISTER II',
    chars: ['A', 'Z', 'F', 'U', 'D', 'L', 'P', 'R', 'E'],
  },
  '03': {
    kind: 'key',
    label: 'FOLIO 03',
    sequence: 'II · I · III · II · III · I · I · III · II',
    note: 'one witness for each position.',
  },
  '04': {
    kind: 'register',
    label: 'FOLIO 04',
    register: 'REGISTER III',
    chars: ['H', 'C', 'O', 'Y', 'T', 'G', 'W', 'M', 'J'],
  },
};

export function LacunaFolio({folio}: LacunaFolioProps) {
  const data = FOLIO_DATA[folio];

  return (
    <main className="lacuna-folio-stage" data-folio={folio}>
      <section className="lacuna-folio-center" aria-label={data.label}>
        <p className="lacuna-folio-label">{data.label}</p>

        {data.kind === 'register' ? (
          <>
            <p className="lacuna-folio-register">{data.register}</p>
            <div className="lacuna-register-row" aria-label={data.chars.join(' ')}>
              {data.chars.map((char, index) => (
                <span key={`${folio}-${index}`} className="lacuna-register-cell">
                  {char}
                </span>
              ))}
            </div>
          </>
        ) : (
          <>
            <p className="lacuna-folio-sequence">{data.sequence}</p>
            <p className="lacuna-folio-note">{data.note}</p>
          </>
        )}
      </section>
    </main>
  );
}
