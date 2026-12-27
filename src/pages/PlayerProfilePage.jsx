import React, { useMemo, useRef, useState } from 'react'
import { Download, Star, GitCompareArrows, Users, AlertTriangle, TrendingUp, Check } from 'lucide-react'
import { getFingerprintForPosition, METRIC_MAP, POSITION_MAP } from '../data/metrics.js'
import {
  formatMetricValue,
  getOverallStyle,
  getPercentileColor,
  getStrengthsAndWeaknesses,
} from '../utils/statsEngine.js'
import { exportElementAsPng } from '../utils/exportImage.js'
import { PercentileBadge, PositionBadge } from '../components/PercentileBadge.jsx'
import PlayerSearch from '../components/PlayerSearch.jsx'

export default function PlayerProfilePage({
  players,
  selectedPlayerId,
  onSelectPlayer,
  onCompareWith,
  onFindTwins,
  mode,
  scope,
  isDark,
  favorites,
  onToggleFavorite,
}) {
  const cardRef = useRef(null)
  const [exporting, setExporting] = useState(false)
  const [exportedOk, setExportedOk] = useState(false)

  const player = useMemo(() => {
    return players.find((p) => p.id === selectedPlayerId) || players[0] || null
  }, [players, selectedPlayerId])

  const fingerprint = useMemo(() => {
    if (!player) return {}
    return getFingerprintForPosition(player.posicao)
  }, [player])

  const { strengths, weaknesses } = useMemo(() => {
    if (!player) return { strengths: [], weaknesses: [] }
    return getStrengthsAndWeaknesses(player)
  }, [player])

  const isFav = player ? favorites.some((f) => f.playerId === player.id) : false

  async function handleExport() {
    if (!cardRef.current || !player) return
    setExporting(true)
    const ok = await exportElementAsPng(
      cardRef.current,
      `fut-salv-es-${player.nome.toLowerCase().replace(/\s+/g, '-')}.png`,
      isDark
    )
    setExporting(false)
    if (ok) {
      setExportedOk(true)
      setTimeout(() => setExportedOk(false), 2200)
    }
  }

  if (!player) {
    return (
      <div className="rounded-[3px] border border-slate-200 bg-white p-10 text-center dark:border-[#2c3545] dark:bg-[#141922]">
        <p className="text-sm text-slate-500">Nenhum jogador encontrado com os filtros atuais.</p>
      </div>
    )
  }

  const ovrStyle = getOverallStyle(player.overall)
  const posInfo = POSITION_MAP[player.posicao] || { label: player.posicao }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PlayerSearch
          players={players}
          onSelectPlayer={onSelectPlayer}
          placeholder="Trocar jogador..."
          className="w-full sm:max-w-sm"
        />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleFavorite(player)}
            className={`inline-flex items-center gap-1.5 rounded-[2px] border px-3 py-2 text-xs font-bold transition ${
              isFav
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-500'
                : 'border-slate-200 bg-white text-slate-700 hover:border-amber-500/40 dark:border-[#2c3545] dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            <Star className={`h-3.5 w-3.5 ${isFav ? 'fill-amber-400' : ''}`} />
            {isFav ? 'Favorito' : 'Favoritar'}
          </button>
          <button
            type="button"
            onClick={() => onCompareWith(player.id)}
            className="inline-flex items-center gap-1.5 rounded-[2px] border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-cyan-500/40 dark:border-[#2c3545] dark:bg-slate-900 dark:text-slate-300"
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
            Comparar
          </button>
          <button
            type="button"
            onClick={() => onFindTwins(player.id)}
            className="inline-flex items-center gap-1.5 rounded-[2px] border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-violet-500/40 dark:border-[#2c3545] dark:bg-slate-900 dark:text-slate-300"
          >
            <Users className="h-3.5 w-3.5" />
            Gêmeos
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 rounded-[2px] bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
          >
            {exportedOk ? <Check className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
            {exporting ? 'Gerando...' : exportedOk ? 'Baixado!' : 'Baixar Card (PNG)'}
          </button>
        </div>
      </div>

      {/* Exportable Playercard */}
      <div
        ref={cardRef}
        className="overflow-hidden rounded-[3px] border border-slate-200 bg-white p-5 shadow-lg sm:p-7 dark:border-[#2c3545] dark:bg-[#141922]"
      >
        {/* Header */}
        <div className="flex flex-col gap-5 border-b border-slate-200 pb-6 sm:flex-row sm:items-center sm:justify-between dark:border-[#2c3545]">
          <div className="flex items-start gap-4 sm:items-center">
            <div className={`flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-[3px] border-2 ${ovrStyle.ring} ${ovrStyle.bg}`}>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                OVR
              </span>
              <span className={`font-mono-num text-3xl font-black leading-none ${ovrStyle.text}`}>
                {player.overall}
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                  {player.nome}
                </h1>
                <PositionBadge pos={player.posicao} />
                {player.isGuest && (
                  <span className="rounded-md bg-cyan-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-cyan-500">
                    Convidado
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-600 sm:text-sm dark:text-slate-400">
                <span className="font-bold text-slate-900 dark:text-slate-200">{player.time}</span>
                <span>•</span>
                <span>{player.liga}</span>
                <span>•</span>
                <span>Temporada {player.temporada}</span>
                <span>•</span>
                <span>{posInfo.label}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs">
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
                  {player.idade} anos
                </span>
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
                  {player.nacionalidade}
                </span>
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono-num font-semibold text-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
                  {player.minutos} min ({(player.minutos / 90).toFixed(1)} jogos 90&apos;)
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-start gap-1 text-xs sm:items-end">
            <span className="font-black tracking-tight text-slate-400 dark:text-slate-500">
              fut.<span className="text-emerald-500">salv.es</span>
            </span>
            <span className="text-[11px] text-slate-500">
              Métricas: <strong className="text-slate-700 dark:text-slate-300">{mode === 'per90' ? "Por 90'" : 'Totais'}</strong>
            </span>
            <span className="text-[11px] text-slate-500">
              Comparação: <strong className="text-slate-700 dark:text-slate-300">{scope === 'league' ? `${posInfo.short} • ${player.liga}` : `${posInfo.short} • Global`}</strong>
            </span>
          </div>
        </div>

        {/* Impressão Digital — 3 Blocos x 5 Indicadores */}
        <div className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200">
              Impressão Digital (15 Indicadores)
            </h2>
            <div className="flex items-center gap-2 text-[10px] font-semibold text-slate-500">
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-red-500" /> P0–34</span>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-orange-500" /> P35–54</span>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-yellow-400" /> P55–69</span>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-400" /> P70–99</span>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {Object.entries(fingerprint).map(([blockName, metricKeys]) => (
              <div
                key={blockName}
                className="rounded-[3px] border border-slate-200 bg-slate-50/70 p-4 dark:border-[#2c3545]/90 dark:bg-slate-900/50"
              >
                <h3 className="mb-3 border-b border-slate-200 pb-2 text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:border-[#2c3545] dark:text-slate-300">
                  {blockName}
                </h3>
                <div className="space-y-3">
                  {metricKeys.map((mKey) => {
                    const meta = METRIC_MAP[mKey]
                    const pct = player.percentiles?.[mKey] ?? 0
                    const val = player.displayValues?.[mKey] ?? 0
                    const color = getPercentileColor(pct)
                    return (
                      <div key={mKey} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="truncate font-semibold text-slate-700 dark:text-slate-300">
                            {meta?.label || mKey}
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-mono-num font-bold text-slate-900 dark:text-white">
                              {formatMetricValue(val, mKey, mode)}
                            </span>
                            <PercentileBadge pct={pct} size="xs" />
                          </div>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${Math.max(4, pct)}%`, backgroundColor: color.bar }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Pontos Fortes e Pontos de Atenção */}
        <div className="mt-6 grid gap-4 lg:grid-cols-12">
          <div className="rounded-[3px] border border-emerald-500/25 bg-emerald-500/5 p-4 lg:col-span-7">
            <h3 className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              <TrendingUp className="h-4 w-4" />
              Top 8 Pontos Fortes
            </h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {strengths.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between rounded-[2px] border border-emerald-500/15 bg-white/80 px-3 py-2 dark:bg-slate-950/50"
                >
                  <div className="min-w-0 pr-2">
                    <div className="truncate text-xs font-bold text-slate-800 dark:text-slate-200">
                      {item.label}
                    </div>
                    <div className="font-mono-num text-[11px] text-slate-500">
                      {formatMetricValue(item.val, item.key, mode)}
                    </div>
                  </div>
                  <PercentileBadge pct={item.pct} size="sm" />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[3px] border border-rose-500/25 bg-rose-500/5 p-4 lg:col-span-5">
            <h3 className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
              <AlertTriangle className="h-4 w-4" />
              Top 6 Pontos de Atenção
            </h3>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
              {weaknesses.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between rounded-[2px] border border-rose-500/15 bg-white/80 px-3 py-2 dark:bg-slate-950/50"
                >
                  <div className="min-w-0 pr-2">
                    <div className="truncate text-xs font-bold text-slate-800 dark:text-slate-200">
                      {item.label}
                    </div>
                    <div className="font-mono-num text-[11px] text-slate-500">
                      {formatMetricValue(item.val, item.key, mode)}
                    </div>
                  </div>
                  <PercentileBadge pct={item.pct} size="sm" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Watermark */}
        <div className="mt-5 flex items-center justify-between border-t border-slate-200/70 pt-3 text-[11px] text-slate-400 dark:border-[#2c3545]/70">
          <span>Percentis calculados automaticamente pela base local</span>
          <span className="font-mono-num font-bold tracking-wide text-slate-500 dark:text-slate-400">
            fut.salv.es
          </span>
        </div>
      </div>
    </div>
  )
}
