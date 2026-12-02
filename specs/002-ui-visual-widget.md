# Spec 002 — UI visual dentro do ChatGPT (widget de resultado)

**Status:** DRAFT v0.1 (05:25 BRT, 02/12/2026) — aguardando aprovação do Igor
**Fase:** 002 do PRD (objeto: verba a verba com visual, não só texto)

## User Stories
- **US4** — Como trabalhador demitido, quero VER minha rescisão como um resumo visual (total em destaque, verbas em lista, multa FGTS separada) dentro da conversa do ChatGPT, sem abrir outro site.
- **US5** — Como usuário, quero testar variações sem sair do widget (ex.: trocar motivo da demissão ou tipo de aviso) e ver o total atualizar na hora.
- **US6** — Como recrutador vendo o post do LinkedIn, quero um screenshot/DEMÚSTRAÇÃO bonita do widget — é o que vira material de portfólio.

## Requisitos
- **RF4:** tool `calcular_rescisao` passa a retornar `structuredContent` (JSON de verbas/totais já existente) + `_meta.ui.outputTemplate` apontando para o widget.
- **RF5:** widget (HTML/JS inline, sem build) renderizado em iframe sandbox do Apps SDK: card com TOTAL BRUTO em destaque, lista de verbas com valores, bloco multa 40% FGTS, aviso legal "estimativa — o oficial é o TRCT".
- **RF6:** botão de variação no widget: trocar aviso (indenizado/trabalhado) e motivo (sem justa/pedido) chamando `window.openai.callTool` de novo.
- **RNF1:** zero build-step (vanilla JS inline no HTML do recurso, padrão da fase 001).
- **RNF2:** dark mode conforme tema do ChatGPT.

## Critérios de aceite
- **CA6:** no ChatGPT (modo dev), a resposta do tool renderiza o widget visual com os mesmos números dos testes (fixture R$ 18.060,00).
- **CA7:** botão de variação recalcula sem recarregar a conversa.
- **CA8:** widget e texto têm os MESMOS números (fonte única: structuredContent).

## Decisões abertas
- **D6 (framework do widget):** recomendo **vanilla JS inline** (zero build, consistente com a fase 001). Alternativa: React via ESM import map — mais pesado, sem ganho num card estático.
- **D7 (variação no widget):** recomendo **só tipo de aviso + motivo** (as 2 alavancas que mudam mais o total). Alternativa: incluir também férias vencidas e saldo FGTS (mais campos, mais confusão).
- **D8 (anúncio visual de portfólio):** recomendo **não** fazer landing page própria agora — o widget + screenshots servem ao post. Landing é fase 004 se o post engajar.

## Fora de escopo
- Upload de documentos/holerite, autenticação, persistência, cobrança.
