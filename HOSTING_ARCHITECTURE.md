# Arquitetura de Hospedagem e Servidor Express/API

**Aplicação:** Observatório dos Fluxos Energéticos Brasil  
**Status de publicação:** Caderno do Corredor Asiático integrado (módulo e dados no pacote, relatório e dataset com DOI no Zenodo). Publicação do front-end estático via GitHub + Cloudflare Pages; as rotas de API dependem de hospedagem Node separada (ver Opção B).

---

## 1. Separação de Responsabilidades (Front-end SPA vs. Express/API vs. Firebase)

| Camada | O que executa | Dependências externas |
| --- | --- | --- |
| **Front-end SPA (React + Vite)** | Navegação nas 5 abas públicas (*Observatório*, *Corredores Globais*, *Estudos*, *Fontes & Upload*, *Dossiês*), mapa vetorial local **Leaflet** com malhas **IBGE (27 UFs)** e **Natural Earth** empacotadas no bundle, gráficos sob demanda (`recharts`), cruzamentos analíticos (`src/lib/crossStudyAnalytics.ts`), exportação CSV/JSON/TXT e compartilhamento via URL. | **Zero** chaves de mapa, **zero** tiles externos, **zero** fontes externas (Google Fonts removidas). |
| **Servidor Express/API (`server.ts`)** | Proxy controlado e validado para a API oficial do **Comex Stat / MDIC**, catálogo NCM versionado, parser server-side de planilhas `.csv` / `.xlsx` / `.xls` em memória e entrega de arquivos estáticos (`dist/`) em produção. | Acesso de saída HTTPS para `https://api-comexstat.mdic.gov.br/general`. |
| **Firebase Auth & Firestore (opcional)** | Apenas login opcional com Google e persistência privada de dossiês investigativos ou datasets enviados pelo próprio usuário na aba *Dossiês*. | **Não bloqueia leitura pública**: se ausente ou desativado, todas as 5 abas abrem normalmente em modo de leitura pública. |

---

## 2. Rotas do Servidor Express (`server.ts`)

| Método e Rota | Finalidade | Limites, Validação e Timeout | Política de Cache |
| --- | --- | --- | --- |
| `GET /api/health` | Verificação de saúde (`healthcheck`), versão do catálogo NCM e timestamp. | Sem corpo de requisição. | `Cache-Control: no-store` |
| `GET /api/ncm/catalog` | Retorna metadados do catálogo NCM versionado, famílias, produtos e fatores de conversão. | Somente leitura. | `Cache-Control: public, max-age=3600` |
| `POST /api/comex/flows` | Proxy autenticado por validação rígida para a API oficial Comex Stat/MDIC (suporta `import`, `export` e `comparative`, 3 famílias, até 10 anos por consulta, exclusão estrita de `bunker`). | Rate limit: **40 req/min por IP** (`429 + Retry-After`); body JSON máx. `256kb`; timeout upstream **18 s** (com 1 retentativa em `429`/`5xx`) e timeout da rota **25 s**; validação de período `AAAA-MM` (1997–2030, máx. 120 meses). | **Cache em memória somente para consultas públicas ao Comex Stat** (TTL **15 min**, máximo **100 entradas**, com hash SHA-256). |
| `POST /api/upload/parse` | Recebe 1 planilha `.csv`, `.xlsx` ou `.xls` em memória (`multer.memoryStorage()`), valida cabeçalhos, isola `bunker` e `anp_refino`, e retorna registros padronizados sem gravar em disco. | Rate limit: **15 req/min por IP**; tamanho máximo **10 MB**; 1 arquivo por requisição; validação de extensão + MIME; timeout da rota **20 s**; carregamento sob demanda de `xlsx`. | **`Cache-Control: no-store`** (conteúdo de planilhas enviadas **nunca** entra em cache nem em disco). |

---

## 3. Requisitos para Hospedagem Futura

### Opção A — Serviço Node.js Único (Recomendado para simplicidade: Cloud Run, Render, Fly.io ou VPS)
1. **Build:** `npm ci && npm run build` (gera `dist/` com SPA e GeoJSONs locais empacotados).
2. **Start:** `NODE_ENV=production node server.ts` (ou `npx tsx server.ts` caso o runtime Node não execute TypeScript nativamente; recomenda-se **Node.js ≥ 22.18** com suporte nativo a strip-types ou transpilação dedicada antes de produção).
3. **Proxy reverso:** `app.set('trust proxy', 1)` já está habilitado em `server.ts` para identificar o IP real do cliente no rate limiter atrás de load balancers/Cloud Run/Nginx/Cloudflare.
4. **Memória e concorrência:** mínimo recomendado de **512 MB RAM** (planilhas XLSX de até 10 MB são processadas em memória) e timeout de requisição do proxy externo **≥ 30 s** (acima dos 25 s de `/api/comex/flows`).
5. **Egress HTTPS:** o contêiner/servidor precisa de saída HTTPS liberada para `api-comexstat.mdic.gov.br` (o Comex Stat bloqueia ou restringe CORS diretamente do navegador, motivo pelo qual o proxy Express é necessário).

### Opção B — Front-end Estático (Cloudflare Pages / Vercel Static) + API Express Separada
- Um host **puramente estático** (como Cloudflare Pages) **não executa** `/api/comex/flows` nem `/api/upload/parse` por conta própria.
- Caso se deseje hospedar a SPA em CDN estática (alinhada a `atlantico-offshore.pages.dev` e `malha-energetica-brasil.pages.dev`), será necessário:
  1. Hospedar `server.ts` em um serviço Node/contêiner (ex.: Cloud Run / Fly.io) ou portar as duas rotas (`/api/comex/flows` e `/api/upload/parse`) para **Cloudflare Workers / Pages Functions**.
  2. Configurar proxy reverso de `/api/*` no domínio principal (preferível para evitar CORS) ou configurar `CORS` restrito à origem pública do Observatório no servidor Express.

---

## 4. Variáveis de Ambiente e Higiene de Repositório

- **Variáveis documentadas em `.env.example`:** `PORT` (padrão `3000`), `NODE_ENV`, `APP_URL`.
- **Dependências removidas:** `@google/genai` e `@vis.gl/react-google-maps` removidas de `package.json`; zero chaves `GEMINI_API_KEY` ou `VITE_GOOGLE_MAPS_API_KEY`.
- **Diretórios excluídos do repositório público (`.gitignore`):** `.aistudio/`, `.gmp_cache/`, `public/assets/aistudio/`, `.env*` (exceto `.env.example`), `dist/` e `node_modules/`.
- **Nota sobre `server.ts` em produção:** se o servidor precisar escutar `process.env.PORT` dinamicamente em plataformas PaaS (como Cloud Run), recomenda-se ler `Number(process.env.PORT) || 3000` no momento da migração de hospedagem.
