# PLANO DE DEPLOY NA VERCEL — Calculadora de Rescisão CLT (MCP / Apps SDK)

## (A) AUTOMATIZÁVEL / PRONTO NO REPO
Feito:
- `vercel.json` moderno: `{functions:{api/index.js:{maxDuration:30}}}` ✓
- `api/index.js`: `import app from "../src/server.js"; export default app` (entrypoint serverless correto) ✓
- `src/server.js`: stateless (transport novo por request), `app.listen` só se `!process.env.VERCEL` ✓
- `package.json`: engines node>=20, deps fixadas (zod 4.6.7), ESM (`type: module`) ✓
- 15 testes + smoke verdes (`npm run test`) ✓
- Rota `/mcp` POST + `/health`; rate limit 30/min; allowlist de Origin ✓

Falta no repo (exato):
1. `.gitignore`: adicionar linha `.vercel` (dir local de link).
2. Nada mais — nenhum código adicional necessário.

Opcional (posso fazer agora, sob CA):
3. Region hint no `vercel.json`: `"regions":["gru1"]` (reduz latência BR; exige plano Pro para fixar; no Hobby ignora).

## (B) SÓ O IGOR PODE FAZER (clique a clique / comando exato)
1. Login: `~/.nvm/versions/node/*/bin/vercel login` (escolher conta GitHub).
2. Link: `vercel link` — aceitar criar projeto novo `rescisao-clt-chatgpt`, framework "Other", sem overrides.
3. Env var: no dashboard (Settings → Environment Variables) adicionar `ALLOWED_ORIGINS = https://chatgpt.com,https://ab.chatgpt.com,https://SEU-APP.vercel.app` (em Production e Preview). Ou: `vercel env add ALLOWED_ORIGINS production`.
4. Deploy de teste: `vercel` (preview). Confirmar no output a URL final `https://<app>.vercel.app`.
5. Atualizar ALLOWED_ORIGINS com essa URL exata e revalidar: `curl https://<app>.vercel.app/health` → `{"ok":true,...}`.
6. Deploy de produção: `vercel --prod` (ou clicar em "Promote to Production" no dashboard).
7. Adicionar no ChatGPT: Settings → Apps & Connectors → Create app (modo dev) → MCP server URL: `https://<app>.vercel.app/mcp` → sem autenticação.
8. Testar no chat: "quanto vou receber se for demitido, salário 3500, admissão 2022-01-10, saída hoje, sem justa causa" — conferir widget + totais.
9. Submissão ao diretório (fase 3): developers.openai.com/apps → Submit → preencher manifest/metas → verificação de identidade (só Igor) → aguardar review. Não submeter antes do CA de revisão final.

## Riscos / cuidados (serverless MCP)
- Região: criar o projeto com região `gru1` (São Paulo) para latência BR; se ficar `iad1`, cold start + RTT dobram a resposta do tool.
- Cold start: 1ª invocação pode levar 1–3s (import express + SDK MCP); maxDuration 30s cobre; widget `ui://` vai inline no response, sem request extra — bom.
- ALLOWED_ORIGINS: incluir o domínio FINAL da vercel (e de eventuais domínios custom) antes do teste no ChatGPT; Origin errado = 403 silencioso para o widget.
- Stateless: cada POST cria servidor+transport novos — NUNCA usar sessionIdGenerator; sessões/GET-SSE não funcionam em serverless (GET/DELETE já retornam 405, correto).
- Rate limit por IP é local à instância; em produção conte com o Map sendo reciclado (benigno aqui — só defesa, não SLA).
- Segredos: o app não usa nenhum — manter assim; nada de env com chave.
- Domínio custom (se quiser): adicionar no dashboard e repetir a atualização do ALLOWED_ORIGINS.
