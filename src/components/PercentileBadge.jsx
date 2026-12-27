import React from 'react'
import { getPercentileColor } from '../utils/statsEngine.js'
import { POSITION_MAP } from '../data/metrics.js'

export function PercentileBadge({ pct, size = 'sm' }) {
  const safe = Math.max(0, Math.min(100, Math.round(pct ?? 0)))
  const style = getPercentileColor(safe)
  const sizeClass =
    size === 'xs'
      ? 'px-1.5 py-0.5 text-[10px]'
      : size === 'lg'
        ? 'px-2.5 py-1 text-xs'
        : 'px-2 py-0.5 text-[11px]'

  return (
    <span className={`inline-flex items-center justify-center rounded-md font-mono-num font-bold ${style.badge} ${sizeClass}`}>
      P{safe}
    </span>
  )
}

export function PositionBadge({ pos }) {
  const info = POSITION_MAP[pos] || { short: pos, color: '#64748b' }
  return (
    <span
      className="inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white"
      style={{ backgroundColor: info.color }}
    >
      {info.short}
    </span>
  )
}
