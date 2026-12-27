-- Schema oficial da tabela `players` para o fut.salv.es no Supabase (PostgreSQL)
-- Cole e execute este script no SQL Editor do seu projeto Supabase.

create table if not exists public.players (
  id text primary key,
  nome text not null,
  time text not null,
  liga text not null,
  temporada text not null default '2025',
  posicao text not null check (posicao in ('GOL', 'ZAG', 'LAT', 'VOL', 'MEI', 'PON', 'ATA')),
  idade integer not null default 24,
  nacionalidade text not null default 'Brasil',
  minutos integer not null default 0,

  -- Ataque
  gols numeric not null default 0,
  xg numeric not null default 0,
  finalizacoes numeric not null default 0,
  "finalizacoesNoAlvo" numeric not null default 0,
  "toquesNaArea" numeric not null default 0,
  "conversaoPct" numeric not null default 0,
  "acoesOfensivas" numeric not null default 0,

  -- Criação & Posse
  assistencias numeric not null default 0,
  xa numeric not null default 0,
  "chancesCriadas" numeric not null default 0,
  "grandesChancesCriadas" numeric not null default 0,
  "passesProgressivos" numeric not null default 0,
  "acertoPassePct" numeric not null default 0,
  "cruzamentosCertos" numeric not null default 0,
  "driblesCertos" numeric not null default 0,
  "acertoDriblePct" numeric not null default 0,
  "conducoesProgressivas" numeric not null default 0,

  -- Defesa
  desarmes numeric not null default 0,
  interceptacoes numeric not null default 0,
  "duelosAereosPct" numeric not null default 0,
  pressoes numeric not null default 0,
  recuperacoes numeric not null default 0,
  bloqueios numeric not null default 0,
  rebatidas numeric not null default 0,
  "faltasCometidas" numeric not null default 0,

  -- Goleiros
  "defesasTotais" numeric not null default 0,
  "defesasDificeis" numeric not null default 0,
  "golsEvitados" numeric not null default 0,
  "aproveitamentoDefesaPct" numeric not null default 0,

  updated_at timestamptz not null default now()
);

-- Índices para filtros rápidos com dezenas de milhares de jogadores
create index if not exists idx_players_liga_temporada on public.players (liga, temporada);
create index if not exists idx_players_posicao on public.players (posicao);
create index if not exists idx_players_minutos on public.players (minutos desc);
create index if not exists idx_players_nome on public.players using gin (to_tsvector('portuguese', nome || ' ' || time));

-- Segurança: leitura pública via anon key (escrita bloqueada para o navegador)
alter table public.players enable row level security;

drop policy if exists "Leitura pública de jogadores" on public.players;
create policy "Leitura pública de jogadores"
  on public.players
  for select
  using (true);
