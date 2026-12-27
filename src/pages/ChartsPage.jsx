import React, { useMemo, useState } from 'react'
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  LabelList,
} from 'recharts'
import { Crosshair, Layers, Users, Sparkles } from 'lucide-react'
import { METRICS, METRIC_MAP, POSITIONS, POSITION_MAP } from '../data/metrics.js'
import { findPlayerTwins, findUniquePlayers, formatMetricValue } from '../utils/statsEngine.js'
import { PercentileBadge, PositionBadge } from '../components/PercentileBadge.jsx'

const TABS = [
  { id: 'scatter', label: 'Dispersão', icon: Crosshair },
  { id: 'venn', label: 'Diagrama de Venn', icon: Layers },
  { id: 'twin', label: 'Gêmeo (Twin)', icon: Users },
  { id: 'unique', label: 'Único', icon: Sparkles },
]

export default function ChartsPage({
  players,
  mode,
  isDark,
  initialSubTab = 'scatter',
  initialTwinPlayerId = '',
  onSelectPlayer,
  onComparePair,
}) {
  const [subTab, setSubTab] = useState(initialSubTab)

  // Scatter state
  const [xMetric, setXMetric] = useState('xg')
  const [yMetric, setYMetric] = useState('gols')
  const [scatterPos, setScatterPos] = useState('Todas')
  const [showLabels, setShowLabels] = useState(true)

  // Venn state
  const [crit1, setCrit1] = useState({ metric: 'gols', min: mode === 'per90' ? 0.35 : 8 })
  const [crit2, setCrit2] = useState({ metric: 'driblesCertos', min: mode === 'per90' ? 2.0 : 40 })
  const [crit3, setCrit3] = useState({ metric: 'passesProgressivos', min: mode === 'per90' ? 4.0 : 90 })

  // Twin state
  const [twinId, setTwinId] = useState(initialTwinPlayerId || players[0]?.id || '')
  const [twinSamePos, setTwinSamePos] = useState(true)

  const scatterPool = useMemo(() => {
    const base = scatterPos === 'Todas' ? players : players.filter((p) => p.posicao === scatterPos)
    return base.map((p) => ({
      ...p,
      x: Number((p.displayValues?.[xMetric] ?? 0).toFixed(2)),
      y: Number((p.displayValues?.[yMetric] ?? 0).toFixed(2)),
      shortName: p.nome.split(' ').slice(-1)[0],
    }))
  }, [players, scatterPos, xMetric, yMetric])

  const avgX = useMemo(() => {
    if (!scatterPool.length) return 0
    return scatterPool.reduce((s, p) => s + p.x, 0) / scatterPool.length
  }, [scatterPool])

  const avgY = useMemo(() => {
    if (!scatterPool.length) return 0
    return scatterPool.reduce((s, p) => s + p.y, 0) / scatterPool.length
  }, [scatterPool])

  // Venn computations
  const vennResults = useMemo(() => {
    const all3 = []
    const only2 = []
    const only1 = []
    for (const p of players) {
      const m1 = (p.displayValues?.[crit1.metric] ?? 0) >= Number(crit1.min)
      const m2 = (p.displayValues?.[crit2.metric] ?? 0) >= Number(crit2.min)
      const m3 = (p.displayValues?.[crit3.metric] ?? 0) >= Number(crit3.min)
      const count = [m1, m2, m3].filter(Boolean).length
      if (count === 3) all3.push({ p, m1, m2, m3 })
      else if (count === 2) only2.push({ p, m1, m2, m3 })
      else if (count === 1) only1.push({ p, m1, m2, m3 })
    }
    return { all3, only2, only1 }
  }, [players, crit1, crit2, crit3])

  // Twin computations
  const twinTarget = players.find((p) => p.id === twinId) || players[0] || null
  const twins = useMemo(() => {
    if (!twinTarget) return []
    return findPlayerTwins(twinTarget, players, { limit: 10, samePositionOnly: twinSamePos })
  }, [twinTarget, players, twinSamePos])

  // Unique computations
  const uniques = useMemo(() => findUniquePlayers(players, mode), [players, mode])

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            Gráficos Avançados
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Visualizações interativas para descoberta de padrões, perfis parecidos e anomalias estatísticas.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-[2px] border border-slate-200 bg-white p-1 dark:border-[#2c3545] dark:bg-slate-900">
          {TABS.map((t) => {
            const Icon = t.icon
            const active = subTab === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* ================= DISPERSÃO ================= */}
      {subTab === 'scatter' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 rounded-[3px] border border-slate-200 bg-white p-3.5 dark:border-[#2c3545] dark:bg-[#141922]">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
              Eixo X:
              <select
                value={xMetric}
                onChange={(e) => setXMetric(e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
              >
                {METRICS.map((m) => (
                  <option key={m.key} value={m.key}>{m.label}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
              Eixo Y:
              <select
                value={yMetric}
                onChange={(e) => setYMetric(e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
              >
                {METRICS.map((m) => (
                  <option key={m.key} value={m.key}>{m.label}</option>
                ))}
              </select>
            </label>
            <select
              value={scatterPos}
              onChange={(e) => setScatterPos(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="Todas">Todas Posições</option>
              {POSITIONS.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
            <label className="ml-auto inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={showLabels}
                onChange={(e) => setShowLabels(e.target.checked)}
                className="accent-emerald-500"
              />
              Mostrar nomes
            </label>
          </div>

          <div className="h-[520px] rounded-[3px] border border-slate-200 bg-white p-4 shadow-sm dark:border-[#2c3545] dark:bg-[#141922]">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 20, right: 28, bottom: 28, left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1e293b' : '#e2e8f0'} />
                <XAxis
                  type="number"
                  dataKey="x"
                  name={METRIC_MAP[xMetric]?.label}
                  tick={{ fill: isDark ? '#94a3b8' : '#475569', fontSize: 11 }}
                  label={{
                    value: `${METRIC_MAP[xMetric]?.label} (${mode === 'per90' ? "/90'" : 'Total'})`,
                    position: 'insideBottom',
                    offset: -16,
                    fill: isDark ? '#cbd5e1' : '#334155',
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  name={METRIC_MAP[yMetric]?.label}
                  tick={{ fill: isDark ? '#94a3b8' : '#475569', fontSize: 11 }}
                  label={{
                    value: `${METRIC_MAP[yMetric]?.label}`,
                    angle: -90,
                    position: 'insideLeft',
                    fill: isDark ? '#cbd5e1' : '#334155',
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                />
                <ReferenceLine
                  x={avgX}
                  stroke="#10b981"
                  strokeDasharray="6 4"
                  label={{ value: `Média: ${avgX.toFixed(2)}`, fill: '#10b981', fontSize: 10, position: 'top' }}
                />
                <ReferenceLine
                  y={avgY}
                  stroke="#06b6d4"
                  strokeDasharray="6 4"
                  label={{ value: `Média: ${avgY.toFixed(2)}`, fill: '#06b6d4', fontSize: 10, position: 'right' }}
                />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null
                    const d = payload[0].payload
                    return (
                      <div className="rounded-[2px] border border-slate-200 bg-white p-3 text-xs shadow-xl dark:border-slate-700 dark:bg-slate-900">
                        <div className="font-black text-slate-900 dark:text-white">{d.nome}</div>
                        <div className="mb-1.5 text-[11px] text-slate-500">{d.time} • {d.posicao} • OVR {d.overall}</div>
                        <div className="space-y-0.5 font-mono-num">
                          <div>{METRIC_MAP[xMetric]?.short}: <strong>{formatMetricValue(d.x, xMetric, mode)}</strong> (P{d.percentiles?.[xMetric]})</div>
                          <div>{METRIC_MAP[yMetric]?.short}: <strong>{formatMetricValue(d.y, yMetric, mode)}</strong> (P{d.percentiles?.[yMetric]})</div>
                        </div>
                      </div>
                    )
                  }}
                />
                <Scatter
                  data={scatterPool}
                  fill="#10b981"
                  onClick={(data) => data?.id && onSelectPlayer(data.id)}
                  className="cursor-pointer"
                >
                  {showLabels && (
                    <LabelList
                      dataKey="shortName"
                      position="top"
                      style={{ fill: isDark ? '#cbd5e1' : '#334155', fontSize: 10, fontWeight: 600 }}
                    />
                  )}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* ================= DIAGRAM DE VENN ================= */}
      {subTab === 'venn' && (
        <div className="space-y-5">
          <div className="grid gap-3 md:grid-cols-3">
            {[
              { state: crit1, setter: setCrit1, label: 'Critério A', color: 'border-emerald-500/40' },
              { state: crit2, setter: setCrit2, label: 'Critério B', color: 'border-cyan-500/40' },
              { state: crit3, setter: setCrit3, label: 'Critério C', color: 'border-violet-500/40' },
            ].map((c, idx) => (
              <div key={idx} className={`rounded-[3px] border bg-white p-3.5 dark:bg-[#141922] ${c.color}`}>
                <div className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">{c.label}</div>
                <div className="flex items-center gap-2">
                  <select
                    value={c.state.metric}
                    onChange={(e) => c.setter({ ...c.state, metric: e.target.value })}
                    className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
                  >
                    {METRICS.map((m) => (
                      <option key={m.key} value={m.key}>{m.short}</option>
                    ))}
                  </select>
                  <span className="text-xs font-bold text-slate-400">≥</span>
                  <input
                    type="number"
                    step="0.1"
                    value={c.state.min}
                    onChange={(e) => c.setter({ ...c.state, min: e.target.value })}
                    className="w-20 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 font-mono-num text-xs font-bold dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Visual SVG Venn + Summary */}
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="flex items-center justify-center rounded-[3px] border border-slate-200 bg-white p-4 lg:col-span-5 dark:border-[#2c3545] dark:bg-[#141922]">
              <svg viewBox="0 0 320 280" className="w-full max-w-[320px]">
                <circle cx="120" cy="110" r="80" fill="#10b981" fillOpacity="0.22" stroke="#10b981" strokeWidth="2" />
                <circle cx="200" cy="110" r="80" fill="#06b6d4" fillOpacity="0.22" stroke="#06b6d4" strokeWidth="2" />
                <circle cx="160" cy="180" r="80" fill="#8b5cf6" fillOpacity="0.22" stroke="#8b5cf6" strokeWidth="2" />
                <text x="85" y="65" fill="#10b981" fontSize="11" fontWeight="800" textAnchor="middle">
                  {METRIC_MAP[crit1.metric]?.short} ≥ {crit1.min}
                </text>
                <text x="235" y="65" fill="#06b6d4" fontSize="11" fontWeight="800" textAnchor="middle">
                  {METRIC_MAP[crit2.metric]?.short} ≥ {crit2.min}
                </text>
                <text x="160" y="245" fill="#a78bfa" fontSize="11" fontWeight="800" textAnchor="middle">
                  {METRIC_MAP[crit3.metric]?.short} ≥ {crit3.min}
                </text>
                <text x="160" y="135" fill={isDark ? '#fff' : '#0f172a'} fontSize="22" fontWeight="900" textAnchor="middle">
                  {vennResults.all3.length}
                </text>
                <text x="160" y="150" fill={isDark ? '#94a3b8' : '#475569'} fontSize="9" fontWeight="700" textAnchor="middle">
                  CUMPRE OS 3
                </text>
              </svg>
            </div>

            <div className="grid gap-3 lg:col-span-7">
              {[
                { title: 'Cumprem os 3 critérios', list: vennResults.all3, tone: 'border-emerald-500/35 bg-emerald-500/5' },
                { title: 'Cumprem 2 critérios', list: vennResults.only2, tone: 'border-cyan-500/30 bg-cyan-500/5' },
                { title: 'Cumprem 1 critério', list: vennResults.only1.slice(0, 12), total: vennResults.only1.length, tone: 'border-slate-200 bg-white dark:border-[#2c3545] dark:bg-[#141922]' },
              ].map((g) => (
                <div key={g.title} className={`rounded-[3px] border p-4 ${g.tone}`}>
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                      {g.title}
                    </h3>
                    <span className="font-mono-num text-xs font-black text-emerald-500">
                      {g.total ?? g.list.length}
                    </span>
                  </div>
                  {g.list.length === 0 ? (
                    <p className="text-xs text-slate-500">Nenhum jogador neste grupo. Tente reduzir os valores mínimos.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {g.list.map(({ p, m1, m2, m3 }) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => onSelectPlayer(p.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold transition hover:border-emerald-500 dark:border-slate-700 dark:bg-slate-900"
                        >
                          <span>{p.nome}</span>
                          <span className="flex gap-0.5">
                            <span className={`h-1.5 w-1.5 rounded-full ${m1 ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'}`} />
                            <span className={`h-1.5 w-1.5 rounded-full ${m2 ? 'bg-cyan-400' : 'bg-slate-300 dark:bg-slate-700'}`} />
                            <span className={`h-1.5 w-1.5 rounded-full ${m3 ? 'bg-violet-400' : 'bg-slate-300 dark:bg-slate-700'}`} />
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= GÊMEO (TWIN) ================= */}
      {subTab === 'twin' && twinTarget && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 rounded-[3px] border border-slate-200 bg-white p-4 dark:border-[#2c3545] dark:bg-[#141922]">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
              Jogador referência:
              <select
                value={twinTarget.id}
                onChange={(e) => setTwinId(e.target.value)}
                className="rounded-[2px] border border-emerald-500/40 bg-emerald-500/5 px-3 py-2 text-sm font-bold dark:text-white"
              >
                {players.map((p) => (
                  <option key={p.id} value={p.id}>{p.nome} ({p.time} • {p.posicao})</option>
                ))}
              </select>
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={twinSamePos}
                onChange={(e) => setTwinSamePos(e.target.checked)}
                className="accent-emerald-500"
              />
              Apenas mesma posição ({POSITION_MAP[twinTarget.posicao]?.label})
            </label>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {twins.map((item, idx) => (
              <div
                key={item.player.id}
                className="flex items-center justify-between gap-3 rounded-[3px] border border-slate-200 bg-white p-4 transition hover:border-emerald-500/40 dark:border-[#2c3545] dark:bg-[#141922]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 font-mono-num text-xs font-black text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onSelectPlayer(item.player.id)}
                      className="truncate text-sm font-black text-slate-900 hover:text-emerald-500 dark:text-white block max-w-full text-left"
                    >
                      {item.player.nome}
                    </button>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                      <PositionBadge pos={item.player.posicao} />
                      <span className="truncate">{item.player.time} • {item.player.liga}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <div className="font-mono-num text-lg font-black text-emerald-500">
                      {item.similarity.toFixed(1)}%
                    </div>
                    <div className="text-[10px] text-slate-400">similaridade</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onComparePair(twinTarget.id, item.player.id)}
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold hover:border-cyan-500 hover:text-cyan-400 dark:border-slate-700"
                  >
                    Comparar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= ÚNICO ================= */}
      {subTab === 'unique' && (
        <div className="space-y-4">
          <div className="rounded-[3px] border border-amber-500/30 bg-amber-500/5 p-4 text-xs text-slate-600 dark:text-slate-300">
            Estes jogadores são os <strong>únicos na base filtrada</strong> que atingem simultaneamente o patamar mínimo de percentil indicado nas 3 métricas combinadas.
          </div>

          {uniques.length === 0 ? (
            <div className="rounded-[3px] border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-[#2c3545] dark:bg-[#141922]">
              Nenhuma combinação exclusiva encontrada com os filtros atuais. Experimente selecionar &quot;Todas as Ligas&quot;.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {uniques.map((u) => (
                <div
                  key={`${u.player.id}-${u.pctMin}`}
                  className="flex flex-col justify-between rounded-[3px] border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-500/50 dark:border-[#2c3545] dark:bg-[#141922]"
                >
                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-amber-500">
                        <Sparkles className="h-3 w-3" /> Único ≥ P{u.pctMin}
                      </span>
                      <PositionBadge pos={u.player.posicao} />
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectPlayer(u.player.id)}
                      className="text-left text-xl font-black text-slate-900 hover:text-emerald-500 dark:text-white"
                    >
                      {u.player.nome}
                    </button>
                    <p className="text-xs text-slate-500">{u.player.time} • {u.player.liga}</p>

                    <div className="mt-4 space-y-2">
                      {u.metrics.map((m) => (
                        <div
                          key={m.key}
                          className="flex items-center justify-between rounded-[2px] bg-slate-50 px-3 py-2 text-xs dark:bg-slate-900/70"
                        >
                          <span className="font-semibold text-slate-700 dark:text-slate-300">{m.fullLabel}</span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono-num font-bold">{m.value}</span>
                            <PercentileBadge pct={m.pct} size="xs" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
