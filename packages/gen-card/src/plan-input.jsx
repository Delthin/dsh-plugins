import React, { useEffect, useState } from 'react';

export function PlanInput({ value, type = 'text', onValue, t, ...props }) {
  const [raw, setRaw] = useState(String(value));
  const [invalid, setInvalid] = useState(false);
  useEffect(() => { setRaw(String(value)); setInvalid(false); }, [value]);
  function change(event) {
    const next = event.target.value;
    setRaw(next);
    const valid = type === 'number'
      ? next !== '' && Number.isInteger(Number(next)) && Number(next) >= 1 && Number(next) <= 1440
      : type === 'time' ? /^([01]\d|2[0-3]):[0-5]\d$/.test(next) : next.trim().length > 0;
    setInvalid(!valid);
    if (valid) onValue(type === 'number' ? Number(next) : next);
  }
  return <span className="gc-plan-input"><input {...props} type={type} value={raw} required aria-invalid={invalid} onChange={change} />{invalid && <span role="alert" className="gc-error">{t(type === 'number' ? 'range' : 'required')}</span>}</span>;
}
