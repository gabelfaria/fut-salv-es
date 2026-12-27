import React, { useEffect, useRef, useState } from 'react'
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
  Search,
  Loader2,
} from 'lucide-react'
import BrandLogo from './BrandLogo.jsx'
import { PositionBadge } from './PercentileBadge.jsx'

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
  dbTotalCount,
  guestCount,
  sourceLabel,
  loadingData,
  onGlobalSearch,
  onPickGlobalPlayer,
  children,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [globalQ, setGlobalQ] = useState('')
  const [globalResults, setGlobalResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const searchRef = useRef(null)

  useEffect(() => {
    function onClickOut(e) {
      if (searchRef.current && !searchRef.current.contains(e.target)) setDropdownOpen(false)
    }
    document.addEventListener('mousedown', onClickOut)
    return () => document.removeEventListener('mousedown', onClickOut)
  }, [])

  useEffect(() => {
    const q = globalQ.trim()
    if (q.length < 2) {
      setGlobalResults([])
      setSearching(false)
      return
    }
    let cancelled = false
    setSearching(true)
    const timer = setTimeout(async () => {
      try {
        const res = await onGlobalSearch(q)
        if (!cancelled) {
          setGlobalResults(res || [])
          setDropdownOpen(true)
        }
      } finally {
        if (!cancelled) setSearching(false)
      }
    }, 220)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [globalQ, onGlobalSearch])

  const displayDbTotal = dbTotalCount && dbTotalCount > totalAll ? dbTotalCount : totalAll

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

          {/* Transfermarkt-style Global Omnibox Search (searches ALL 20k+ players in Supabase) */}
          <div ref={searchRef} className="relative flex-1 max-w-md">
            <div className="relative flex items-center">
              {searching ? (
                <Loader2 className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 animate-spin text-emerald-400" />
              ) : (
                <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
              )}
              <input
                type="text"
                value={globalQ}
                onFocus={() => globalResults.length > 0 && setDropdownOpen(true)}
                onChange={(e) => setGlobalQ(e.target.value)}
                placeholder={`Buscar em ${displayDbTotal.toLocaleString('pt-BR')} atletas (${leagues.length} ligas)...`}
                className="w-full rounded-[2px] border border-[#3a465c] bg-[#0e121a] py-1 pl-8 pr-6 text-xs text-white placeholder:text-slate-400 focus:border-emerald-400 focus:outline-none"
              />
              {globalQ && (
                <button
                  type="button"
                  onClick={() => { setGlobalQ(''); setGlobalResults([]); setDropdownOpen(false) }}
                  className="absolute right-1.5 text-slate-400 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {dropdownOpen && globalQ.trim().length >= 2 && (
              <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-96 overflow-y-auto border border-[#3a465c] bg-[#111620] shadow-2xl">
                {globalResults.length === 0 && !searching ? (
                  <div className="px-3 py-3 text-center font-mono-num text-xs text-slate-400">
                    Nenhum jogador encontrado na base global.
                  </div>
                ) : (
                  globalResults.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        onPickGlobalPlayer(p)
                        setGlobalQ('')
                        setDropdownOpen(false)
                      }}
                      className="flex w-full items-center justify-between gap-2 border-b border-[#1f2736] px-2.5 py-1.5 text-left text-xs hover:bg-[#1e2736]"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <PositionBadge pos={p.posicao} />
                        <div className="min-w-0">
                          <div className="truncate font-extrabold text-white">{p.nome}</div>
                          <div className="truncate text-[10px] text-slate-400">
                            {p.time} • {p.liga} ({p.temporada})
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono-num text-[10px] font-bold text-emerald-400">
                        {p.minutos}&apos; • {p.gols}G
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* L1 / R1 Style Console Tabs */}
          <nav className="hidden items-center gap-0.5 xl:flex">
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
                  className={`rounded-[2px] border px-2 py-1 font-mono-num text-[10px] font-bold tracking-wide transition ${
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
              className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#3a465c] bg-[#1e2533] px-2 py-1 font-mono-num text-[10px] font-bold uppercase tracking-wider text-slate-200 hover:border-emerald-500 hover:text-emerald-400"
            >
              <Upload className="h-3 w-3" />
              <span className="hidden sm:inline">Base</span>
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

        {/* Tablet/Mobile Nav */}
        {mobileMenuOpen && (
          <nav className="grid grid-cols-4 gap-1 border-t border-[#2c3545] bg-[#11151d] p-2 xl:hidden">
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
                className="max-w-[240px] rounded-[2px] border border-[#364154] bg-[#111620] px-2 py-1 text-[11px] font-bold text-slate-100 focus:border-emerald-500 focus:outline-none"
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
                EXIBINDO: <strong className="text-white">{totalFiltered.toLocaleString('pt-BR')}</strong> • BASE GLOBAL: <strong className="text-emerald-400">{displayDbTotal.toLocaleString('pt-BR')}</strong>
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1560px] px-2.5 py-3 sm:px-4">
        {children}
      </main>
    </div>
  )
}
