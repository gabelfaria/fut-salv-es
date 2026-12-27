import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { SEED_PLAYERS } from './data/players.js'
import { computePlayerStats, filterPlayers } from './utils/statsEngine.js'
import {
  clearLeagueCache,
  fetchSupabaseFacets,
  getInitialDataSourceConfig,
  loadFromCdnManifest,
  loadFromDirectJsonUrl,
  loadFromSupabase,
  saveDataSourceConfig,
  searchPlayersInSupabase,
} from './services/dataSource.js'
import { normalizeText } from './utils/statsEngine.js'
import Layout from './components/Layout.jsx'
import ImportModal from './components/ImportModal.jsx'
import HomePage from './pages/HomePage.jsx'
import PlayerProfilePage from './pages/PlayerProfilePage.jsx'
import RankingPage from './pages/RankingPage.jsx'
import ComparePage from './pages/ComparePage.jsx'
import ChartsPage from './pages/ChartsPage.jsx'
import ScoutPage from './pages/ScoutPage.jsx'
import FavoritesBoardPage from './pages/FavoritesBoardPage.jsx'

const STORAGE_FAVS = 'fut_salv_es_favorites_v1'
const STORAGE_FOLDERS = 'fut_salv_es_folders_v1'

export default function App() {
  const [isDark, setIsDark] = useState(true)
  const [activeTab, setActiveTab] = useState('home')
  const [rawPlayers, setRawPlayers] = useState(SEED_PLAYERS)
  const [hasCustomData, setHasCustomData] = useState(false)
  const [guestPlayers, setGuestPlayers] = useState([])
  const [importOpen, setImportOpen] = useState(false)

  // Remote data source state
  const [dataSourceConfig, setDataSourceConfig] = useState(() => getInitialDataSourceConfig())
  const [remoteLeagues, setRemoteLeagues] = useState([])
  const [remoteSeasons, setRemoteSeasons] = useState([])
  const [dbTotalCount, setDbTotalCount] = useState(0)
  const [loadingData, setLoadingData] = useState(false)
  const [sourceLabel, setSourceLabel] = useState('CDN por Liga')

  // Global filters
  const [filters, setFilters] = useState({
    liga: 'Todas',
    temporada: 'Todas',
    mode: 'per90', // 'per90' | 'total'
    minFilter: '40', // '40' | 'all'
    scope: 'global', // 'global' | 'league'
  })

  // Cross-page selection
  const [selectedPlayerId, setSelectedPlayerId] = useState('p-1')
  const [compareIds, setCompareIds] = useState({ a: '', b: '' })
  const [chartState, setChartState] = useState({ subTab: 'scatter', twinId: '' })

  // Favorites persisted in localStorage
  const [folders, setFolders] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_FOLDERS) || 'null')
      return Array.isArray(saved) && saved.length ? saved : ['Geral', 'Alvos Prioritários', 'Promessas']
    } catch {
      return ['Geral', 'Alvos Prioritários', 'Promessas']
    }
  })

  const [favorites, setFavorites] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_FAVS) || 'null')
      return Array.isArray(saved) ? saved : []
    } catch {
      return []
    }
  })

  const loadRemoteData = useCallback(async (config, ligaFilter = 'Todas', temporadaFilter = 'Todas') => {
    if (!config || config.type === 'local') return 0
    setLoadingData(true)
    try {
      if (config.type === 'cdn') {
        const { manifest, players } = await loadFromCdnManifest(config.manifestUrl, ligaFilter)
        setRawPlayers(players)
        setRemoteLeagues(manifest.leagues.map((l) => l.name))
        setSourceLabel(config.manifestUrl.startsWith('http') ? 'CDN Externo' : 'CDN por Liga')
        return players.length
      }
      if (config.type === 'json') {
        const players = await loadFromDirectJsonUrl(config.directUrl)
        setRawPlayers(players)
        setRemoteLeagues(Array.from(new Set(players.map((p) => p.liga))).sort())
        setSourceLabel('JSON Remoto')
        return players.length
      }
      if (config.type === 'supabase') {
        const [players, facets] = await Promise.all([
          loadFromSupabase({
            url: config.supabaseUrl,
            anonKey: config.supabaseKey,
            table: config.supabaseTable || 'players',
            liga: ligaFilter,
            temporada: temporadaFilter,
          }),
          fetchSupabaseFacets({
            url: config.supabaseUrl,
            anonKey: config.supabaseKey,
            table: config.supabaseTable || 'players',
          }),
        ])
        setRawPlayers(players)
        if (facets.leagues.length) setRemoteLeagues(facets.leagues)
        if (facets.seasons.length) setRemoteSeasons(facets.seasons)
        if (facets.total) setDbTotalCount(facets.total)
        setSourceLabel('Supabase')
        return players.length
      }
      return 0
    } finally {
      setLoadingData(false)
    }
  }, [])

  // Auto-load remote source on startup and when league/season filter changes in CDN/Supabase mode
  useEffect(() => {
    if (hasCustomData) return
    let cancelled = false
    loadRemoteData(dataSourceConfig, filters.liga, filters.temporada).catch(() => {
      if (!cancelled) {
        setRawPlayers(SEED_PLAYERS)
        setSourceLabel('Base Local (Seed)')
      }
    })
    return () => {
      cancelled = true
    }
  }, [dataSourceConfig, filters.liga, filters.temporada, hasCustomData, loadRemoteData])

  useEffect(() => {
    const html = document.documentElement
    if (isDark) html.classList.add('dark')
    else html.classList.remove('dark')
  }, [isDark])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_FAVS, JSON.stringify(favorites))
    } catch {}
  }, [favorites])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_FOLDERS, JSON.stringify(folders))
    } catch {}
  }, [folders])

  const allPlayers = useMemo(() => [...guestPlayers, ...rawPlayers], [guestPlayers, rawPlayers])

  const leagues = useMemo(() => {
    const set = new Set([...remoteLeagues, ...allPlayers.map((p) => p.liga)])
    return Array.from(set).filter(Boolean).sort()
  }, [remoteLeagues, allPlayers])

  const seasons = useMemo(() => {
    const set = new Set([...remoteSeasons, ...allPlayers.map((p) => p.temporada)])
    return Array.from(set).filter(Boolean).sort().reverse()
  }, [remoteSeasons, allPlayers])

  const filteredRaw = useMemo(
    () => filterPlayers(allPlayers, filters),
    [allPlayers, filters]
  )

  const enrichedPlayers = useMemo(
    () => computePlayerStats(filteredRaw, { mode: filters.mode, scope: filters.scope }),
    [filteredRaw, filters.mode, filters.scope]
  )

  function openPlayerProfile(playerId) {
    setSelectedPlayerId(playerId)
    setActiveTab('profile')
  }

  function handleCompareWith(playerId) {
    const other = enrichedPlayers.find((p) => p.id !== playerId)?.id || ''
    setCompareIds({ a: playerId, b: other })
    setActiveTab('compare')
  }

  function handleComparePair(idA, idB) {
    setCompareIds({ a: idA, b: idB })
    setActiveTab('compare')
  }

  function handleFindTwins(playerId) {
    setChartState({ subTab: 'twin', twinId: playerId })
    setActiveTab('charts')
  }

  function handleToggleFavorite(player) {
    setFavorites((prev) => {
      const exists = prev.some((f) => f.playerId === player.id)
      if (exists) return prev.filter((f) => f.playerId !== player.id)
      return [
        {
          playerId: player.id,
          nome: player.nome,
          time: player.time,
          posicao: player.posicao,
          folder: folders[0] || 'Geral',
          note: '',
        },
        ...prev,
      ]
    })
  }

  function handleAddFolder(name) {
    setFolders((prev) => (prev.includes(name) ? prev : [...prev, name]))
  }

  function handleDeleteFolder(name) {
    setFolders((prev) => prev.filter((f) => f !== name))
    setFavorites((prev) => prev.map((f) => (f.folder === name ? { ...f, folder: 'Geral' } : f)))
  }

  function handleUpdateFavorite(playerId, patch) {
    setFavorites((prev) => prev.map((f) => (f.playerId === playerId ? { ...f, ...patch } : f)))
  }

  function handleRemoveFavorite(playerId) {
    setFavorites((prev) => prev.filter((f) => f.playerId !== playerId))
  }

  function handleAddGuest(guest) {
    setGuestPlayers((prev) => [guest, ...prev])
    setSelectedPlayerId(guest.id)
    setActiveTab('profile')
  }

  async function handleConnectRemoteSource(nextConfig) {
    clearLeagueCache()
    const count = await loadRemoteData(nextConfig, 'Todas', 'Todas')
    setDataSourceConfig(nextConfig)
    saveDataSourceConfig(nextConfig)
    setHasCustomData(false)
    setFilters((prev) => ({ ...prev, liga: 'Todas', temporada: 'Todas' }))
    return count
  }

  const handleGlobalSearch = useCallback(async (query) => {
    if (dataSourceConfig?.type === 'supabase' && dataSourceConfig.supabaseUrl && dataSourceConfig.supabaseKey) {
      return searchPlayersInSupabase({
        url: dataSourceConfig.supabaseUrl,
        anonKey: dataSourceConfig.supabaseKey,
        table: dataSourceConfig.supabaseTable || 'players',
        query,
        limit: 25,
      })
    }
    const q = normalizeText(query)
    return allPlayers.filter((p) => normalizeText(`${p.nome} ${p.time} ${p.liga}`).includes(q)).slice(0, 25)
  }, [dataSourceConfig, allPlayers])

  function handlePickGlobalPlayer(player) {
    setRawPlayers((prev) => (prev.some((x) => x.id === player.id) ? prev : [player, ...prev]))
    setFilters((prev) => ({ ...prev, liga: player.liga, minFilter: 'all' }))
    setSelectedPlayerId(player.id)
    setActiveTab('home')
  }

  return (
    <Layout
      activeTab={activeTab}
      onNavigate={(tab) => setActiveTab(tab)}
      isDark={isDark}
      onToggleTheme={() => setIsDark((v) => !v)}
      filters={filters}
      onChangeFilters={setFilters}
      leagues={leagues}
      seasons={seasons}
      onOpenImport={() => setImportOpen(true)}
      totalFiltered={enrichedPlayers.length}
      totalAll={allPlayers.length}
      dbTotalCount={dbTotalCount}
      guestCount={guestPlayers.length}
      sourceLabel={sourceLabel}
      loadingData={loadingData}
      onGlobalSearch={handleGlobalSearch}
      onPickGlobalPlayer={handlePickGlobalPlayer}
    >
      {activeTab === 'home' && (
        <HomePage
          players={enrichedPlayers}
          mode={filters.mode}
          scope={filters.scope}
          isDark={isDark}
          selectedPlayerId={selectedPlayerId}
          onSelectPlayerId={setSelectedPlayerId}
          favorites={favorites}
          onToggleFavorite={handleToggleFavorite}
          onComparePair={handleComparePair}
          onOpenFullCard={openPlayerProfile}
        />
      )}

      {activeTab === 'profile' && (
        <PlayerProfilePage
          players={enrichedPlayers}
          selectedPlayerId={selectedPlayerId}
          onSelectPlayer={setSelectedPlayerId}
          onCompareWith={handleCompareWith}
          onFindTwins={handleFindTwins}
          mode={filters.mode}
          scope={filters.scope}
          isDark={isDark}
          favorites={favorites}
          onToggleFavorite={handleToggleFavorite}
        />
      )}

      {activeTab === 'ranking' && (
        <RankingPage
          players={enrichedPlayers}
          mode={filters.mode}
          isDark={isDark}
          onSelectPlayer={openPlayerProfile}
        />
      )}

      {activeTab === 'compare' && (
        <ComparePage
          key={`${compareIds.a}-${compareIds.b}`}
          players={enrichedPlayers}
          mode={filters.mode}
          isDark={isDark}
          initialPlayerA={compareIds.a}
          initialPlayerB={compareIds.b}
          onSelectPlayerProfile={openPlayerProfile}
        />
      )}

      {activeTab === 'charts' && (
        <ChartsPage
          key={`${chartState.subTab}-${chartState.twinId}`}
          players={enrichedPlayers}
          mode={filters.mode}
          isDark={isDark}
          initialSubTab={chartState.subTab}
          initialTwinPlayerId={chartState.twinId}
          onSelectPlayer={openPlayerProfile}
          onComparePair={handleComparePair}
        />
      )}

      {activeTab === 'scout' && (
        <ScoutPage
          players={enrichedPlayers}
          mode={filters.mode}
          onSelectPlayer={openPlayerProfile}
          favorites={favorites}
          onToggleFavorite={handleToggleFavorite}
        />
      )}

      {activeTab === 'favorites' && (
        <FavoritesBoardPage
          players={enrichedPlayers}
          favorites={favorites}
          folders={folders}
          onAddFolder={handleAddFolder}
          onDeleteFolder={handleDeleteFolder}
          onUpdateFavorite={handleUpdateFavorite}
          onRemoveFavorite={handleRemoveFavorite}
          onSelectPlayer={openPlayerProfile}
          isDark={isDark}
        />
      )}

      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        hasCustomData={hasCustomData}
        dataSourceConfig={dataSourceConfig}
        onConnectRemoteSource={handleConnectRemoteSource}
        onReplaceDatabase={(data) => {
          setRawPlayers(data)
          setHasCustomData(true)
          setSourceLabel('Planilha Local')
          if (data[0]) setSelectedPlayerId(data[0].id)
        }}
        onMergeDatabase={(data) => {
          setRawPlayers((prev) => [...data, ...prev])
          setHasCustomData(true)
          setSourceLabel('Base Mesclada')
        }}
        onAddGuestPlayer={handleAddGuest}
        onResetDatabase={() => {
          clearLeagueCache()
          const def = { type: 'cdn', manifestUrl: '/data/manifest.json' }
          setDataSourceConfig(def)
          saveDataSourceConfig(def)
          setHasCustomData(false)
          setRawPlayers(SEED_PLAYERS)
          setSourceLabel('CDN por Liga')
        }}
      />
    </Layout>
  )
}
