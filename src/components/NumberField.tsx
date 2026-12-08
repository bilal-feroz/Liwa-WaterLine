import { useEffect, useId, useState } from 'react';

interface NumberFieldProps {
  label: string;
  value: number | null;
  min: number;
  max: number;
  step?: number;
  /** Shown after the label, for example "L/min". */
  unit?: string;
  hint?: string;
  /** When true an empty field is valid and reports null (reading not taken). */
  optional?: boolean;
  integer?: boolean;
  onCommit(value: number | null): void;
}

/**
 * A numeric input that only reports values inside its range. Out-of-range or
 * unfinished typing stays in the box, marked invalid, and never reaches the
 * irrigation model.
 */
export function NumberField({
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  hint,
  optional = false,
  integer = false,
  onCommit,
}: NumberFieldProps) {
  const id = useId();
  const [text, setText] = useState(value === null ? '' : String(value));

  // Follow outside changes (reset, another window) without fighting the typist.
  useEffect(() => {
    setText((current) => {
      const typed = current.trim() === '' ? null : Number(current);
      return typed === value ? current : value === null ? '' : String(value);
    });
  }, [value]);

  const parse = (raw: string): { valid: boolean; value: number | null } => {
    if (raw.trim() === '') return { valid: optional, value: null };
    const parsed = Number(raw);
    const ok =
      Number.isFinite(parsed) && parsed >= min && parsed <= max && (!integer || Number.isInteger(parsed));
    return { valid: ok, value: ok ? parsed : null };
  };

  const state = parse(text);

  return (
    <label className="field" htmlFor={id}>
      <span>
        {label}
        {unit && <span className="field__hint"> ({unit})</span>}
      </span>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step={step}
        value={text}
        placeholder={optional ? 'Not measured' : undefined}
        aria-invalid={!state.valid}
        aria-describedby={hint || !state.valid ? `${id}-hint` : undefined}
        onChange={(event) => {
          setText(event.target.value);
          const next = parse(event.target.value);
          if (next.valid) onCommit(next.value);
        }}
      />
      {(hint || !state.valid) && (
        <span id={`${id}-hint`} className={`field__hint${state.valid ? '' : ' field__hint--error'}`}>
          {state.valid ? hint : `Enter ${integer ? 'a whole number' : 'a number'} from ${min} to ${max}.`}
        </span>
      )}
    </label>
  );
}
