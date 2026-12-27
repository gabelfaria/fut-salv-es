import React from 'react'
import { getPercentileColor } from '../utils/statsEngine.js'

const PES_POS_COLORS = {
  GOL: 'bg-[#d97706] text-white border-[#f59e0b]',
  ZAG: 'bg-[#2563eb] text-white border-[#3b82f6]',
  LAT: 'bg-[#0284c7] text-white border-[#38bdf8]',
  VOL: 'bg-[#15803d] text-white border-[#22c55e]',
  MEI: 'bg-[#16a34a] text-white border-[#4ade80]',
  PON: 'bg-[#dc2626] text-white border-[#f87171]',
  ATA: 'bg-[#b91c1c] text-white border-[#ef4444]',
}

export function PercentileBadge({ pct, size = 'sm' }) {
  const safe = Math.max(0, Math.min(100, Math.round(pct ?? 0)))
  const style = getPercentileColor(safe)
  const sizeClass =
    size === 'xs'
      ? 'px-1 py-0 text-[10px] leading-4'
      : size === 'lg'
        ? 'px-2 py-0.5 text-xs'
        : 'px-1.5 py-0.5 text-[10px]'

  return (
    <span className={`inline-flex items-center justify-center rounded-[2px] font-mono-num font-bold ${style.badge} ${sizeClass}`}>
      {safe}
    </span>
  )
}

export function PositionBadge({ pos, className = '' }) {
  const style = PES_POS_COLORS[pos] || 'bg-slate-600 text-white border-slate-500'
  return (
    <span
      className={`inline-flex w-9 items-center justify-center rounded-[2px] border px-1 py-0.5 font-mono-num text-[10px] font-black tracking-wider ${style} ${className}`}
    >
      {pos}
    </span>
  )
}

/**
 * Seta clássica de condição/forma inspirada no Winning Eleven / PES (PS2) baseada no Overall
 */
export function FormArrow({ overall }) {
  if (overall >= 88) {
    return (
      <span title={`Forma Excelente (OVR ${overall})`} className="inline-flex h-4 w-4 items-center justify-center rounded-[2px] bg-red-600 text-[10px] font-black text-white">
        ↑
      </span>
    )
  }
  if (overall >= 81) {
    return (
      <span title={`Em Alta (OVR ${overall})`} className="inline-flex h-4 w-4 items-center justify-center rounded-[2px] bg-amber-500 text-[10px] font-black text-slate-950">
        ↗
      </span>
    )
  }
  if (overall >= 74) {
    return (
      <span title={`Regular (OVR ${overall})`} className="inline-flex h-4 w-4 items-center justify-center rounded-[2px] bg-emerald-500 text-[10px] font-black text-slate-950">
        →
      </span>
    )
  }
  if (overall >= 68) {
    return (
      <span title={`Oscilando (OVR ${overall})`} className="inline-flex h-4 w-4 items-center justify-center rounded-[2px] bg-sky-500 text-[10px] font-black text-white">
        ↘
      </span>
    )
  }
  return (
    <span title={`Abaixo (OVR ${overall})`} className="inline-flex h-4 w-4 items-center justify-center rounded-[2px] bg-slate-500 text-[10px] font-black text-white">
      ↓
    </span>
  )
}
