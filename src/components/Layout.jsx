import React, { useState } from 'react'
import {
  Home,
  UserCheck,
  Trophy,
  GitCompareArrows,
  BarChart3,
  Radar,
  Star,
  Upload,
  Sun,
  Moon,
  Menu,
  X,
  Filter,
} from 'lucide-react'
import BrandLogo from './BrandLogo.jsx'

export const NAV_ITEMS = [
  { id: 'home', label: 'Início', icon: Home },
  { id: 'profile', label: 'Playercard', icon: UserCheck },
  { id: 'ranking', label: 'Ranking', icon: Trophy },
  { id: 'compare', label: 'Comparar', icon: GitCompareArrows },
  { id: 'charts', label: 'Gráficos', icon: BarChart3 },
  { id: 'scout', label: 'Scout', icon: Radar },
  { id: 'favorites', label: 'Favoritos & Prancheta', icon: Star },
]

export default function Layout({
  activeTab,
  onNavigate,
  isDark,
  onToggleTheme,
  filters,
  onChangeFilters,
  leagues,
  seasons,
  onOpenImport,
  totalFiltered,
  totalAll,
  guestCount,
  sourceLabel,
  loadingData,
  children,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#090d14] dark:text-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl dark:border-slate-800/80 dark:bg-[#090d14]/85">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Abrir menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <button type="button" onClick={() => onNavigate('home')} className="text-left">
              <BrandLogo />
            </button>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 lg:flex">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              const active = activeTab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                    active
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenImport}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-600 transition hover:bg-emerald-500/20 dark:text-emerald-400"
            >
              <Upload className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Importar / Convidado</span>
              {guestCount > 0 && (
                <span className="rounded-full bg-emerald-500 px-1.5 py-0.2 text-[10px] text-slate-950">
                  +{guestCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700"
              title={isDark ? 'Alternar para Tema Claro' : 'Alternar para Tema Escuro'}
              aria-label="Alternar tema"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        {mobileMenuOpen && (
          <nav className="grid grid-cols-2 gap-1.5 border-t border-slate-200 bg-white p-3 lg:hidden dark:border-slate-800 dark:bg-[#0d131f]">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              const active = activeTab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.id)
                    setMobileMenuOpen(false)
                  }}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs font-semibold ${
                    active
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </nav>
        )}

        {/* Global Filters Strip */}
        <div className="border-t border-slate-200/70 bg-slate-100/70 dark:border-slate-800/70 dark:bg-[#0c121d]/90">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="hidden items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 sm:inline-flex">
                <Filter className="h-3 w-3" /> Filtros:
              </span>

              <select
                value={filters.liga}
                onChange={(e) => onChangeFilters({ ...filters, liga: e.target.value })}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="Todas">Todas as Ligas</option>
                {leagues.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>

              <select
                value={filters.temporada}
                onChange={(e) => onChangeFilters({ ...filters, temporada: e.target.value })}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="Todas">Todas Temporadas</option>
                {seasons.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>

              {/* Toggle Total / Por 90 */}
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => onChangeFilters({ ...filters, mode: 'per90' })}
                  className={`rounded-md px-2.5 py-0.5 text-xs font-bold transition ${
                    filters.mode === 'per90'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  Por 90&apos;
                </button>
                <button
                  type="button"
                  onClick={() => onChangeFilters({ ...filters, mode: 'total' })}
                  className={`rounded-md px-2.5 py-0.5 text-xs font-bold transition ${
                    filters.mode === 'total'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  Totais
                </button>
              </div>

              {/* Toggle >= 40% min */}
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => onChangeFilters({ ...filters, minFilter: '40' })}
                  className={`rounded-md px-2.5 py-0.5 text-xs font-bold transition ${
                    filters.minFilter === '40'
                      ? 'bg-cyan-500 text-slate-950'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  ≥40% min
                </button>
                <button
                  type="button"
                  onClick={() => onChangeFilters({ ...filters, minFilter: 'all' })}
                  className={`rounded-md px-2.5 py-0.5 text-xs font-bold transition ${
                    filters.minFilter === 'all'
                      ? 'bg-cyan-500 text-slate-950'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  Todos
                </button>
              </div>

              {/* Escopo do Percentil */}
              <select
                value={filters.scope}
                onChange={(e) => onChangeFilters({ ...filters, scope: e.target.value })}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                title="Base de comparação dos percentis"
              >
                <option value="global">Percentil: Todas as Ligas</option>
                <option value="league">Percentil: Mesma Liga</option>
              </select>
            </div>

            <div className="flex items-center gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {sourceLabel && (
                <span className="hidden rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600 md:inline-flex items-center gap-1.5 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                  <span className={`h-1.5 w-1.5 rounded-full ${loadingData ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'}`} />
                  {loadingData ? 'Carregando...' : sourceLabel}
                </span>
              )}
              <span>
                Exibindo <span className="font-mono-num font-bold text-slate-900 dark:text-white">{totalFiltered}</span> de {totalAll} jogadores
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
        {children}
      </main>

      {/* Footer */}
      <footer className="mt-10 border-t border-slate-200/70 py-6 text-center text-xs text-slate-500 dark:border-slate-800/70 dark:text-slate-500">
        <span className="font-bold text-slate-700 dark:text-slate-300">fut.salv.es</span> — Plataforma de Estatísticas Avançadas, Scout e Análise Tática • Dados processados 100% no navegador
      </footer>
    </div>
  )
}
