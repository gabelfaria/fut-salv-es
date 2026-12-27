import React, { useMemo, useState, useRef, useEffect } from 'react'
import { Search, X } from 'lucide-react'
import { normalizeText } from '../utils/statsEngine.js'
import { PositionBadge } from './PercentileBadge.jsx'

export default function PlayerSearch({ players, onSelectPlayer, placeholder = 'Buscar jogador ou equipe...', className = '' }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    function handleOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const results = useMemo(() => {
    const q = normalizeText(query.trim())
    if (!q) return players.slice(0, 6)
    return players
      .filter((p) => {
        const hay = normalizeText(`${p.nome} ${p.time} ${p.liga} ${p.posicao}`)
        return hay.includes(q)
      })
      .slice(0, 8)
  }, [query, players])

  return (
    <div ref={ref} className={`relative ${className}`}>
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          placeholder={placeholder}
          className="w-full rounded-[2px] border border-slate-200 bg-white py-2.5 pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-[#2c3545] dark:bg-slate-900/90 dark:text-slate-100"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="absolute right-3 rounded p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            aria-label="Limpar busca"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-80 overflow-y-auto rounded-[2px] border border-slate-200 bg-white p-1.5 shadow-2xl dark:border-[#2c3545] dark:bg-[#141922]">
          {results.length === 0 ? (
            <div className="px-3 py-4 text-center text-sm text-slate-500">
              Nenhum jogador ou equipe encontrado.
            </div>
          ) : (
            results.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  onSelectPlayer(p.id)
                  setQuery('')
                  setOpen(false)
                }}
                className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition hover:bg-slate-100 dark:hover:bg-slate-800/80"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">{p.nome}</span>
                    {p.isGuest && (
                      <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-cyan-500">
                        Convidado
                      </span>
                    )}
                  </div>
                  <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {p.time} • {p.liga} • {p.idade} anos
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <PositionBadge pos={p.posicao} />
                  <span className="font-mono-num text-sm font-extrabold text-emerald-500">{p.overall}</span>
                </div>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}
