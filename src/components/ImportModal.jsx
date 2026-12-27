import React, { useRef, useState } from 'react'
import * as XLSX from 'xlsx'
import {
  X,
  Upload,
  FileSpreadsheet,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Cloud,
  Database,
  Globe,
  Loader2,
} from 'lucide-react'
import { LEAGUES, METRICS, POSITIONS } from '../data/metrics.js'
import { normalizePlayerRecord } from '../services/dataSource.js'

const GUEST_DEFAULT_METRICS = {
  gols: 12,
  xg: 10.4,
  finalizacoes: 62,
  finalizacoesNoAlvo: 29,
  toquesNaArea: 118,
  conversaoPct: 19.4,
  acoesOfensivas: 84,
  assistencias: 7,
  xa: 6.2,
  chancesCriadas: 48,
  grandesChancesCriadas: 9,
  passesProgressivos: 112,
  acertoPassePct: 83.5,
  cruzamentosCertos: 18,
  driblesCertos: 49,
  acertoDriblePct: 60.0,
  conducoesProgressivas: 104,
  desarmes: 28,
  interceptacoes: 14,
  duelosAereosPct: 48.0,
  pressoes: 310,
  recuperacoes: 82,
  bloqueios: 12,
  rebatidas: 8,
  faltasCometidas: 22,
  defesasTotais: 0,
  defesasDificeis: 0,
  golsEvitados: 0,
  aproveitamentoDefesaPct: 0,
}

