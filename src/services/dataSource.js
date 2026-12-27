// Camada de carregamento remoto (CDN por liga, URL JSON/CSV direta ou Supabase REST) — fut.salv.es
import { METRICS, POSITIONS } from '../data/metrics.js'

const VALID_POS = new Set(POSITIONS.map((p) => p.id))
const leagueCache = new Map()

/**
 * Normaliza qualquer objeto vindo de JSON externo, CSV ou Supabase para o padrão fut.salv.es
 */
export function normalizePlayerRecord(row, idx = 0, prefix = 'rem') {
  const pick = (...keys) => {
    for (const k of keys) {
      if (row[k] !== undefined && row[k] !== null && row[k] !== '') return row[k]
      const found = Object.keys(row).find((rk) => rk.toLowerCase() === k.toLowerCase())
      if (found && row[found] !== undefined && row[found] !== null && row[found] !== '') return row[found]
    }
    return undefined
  }

  const posRaw = String(pick('posicao', 'pos', 'position') || 'MEI').toUpperCase().slice(0, 3)
  const posicao = VALID_POS.has(posRaw) ? posRaw : 'MEI'

  const player = {
    id: String(pick('id') || `${prefix}-${idx + 1}`),
    nome: String(pick('nome', 'name', 'jogador', 'player') || `Jogador ${idx + 1}`),
    time: String(pick('time', 'clube', 'team', 'club', 'squad') || 'Sem Clube'),
    liga: String(pick('liga', 'league', 'comp', 'competition') || 'Internacional'),
    temporada: String(pick('temporada', 'season') || '2025'),
    posicao,
    idade: Number(pick('idade', 'age') || 24),
    nacionalidade: String(pick('nacionalidade', 'nationality', 'nation', 'pais') || 'Brasil'),
    minutos: Math.max(1, Number(pick('minutos', 'minutes', 'min') || 900)),
  }

  for (const m of METRICS) {
    const val = pick(m.key, m.label, m.short)
    player[m.key] = val !== undefined ? Number(String(val).replace(',', '.')) || 0 : 0
  }

  return player
}

/**
 * Lê um manifesto de ligas (ex: /data/manifest.json ou CDN R2/jsDelivr)
 * Formato esperado:
 * {
 *   "updatedAt": "2026-...",
 *   "leagues": [{ "name": "Brasileirão Série A", "slug": "brasileirao-serie-a", "url": "/data/leagues/brasileirao-serie-a.json", "count": 20 }]
 * }
 */
export async function fetchManifest(manifestUrl) {
  const res = await fetch(manifestUrl, { cache: 'no-cache' })
  if (!res.ok) throw new Error(`Erro ao carregar manifesto (${res.status})`)
  const data = await res.json()
  if (!data || !Array.isArray(data.leagues)) {
    throw new Error('Manifesto inválido: esperado campo "leagues".')
  }
  return data
}

/**
 * Carrega uma liga específica a partir de sua URL (com cache em memória)
 */
export async function fetchLeagueFile(url, baseManifestUrl = '') {
  const resolvedUrl = resolveRelativeUrl(url, baseManifestUrl)
  if (leagueCache.has(resolvedUrl)) return leagueCache.get(resolvedUrl)

  const res = await fetch(resolvedUrl)
  if (!res.ok) throw new Error(`Erro ao baixar liga (${res.status}): ${resolvedUrl}`)
  const raw = await res.json()
  const list = Array.isArray(raw) ? raw : Array.isArray(raw.players) ? raw.players : []
  const normalized = list.map((r, i) => normalizePlayerRecord(r, i, 'cdn'))
  leagueCache.set(resolvedUrl, normalized)
  return normalized
}

/**
 * Carrega todas as ligas listadas no manifesto em paralelo (ou apenas uma selecionada)
 */
export async function loadFromCdnManifest(manifestUrl, leagueName = 'Todas') {
  const manifest = await fetchManifest(manifestUrl)
  const targets =
    leagueName && leagueName !== 'Todas'
      ? manifest.leagues.filter((l) => l.name === leagueName)
      : manifest.leagues

  const chunks = await Promise.all(targets.map((l) => fetchLeagueFile(l.url, manifestUrl)))
  return {
    manifest,
    players: chunks.flat(),
  }
}

/**
 * Carrega um único arquivo JSON remoto diretamente (ex: URL do GitHub Raw, jsDelivr, R2)
 */
export async function loadFromDirectJsonUrl(url) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Falha ao carregar JSON (${res.status})`)
  const raw = await res.json()
  const list = Array.isArray(raw) ? raw : Array.isArray(raw.players) ? raw.players : []
  if (!list.length) throw new Error('O JSON remoto não contém jogadores.')
  return list.map((r, i) => normalizePlayerRecord(r, i, 'url'))
}

function buildSupabaseHeaders(apiKey) {
  const headers = {
    apikey: apiKey,
    Accept: 'application/json',
  }
  // Envia Authorization Bearer apenas para chaves JWT legadas (chaves sb_publishable_ usam somente apikey)
  if (apiKey && apiKey.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${apiKey}`
  }
  return headers
}

/**
 * Consulta a tabela `players` diretamente na REST API do Supabase (PostgREST)
 * Suporta paginação automática (PostgREST limita 1.000 linhas por página) e filtros por liga/temporada.
 */
