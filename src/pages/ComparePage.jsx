import React, { useMemo, useRef, useState } from 'react'
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts'
import { Download, Check, ArrowRightLeft } from 'lucide-react'
import { METRIC_MAP, RADAR_METRICS_BY_POSITION, OUTFIELD_METRICS } from '../data/metrics.js'
import { formatMetricValue, getOverallStyle } from '../utils/statsEngine.js'
import { exportElementAsPng } from '../utils/exportImage.js'
import { PercentileBadge, PositionBadge } from '../components/PercentileBadge.jsx'

export default function ComparePage({
  players,
  mode,
  isDark,
  initialPlayerA,
  initialPlayerB,
  onSelectPlayerProfile,
}) {
  const compareRef = useRef(null)
  const [entityType, setEntityType] = useState('player') // 'player' | 'team'
  const [idA, setIdA] = useState(initialPlayerA || players[0]?.id || '')
  const [idB, setIdB] = useState(initialPlayerB || players[1]?.id || '')
  const [exporting, setExporting] = useState(false)
  const [exportedOk, setExportedOk] = useState(false)

  const teams = useMemo(() => {
    const map = new Map()
    for (const p of players) {
      if (!map.has(p.time)) map.set(p.time, [])
      map.get(p.time).push(p)
    }
    return Array.from(map.entries())
      .map(([name, members]) => {
        const avgPct = {}
        const avgVal = {}
        for (const m of OUTFIELD_METRICS) {
          avgPct[m.key] = Math.round(members.reduce((s, x) => s + (x.percentiles?.[m.key] ?? 0), 0) / members.length)
          avgVal[m.key] = members.reduce((s, x) => s + (x.displayValues?.[m.key] ?? 0), 0) / members.length
        }
        const ovr = Math.round(members.reduce((s, x) => s + x.overall, 0) / members.length)
        return {
          id: name,
          nome: name,
          time: `${members.length} jogadores`,
          liga: members[0]?.liga || '',
          posicao: 'MEI',
          overall: ovr,
          percentiles: avgPct,
          displayValues: avgVal,
        }
      })
      .sort((a, b) => b.overall - a.overall)
  }, [players])

  const pool = entityType === 'player' ? players : teams
  const itemA = pool.find((x) => x.id === idA) || pool[0] || null
  const itemB = pool.find((x) => x.id === idB) || pool[1] || pool[0] || null

  const metricKeys = useMemo(() => {
    if (!itemA) return RADAR_METRICS_BY_POSITION.MEI
    if (entityType === 'team') {
      return ['gols', 'xg', 'assistencias', 'chancesCriadas', 'passesProgressivos', 'desarmes', 'interceptacoes', 'pressoes']
    }
    return RADAR_METRICS_BY_POSITION[itemA.posicao] || RADAR_METRICS_BY_POSITION.MEI
  }, [itemA, entityType])

  const compareKeys = useMemo(() => {
    const base = new Set(metricKeys)
    const extras =
      itemA?.posicao === 'GOL' && entityType === 'player'
        ? ['defesasTotais', 'defesasDificeis', 'aproveitamentoDefesaPct', 'golsEvitados', 'acertoPassePct', 'passesProgressivos', 'duelosAereosPct', 'rebatidas']
        : ['gols', 'xg', 'assistencias', 'xa', 'chancesCriadas', 'driblesCertos', 'passesProgressivos', 'acertoPassePct', 'desarmes', 'interceptacoes', 'duelosAereosPct', 'pressoes']
    for (const k of extras) base.add(k)
    return Array.from(base)
  }, [metricKeys, itemA, entityType])

  const radarData = useMemo(() => {
    if (!itemA || !itemB) return []
    return metricKeys.map((k) => ({
      metric: METRIC_MAP[k]?.short || k,
      [itemA.nome]: itemA.percentiles?.[k] ?? 0,
      [itemB.nome]: itemB.percentiles?.[k] ?? 0,
    }))
  }, [metricKeys, itemA, itemB])

  let winsA = 0
  let winsB = 0
  for (const k of compareKeys) {
    const va = itemA?.displayValues?.[k] ?? 0
    const vb = itemB?.displayValues?.[k] ?? 0
    const invert = METRIC_MAP[k]?.invert
    if (va === vb) continue
    if (invert ? va < vb : va > vb) winsA++
    else winsB++
  }

  function handleSwitchMode(next) {
    setEntityType(next)
    if (next === 'team') {
      setIdA(teams[0]?.id || '')
      setIdB(teams[1]?.id || '')
    } else {
      setIdA(players[0]?.id || '')
      setIdB(players[1]?.id || '')
    }
  }

  function swap() {
    if (!itemA || !itemB) return
    setIdA(itemB.id)
    setIdB(itemA.id)
  }

  async function handleExport() {
    if (!compareRef.current || !itemA || !itemB) return
    setExporting(true)
    const ok = await exportElementAsPng(
      compareRef.current,
      `fut-salv-es-comparar-${itemA.nome}-vs-${itemB.nome}.png`.toLowerCase().replace(/\s+/g, '-'),
      isDark
    )
    setExporting(false)
    if (ok) {
      setExportedOk(true)
      setTimeout(() => setExportedOk(false), 2200)
    }
  }

  if (!itemA || !itemB) {
    return (
      <div className="rounded-[3px] border border-slate-200 bg-white p-10 text-center dark:border-[#2c3545] dark:bg-[#141922]">
        <p className="text-sm text-slate-500">Selecione ao menos dois itens para comparar.</p>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            Comparação Lado a Lado
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Radar sobreposto de percentis e comparativo direto de métricas ({mode === 'per90' ? "Por 90'" : 'Totais'}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-[2px] border border-slate-200 bg-white p-1 dark:border-[#2c3545] dark:bg-slate-900">
            <button
              type="button"
              onClick={() => handleSwitchMode('player')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                entityType === 'player' ? 'bg-emerald-500 text-slate-950' : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Jogadores
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('team')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                entityType === 'team' ? 'bg-emerald-500 text-slate-950' : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Equipes
            </button>
          </div>

          <button
            type="button"
            onClick={handleExport}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 rounded-[2px] bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
          >
            {exportedOk ? <Check className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
            {exporting ? 'Gerando...' : exportedOk ? 'Baixado!' : 'Baixar PNG'}
          </button>
        </div>
      </div>

      {/* Selectors */}
      <div className="grid gap-3 rounded-[3px] border border-slate-200 bg-white p-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center dark:border-[#2c3545] dark:bg-[#141922]">
        <select
          value={itemA.id}
          onChange={(e) => setIdA(e.target.value)}
          className="w-full rounded-[2px] border border-emerald-500/40 bg-emerald-500/5 px-3 py-2 text-sm font-bold text-slate-900 focus:outline-none dark:text-white"
        >
          {pool.map((x) => (
            <option key={x.id} value={x.id}>
              {x.nome} {entityType === 'player' ? `(${x.time} • ${x.posicao})` : `(${x.liga})`}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={swap}
          className="mx-auto flex h-9 w-9 items-center justify-center rounded-[2px] border border-slate-200 bg-slate-50 text-slate-600 hover:border-emerald-500 hover:text-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          title="Inverter lados"
        >
          <ArrowRightLeft className="h-4 w-4" />
        </button>
        <select
          value={itemB.id}
          onChange={(e) => setIdB(e.target.value)}
          className="w-full rounded-[2px] border border-cyan-500/40 bg-cyan-500/5 px-3 py-2 text-sm font-bold text-slate-900 focus:outline-none dark:text-white"
        >
          {pool.map((x) => (
            <option key={x.id} value={x.id}>
              {x.nome} {entityType === 'player' ? `(${x.time} • ${x.posicao})` : `(${x.liga})`}
            </option>
          ))}
        </select>
      </div>

      {/* Exportable Content */}
      <div
        ref={compareRef}
        className="space-y-6 rounded-[3px] border border-slate-200 bg-white p-5 shadow-lg sm:p-7 dark:border-[#2c3545] dark:bg-[#141922]"
      >
        {/* Top Scoreboard */}
        <div className="grid gap-4 sm:grid-cols-3 sm:items-center">
          <div className="flex items-center gap-3">
            <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-[3px] border-2 border-emerald-400/60 bg-emerald-500/15 font-mono-num text-2xl font-black ${getOverallStyle(itemA.overall).text}`}>
              {itemA.overall}
            </div>
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => entityType === 'player' && onSelectPlayerProfile(itemA.id)}
                className="truncate text-lg font-black text-emerald-500 hover:underline text-left block max-w-full"
              >
                {itemA.nome}
              </button>
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                {entityType === 'player' && <PositionBadge pos={itemA.posicao} />}
                <span className="truncate">{itemA.time}</span>
              </div>
            </div>
          </div>

          <div className="text-center">
            <div className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-slate-400">
              Vitórias por métrica
            </div>
            <div className="mt-1 flex items-center justify-center gap-3 font-mono-num text-2xl font-black">
              <span className="text-emerald-500">{winsA}</span>
              <span className="text-xs font-bold text-slate-400">×</span>
              <span className="text-cyan-400">{winsB}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:flex-row-reverse sm:text-right">
            <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-[3px] border-2 border-cyan-400/60 bg-cyan-500/15 font-mono-num text-2xl font-black text-cyan-400`}>
              {itemB.overall}
            </div>
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => entityType === 'player' && onSelectPlayerProfile(itemB.id)}
                className="truncate text-lg font-black text-cyan-400 hover:underline block max-w-full"
              >
                {itemB.nome}
              </button>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 sm:justify-end">
                <span className="truncate">{itemB.time}</span>
                {entityType === 'player' && <PositionBadge pos={itemB.posicao} />}
              </div>
            </div>
          </div>
        </div>

        {/* Radar + Side by Side Bars */}
        <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
          <div className="h-[340px] w-full rounded-[3px] border border-slate-200 bg-slate-50/70 p-2 lg:col-span-5 dark:border-[#2c3545] dark:bg-slate-900/40">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="72%" data={radarData}>
                <PolarGrid stroke={isDark ? '#334155' : '#cbd5e1'} />
                <PolarAngleAxis
                  dataKey="metric"
                  tick={{ fill: isDark ? '#cbd5e1' : '#334155', fontSize: 11, fontWeight: 700 }}
                />
                <PolarRadiusAxis
                  angle={30}
                  domain={[0, 100]}
                  tick={false}
                  axisLine={false}
                />
                <Radar
                  name={itemA.nome}
                  dataKey={itemA.nome}
                  stroke="#10b981"
                  fill="#10b981"
                  fillOpacity={0.28}
                  strokeWidth={2.5}
                />
                <Radar
                  name={itemB.nome}
                  dataKey={itemB.nome}
                  stroke="#06b6d4"
                  fill="#06b6d4"
                  fillOpacity={0.22}
                  strokeWidth={2.5}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#0f172a' : '#ffffff',
                    borderColor: isDark ? '#334155' : '#e2e8f0',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 700 }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2.5 lg:col-span-7">
            {compareKeys.map((k) => {
              const meta = METRIC_MAP[k]
              const valA = itemA.displayValues?.[k] ?? 0
              const valB = itemB.displayValues?.[k] ?? 0
              const pctA = itemA.percentiles?.[k] ?? 0
              const pctB = itemB.percentiles?.[k] ?? 0
              const invert = meta?.invert
              const aWins = invert ? valA < valB : valA > valB
              const bWins = invert ? valB < valA : valB > valA
              const total = valA + valB || 1
              const widthA = Math.max(8, Math.min(92, (valA / total) * 100))

              return (
                <div key={k} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className={`font-mono-num text-sm ${aWins ? 'font-black text-emerald-500' : 'font-semibold text-slate-500 dark:text-slate-400'}`}>
                        {formatMetricValue(valA, k, mode)}
                      </span>
                      <PercentileBadge pct={pctA} size="xs" />
                    </div>
                    <span className="text-[11px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                      {meta?.short || k}
                    </span>
                    <div className="flex items-center gap-2">
                      <PercentileBadge pct={pctB} size="xs" />
                      <span className={`font-mono-num text-sm ${bWins ? 'font-black text-cyan-400' : 'font-semibold text-slate-500 dark:text-slate-400'}`}>
                        {formatMetricValue(valB, k, mode)}
                      </span>
                    </div>
                  </div>
                  <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className={`h-full transition-all duration-300 ${aWins ? 'bg-emerald-500' : 'bg-emerald-500/45'}`}
                      style={{ width: `${widthA}%` }}
                    />
                    <div
                      className={`h-full flex-1 transition-all duration-300 ${bWins ? 'bg-cyan-400' : 'bg-cyan-400/40'}`}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200/70 pt-3 text-[11px] text-slate-400 dark:border-[#2c3545]/70">
          <span>Radar baseado em percentis (P0–P100) da posição</span>
          <span className="font-mono-num font-bold text-slate-500">fut.salv.es</span>
        </div>
      </div>
    </div>
  )
}