export default function ImportModal({
  open,
  onClose,
  onReplaceDatabase,
  onMergeDatabase,
  onAddGuestPlayer,
  onResetDatabase,
  hasCustomData,
  dataSourceConfig,
  onConnectRemoteSource,
}) {
  const [tab, setTab] = useState('remote') // 'remote' | 'import' | 'guest'
  const [dragOver, setDragOver] = useState(false)
  const [importMode, setImportMode] = useState('merge') // 'merge' | 'replace'
  const [status, setStatus] = useState(null)
  const [connecting, setConnecting] = useState(false)
  const fileRef = useRef(null)

  const [remoteType, setRemoteType] = useState(dataSourceConfig?.type || 'cdn')
  const [manifestUrl, setManifestUrl] = useState(dataSourceConfig?.manifestUrl || '/data/manifest.json')
  const [directUrl, setDirectUrl] = useState(dataSourceConfig?.directUrl || '')
  const [supabaseUrl, setSupabaseUrl] = useState(dataSourceConfig?.supabaseUrl || '')
  const [supabaseKey, setSupabaseKey] = useState(dataSourceConfig?.supabaseKey || '')
  const [supabaseTable, setSupabaseTable] = useState(dataSourceConfig?.supabaseTable || 'players')

  const [guest, setGuest] = useState({
    nome: '',
    time: 'Meu Clube FC',
    liga: 'Brasileirão Série A',
    temporada: '2025',
    posicao: 'MEI',
    idade: 22,
    nacionalidade: 'Brasil',
    minutos: 1800,
    ...GUEST_DEFAULT_METRICS,
  })

  if (!open) return null

  async function processFile(file) {
    if (!file) return
    setStatus(null)
    try {
      const buffer = await file.arrayBuffer()
      const workbook = XLSX.read(buffer, { type: 'array' })
      const firstSheet = workbook.SheetNames[0]
      const rows = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheet], { defval: '' })
      if (!rows.length) {
        setStatus({ type: 'error', text: 'A planilha está vazia.' })
        return
      }
      const parsed = rows.map((r, i) => normalizePlayerRecord(r, i, `imp-${Date.now()}`))
      if (importMode === 'replace') onReplaceDatabase(parsed)
      else onMergeDatabase(parsed)
      setStatus({
        type: 'success',
        text: `${parsed.length} jogadores importados de "${file.name}" (${importMode === 'replace' ? 'base substituída' : 'adicionados à base'}).`,
      })
    } catch (err) {
      console.error(err)
      setStatus({ type: 'error', text: 'Não foi possível ler o arquivo. Envie um .xlsx ou .csv válido.' })
    }
  }

  function handleDownloadTemplate() {
    const sample = [
      {
        nome: 'Exemplo Silva',
        time: 'Salvador FC',
        liga: 'Brasileirão Série A',
        temporada: '2025',
        posicao: 'MEI',
        idade: 23,
        nacionalidade: 'Brasil',
        minutos: 2100,
        ...GUEST_DEFAULT_METRICS,
      },
    ]
    const ws = XLSX.utils.json_to_sheet(sample)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Jogadores')
    XLSX.writeFile(wb, 'modelo-fut-salv-es.xlsx')
  }

  async function handleConnectRemote(e) {
    e.preventDefault()
    setStatus(null)
    setConnecting(true)
    try {
      const nextConfig =
        remoteType === 'supabase'
          ? { type: 'supabase', supabaseUrl: supabaseUrl.trim(), supabaseKey: supabaseKey.trim(), supabaseTable: supabaseTable.trim() || 'players' }
          : remoteType === 'json'
            ? { type: 'json', directUrl: directUrl.trim() }
            : { type: 'cdn', manifestUrl: manifestUrl.trim() || '/data/manifest.json' }

      const count = await onConnectRemoteSource(nextConfig)
      setStatus({ type: 'success', text: `Conectado com sucesso! ${count} jogadores carregados da fonte remota.` })
    } catch (err) {
      setStatus({ type: 'error', text: err?.message || 'Erro ao conectar na fonte remota.' })
    } finally {
      setConnecting(false)
    }
  }

  function handleGuestSubmit(e) {
    e.preventDefault()
    if (!guest.nome.trim()) return
    const newGuest = {
      ...guest,
      id: `guest-${Date.now()}`,
      nome: guest.nome.trim(),
      idade: Number(guest.idade) || 22,
      minutos: Math.max(90, Number(guest.minutos) || 900),
      isGuest: true,
    }
    for (const m of METRICS) {
      newGuest[m.key] = Number(newGuest[m.key]) || 0
    }
    onAddGuestPlayer(newGuest)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[3px] border border-slate-200 bg-white p-5 shadow-2xl sm:p-6 dark:border-[#2c3545] dark:bg-[#141922]">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white">
              Fonte de Dados, Planilhas &amp; Convidado
            </h2>
            <p className="text-xs text-slate-500">
              Conecte uma base externa (CDN por liga ou Supabase), importe planilhas ou adicione um jogador temporário.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[2px] p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="mb-5 grid grid-cols-3 gap-1.5 rounded-[2px] border border-slate-200 bg-slate-100 p-1 dark:border-[#2c3545] dark:bg-slate-900">
          <button
            type="button"
            onClick={() => { setTab('remote'); setStatus(null) }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              tab === 'remote' ? 'bg-emerald-500 text-slate-950' : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Cloud className="h-3.5 w-3.5" /> Base Remota
          </button>
          <button
            type="button"
            onClick={() => { setTab('import'); setStatus(null) }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              tab === 'import' ? 'bg-emerald-500 text-slate-950' : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" /> Planilha Local
          </button>
          <button
            type="button"
            onClick={() => { setTab('guest'); setStatus(null) }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              tab === 'guest' ? 'bg-cyan-500 text-slate-950' : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" /> Convidado
          </button>
        </div>

        {/* ================= BASE REMOTA (CDN / SUPABASE) ================= */}
        {tab === 'remote' && (
          <form onSubmit={handleConnectRemote} className="space-y-4">
            <div className="grid gap-2 sm:grid-cols-3">
              {[
                { id: 'cdn', label: 'CDN por Liga', desc: 'Manifesto + JSONs leves (R2 / jsDelivr)', icon: Globe },
                { id: 'supabase', label: 'Supabase', desc: 'Postgres remoto p/ 100k+ linhas', icon: Database },
                { id: 'json', label: 'JSON Direto', desc: 'URL única (GitHub Raw / R2)', icon: Cloud },
              ].map((opt) => {
                const Icon = opt.icon
                const active = remoteType === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setRemoteType(opt.id)}
                    className={`rounded-[3px] border p-3 text-left transition ${
                      active
                        ? 'border-emerald-500 bg-emerald-500/10'
                        : 'border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-[#2c3545] dark:bg-slate-900/50'
                    }`}
                  >
                    <Icon className={`mb-1.5 h-4 w-4 ${active ? 'text-emerald-500' : 'text-slate-400'}`} />
                    <div className="text-xs font-extrabold text-slate-900 dark:text-white">{opt.label}</div>
                    <div className="mt-0.5 text-[11px] text-slate-500">{opt.desc}</div>
                  </button>
                )
              })}
            </div>

            {remoteType === 'cdn' && (
              <div className="space-y-2">
                <label className="block text-[11px] font-bold text-slate-500">
                  URL do Manifesto JSON (ex: /data/manifest.json ou https://pub-xxx.r2.dev/manifest.json)
                </label>
                <input
                  required
                  type="text"
                  value={manifestUrl}
                  onChange={(e) => setManifestUrl(e.target.value)}
                  className="w-full rounded-[2px] border border-slate-200 bg-slate-50 px-3 py-2 font-mono-num text-xs dark:border-slate-700 dark:bg-slate-900"
                />
                <p className="text-[11px] text-slate-500">
                  Cada liga é baixada sob demanda e mantida em cache na memória, mantendo o bundle do site minúsculo.
                </p>
              </div>
            )}

            {remoteType === 'json' && (
              <div className="space-y-2">
                <label className="block text-[11px] font-bold text-slate-500">
                  URL de arquivo JSON remoto (array de jogadores)
                </label>
                <input
                  required
                  type="url"
                  value={directUrl}
                  onChange={(e) => setDirectUrl(e.target.value)}
                  placeholder="https://cdn.jsdelivr.net/gh/usuario/repo@main/players.json"
                  className="w-full rounded-[2px] border border-slate-200 bg-slate-50 px-3 py-2 font-mono-num text-xs dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
            )}

            {remoteType === 'supabase' && (
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-500">Supabase Project URL</label>
                  <input
                    required
                    type="url"
                    value={supabaseUrl}
                    onChange={(e) => setSupabaseUrl(e.target.value)}
                    placeholder="https://xxxxxxxxxxxx.supabase.co"
                    className="w-full rounded-[2px] border border-slate-200 bg-slate-50 px-3 py-2 font-mono-num text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[11px] font-bold text-slate-500">Anon Public Key</label>
                    <input
                      required
                      type="password"
                      value={supabaseKey}
                      onChange={(e) => setSupabaseKey(e.target.value)}
                      placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                      className="w-full rounded-[2px] border border-slate-200 bg-slate-50 px-3 py-2 font-mono-num text-xs dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-500">Tabela</label>
                    <input
                      type="text"
                      value={supabaseTable}
                      onChange={(e) => setSupabaseTable(e.target.value)}
                      className="w-full rounded-[2px] border border-slate-200 bg-slate-50 px-3 py-2 font-mono-num text-xs dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-slate-500">
                  Use o arquivo <code className="font-mono-num text-emerald-500">supabase/schema.sql</code> para criar a tabela com índices e leitura pública.
                </p>
              </div>
            )}

            {status && (
              <div
                className={`flex items-center gap-2 rounded-[2px] border p-3 text-xs font-semibold ${
                  status.type === 'success'
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-500'
                }`}
              >
                {status.type === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
                <span>{status.text}</span>
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => {
                  onResetDatabase()
                  setRemoteType('cdn')
                  setManifestUrl('/data/manifest.json')
                  setStatus({ type: 'success', text: 'Restaurado para a base padrão por liga (/data/manifest.json).' })
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-rose-500"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Restaurar padrão
              </button>

              <button
                type="submit"
                disabled={connecting}
                className="inline-flex items-center gap-2 rounded-[2px] bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
              >
                {connecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Cloud className="h-4 w-4" />}
                {connecting ? 'Conectando...' : 'Conectar e Carregar'}
              </button>
            </div>
          </form>
        )}

        {/* ================= PLANILHA LOCAL ================= */}
        {tab === 'import' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-3 font-semibold">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    checked={importMode === 'merge'}
                    onChange={() => setImportMode('merge')}
                    className="accent-emerald-500"
                  />
                  Mesclar com base atual
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    checked={importMode === 'replace'}
                    onChange={() => setImportMode('replace')}
                    className="accent-emerald-500"
                  />
                  Substituir base
                </label>
              </div>

              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="font-bold text-emerald-500 hover:underline"
              >
                Baixar planilha modelo (.xlsx)
              </button>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault()
                setDragOver(true)
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDragOver(false)
                processFile(e.dataTransfer.files?.[0])
              }}
              onClick={() => fileRef.current?.click()}
              className={`cursor-pointer rounded-[3px] border-2 border-dashed p-8 text-center transition ${
                dragOver
                  ? 'border-emerald-500 bg-emerald-500/10'
                  : 'border-slate-300 bg-slate-50 hover:border-emerald-500/60 dark:border-slate-700 dark:bg-slate-900/50'
              }`}
            >
              <input
                ref={fileRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => processFile(e.target.files?.[0])}
              />
              <Upload className="mx-auto mb-2 h-8 w-8 text-emerald-500" />
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                Arraste sua planilha aqui ou clique para selecionar
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Formatos aceitos: .xlsx, .xls, .csv (colunas: nome, time, liga, posicao, idade, minutos, gols, xg...)
              </p>
            </div>

            {status && (
              <div
                className={`flex items-center gap-2 rounded-[2px] border p-3 text-xs font-semibold ${
                  status.type === 'success'
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-500'
                }`}
              >
                {status.type === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
                <span>{status.text}</span>
              </div>
            )}

            {hasCustomData && (
              <button
                type="button"
                onClick={() => {
                  onResetDatabase()
                  setStatus({ type: 'success', text: 'Base restaurada para o padrão.' })
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-rose-500"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Restaurar base inicial
              </button>
            )}
          </div>
        )}

        {/* ================= JOGADOR CONVIDADO ================= */}
        {tab === 'guest' && (
          <form onSubmit={handleGuestSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-500">Nome do Jogador *</label>
                <input
                  required
                  type="text"
                  value={guest.nome}
                  onChange={(e) => setGuest({ ...guest, nome: e.target.value })}
                  placeholder="Ex: Gabriel Costa"
                  className="w-full rounded-[2px] border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-500">Clube</label>
                <input
                  type="text"
                  value={guest.time}
                  onChange={(e) => setGuest({ ...guest, time: e.target.value })}
                  className="w-full rounded-[2px] border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-500">Liga</label>
                <select
                  value={guest.liga}
                  onChange={(e) => setGuest({ ...guest, liga: e.target.value })}
                  className="w-full rounded-[2px] border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
                >
                  {LEAGUES.map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-500">Posição</label>
                <select
                  value={guest.posicao}
                  onChange={(e) => setGuest({ ...guest, posicao: e.target.value })}
                  className="w-full rounded-[2px] border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
                >
                  {POSITIONS.map((p) => (
                    <option key={p.id} value={p.id}>{p.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-500">Idade</label>
                <input
                  type="number"
                  value={guest.idade}
                  onChange={(e) => setGuest({ ...guest, idade: e.target.value })}
                  className="w-full rounded-[2px] border border-slate-200 bg-slate-50 px-3 py-2 font-mono-num text-xs font-bold dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-500">Minutos Jogados</label>
                <input
                  type="number"
                  value={guest.minutos}
                  onChange={(e) => setGuest({ ...guest, minutos: e.target.value })}
                  className="w-full rounded-[2px] border border-slate-200 bg-slate-50 px-3 py-2 font-mono-num text-xs font-bold dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3 dark:border-[#2c3545]">
              <div className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Principais Estatísticas (Totais na Temporada)
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {[
                  ['gols', 'Gols'],
                  ['xg', 'xG'],
                  ['assistencias', 'Assistências'],
                  ['chancesCriadas', 'Chances Cr.'],
                  ['driblesCertos', 'Dribles'],
                  ['passesProgressivos', 'Passes Prog.'],
                  ['desarmes', 'Desarmes'],
                  ['acertoPassePct', 'Passe %'],
                ].map(([key, label]) => (
                  <div key={key}>
                    <label className="mb-0.5 block text-[10px] font-bold text-slate-500">{label}</label>
                    <input
                      type="number"
                      step="0.1"
                      value={guest[key]}
                      onChange={(e) => setGuest({ ...guest, [key]: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 font-mono-num text-xs font-bold dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-[2px] border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-[2px] bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400"
              >
                <UserPlus className="h-4 w-4" /> Adicionar Jogador Convidado
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
