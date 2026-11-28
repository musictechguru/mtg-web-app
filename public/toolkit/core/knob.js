// Knob position (0 to 1) for a control value, and back. Pure.
// ms knobs are squared, for finer control at short times; Hz knobs are logarithmic; synced
// delay times move in whole steps of the side's Note grid (the range's minimum); others are
// linear and snap to their step. A range with no width (Note 1/1 on a 1/1 maximum) sits at 0.

export function valueToPos(param, value, [min, max]) {
  if (!(max > min)) return 0;
  let pos;
  if (param.unit === 'ms') pos = Math.sqrt(Math.max(0, value - min) / (max - min));
  else if (param.unit === 'Hz') pos = Math.log(value / min) / Math.log(max / min);
  else pos = (value - min) / (max - min);
  return Number.isFinite(pos) ? Math.min(1, Math.max(0, pos)) : 0;
}

export function posToValue(param, pos, [min, max]) {
  if (!(max > min)) return min;
  const p = Math.min(1, Math.max(0, pos));
  if (param.unit === 'ms') return Math.round(min + (max - min) * p * p);
  if (param.unit === 'Hz') return Math.round(min * Math.pow(max / min, p));
  if (param.unit === 'beats') return min + Math.round((p * (max - min)) / min) * min;
  const step = param.step || 1;
  return min + Math.round((p * (max - min)) / step) * step;
}
