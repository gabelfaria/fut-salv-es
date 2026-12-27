import React, { useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Download, Check } from 'lucide-react'
import { METRICS, POSITIONS } from '../data/metrics.js'
import { formatMetricValue, getOverallStyle } from '../utils/statsEngine.js'
import { exportElementAsPng } from '../utils/exportImage.js'
import { PercentileBadge, PositionBadge } from '../components/PercentileBadge.jsx'

const DEFAULT_COLUMNS = [
  'gols',
  'xg',
  'assistencias',
  'chancesCriadas',
  'driblesCertos',
  'passesProgressivos',
  'desarmes',
  'interceptacoes',
]

export default function RankingPage({ players, mode, isDark, onSelectPlayer }) {
  const tableRef = useRef(null)
  const [posicao, setPosicao] = useState('Todas')
  const [nacionalidade, setNacionalidade] = useState('Todas')
  const [faixaEtaria, setFaixaEtaria] = useState('Todas')
  const [sortKey, setSortKey] = useState('overall')
  const [sortDir, setSortDir] = useState('desc')
  const [extraMetric, setExtraMetric] = useState('')
  const [exporting, setExporting] = useState(false)
  const [exportedOk, setExportedOk] = useState(false)

  const nationalities = useMemo(
    () => Array.from(new Set(players.map((p) => p.nacionalidade))).sort(),
    [players]
  )

  const columns = useMemo(() => {
    const base = [...DEFAULT_COLUMNS]
    if (extraMetric && !base.includes(extraMetric)) base.push(extraMetric)
    return base
  }, [extraMetric])

  const filtered = useMemo(() => {
    let list = players
    if (posicao !== 'Todas') list = list.filter((p) => p.posicao === posicao)
    if (nacionalidade !== 'Todas') list = list.filter((p) => p.nacionalidade === nacionalidade)
    if (faixaEtaria === 'u21') list = list.filter((p) => p.idade <= 21)
    else if (faixaEtaria === '22-26') list = list.filter((p) => p.idade >= 22 && p.idade <= 26)
    else if (faixaEtaria === '27-30') list = list.filter((p) => p.idade >= 27 && p.idade <= 30)
    else if (faixaEtaria === '31+') list = list.filter((p) => p.idade >= 31)

    return [...list].sort((a, b) => {
      const va = sortKey === 'overall' ? a.overall : sortKey === 'minutos' ? a.minutos : sortKey === 'idade' ? a.idade : a.displayValues?.[sortKey] ?? 0
      const vb = sortKey === 'overall' ? b.overall : sortKey === 'minutos' ? b.minutos : sortKey === 'idade' ? b.idade : b.displayValues?.[sortKey] ?? 0
      return sortDir === 'desc' ? vb - va : va - vb
    })
  }, [players, posicao, nacionalidade, faixaEtaria, sortKey, sortDir])

  function handleSort(key) {
    if (sortKey === key) setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))
    else {
      setSortKey(key)
      setSortDir('desc')
    }
  }

  async function handleExport() {
    if (!tableRef.current) return
    setExporting(true)
    const ok = await exportElementAsPng(tableRef.current, `fut-salv-es-ranking-${sortKey}.png`, isDark)
    setExporting(false)
    if (ok) {
      setExportedOk(true)
      setTimeout(() => setExportedOk(false), 2000)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            Ranking de Jogadores
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Clique em qualquer coluna para ordenar ou no nome do jogador para abrir o Playercard.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          disabled={exporting}
          className="inline-flex items-center justify-center gap-1.5 rounded-[2px] bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 shrink-0"
        >
          {exportedOk ? <Check className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
          {exporting ? 'Gerando...' : exportedOk ? 'Baixado!' : 'Exportar Tabela (PNG)'}
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 rounded-[3px] border border-slate-200 bg-white p-3 dark:border-[#2c3545] dark:bg-[#141922]">
        <select
          value={posicao}
          onChange={(e) => setPosicao(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <option value="Todas">Todas Posições</option>
          {POSITIONS.map((p) => (
            <option key={p.id} value={p.id}>{p.label}</option>
          ))}
        </select>

        <select
          value={nacionalidade}
          onChange={(e) => setNacionalidade(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <option value="Todas">Todas Nacionalidades</option>
          {nationalities.map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>

        <select
          value={faixaEtaria}
          onChange={(e) => setFaixaEtaria(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <option value="Todas">Qualquer Idade</option>
          <option value="u21">Sub-21 (≤21)</option>
          <option value="22-26">22 a 26 anos</option>
          <option value="27-30">27 a 30 anos</option>
          <option value="31+">Experientes (31+)</option>
        </select>

        <select
          value={extraMetric}
          onChange={(e) => {
            setExtraMetric(e.target.value)
            if (e.target.value) {
              setSortKey(e.target.value)
              setSortDir('desc')
            }
          }}
          className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
        >
          <option value="">+ Adicionar coluna extra</option>
          {METRICS.filter((m) => !DEFAULT_COLUMNS.includes(m.key)).map((m) => (
            <option key={m.key} value={m.key}>{m.label}</option>
          ))}
        </select>

        <span className="ml-auto text-xs font-semibold text-slate-500">
          {filtered.length} jogadores
        </span>
      </div>

      {/* Table */}
      <div
        ref={tableRef}
        className="overflow-hidden rounded-[3px] border border-slate-200 bg-white shadow-sm dark:border-[#2c3545] dark:bg-[#141922]"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100/80 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:border-[#2c3545] dark:bg-slate-900/90 dark:text-slate-400">
                <th className="px-3 py-3 text-center">#</th>
                <th className="px-3 py-3">Jogador</th>
                <th className="px-2 py-3 text-center">Pos</th>
                <th className="cursor-pointer px-2 py-3 text-center hover:text-emerald-500" onClick={() => handleSort('idade')}>
                  Idade {sortKey === 'idade' && (sortDir === 'desc' ? <ArrowDown className="inline h-3 w-3" /> : <ArrowUp className="inline h-3 w-3" />)}
                </th>
                <th className="cursor-pointer px-2 py-3 text-right hover:text-emerald-500" onClick={() => handleSort('minutos')}>
                  Min {sortKey === 'minutos' && (sortDir === 'desc' ? <ArrowDown className="inline h-3 w-3" /> : <ArrowUp className="inline h-3 w-3" />)}
                </th>
                <th className="cursor-pointer px-2 py-3 text-center hover:text-emerald-500" onClick={() => handleSort('overall')}>
                  OVR {sortKey === 'overall' && (sortDir === 'desc' ? <ArrowDown className="inline h-3 w-3" /> : <ArrowUp className="inline h-3 w-3" />)}
                </th>
                {columns.map((cKey) => {
                  const meta = METRICS.find((m) => m.key === cKey)
                  const active = sortKey === cKey
                  return (
                    <th
                      key={cKey}
                      onClick={() => handleSort(cKey)}
                      className={`cursor-pointer px-2.5 py-3 text-right transition hover:text-emerald-500 ${active ? 'text-emerald-500' : ''}`}
                    >
                      <span className="inline-flex items-center gap-0.5">
                        {meta?.short || cKey}
                        {active && (sortDir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                      </span>
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {filtered.map((p, i) => {
                const ovrStyle = getOverallStyle(p.overall)
                return (
                  <tr
                    key={p.id}
                    className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-3 py-2.5 text-center font-mono-num font-bold text-slate-400">
                      {i + 1}
                    </td>
                    <td className="px-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => onSelectPlayer(p.id)}
                        className="text-left group"
                      >
                        <div className="font-bold text-slate-900 group-hover:text-emerald-500 dark:text-white">
                          {p.nome}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {p.time} • {p.liga}
                        </div>
                      </button>
                    </td>
                    <td className="px-2 py-2.5 text-center">
                      <PositionBadge pos={p.posicao} />
                    </td>
                    <td className="px-2 py-2.5 text-center font-mono-num text-slate-600 dark:text-slate-300">
                      {p.idade}
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono-num text-slate-600 dark:text-slate-300">
                      {p.minutos}
                    </td>
                    <td className="px-2 py-2.5 text-center">
                      <span className={`font-mono-num text-sm font-black ${ovrStyle.text}`}>
                        {p.overall}
                      </span>
                    </td>
                    {columns.map((cKey) => {
                      const active = sortKey === cKey
                      return (
                        <td
                          key={cKey}
                          className={`px-2.5 py-2.5 text-right font-mono-num ${
                            active ? 'bg-emerald-500/5 font-bold text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <span>{formatMetricValue(p.displayValues?.[cKey], cKey, mode)}</span>
                            {active && <PercentileBadge pct={p.percentiles?.[cKey]} size="xs" />}
                          </div>
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6 + columns.length} className="px-4 py-10 text-center text-sm text-slate-500">
                    Nenhum jogador corresponde aos filtros selecionados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-2 text-[11px] text-slate-400 dark:border-[#2c3545]">
          <span>Modo: {mode === 'per90' ? 'Por 90 minutos' : 'Valores Totais'}</span>
          <span className="font-mono-num font-bold text-slate-500">fut.salv.es</span>
        </div>
      </div>
    </div>
  )
}
