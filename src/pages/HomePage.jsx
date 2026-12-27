import React, { useMemo, useRef, useState } from 'react'
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
} from 'recharts'
import { Download, Star, Search, X, Check, Users, GitCompareArrows } from 'lucide-react'
import {
  getFingerprintForPosition,
  METRIC_MAP,
  POSITIONS,
  POSITION_MAP,
} from '../data/metrics.js'
import {
  findPlayerTwins,
  formatMetricValue,
  getPercentileColor,
  getStrengthsAndWeaknesses,
  normalizeText,
} from '../utils/statsEngine.js'
import { exportElementAsPng } from '../utils/exportImage.js'
import { FormArrow, PercentileBadge, PositionBadge } from '../components/PercentileBadge.jsx'

const PITCH_FORMATIONS = {
  '4-3-3': [
    { pos: 'GOL', x: 8, y: 50 },
    { pos: 'LAT', x: 24, y: 16 },
    { pos: 'ZAG', x: 21, y: 38 },
    { pos: 'ZAG', x: 21, y: 62 },
    { pos: 'LAT', x: 24, y: 84 },
    { pos: 'VOL', x: 42, y: 50 },
    { pos: 'MEI', x: 52, y: 28 },
    { pos: 'MEI', x: 52, y: 72 },
    { pos: 'PON', x: 76, y: 18 },
    { pos: 'ATA', x: 82, y: 50 },
    { pos: 'PON', x: 76, y: 82 },
  ],
  '4-4-2': [
    { pos: 'GOL', x: 8, y: 50 },
    { pos: 'LAT', x: 24, y: 15 },
    { pos: 'ZAG', x: 21, y: 38 },
    { pos: 'ZAG', x: 21, y: 62 },
    { pos: 'LAT', x: 24, y: 85 },
    { pos: 'PON', x: 48, y: 16 },
    { pos: 'VOL', x: 44, y: 40 },
    { pos: 'MEI', x: 44, y: 60 },
    { pos: 'PON', x: 48, y: 84 },
    { pos: 'ATA', x: 78, y: 36 },
    { pos: 'ATA', x: 78, y: 64 },
  ],
  '3-5-2': [
    { pos: 'GOL', x: 8, y: 50 },
    { pos: 'ZAG', x: 22, y: 26 },
    { pos: 'ZAG', x: 19, y: 50 },
    { pos: 'ZAG', x: 22, y: 74 },
    { pos: 'LAT', x: 46, y: 12 },
    { pos: 'VOL', x: 40, y: 36 },
    { pos: 'VOL', x: 40, y: 64 },
    { pos: 'MEI', x: 56, y: 50 },
    { pos: 'LAT', x: 46, y: 88 },
    { pos: 'ATA', x: 80, y: 36 },
    { pos: 'ATA', x: 80, y: 64 },
  ],
}

const DOT_COLORS = {
  GOL: '#f59e0b',
  ZAG: '#3b82f6',
  LAT: '#38bdf8',
  VOL: '#22c55e',
  MEI: '#4ade80',
  PON: '#f87171',
  ATA: '#ef4444',
}

function getHexagonStats(player) {
  if (!player) return []
  const p = player.percentiles || {}
  const avg = (...keys) => Math.round(keys.reduce((s, k) => s + (p[k] ?? 50), 0) / keys.length)
  if (player.posicao === 'GOL') {
    return [
      { axis: 'DEF', val: avg('defesasTotais', 'aproveitamentoDefesaPct') },
      { axis: 'DIF', val: avg('defesasDificeis', 'golsEvitados') },
      { axis: 'PAS', val: avg('acertoPassePct', 'passesProgressivos') },
      { axis: 'AER', val: p.duelosAereosPct ?? 50 },
      { axis: 'REC', val: avg('recuperacoes', 'rebatidas') },
      { axis: 'DIS', val: p.faltasCometidas ?? 50 },
    ]
  }
  return [
    { axis: 'ATA', val: avg('gols', 'xg', 'finalizacoesNoAlvo') },
    { axis: 'CRI', val: avg('assistencias', 'xa', 'chancesCriadas') },
    { axis: 'PAS', val: avg('passesProgressivos', 'acertoPassePct') },
    { axis: 'DEF', val: avg('desarmes', 'interceptacoes', 'bloqueios') },
    { axis: 'DRI', val: avg('driblesCertos', 'conducoesProgressivas') },
    { axis: 'FIS', val: avg('duelosAereosPct', 'pressoes', 'recuperacoes') },
  ]
}

