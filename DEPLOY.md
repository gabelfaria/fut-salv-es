# Guia de Deploy e Base de Dados Remota — fut.salv.es

O **fut.salv.es** já está pronto para publicar como site estático leve e puxar bases gigantes (dezenas ou centenas de milhares de jogadores) de fora do bundle.

---

## 1. Publicar o site (Vercel ou Cloudflare Pages)

### Opção A — Vercel (mais rápido)
1. Suba esta pasta para um repositório no GitHub (ou rode `npx vercel` na pasta do projeto).
2. Na Vercel, importe o repositório:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. O arquivo `vercel.json` já cuida de rotas SPA e cache dos arquivos `/data/*`.

### Opção B — Cloudflare Pages
1. Conecte o repositório no Cloudflare Pages:
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
2. Os arquivos `public/_redirects` e `public/_headers` já estão configurados.

---

## 2. Conectar uma Base Enorme fora do site

Você tem duas opções (ambas já funcionam tanto via `.env` quanto pelo botão **"Importar / Convidado" → "Base Remota"** dentro do site):

### Opção 1 — Arquivos JSON divididos por liga em CDN (Cloudflare R2 / GitHub + jsDelivr)
Ideal para hospedar gratuitamente dezenas de milhares de jogadores sem backend:
1. Baixe qualquer base gigante (`.csv`, `.xlsx` ou `.json`) do Kaggle, FBref ou StatsBomb.
2. Rode o script de divisão automática:
   ```bash
   node scripts/split_dataset.mjs caminho/da/base.csv --out public/data
   ```
3. Suba a pasta gerada (`manifest.json` + `leagues/*.json`) para um bucket público no **Cloudflare R2** ou repositório no GitHub (servido via **jsDelivr**).
4. Configure no `.env` da Vercel/Cloudflare:
   ```env
   VITE_DATA_SOURCE=cdn
   VITE_CDN_MANIFEST_URL=https://seu-cdn.r2.dev/manifest.json
   ```

### Opção 2 — Supabase (PostgreSQL externo, grátis até 500 MB)
Ideal para filtrar centenas de milhares de registros sem baixar arquivos grandes:
1. Crie um projeto gratuito em [supabase.com](https://supabase.com).
2. No **SQL Editor**, cole e execute o arquivo `supabase/schema.sql`.
3. Envie sua planilha gigante direto para o Supabase com 1 comando:
   ```bash
   SUPABASE_URL=https://SEU-PROJETO.supabase.co SUPABASE_SERVICE_KEY=SUA_SERVICE_KEY node scripts/split_dataset.mjs caminho/da/base.csv --supabase
   ```
4. Configure no `.env` do deploy (ou conecte direto pela interface em **Base Remota → Supabase**):
   ```env
   VITE_DATA_SOURCE=supabase
   VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
   VITE_SUPABASE_ANON_KEY=sua-anon-key-publica
   ```
