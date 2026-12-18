import { useMemo } from 'react';
import { downloadText } from '../lib/download';
import { buildEvidence, evidenceCaveats, evidenceToJson } from '../model/evidence';
import { useAppState } from '../state/appState';
import { deriveRecord } from '../state/record';
import './EvidenceExport.css';

/**
 * One file for the judges. The caveats listed here are written into the file,
 * so the figures cannot travel without them.
 */
export function EvidenceExport() {
  const block = useAppState((state) => state.block);
  const weather = useAppState((state) => state.weather);
  const runs = useAppState((state) => state.runs);
  const periods = useAppState((state) => state.periods);
  const voices = useAppState((state) => state.voices);

  // The block as recorded, not the stage's "missing well reading" scenario.
  const input = useMemo(() => {
    const { plan, review } = deriveRecord(block, weather, 'measured', runs);
    return { block, plan, review, runs, periods, voices };
  }, [block, weather, runs, periods, voices]);

  const caveats = useMemo(() => evidenceCaveats(input), [input]);

  const download = () => {
    const file = buildEvidence({ ...input, generatedAt: new Date().toISOString() });
    downloadText(`liwa-waterline-evidence-${block.id}.json`, evidenceToJson(file), 'application/json');
  };

  return (
    <div className="evidence">
      <p className="prose">
        One file with the block record, the issued plan, both periods and their totals, the signed
        difference, the log behind it and both voices.
      </p>
      <div className="evidence__caveats">
        <p className="label">Written into the file</p>
        <ul>
          {caveats.map((caveat) => (
            <li key={caveat}>{caveat}</li>
          ))}
        </ul>
      </div>
      <button type="button" className="button evidence__download" onClick={download}>
        Download the evidence file
      </button>
    </div>
  );
}