export default function HomePage({
  players,
  mode,
  scope,
  isDark,
  selectedPlayerId,
  onSelectPlayerId,
  favorites,
  onToggleFavorite,
  onComparePair,
  onOpenFullCard,
}) {
  const dossierRef = useRef(null)
  const [formation, setFormation] = useState('4-3-3')
  const [posFilter, setPosFilter] = useState('Todas')
  const [searchText, setSearchText] = useState('')
  const [sortBy, setSortBy] = useState('overall')
  const [compareId, setCompareId] = useState('')
  const [exporting, setExporting] = useState(false)
  const [exportedOk, setExportedOk] = useState(false)

  const rosterList = useMemo(() => {
    const q = normalizeText(searchText.trim())
    return players
      .filter((p) => {
        if (posFilter !== 'Todas' && p.posicao !== posFilter) return false
        if (q && !normalizeText(`${p.nome} ${p.time} ${p.liga} ${p.nacionalidade}`).includes(q)) return false
        return true
      })
      .sort((a, b) => {
        if (sortBy === 'overall') return b.overall - a.overall
        if (sortBy === 'minutos') return b.minutos - a.minutos
        return (b.displayValues?.[sortBy] ?? 0) - (a.displayValues?.[sortBy] ?? 0)
      })
  }, [players, posFilter, searchText, sortBy])

  const selected = useMemo(() => {
    return players.find((p) => p.id === selectedPlayerId) || rosterList[0] || players[0] || null
  }, [players, selectedPlayerId, rosterList])

  const compared = useMemo(() => {
    if (!compareId) return null
    return players.find((p) => p.id === compareId) || null
  }, [players, compareId])

  const radarData = useMemo(() => {
    if (!selected) return []
    const hexA = getHexagonStats(selected)
    const hexB = compared ? getHexagonStats(compared) : null
    return hexA.map((item, idx) => ({
      axis: item.axis,
      A: item.val,
      B: hexB ? hexB[idx]?.val ?? 50 : 50,
    }))
  }, [selected, compared])

  const fingerprint = useMemo(() => {
    if (!selected) return {}
    return getFingerprintForPosition(selected.posicao)
  }, [selected])

  const { strengths, weaknesses } = useMemo(() => {
    if (!selected) return { strengths: [], weaknesses: [] }
    return getStrengthsAndWeaknesses(selected)
  }, [selected])

  const twins = useMemo(() => {
    if (!selected) return []
    return findPlayerTwins(selected, players, { limit: 5, samePositionOnly: true })
  }, [selected, players])

  const isFav = selected ? favorites.some((f) => f.playerId === selected.id) : false

  async function handleExportCard() {
    if (!dossierRef.current || !selected) return
    setExporting(true)
    const ok = await exportElementAsPng(
      dossierRef.current,
      `fut-salv-es-${selected.nome.toLowerCase().replace(/\s+/g, '-')}.png`,
      isDark
    )
    setExporting(false)
    if (ok) {
      setExportedOk(true)
      setTimeout(() => setExportedOk(false), 2000)
    }
  }

  return (
    <div className="grid gap-2.5 lg:grid-cols-12">
      {/* ================= LEFT COLUMN: MINI PITCH + PES STEEL ROSTER (4 cols) ================= */}
      <div className="flex flex-col gap-2.5 lg:col-span-4">
        {/* Mini Tactical Pitch Box */}
        <section className="steel-panel overflow-hidden border-[#2c3545] bg-[#141922] text-slate-100">
          <div className="steel-header flex items-center justify-between px-2.5 py-1.5">
            <div className="flex items-center gap-2">
              <span className="font-mono-num text-[11px] font-black uppercase tracking-wider text-white">
                FORMAÇÃO {formation}
              </span>
              {posFilter !== 'Todas' && (
                <button
                  type="button"
                  onClick={() => setPosFilter('Todas')}
                  className="inline-flex items-center gap-1 rounded-[2px] bg-amber-500 px-1.5 py-0.5 font-mono-num text-[9px] font-black text-slate-950"
                >
                  {posFilter} <X className="h-2.5 w-2.5" />
                </button>
              )}
            </div>
            <div className="flex items-center gap-1">
              {Object.keys(PITCH_FORMATIONS).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFormation(f)}
                  className={`rounded-[2px] border px-1.5 py-0.5 font-mono-num text-[9px] font-bold ${
                    formation === f
                      ? 'border-emerald-400 bg-emerald-600 text-white'
                      : 'border-[#334055] bg-[#111620] text-slate-400 hover:text-white'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="p-2 bg-[#0e131b]">
            <div className="relative aspect-[16/9] w-full overflow-hidden border border-white/25 pitch-bg">
              {/* Crisp Pitch Markings */}
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full opacity-75">
                <rect x="2" y="4" width="96" height="92" fill="none" stroke="white" strokeWidth="0.6" />
                <line x1="50" y1="4" x2="50" y2="96" stroke="white" strokeWidth="0.6" />
                <ellipse cx="50" cy="50" rx="9" ry="15" fill="none" stroke="white" strokeWidth="0.6" />
                <rect x="2" y="24" width="14" height="52" fill="none" stroke="white" strokeWidth="0.6" />
                <rect x="84" y="24" width="14" height="52" fill="none" stroke="white" strokeWidth="0.6" />
              </svg>

              {/* Clickable Position Nodes */}
              {PITCH_FORMATIONS[formation].map((node, idx) => {
                const activePos = posFilter === node.pos || selected?.posicao === node.pos
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setPosFilter((cur) => (cur === node.pos ? 'Todas' : node.pos))}
                    title={`Filtrar posição: ${POSITION_MAP[node.pos]?.label || node.pos}`}
                    style={{ left: `${node.x}%`, top: `${node.y}%`, backgroundColor: DOT_COLORS[node.pos] }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-full border text-[7px] font-black text-slate-950 transition ${
                      activePos ? 'scale-125 border-white ring-2 ring-white/80' : 'border-slate-950/70 opacity-90 hover:scale-110'
                    }`}
                  >
                    {node.pos.slice(0, 2)}
                  </button>
                )
              })}

              <div className="pointer-events-none absolute bottom-1 right-2 font-mono-num text-[9px] font-bold text-white/75">
                Clique na posição para filtrar
              </div>
            </div>
          </div>
        </section>

        {/* PES Broadcast Steel Roster List */}
        <section className="steel-panel flex flex-1 flex-col overflow-hidden border-[#2c3545] bg-[#141922]">
          <div className="steel-header flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-1.5">
            <span className="font-mono-num text-[11px] font-black uppercase tracking-wider text-white">
              ELENCO / RANKING ({rosterList.length})
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-[2px] border border-[#364154] bg-[#111620] px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-slate-200 focus:outline-none"
            >
              <option value="overall">ORD: OVR</option>
              <option value="gols">ORD: GOLS</option>
              <option value="xg">ORD: xG</option>
              <option value="assistencias">ORD: AST</option>
              <option value="chancesCriadas">ORD: CHANCES</option>
              <option value="passesProgressivos">ORD: PASSES P.</option>
              <option value="desarmes">ORD: DESARMES</option>
              <option value="minutos">ORD: MINUTOS</option>
            </select>
          </div>

          {/* Inline Roster Search + Position Quick Pills */}
          <div className="border-b border-[#283142] bg-[#181e29] p-1.5 space-y-1.5">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Filtrar jogador, clube ou país..."
                className="w-full rounded-[2px] border border-[#334055] bg-[#0f131b] py-1 pl-7 pr-6 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
              {searchText && (
                <button
                  type="button"
                  onClick={() => setSearchText('')}
                  className="absolute right-1.5 text-slate-400 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setPosFilter('Todas')}
                className={`rounded-[2px] border px-1.5 py-0.5 font-mono-num text-[9px] font-black ${
                  posFilter === 'Todas'
                    ? 'border-emerald-400 bg-emerald-600 text-white'
                    : 'border-[#334055] bg-[#111620] text-slate-400 hover:text-white'
                }`}
              >
                ALL
              </button>
              {POSITIONS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPosFilter(p.id)}
                  className={`rounded-[2px] border px-1.5 py-0.5 font-mono-num text-[9px] font-black ${
                    posFilter === p.id
                      ? 'border-white bg-slate-200 text-slate-950'
                      : 'border-[#334055] bg-[#111620] text-slate-400 hover:text-white'
                  }`}
                >
                  {p.id}
                </button>
              ))}
            </div>
          </div>

          {/* Classic High-Contrast Silver-Steel Tabular Roster */}
          <div className="max-h-[540px] overflow-y-auto bg-[#d6dde6] text-slate-900 dark:bg-[#cfd7e2]">
            {rosterList.slice(0, 120).map((p, i) => {
              const isSelected = selected?.id === p.id
              const isCompared = compared?.id === p.id
              const barColor =
                p.overall >= 85 ? '#16a34a' : p.overall >= 76 ? '#ca8a04' : p.overall >= 68 ? '#ea580c' : '#dc2626'
              return (
                <div
                  key={p.id}
                  onClick={() => onSelectPlayerId(p.id)}
                  className={`group flex cursor-pointer items-center justify-between gap-1.5 border-b border-[#b4bfce] px-2 py-1 text-xs transition ${
                    isSelected
                      ? 'bg-[#1e293b] text-white'
                      : isCompared
                        ? 'bg-[#7c2d12] text-white'
                        : i % 2 === 0
                          ? 'bg-[#dde3ec] hover:bg-[#c8d2e0]'
                          : 'bg-[#d0d8e4] hover:bg-[#c2cddc]'
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-1.5">
                    <PositionBadge pos={p.posicao} />
                    <div className="min-w-0 flex-1 leading-tight">
                      <div className="truncate font-extrabold">{p.nome}</div>
                      <div className={`truncate text-[10px] font-semibold ${isSelected || isCompared ? 'text-slate-300' : 'text-slate-600'}`}>
                        {p.time}
                      </div>
                    </div>
                  </div>

                  {/* Flat PES Condition/Stat Bar */}
                  <div className="hidden w-14 sm:block">
                    <div className="h-2 w-full border border-slate-900/30 bg-slate-900/20">
                      <div className="h-full" style={{ width: `${p.overall}%`, backgroundColor: barColor }} />
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="w-6 text-right font-mono-num text-xs font-black">
                      {sortBy === 'overall'
                        ? p.overall
                        : sortBy === 'minutos'
                          ? p.minutos
                          : formatMetricValue(p.displayValues?.[sortBy], sortBy, mode)}
                    </span>
                    <FormArrow overall={p.overall} />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setCompareId((cur) => (cur === p.id ? '' : p.id))
                      }}
                      title="Fixar no Radar para Comparar (VS)"
                      className={`rounded-[2px] border px-1 py-0.5 font-mono-num text-[9px] font-black ${
                        isCompared
                          ? 'border-orange-300 bg-orange-500 text-slate-950'
                          : isSelected
                            ? 'border-slate-500 bg-slate-700 text-slate-200 hover:bg-orange-500 hover:text-slate-950'
                            : 'border-slate-400 bg-white/70 text-slate-700 hover:border-orange-500 hover:bg-orange-500 hover:text-white'
                      }`}
                    >
                      VS
                    </button>
                  </div>
                </div>
              )
            })}
            {rosterList.length === 0 && (
              <div className="p-6 text-center text-xs font-bold text-slate-600">
                Nenhum atleta encontrado neste filtro.
              </div>
            )}
          </div>
        </section>
      </div>

      {/* ================= RIGHT COLUMN: HEX RADAR + DOSSIER + 15-BAR MATRIX (8 cols) ================= */}
      <div ref={dossierRef} className="flex flex-col gap-2.5 lg:col-span-8">
        {selected ? (
          <>
            {/* Top Row: Hexagonal Radar + Player Dossier */}
            <div className="grid gap-2.5 md:grid-cols-12">
              {/* PES Hexagonal Radar Panel */}
              <section className="steel-panel overflow-hidden border-[#2c3545] bg-[#141922] md:col-span-5">
                <div className="steel-header flex items-center justify-between px-2.5 py-1.5">
                  <span className="font-mono-num text-[11px] font-black uppercase tracking-wider text-white">
                    RADAR HEXAGONAL
                  </span>
                  <div className="flex items-center gap-2 font-mono-num text-[9px] font-bold">
                    <span className="flex items-center gap-1 text-cyan-400">
                      <span className="h-2 w-2 bg-cyan-400" /> {selected.nome.split(' ').slice(-1)[0]}
                    </span>
                    <span className="flex items-center gap-1 text-orange-400">
                      <span className="h-2 w-2 bg-orange-400" /> {compared ? compared.nome.split(' ').slice(-1)[0] : 'MÉDIA P50'}
                    </span>
                  </div>
                </div>

                <div className="h-[220px] w-full bg-[#11151d] p-1">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="72%" data={radarData}>
                      <PolarGrid stroke="#334155" />
                      <PolarAngleAxis
                        dataKey="axis"
                        tick={{ fill: '#e2e8f0', fontSize: 11, fontWeight: 900, fontFamily: 'JetBrains Mono' }}
                      />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                      <Radar
                        name={compared ? compared.nome : 'Média Posição (P50)'}
                        dataKey="B"
                        stroke="#f97316"
                        fill="#f97316"
                        fillOpacity={0.18}
                        strokeWidth={2}
                      />
                      <Radar
                        name={selected.nome}
                        dataKey="A"
                        stroke="#22d3ee"
                        fill="#22d3ee"
                        fillOpacity={0.32}
                        strokeWidth={2.5}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f131b',
                          border: '1px solid #334155',
                          borderRadius: '2px',
                          fontSize: '11px',
                          color: '#fff',
                        }}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>

                {/* Classic PS2 Comparison Bio Strip */}
                <div className="grid grid-cols-3 border-t border-[#2c3545] bg-[#d6dde6] text-center font-mono-num text-[11px] font-extrabold text-slate-900">
                  <div className="border-r border-[#b4bfce] py-1">{selected.idade} anos</div>
                  <div className="border-r border-[#b4bfce] bg-[#c5cedb] py-1 text-[10px] uppercase text-slate-600">IDADE</div>
                  <div className="py-1">{compared ? `${compared.idade} anos` : '—'}</div>

                  <div className="border-t border-r border-[#b4bfce] py-1">{selected.minutos}&apos;</div>
                  <div className="border-t border-r border-[#b4bfce] bg-[#c5cedb] py-1 text-[10px] uppercase text-slate-600">MINUTOS</div>
                  <div className="border-t border-[#b4bfce] py-1">{compared ? `${compared.minutos}'` : '—'}</div>

                  <div className="border-t border-r border-[#b4bfce] py-1 text-emerald-700">{selected.overall}</div>
                  <div className="border-t border-r border-[#b4bfce] bg-[#c5cedb] py-1 text-[10px] uppercase text-slate-600">OVERALL</div>
                  <div className="border-t border-[#b4bfce] py-1 text-orange-700">{compared ? compared.overall : 'P50'}</div>
                </div>
              </section>

              {/* Player Dossier Panel */}
              <section className="steel-panel flex flex-col justify-between overflow-hidden border-[#2c3545] bg-[#141922] md:col-span-7">
                <div className="steel-header flex items-center justify-between px-3 py-1.5">
                  <span className="font-mono-num text-[11px] font-black uppercase tracking-wider text-white">
                    FICHA TÉCNICA • {selected.liga} ({selected.temporada})
                  </span>
                  <div className="flex items-center gap-1" data-export-ignore="true">
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(selected)}
                      className={`inline-flex items-center gap-1 rounded-[2px] border px-2 py-0.5 font-mono-num text-[10px] font-bold ${
                        isFav
                          ? 'border-amber-400 bg-amber-500 text-slate-950'
                          : 'border-[#3a465c] bg-[#111620] text-slate-300 hover:text-white'
                      }`}
                    >
                      <Star className={`h-3 w-3 ${isFav ? 'fill-slate-950' : ''}`} />
                      {isFav ? 'SALVO' : 'SALVAR'}
                    </button>
                    <button
                      type="button"
                      onClick={handleExportCard}
                      disabled={exporting}
                      className="inline-flex items-center gap-1 rounded-[2px] border border-emerald-400 bg-emerald-600 px-2 py-0.5 font-mono-num text-[10px] font-black text-white hover:bg-emerald-500"
                    >
                      {exportedOk ? <Check className="h-3 w-3" /> : <Download className="h-3 w-3" />}
                      {exportedOk ? 'BAIXADO' : 'PNG'}
                    </button>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-3.5 text-slate-100">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <PositionBadge pos={selected.posicao} />
                        <span className="font-mono-num text-xs font-bold uppercase text-slate-400">
                          {POSITION_MAP[selected.posicao]?.label}
                        </span>
                        <FormArrow overall={selected.overall} />
                      </div>
                      <h1 className="mt-1 truncate text-2xl font-black tracking-tight text-white">
                        {selected.nome}
                      </h1>
                      <div className="mt-0.5 text-xs font-bold text-slate-300">
                        {selected.time} • {selected.nacionalidade} • {selected.idade} anos • {selected.minutos} min ({(selected.minutos / 90).toFixed(1)} jogos)
                      </div>
                    </div>

                    {/* Solid OVR Block */}
                    <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center border-2 border-emerald-400 bg-[#0d141b]">
                      <span className="font-mono-num text-[9px] font-bold uppercase tracking-widest text-slate-400">OVR</span>
                      <span className="font-mono-num text-3xl font-black leading-none text-emerald-400">
                        {selected.overall}
                      </span>
                    </div>
                  </div>

                  {/* 4 Key KPI Boxes */}
                  <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                    {(selected.posicao === 'GOL'
                      ? ['defesasTotais', 'defesasDificeis', 'aproveitamentoDefesaPct', 'golsEvitados']
                      : ['gols', 'xg', 'assistencias', 'chancesCriadas']
                    ).map((k) => (
                      <div key={k} className="border border-[#2b3547] bg-[#1a212e] p-2">
                        <div className="flex items-center justify-between">
                          <span className="font-mono-num text-[9px] font-bold uppercase text-slate-400">
                            {METRIC_MAP[k]?.short}
                          </span>
                          <PercentileBadge pct={selected.percentiles?.[k]} size="xs" />
                        </div>
                        <div className="mt-1 font-mono-num text-lg font-black text-white">
                          {formatMetricValue(selected.displayValues?.[k], k, mode)}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Classic PES Position-Fit Matrix */}
                  <div className="mt-3 border border-[#2b3547] bg-[#0f131b] p-2">
                    <div className="mb-1.5 flex items-center justify-between font-mono-num text-[9px] font-bold uppercase text-slate-400">
                      <span>MAPA DE POSIÇÃO (ADAPTAÇÃO)</span>
                      <span>ESCOPO: {scope === 'league' ? selected.liga : 'GLOBAL'}</span>
                    </div>
                    <div className="grid grid-cols-7 gap-1">
                      {POSITIONS.map((pos) => {
                        const exact = selected.posicao === pos.id
                        return (
                          <div
                            key={pos.id}
                            className={`border py-1 text-center font-mono-num text-[10px] font-black ${
                              exact
                                ? 'border-white bg-emerald-600 text-white'
                                : 'border-[#263042] bg-[#161c27] text-slate-500'
                            }`}
                          >
                            {pos.id}
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {compared && (
                    <div className="mt-2.5 flex items-center justify-between border border-orange-500/50 bg-orange-500/10 px-2.5 py-1.5 text-xs">
                      <span className="font-bold text-orange-300">
                        Comparando no radar com: <strong className="text-white">{compared.nome}</strong> ({compared.time})
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onComparePair(selected.id, compared.id)}
                          className="inline-flex items-center gap-1 rounded-[2px] bg-orange-500 px-2 py-0.5 font-mono-num text-[10px] font-black text-slate-950"
                        >
                          <GitCompareArrows className="h-3 w-3" /> TELA CHEIA
                        </button>
                        <button
                          type="button"
                          onClick={() => setCompareId('')}
                          className="text-orange-300 hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            </div>

            {/* Middle Row: 15-Indicator Fingerprint Matrix (3 Sharp Rectangular Columns) */}
            <section className="steel-panel overflow-hidden border-[#2c3545] bg-[#141922]">
              <div className="steel-header flex items-center justify-between px-3 py-1.5">
                <span className="font-mono-num text-[11px] font-black uppercase tracking-wider text-white">
                  IMPRESSÃO DIGITAL — 15 INDICADORES ({mode === 'per90' ? "POR 90'" : 'TOTAIS'})
                </span>
                <button
                  type="button"
                  onClick={() => onOpenFullCard(selected.id)}
                  data-export-ignore="true"
                  className="font-mono-num text-[10px] font-bold text-emerald-400 hover:underline"
                >
                  ABRIR PLAYERCARD COMPLETO →
                </button>
              </div>

              <div className="grid divide-y divide-[#252e3f] md:grid-cols-3 md:divide-x md:divide-y-0">
                {Object.entries(fingerprint).map(([blockName, metricKeys]) => (
                  <div key={blockName} className="p-3">
                    <div className="mb-2 border-b border-[#252e3f] pb-1 font-mono-num text-[10px] font-black uppercase tracking-widest text-slate-400">
                      {blockName}
                    </div>
                    <div className="space-y-2">
                      {metricKeys.map((mKey) => {
                        const meta = METRIC_MAP[mKey]
                        const pct = selected.percentiles?.[mKey] ?? 0
                        const val = selected.displayValues?.[mKey] ?? 0
                        const color = getPercentileColor(pct)
                        return (
                          <div key={mKey} className="space-y-0.5">
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="truncate font-semibold text-slate-300">{meta?.short || mKey}</span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="font-mono-num font-bold text-white">
                                  {formatMetricValue(val, mKey, mode)}
                                </span>
                                <PercentileBadge pct={pct} size="xs" />
                              </div>
                            </div>
                            <div className="h-1.5 w-full bg-[#242c3b]">
                              <div className="h-full" style={{ width: `${Math.max(3, pct)}%`, backgroundColor: color.bar }} />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Bottom Row: Strengths/Weaknesses + Instant Player Twins */}
            <div className="grid gap-2.5 md:grid-cols-12">
              <section className="steel-panel overflow-hidden border-[#2c3545] bg-[#141922] md:col-span-7">
                <div className="steel-header px-3 py-1.5 font-mono-num text-[11px] font-black uppercase tracking-wider text-white">
                  PONTOS FORTES &amp; PONTOS DE ATENÇÃO
                </div>
                <div className="grid gap-2 p-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <div className="font-mono-num text-[9px] font-black uppercase tracking-wider text-emerald-400">
                      DESTAQUES (TOP 5)
                    </div>
                    {strengths.slice(0, 5).map((item) => (
                      <div key={item.key} className="flex items-center justify-between border border-[#23352f] bg-[#101c19] px-2 py-1 text-[11px]">
                        <span className="truncate font-semibold text-slate-200">{item.short}</span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono-num font-bold text-white">{formatMetricValue(item.val, item.key, mode)}</span>
                          <PercentileBadge pct={item.pct} size="xs" />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-1">
                    <div className="font-mono-num text-[9px] font-black uppercase tracking-wider text-rose-400">
                      ATENÇÃO (BOTTOM 5)
                    </div>
                    {weaknesses.slice(0, 5).map((item) => (
                      <div key={item.key} className="flex items-center justify-between border border-[#3a2328] bg-[#1d1215] px-2 py-1 text-[11px]">
                        <span className="truncate font-semibold text-slate-200">{item.short}</span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono-num font-bold text-white">{formatMetricValue(item.val, item.key, mode)}</span>
                          <PercentileBadge pct={item.pct} size="xs" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <section className="steel-panel overflow-hidden border-[#2c3545] bg-[#141922] md:col-span-5">
                <div className="steel-header flex items-center justify-between px-3 py-1.5">
                  <span className="inline-flex items-center gap-1.5 font-mono-num text-[11px] font-black uppercase tracking-wider text-white">
                    <Users className="h-3.5 w-3.5 text-cyan-400" /> GÊMEOS DE ESTILO
                  </span>
                  <span className="font-mono-num text-[9px] text-slate-400">SIMILARIDADE</span>
                </div>
                <div className="divide-y divide-[#222a38]">
                  {twins.map((t) => (
                    <div key={t.player.id} className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs hover:bg-[#1b2230]">
                      <button
                        type="button"
                        onClick={() => onSelectPlayerId(t.player.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="truncate font-bold text-white hover:text-emerald-400">{t.player.nome}</div>
                        <div className="truncate text-[10px] text-slate-400">{t.player.time} • {t.player.liga}</div>
                      </button>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-mono-num text-xs font-black text-emerald-400">{t.similarity.toFixed(1)}%</span>
                        <button
                          type="button"
                          onClick={() => setCompareId(t.player.id)}
                          className="rounded-[2px] border border-[#3a465c] bg-[#111620] px-1.5 py-0.5 font-mono-num text-[9px] font-black text-orange-400 hover:border-orange-400 hover:bg-orange-500 hover:text-slate-950"
                        >
                          VS
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </>
        ) : (
          <div className="steel-panel border-[#2c3545] bg-[#141922] p-10 text-center font-mono-num text-xs text-slate-400">
            CARREGANDO DADOS DO SUPABASE...
          </div>
        )}
      </div>
    </div>
  )
}
