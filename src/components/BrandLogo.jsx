import React from 'react'

export default function BrandLogo() {
  return (
    <div className="flex items-center gap-2 select-none">
      <div className="flex h-6 w-6 items-center justify-center rounded-[2px] bg-[#16a34a] text-[11px] font-black tracking-tighter text-white border border-emerald-400/50">
        FS
      </div>
      <div className="flex items-baseline gap-1.5 leading-none">
        <span className="font-mono-num text-sm font-black tracking-tight text-white">
          FUT.<span className="text-emerald-400">SALV.ES</span>
        </span>
        <span className="hidden text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400 xl:inline">
          SCOUT SYSTEM
        </span>
      </div>
    </div>
  )
}
