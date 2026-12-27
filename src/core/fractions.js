// Ratios in the UI and the reference distributions come from integer counts.
// At a decimal half-step, division before multiplication can lose one ulp
// (e.g. (203 / 400) * 1000). Bound this correction to floating-point noise.
// With lengths <= 50,000 the closest non-tie differs by >= 1 / 100,000 ticks.
export function fractionTicks(value,scale){
  const ticks=value*scale
  return Math.round(ticks+Number.EPSILON*Math.abs(ticks))
}
export function percentage(value,decimals=1){
  if(!Number.isFinite(value))return '—'
  const step=10**decimals
  const t=fractionTicks(Math.abs(value),100*step)
  return (Math.sign(value)*t/step).toFixed(decimals)+'%'
}
