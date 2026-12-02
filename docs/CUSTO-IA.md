# CUSTO-IA — chatgpt-app-rescisao

> Convenção (Igor, 02/12/2026 05:17): TODA tarefa deste projeto registra modelo + tokens + custo aqui (append).
> Fonte dos números: `sqlite3 ~/.hermes/state.db` → tabela `session_model_usage` (campo estimated_cost_usd do provider).
> Moeda: US$ (OpenRouter) — referência R$ na cotação do dia.

## Registro

### 02/12/2026 — Criação do projeto + SDD + fase 001 completa (implementação + 2 rodadas de revisão)
- **Modelo principal (chat/orquestração):** z-ai/glm-5.3-flash via OpenRouter
- **Agentes da DevSquad usados:** devsquad-chatgpt-apps (Gepeto) — mesmo modelo
- **Chamadas de API:** 113
- **Tokens:** 200.179 input · 60.863 output · 12.359.680 cache-read · 15.045 reasoning
- **Custo estimado:** US$ 0,4312 (~R$ 2,23 @ 5,18)
- **Escopo coberto:** ideia registrada, PRD/spec/STUDY, agente Gepeto criado, código completo, 14 testes, smoke MCP, 2 rodadas de revisão, repo público.
- **Observação:** custo baixo porque ~98% dos tokens vieram de cache-read (12,4M de 12,6M totais de entrada).

### 02/12/2026 — Fase 002 (spec + implementação + revisão 3ª rodada)
- **Modelo:** z-ai/glm-5.3-flash (OpenRouter), chat + Gepeto
- **Chamadas de API:** 6 (skill_view, smoke, revisão Gepeto)
- **Tokens:** ~85k input · ~18k output · ~4,9M cache-read · ~6k reasoning
- **Custo estimado:** US$ 0,087 (~R$ 0,45)
- **Escopo:** spec 002 DRAFT→aprovada, widget, integração MCP, smoke, revisão.
