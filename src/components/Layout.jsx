import React, { useState } from 'react'
import {
  LayoutDashboard,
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
} from 'lucide-react'
import BrandLogo from './BrandLogo.jsx'

export const NAV_ITEMS = [
  { id: 'home', label: 'COCKPIT', icon: LayoutDashboard },
  { id: 'ranking', label: 'RANKING', icon: Trophy },
  { id: 'compare', label: 'COMPARAR', icon: GitCompareArrows },
  { id: 'charts', label: 'GRÁFICOS', icon: BarChart3 },
  { id: 'scout', label: 'SCOUT', icon: Radar },
  { id: 'profile', label: 'CARD PNG', icon: UserCheck },
  { id: 'favorites', label: 'PRANCHETA', icon: Star },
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
    <div className="min-h-screen bg-[#dfe4ec] text-slate-900 dark:bg-[#0d1016] dark:text-slate-100">
      {/* Compact Broadcast / Console Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#2c3545] bg-[#141922] text-slate-100">
        <div className="mx-auto flex max-w-[1560px] items-center justify-between gap-2 px-3 py-1.5 sm:px-4">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="rounded-[2px] border border-[#2d3748] p-1 text-slate-300 hover:bg-[#1f2735] lg:hidden"
              aria-label="Menu"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <button type="button" onClick={() => onNavigate('home')} className="text-left">
              <BrandLogo />
            </button>
          </div>

          {/* L1 / R1 Style Console Tabs */}
          <nav className="hidden items-center gap-0.5 lg:flex">
            <span className="mr-1 rounded-[2px] border border-[#3b475e] bg-[#202736] px-1.5 py-0.5 font-mono-num text-[9px] font-black text-slate-400">
              L1
            </span>
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`rounded-[2px] border px-2.5 py-1 font-mono-num text-[11px] font-bold tracking-wide transition ${
                    active
                      ? 'border-emerald-400 bg-[#16a34a] text-white'
                      : 'border-transparent bg-transparent text-slate-400 hover:border-[#2e384b] hover:bg-[#1c2330] hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              )
            })}
            <span className="ml-1 rounded-[2px] border border-[#3b475e] bg-[#202736] px-1.5 py-0.5 font-mono-num text-[9px] font-black text-slate-400">
              R1
            </span>
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenImport}
              className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#3a465c] bg-[#1e2533] px-2.5 py-1 font-mono-num text-[10px] font-bold uppercase tracking-wider text-slate-200 hover:border-emerald-500 hover:text-emerald-400"
            >
              <Upload className="h-3 w-3" />
              <span className="hidden sm:inline">Base / CSV</span>
              {guestCount > 0 && (
                <span className="rounded-[2px] bg-emerald-500 px-1 text-[9px] font-black text-slate-950">
                  +{guestCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="flex h-7 w-7 items-center justify-center rounded-[2px] border border-[#3a465c] bg-[#1e2533] text-slate-300 hover:border-slate-400 hover:text-white"
              title={isDark ? 'Modo Claro (Aço Prata)' : 'Modo Escuro (Grafite)'}
            >
              {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        {mobileMenuOpen && (
          <nav className="grid grid-cols-3 gap-1 border-t border-[#2c3545] bg-[#11151d] p-2 lg:hidden">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.id)
                    setMobileMenuOpen(false)
                  }}
                  className={`rounded-[2px] border px-2 py-1.5 font-mono-num text-[10px] font-bold ${
                    active
                      ? 'border-emerald-400 bg-[#16a34a] text-white'
                      : 'border-[#252e3d] bg-[#181e29] text-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              )
            })}
          </nav>
        )}

        {/* Dense Telemetry Filter Strip */}
        <div className="border-t border-[#232b3a] bg-[#1b222e]">
          <div className="mx-auto flex max-w-[1560px] flex-wrap items-center justify-between gap-1.5 px-3 py-1.5 sm:px-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <select
                value={filters.liga}
                onChange={(e) => onChangeFilters({ ...filters, liga: e.target.value })}
                className="rounded-[2px] border border-[#364154] bg-[#111620] px-2 py-1 text-[11px] font-bold text-slate-100 focus:border-emerald-500 focus:outline-none"
              >
                <option value="Todas">TODAS AS LIGAS ({leagues.length})</option>
                {leagues.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>

              <select
                value={filters.temporada}
                onChange={(e) => onChangeFilters({ ...filters, temporada: e.target.value })}
                className="rounded-[2px] border border-[#364154] bg-[#111620] px-2 py-1 font-mono-num text-[11px] font-bold text-slate-100 focus:border-emerald-500 focus:outline-none"
              >
                <option value="Todas">TEMP: TODAS</option>
                {seasons.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>

              {/* Por 90' / Totais */}
              <div className="inline-flex border border-[#364154] bg-[#111620]">
                <button
                  type="button"
                  onClick={() => onChangeFilters({ ...filters, mode: 'per90' })}
                  className={`px-2 py-1 font-mono-num text-[10px] font-bold ${
                    filters.mode === 'per90' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  POR 90&apos;
                </button>
                <button
                  type="button"
                  onClick={() => onChangeFilters({ ...filters, mode: 'total' })}
                  className={`border-l border-[#364154] px-2 py-1 font-mono-num text-[10px] font-bold ${
                    filters.mode === 'total' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  TOTAIS
                </button>
              </div>

              {/* >=40% min */}
              <div className="inline-flex border border-[#364154] bg-[#111620]">
                <button
                  type="button"
                  onClick={() => onChangeFilters({ ...filters, minFilter: '40' })}
                  className={`px-2 py-1 font-mono-num text-[10px] font-bold ${
                    filters.minFilter === '40' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  ≥40% MIN
                </button>
                <button
                  type="button"
                  onClick={() => onChangeFilters({ ...filters, minFilter: 'all' })}
                  className={`border-l border-[#364154] px-2 py-1 font-mono-num text-[10px] font-bold ${
                    filters.minFilter === 'all' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  TODOS
                </button>
              </div>

              <select
                value={filters.scope}
                onChange={(e) => onChangeFilters({ ...filters, scope: e.target.value })}
                className="rounded-[2px] border border-[#364154] bg-[#111620] px-2 py-1 text-[11px] font-bold text-slate-200 focus:border-emerald-500 focus:outline-none"
              >
                <option value="global">PERCENTIL: GLOBAL</option>
                <option value="league">PERCENTIL: MESMA LIGA</option>
              </select>
            </div>

            <div className="flex items-center gap-2 font-mono-num text-[10px] text-slate-400">
              {sourceLabel && (
                <span className="hidden items-center gap-1 border border-[#334055] bg-[#111620] px-1.5 py-0.5 font-bold uppercase text-slate-300 sm:inline-flex">
                  <span className={`h-1.5 w-1.5 ${loadingData ? 'bg-amber-400' : 'bg-emerald-500'}`} />
                  {loadingData ? 'SYNC...' : sourceLabel}
                </span>
              )}
              <span>
                ATLETAS: <strong className="text-white">{totalFiltered}</strong> / {totalAll}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1560px] px-2.5 py-3 sm:px-4">
        {children}
      </main>
    </div>
  )
}
