import React, { useMemo, useState } from 'react'
import { Plus, Trash2, RotateCcw, Radar, Star } from 'lucide-react'
import { METRICS, METRIC_MAP, POSITIONS } from '../data/metrics.js'
import { formatMetricValue, getOverallStyle } from '../utils/statsEngine.js'
import { PercentileBadge, PositionBadge } from '../components/PercentileBadge.jsx'

export default function ScoutPage({ players, mode, onSelectPlayer, favorites, onToggleFavorite }) {
  const [posicao, setPosicao] = useState('Todas')
  const [liga, setLiga] = useState('Todas')
  const [nacionalidade, setNacionalidade] = useState('Todas')
  const [minAge, setMinAge] = useState(16)
  const [maxAge, setMaxAge] = useState(40)
  const [filters, setFilters] = useState([
    { id: 1, metric: 'passesProgressivos', type: 'pct', min: 65 },
  ])

  const leagues = useMemo(() => Array.from(new Set(players.map((p) => p.liga))).sort(), [players])
  const nationalities = useMemo(() => Array.from(new Set(players.map((p) => p.nacionalidade))).sort(), [players])

  function addFilter() {
    setFilters((prev) => [
      ...prev,
      { id: Date.now(), metric: 'chancesCriadas', type: 'pct', min: 60 },
    ])
  }

  function updateFilter(id, patch) {
    setFilters((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)))
  }

  function removeFilter(id) {
    setFilters((prev) => prev.filter((f) => f.id !== id))
  }

  function reset() {
    setPosicao('Todas')
    setLiga('Todas')
    setNacionalidade('Todas')
    setMinAge(16)
    setMaxAge(40)
    setFilters([])
  }

  const results = useMemo(() => {
    return players
      .filter((p) => {
        if (posicao !== 'Todas' && p.posicao !== posicao) return false
        if (liga !== 'Todas' && p.liga !== liga) return false
        if (nacionalidade !== 'Todas' && p.nacionalidade !== nacionalidade) return false
        if (p.idade < Number(minAge) || p.idade > Number(maxAge)) return false
        for (const f of filters) {
          if (f.type === 'pct') {
            if ((p.percentiles?.[f.metric] ?? 0) < Number(f.min)) return false
          } else {
            if ((p.displayValues?.[f.metric] ?? 0) < Number(f.min)) return false
          }
        }
        return true
      })
      .sort((a, b) => b.overall - a.overall)
  }, [players, posicao, liga, nacionalidade, minAge, maxAge, filters])

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            Scout Avançado
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Combine filtros demográficos e múltiplos indicadores por percentil mínimo ou valor bruto.
          </p>
        </div>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1.5 rounded-[2px] border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 hover:border-slate-300 dark:border-[#2c3545] dark:bg-slate-900 dark:text-slate-300"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Limpar filtros
        </button>
      </div>

      {/* Filter Panel */}
      <div className="space-y-4 rounded-[3px] border border-slate-200 bg-white p-4 sm:p-5 dark:border-[#2c3545] dark:bg-[#141922]">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Posição</label>
            <select
              value={posicao}
              onChange={(e) => setPosicao(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="Todas">Todas</option>
              {POSITIONS.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Liga</label>
            <select
              value={liga}
              onChange={(e) => setLiga(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="Todas">Todas</option>
              {leagues.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Nacionalidade</label>
            <select
              value={nacionalidade}
              onChange={(e) => setNacionalidade(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="Todas">Todas</option>
              {nationalities.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Idade Mín.</label>
            <input
              type="number"
              min="15"
              max="45"
              value={minAge}
              onChange={(e) => setMinAge(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono-num text-xs font-bold dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Idade Máx.</label>
            <input
              type="number"
              min="15"
              max="45"
              value={maxAge}
              onChange={(e) => setMaxAge(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono-num text-xs font-bold dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
        </div>

        {/* Dynamic Metric Filters */}
        <div className="border-t border-slate-200 pt-4 dark:border-[#2c3545]">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Filtros de Indicadores ({filters.length})
            </span>
            <button
              type="button"
              onClick={addFilter}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-500 hover:bg-emerald-500/25"
            >
              <Plus className="h-3.5 w-3.5" /> Adicionar critério
            </button>
          </div>

          <div className="space-y-2">
            {filters.map((f) => (
              <div key={f.id} className="flex flex-wrap items-center gap-2 rounded-[2px] bg-slate-50 p-2 dark:bg-slate-900/70">
                <select
                  value={f.metric}
                  onChange={(e) => updateFilter(f.id, { metric: e.target.value })}
                  className="flex-1 min-w-[160px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
                >
                  {METRICS.map((m) => (
                    <option key={m.key} value={m.key}>{m.label}</option>
                  ))}
                </select>
                <select
                  value={f.type}
                  onChange={(e) => updateFilter(f.id, { type: e.target.value, min: e.target.value === 'pct' ? 65 : 1 })}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
                >
                  <option value="pct">Percentil ≥</option>
                  <option value="raw">Valor ({mode === 'per90' ? "/90'" : 'Total'}) ≥</option>
                </select>
                <input
                  type="number"
                  step={f.type === 'pct' ? '1' : '0.1'}
                  value={f.min}
                  onChange={(e) => updateFilter(f.id, { min: e.target.value })}
                  className="w-24 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono-num text-xs font-bold dark:border-slate-700 dark:bg-slate-950"
                />
                <button
                  type="button"
                  onClick={() => removeFilter(f.id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-500"
                  aria-label="Remover critério"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
          <Radar className="h-4 w-4 text-emerald-500" />
          <span>{results.length} jogadores encontrados</span>
        </div>

        {results.length === 0 ? (
          <div className="rounded-[3px] border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-[#2c3545] dark:bg-[#141922]">
            Nenhum jogador atende a todos os critérios. Tente reduzir o percentil mínimo.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {results.map((p) => {
              const isFav = favorites.some((f) => f.playerId === p.id)
              const ovrStyle = getOverallStyle(p.overall)
              return (
                <div
                  key={p.id}
                  className="flex flex-col justify-between rounded-[3px] border border-slate-200 bg-white p-4 transition hover:border-emerald-500/40 dark:border-[#2c3545] dark:bg-[#141922]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onSelectPlayer(p.id)}
                        className="truncate text-left text-base font-black text-slate-900 hover:text-emerald-500 dark:text-white block max-w-full"
                      >
                        {p.nome}
                      </button>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                        <PositionBadge pos={p.posicao} />
                        <span>{p.time}</span>
                        <span>•</span>
                        <span>{p.idade} anos</span>
                        <span>•</span>
                        <span>{p.nacionalidade}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(p)}
                        className="rounded-lg p-1 text-slate-400 hover:text-amber-400"
                        title="Favoritar"
                      >
                        <Star className={`h-4 w-4 ${isFav ? 'fill-amber-400 text-amber-400' : ''}`} />
                      </button>
                      <span className={`font-mono-num text-xl font-black ${ovrStyle.text}`}>{p.overall}</span>
                    </div>
                  </div>

                  {filters.length > 0 && (
                    <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-2.5 dark:border-[#2c3545]">
                      {filters.map((f) => (
                        <div key={f.id} className="flex items-center justify-between text-xs">
                          <span className="text-slate-500 dark:text-slate-400">{METRIC_MAP[f.metric]?.label}</span>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono-num font-bold text-slate-900 dark:text-white">
                              {formatMetricValue(p.displayValues?.[f.metric], f.metric, mode)}
                            </span>
                            <PercentileBadge pct={p.percentiles?.[f.metric]} size="xs" />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
