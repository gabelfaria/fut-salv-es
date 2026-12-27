import React, { useMemo } from 'react'
import {
  Trophy,
  GitCompareArrows,
  BarChart3,
  Radar,
  Star,
  UserCheck,
  ArrowRight,
  Flame,
  Sparkles,
  Upload,
} from 'lucide-react'
import PlayerSearch from '../components/PlayerSearch.jsx'
import { PercentileBadge, PositionBadge } from '../components/PercentileBadge.jsx'
import { formatMetricValue, getOverallStyle } from '../utils/statsEngine.js'

const LEADER_CARDS = [
  { key: 'gols', title: 'Gols', icon: Flame, accent: 'from-rose-500/20 to-orange-500/5 border-rose-500/30' },
  { key: 'assistencias', title: 'Assistências', icon: Sparkles, accent: 'from-cyan-500/20 to-blue-500/5 border-cyan-500/30' },
  { key: 'chancesCriadas', title: 'Chances Criadas', icon: BarChart3, accent: 'from-emerald-500/20 to-teal-500/5 border-emerald-500/30' },
  { key: 'driblesCertos', title: 'Dribles Certos', icon: Trophy, accent: 'from-amber-500/20 to-yellow-500/5 border-amber-500/30' },
]

const SHORTCUTS = [
  { id: 'profile', title: 'Playercard', desc: 'Impressão digital, pontos fortes e card PNG', icon: UserCheck, color: 'text-emerald-400 bg-emerald-500/15' },
  { id: 'ranking', title: 'Ranking', desc: 'Tabela ordenável por qualquer métrica', icon: Trophy, color: 'text-amber-400 bg-amber-500/15' },
  { id: 'compare', title: 'Comparar', desc: 'Radar sobreposto entre 2 jogadores ou times', icon: GitCompareArrows, color: 'text-cyan-400 bg-cyan-500/15' },
  { id: 'charts', title: 'Gráficos', desc: 'Dispersão, Venn, Gêmeo e Único', icon: BarChart3, color: 'text-violet-400 bg-violet-500/15' },
  { id: 'scout', title: 'Scout', desc: 'Filtro avançado por idade, liga e percentis', icon: Radar, color: 'text-rose-400 bg-rose-500/15' },
  { id: 'favorites', title: 'Favoritos & Prancheta', desc: 'Pastas salvas e campo tático interativo', icon: Star, color: 'text-yellow-400 bg-yellow-500/15' },
]

