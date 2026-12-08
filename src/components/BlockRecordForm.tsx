import type { CoverSource, Drainage, FlowSource } from '../model/block';
import { formatDate } from '../model/format';
import { COVER_SOURCE_LABEL, DRAINAGE_LABEL, FLOW_SOURCE_LABEL } from '../model/labels';
import { LIMITS } from '../model/limits';
import { resetRecord, setEt0, updateBlock } from '../state/actions';
import { useAppState } from '../state/appState';
import { NumberField } from './NumberField';
import './BlockRecordForm.css';

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * The record mapped with the owner at the farm gate, plus the week's ET0.
 * Editing it re-plans the week and redraws the tank and the message.
 */
export function BlockRecordForm() {
  const block = useAppState((state) => state.block);
  const weather = useAppState((state) => state.weather);

  return (
    <form className="record-form" onSubmit={(event) => event.preventDefault()}>
      <fieldset>
        <legend className="label">The block</legend>
        <div className="record-form__grid">
          <label className="field">
            Block name
            <input
              type="text"
              value={block.name}
              maxLength={40}
              onChange={(event) => updateBlock({ name: event.target.value })}
            />
          </label>
          <NumberField
            label="Palms on this valve"
            value={block.palms}
            {...LIMITS.palms}
            integer
            onCommit={(palms) => palms !== null && updateBlock({ palms })}
          />
          <NumberField
            label="Row spacing"
            unit="m"
            value={block.rowSpacingM}
            {...LIMITS.spacingM}
            step={0.5}
            onCommit={(rowSpacingM) => rowSpacingM !== null && updateBlock({ rowSpacingM })}
          />
          <NumberField
            label="Palm spacing"
            unit="m"
            value={block.palmSpacingM}
            {...LIMITS.spacingM}
            step={0.5}
            onCommit={(palmSpacingM) => palmSpacingM !== null && updateBlock({ palmSpacingM })}
          />
          <NumberField
            label="Ground cover"
            unit="%"
            value={Math.round(block.groundCover * 1000) / 10}
            min={Math.round(LIMITS.groundCover.min * 100)}
            max={Math.round(LIMITS.groundCover.max * 100)}
            hint="Share of the block shaded by palm crowns."
            onCommit={(percent) => percent !== null && updateBlock({ groundCover: percent / 100 })}
          />
          <label className="field">
            Cover checked by
            <select
              value={block.coverSource}
              onChange={(event) => updateBlock({ coverSource: event.target.value as CoverSource })}
            >
              {(Object.keys(COVER_SOURCE_LABEL) as CoverSource[]).map((source) => (
                <option key={source} value={source}>
                  {capitalise(COVER_SOURCE_LABEL[source])}
                </option>
              ))}
            </select>
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">The pump</legend>
        <div className="record-form__grid">
          <NumberField
            label="Flow through the valve"
            unit="L/min"
            value={block.flowLpm}
            {...LIMITS.flowLpm}
            onCommit={(flowLpm) => flowLpm !== null && updateBlock({ flowLpm })}
          />
          <label className="field">
            Flow measured by
            <select
              value={block.flowSource}
              onChange={(event) => updateBlock({ flowSource: event.target.value as FlowSource })}
            >
              {(Object.keys(FLOW_SOURCE_LABEL) as FlowSource[]).map((source) => (
                <option key={source} value={source}>
                  {capitalise(FLOW_SOURCE_LABEL[source])}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Flow checked on
            <input
              type="date"
              value={block.flowCheckedOn ?? ''}
              onChange={(event) => updateBlock({ flowCheckedOn: event.target.value || null })}
            />
          </label>
          <NumberField
            label="Usual run"
            unit="min"
            value={block.usualMinutes}
            {...LIMITS.usualMinutes}
            integer
            onCommit={(usualMinutes) => usualMinutes !== null && updateBlock({ usualMinutes })}
          />
          <NumberField
            label="Runs per day"
            value={block.runsPerDay}
            {...LIMITS.runsPerDay}
            integer
            onCommit={(runsPerDay) => runsPerDay !== null && updateBlock({ runsPerDay })}
          />
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">Salt and drainage</legend>
        <div className="record-form__grid">
          <NumberField
            label="Well water salinity, ECw"
            unit="dS/m"
            value={block.wellEcDsM}
            {...LIMITS.wellEcDsM}
            step={0.1}
            optional
            hint="Leave empty if no reading exists. A cut is then held."
            onCommit={(wellEcDsM) => updateBlock({ wellEcDsM })}
          />
          <NumberField
            label="Soil salinity, ECe"
            unit="dS/m"
            value={block.soilEceDsM}
            {...LIMITS.soilEceDsM}
            step={0.1}
            optional
            hint="A separate measurement from the well reading."
            onCommit={(soilEceDsM) => updateBlock({ soilEceDsM })}
          />
          <label className="field">
            Drainage
            <select
              value={block.drainage}
              onChange={(event) => updateBlock({ drainage: event.target.value as Drainage })}
            >
              {(Object.keys(DRAINAGE_LABEL) as Drainage[]).map((drainage) => (
                <option key={drainage} value={drainage}>
                  {capitalise(DRAINAGE_LABEL[drainage])}
                </option>
              ))}
            </select>
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">Reference evapotranspiration for the week</legend>
        <div className="record-form__grid record-form__grid--days">
          {weather.map((day, index) => (
            <NumberField
              key={day.date}
              label={formatDate(day.date)}
              unit="mm"
              value={day.et0Mm}
              {...LIMITS.et0Mm}
              step={0.1}
              onCommit={(et0Mm) => et0Mm !== null && setEt0(index, et0Mm)}
            />
          ))}
        </div>
      </fieldset>

      <div className="record-form__footer">
        <label className="record-form__check">
          <input
            type="checkbox"
            checked={!block.synthetic}
            onChange={(event) => updateBlock({ synthetic: !event.target.checked })}
          />
          These values were measured on the pilot block
        </label>
        <button type="button" className="button button--quiet" onClick={resetRecord}>
          Reset to the brief’s example
        </button>
      </div>
    </form>
  );
}
