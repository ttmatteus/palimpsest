import {useState} from 'react';
import {ASSETS} from '../data/phases';
import {PhaseTopline} from './PhaseTopline';

export function PhaseOne() {
  const [imageError, setImageError] = useState(false);

  return (
    <main className="stage" data-phase="threshold">
      <PhaseTopline level="01" />

      <section className="center" aria-label="The first threshold">
        {!imageError ? (
          <img
            className="threshold-plate"
            src={ASSETS.plate01}
            width={1254}
            height={1254}
            alt="An upward-looking eye beneath the outline of a blank crimson tab."
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="threshold-plate flex aspect-square items-center justify-center border border-[#841b24]/30 text-sm text-[#85817c]">
            plate unavailable
          </div>
        )}
        <p className="clue">the page has a name.</p>
        <div className="trace" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      </section>
    </main>
  );
}