export default function HomePage({ players, mode, onSelectPlayer, onNavigate, onOpenImport }) {
  const leaders = useMemo(() => {
    return LEADER_CARDS.map((card) => {
      const sorted = [...players].sort(
        (a, b) => (b.displayValues?.[card.key] ?? 0) - (a.displayValues?.[card.key] ?? 0)
      )
      return {
        ...card,
        top3: sorted.slice(0, 3),
      }
    })
  }, [players])

  const topOverall = useMemo(() => {
    return [...players].sort((a, b) => b.overall - a.overall).slice(0, 6)
  }, [players])

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10 dark:border-slate-800/80 dark:bg-gradient-to-br dark:from-[#0f1726] dark:via-[#0b1220] dark:to-[#091518]">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-emerald-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-cyan-500/10 blur-3xl" />

        <div className="relative z-10 grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Base ativa: {players.length} atletas filtrados • Modo {mode === 'per90' ? "Por 90'" : 'Totais'}
            </div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900 sm:text-5xl dark:text-white">
              Inteligência de dados para <span className="brand-text-gradient">scout &amp; análise</span>
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-400">
              Explore percentis dinâmicos por posição, compare jogadores lado a lado, encontre gêmeos estatísticos, monte pranchetas táticas e exporte cards prontos para compartilhar.
            </p>

            <div className="pt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
              <PlayerSearch
                players={players}
                onSelectPlayer={onSelectPlayer}
                placeholder="Buscar jogador, clube ou posição (ex: Vinícius, Flamengo, MEI)..."
                className="flex-1 max-w-xl"
              />
              <button
                type="button"
                onClick={onOpenImport}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-400 shrink-0"
              >
                <Upload className="h-4 w-4" />
                Importar dados
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/90 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Maiores Overalls no Filtro
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('ranking')}
                  className="inline-flex items-center gap-1 text-xs font-bold text-emerald-500 hover:text-emerald-400"
                >
                  Ver ranking <ArrowRight className="h-3 w-3" />
                </button>
              </div>
              <div className="space-y-1.5">
                {topOverall.map((p, i) => {
                  const ovrStyle = getOverallStyle(p.overall)
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onSelectPlayer(p.id)}
                      className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left transition hover:bg-white dark:hover:bg-slate-900"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-4 font-mono-num text-xs font-bold text-slate-400">{i + 1}</span>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold text-slate-900 dark:text-white">{p.nome}</div>
                          <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">{p.time} • {p.liga}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <PositionBadge pos={p.posicao} />
                        <span className={`font-mono-num text-sm font-black ${ovrStyle.text}`}>{p.overall}</span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Cards de Líderes */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
              Líderes da Temporada
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Valores exibidos em modo <span className="font-semibold text-emerald-500">{mode === 'per90' ? 'Por 90 minutos' : 'Totais'}</span> com badge de percentil na posição.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {leaders.map((card) => {
            const Icon = card.icon
            const top1 = card.top3[0]
            return (
              <div
                key={card.key}
                className={`rounded-2xl border bg-gradient-to-br p-4 transition hover:shadow-lg dark:bg-slate-900/60 ${card.accent}`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    <Icon className="h-4 w-4" />
                    {card.title}
                  </span>
                  <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                    {mode === 'per90' ? '/90 min' : 'Total'}
                  </span>
                </div>

                {top1 ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onSelectPlayer(top1.id)}
                      className="mb-3 flex w-full items-center justify-between gap-2 rounded-xl bg-white/80 p-3 text-left transition hover:bg-white dark:bg-slate-950/60 dark:hover:bg-slate-950"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                          {top1.nome}
                        </div>
                        <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {top1.time} • {top1.posicao}
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className="font-mono-num text-xl font-black text-slate-900 dark:text-white">
                          {formatMetricValue(top1.displayValues?.[card.key], card.key, mode)}
                        </span>
                        <PercentileBadge pct={top1.percentiles?.[card.key]} size="xs" />
                      </div>
                    </button>

                    <div className="space-y-1.5">
                      {card.top3.slice(1).map((p, idx) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => onSelectPlayer(p.id)}
                          className="flex w-full items-center justify-between rounded-lg px-2 py-1 text-left text-xs transition hover:bg-white/60 dark:hover:bg-slate-950/40"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-mono-num font-bold text-slate-400">{idx + 2}º</span>
                            <span className="truncate font-semibold text-slate-800 dark:text-slate-200">{p.nome}</span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="font-mono-num font-bold text-slate-900 dark:text-white">
                              {formatMetricValue(p.displayValues?.[card.key], card.key, mode)}
                            </span>
                            <PercentileBadge pct={p.percentiles?.[card.key]} size="xs" />
                          </div>
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="py-6 text-center text-xs text-slate-500">Sem dados no filtro atual.</div>
                )}
              </div>
            )
          })}
        </div>
      </section>

      {/* Atalhos Rápidos */}
      <section>
        <h2 className="mb-4 text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
          Ferramentas de Exploração
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SHORTCUTS.map((s) => {
            const Icon = s.icon
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onNavigate(s.id)}
                className="group flex items-start gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-emerald-500/40 hover:shadow-md dark:border-slate-800 dark:bg-[#0f1623] dark:hover:border-emerald-500/40"
              >
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${s.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{s.title}</span>
                    <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-emerald-400" />
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{s.desc}</p>
                </div>
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}