export async function loadFromSupabase({ url, anonKey, table = 'players', liga = 'Todas', temporada = 'Todas', limit = 3000 }) {
  const base = url.replace(/\/+$/, '')
  const pageSize = 1000
  const maxPages = liga && liga !== 'Todas' ? 2 : Math.ceil(limit / pageSize)

  async function fetchPage(pageIdx) {
    const params = new URLSearchParams()
    params.set('select', '*')
    params.set('order', 'minutos.desc')
    if (liga && liga !== 'Todas') params.set('liga', `eq.${liga}`)
    if (temporada && temporada !== 'Todas') params.set('temporada', `eq.${temporada}`)

    const from = pageIdx * pageSize
    const to = from + pageSize - 1
    const endpoint = `${base}/rest/v1/${table}?${params.toString()}`
    const res = await fetch(endpoint, {
      headers: {
        ...buildSupabaseHeaders(anonKey),
        Range: `${from}-${to}`,
      },
    })

    if (!res.ok && res.status !== 206) {
      if (res.status === 416) return [] // Range Not Satisfiable (acabaram as linhas)
      const text = await res.text().catch(() => '')
      throw new Error(`Erro Supabase (${res.status}): ${text || res.statusText}`)
    }
    const rows = await res.json()
    return Array.isArray(rows) ? rows : []
  }

  const allRows = []
  for (let p = 0; p < maxPages; p++) {
    const chunk = await fetchPage(p)
    allRows.push(...chunk)
    if (chunk.length < pageSize) break
  }

  return allRows.map((r, i) => normalizePlayerRecord(r, i, 'sb'))
}

/**
 * Busca a lista distinta de ligas e temporadas no Supabase via RPC (instantâneo, mesmo com 10k+ linhas)
 */
export async function fetchSupabaseFacets({ url, anonKey, table = 'players' }) {
  const base = url.replace(/\/+$/, '')
  try {
    const rpcRes = await fetch(`${base}/rest/v1/rpc/get_player_facets`, {
      method: 'POST',
      headers: {
        ...buildSupabaseHeaders(anonKey),
        'Content-Type': 'application/json',
      },
      body: '{}',
    })
    if (rpcRes.ok) {
      const data = await rpcRes.json()
      if (data && Array.isArray(data.leagues)) {
        return {
          leagues: data.leagues.filter(Boolean),
          seasons: (data.seasons || []).map(String).filter(Boolean),
          total: Number(data.total || 0),
        }
      }
    }
  } catch {}

  const endpoint = `${base}/rest/v1/${table}?select=liga,temporada&limit=1000`
  const res = await fetch(endpoint, {
    headers: buildSupabaseHeaders(anonKey),
  })
  if (!res.ok) return { leagues: [], seasons: [] }
  const rows = await res.json()
  const leagues = Array.from(new Set(rows.map((r) => r.liga).filter(Boolean))).sort()
  const seasons = Array.from(new Set(rows.map((r) => String(r.temporada)).filter(Boolean))).sort().reverse()
  return { leagues, seasons, total: rows.length }
}

/**
 * Busca global instantânea estilo Transfermarkt direto no Supabase (em todos os 20k+ jogadores)
 */
export async function searchPlayersInSupabase({ url, anonKey, table = 'players', query, limit = 25 }) {
  const clean = String(query || '').trim()
  if (clean.length < 2) return []
  const base = url.replace(/\/+$/, '')
  const safe = clean.replace(/[,()*]/g, '')
  const params = new URLSearchParams()
  params.set('select', '*')
  params.set('or', `(nome.ilike.*${safe}*,time.ilike.*${safe}*,liga.ilike.*${safe}*)`)
  params.set('order', 'minutos.desc')
  params.set('limit', String(limit))

  const res = await fetch(`${base}/rest/v1/${table}?${params.toString()}`, {
    headers: buildSupabaseHeaders(anonKey),
  })
  if (!res.ok) return []
  const rows = await res.json()
  return (Array.isArray(rows) ? rows : []).map((r, i) => normalizePlayerRecord(r, i, 'sb'))
}

/**
 * Retorna a configuração inicial de fonte de dados a partir do .env ou localStorage
 */
export function getInitialDataSourceConfig() {
  try {
    const saved = JSON.parse(localStorage.getItem('fut_salv_es_datasource_v1') || 'null')
    if (saved && saved.type) return saved
  } catch {}

  const envType = import.meta.env.VITE_DATA_SOURCE
  if (envType === 'supabase' && import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY) {
    return {
      type: 'supabase',
      supabaseUrl: import.meta.env.VITE_SUPABASE_URL,
      supabaseKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
      supabaseTable: import.meta.env.VITE_SUPABASE_TABLE || 'players',
    }
  }
  if (envType === 'cdn' && import.meta.env.VITE_CDN_MANIFEST_URL) {
    return {
      type: 'cdn',
      manifestUrl: import.meta.env.VITE_CDN_MANIFEST_URL,
    }
  }
  // Padrão: manifesto local em /data/manifest.json (que pode ser facilmente apontado para R2 / jsDelivr)
  return {
    type: 'cdn',
    manifestUrl: '/data/manifest.json',
  }
}

export function saveDataSourceConfig(config) {
  try {
    localStorage.setItem('fut_salv_es_datasource_v1', JSON.stringify(config))
  } catch {}
}

export function clearLeagueCache() {
  leagueCache.clear()
}

function resolveRelativeUrl(url, baseUrl) {
  if (/^https?:\/\//i.test(url) || url.startsWith('/')) return url
  if (!baseUrl) return url
  try {
    return new URL(url, baseUrl).toString()
  } catch {
    return url
  }
}
