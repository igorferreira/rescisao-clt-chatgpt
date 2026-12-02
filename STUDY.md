# STUDY — chatgpt-app-rescisao

> Documento de ESTUDO do projeto (não é changelog). Cada passo do SDD gera entrada na Parte C.
> v0.1 · 02/12/2026

## Parte A — O que é SDD (Spec-Driven Development)

SDD é trabalhar de trás pra frente: antes de escrever código, escreve-se **o que** vai existir e **como saber que ficou pronto**. O ciclo:

1. **PRD** — a visão: problema, público, escopo, riscos, decisões abertas.
2. **Spec por fase** — contrato de verificação: user stories, requisitos, critérios de aceite (CA). Só se implementa com a spec APROVADA.
3. **Implementação** — a DevSquad executa a spec, nunca "o que achar melhor".
4. **Verificação** — checar cada CA, um a um. Sem CA verde, a fase não terminou.
5. **Registro** — cada passo entra na Parte C deste arquivo, com data/hora.

Neste projeto: a fase 001 é o MVP conversacional (tool de cálculo dentro do ChatGPT); 002 é a interface visual; 003 é publicar no diretório; 004 é colher o fruto (LinkedIn + CV).

## Parte B — Ferramentas e conceitos usados

### B1 — Apps SDK / "plugins" do ChatGPT
- **O que é:** framework oficial da OpenAI para construir apps que rodam DENTRO do ChatGPT. Substituiu os antigos "plugins" e os Custom GPTs como camada de extensão. Desde 17/12/2025 os desenvolvedores podem submeter apps para o diretório oficial do ChatGPT.
- **Como usaremos:** construir um app cujo servidor MCP expõe a tool `calcular_rescisao`. Quando o usuário fizer uma pergunta de rescisão, o ChatGPT pode recomendar/invocar nosso app e mostrar o resultado na conversa.

### B2 — MCP (Model Context Protocol)
- **O que é:** protocolo aberto (criado pela Anthropic, adotado pela OpenAI) que padroniza como modelos de IA chamam ferramentas externas. Um "servidor MCP" publica tools com nome, descrição e schema JSON.
- **Como usaremos:** nosso backend é um servidor MCP com uma tool. A descrição da tool usa as palavras que o povo digita ("rescisão", "demitido", "quanto vou receber") — isso é o "SEO" que faz o ChatGPT recomendar o app.

### B3 — Cálculo de rescisão CLT
- **O que é:** conjunto de verbas previstas na CLT (saldo de salário, aviso prévio, 13º proporcional, férias + 1/3, multa de 40% do FGTS...), com regras que dependem do motivo da saída.
- **Como usaremos:** a lógica já existe no skill `calculo-rescisao-clt` do Hermes (usado na rescisão real do Igor em nov/2026). Vamos portá-la para um módulo puro e testável, com casos reais como fixtures.

### B4 — DevSquad (perfis Hermes)
- **O que é:** squad de agentes especialistas do Igor: `devsquad-lead` (orquestra), `po`, `architect`, `backend`, `frontend`, `qa`, `devsecops`, `reviewer` — e o novo `devsquad-chatgpt-apps` (Gepeto), especialista em Apps SDK/MCP do ChatGPT.
- **Como usaremos:** fluxo `po → architect → backend → qa → reviewer`, com o Gepeto revisando tudo que for específico do Apps SDK (manifesto, schema da tool, guias de submissão).

### B5 — Deploy serverless (Vercel / Cloudflare)
- **O que é:** hospedagem que roda código sob demanda em HTTPS, sem servidor próprio.
- **Como usaremos:** publicar o servidor MCP em HTTPS público, requisito para o ChatGPT alcançar o app.

### B6 — Portfólio como ativo de carreira
- **O que é:** artefato público verificável (repo + app no ar + post) vale mais que auto-declaração no currículo.
- **Como usaremos:** README de portfólio, posts no LinkedIn e linha no CV "Arquiteto IA — autor de app publicado no diretório do ChatGPT".

## Parte C — Log dos passos do SDD

### Passo 001 — 02/12/2026 05:10 BRT
- **Pedido/decisão:** Igor aprovou a ideia (reel do edward.builds + reframe dele: ROI = currículo + LinkedIn) e mandou criar o projeto com SDD + DevSquad com agente especialista em apps do ChatGPT.
- **Feito:** pasta `~/projetos/chatgpt-app-rescisao/` criada; PRD.md v0.1 (DRAFT); spec 001-mvp-conversacional.md v0.1 (DRAFT); este STUDY; agente `devsquad-chatgpt-apps` (Gepeto) criado na DevSquad.
- **Decisões:** codinome provisório do projeto; 5 decisões abertas no PRD (D1-D5) aguardando o Igor.
- **Próximo passo:** Igor aprova/ajusta PRD + spec 001 e responde D1-D5 → só então a DevSquad implementa.
- **Estudo relacionado:** B1, B2, B4, B6.
