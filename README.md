# Calculadora de Rescisão CLT — app do ChatGPT

App do ChatGPT (Apps SDK / MCP) que calcula verbas rescisórias CLT dentro da conversa:
o usuário pergunta *"fui demitido sem justa causa, quanto vou receber?"* e recebe o
detalhamento verba por verba, com totais e avisos legais, em português do Brasil.

## Arquitetura (2 minutos)

- **Servidor MCP** (Model Context Protocol) exposto em HTTPS via transporte Streamable
  HTTP (`/mcp`), stateless — o padrão exigido pelo ChatGPT para apps.
- **1 tool:** `calcular_rescisao` — recebe salário bruto, datas de admissão/demissão,
  motivo da saída e flags opcionais (saldo FGTS, férias vencidas, tipo de aviso).
- **Módulo de cálculo puro** (`src/calculo.js`), isolado do framework e coberto por
  testes: portabilidade total, aritmética em **centavos inteiros** (nunca float).
- **Deploy:** serverless (Vercel) — handler pronto em `api/index.js`.

## Regras de cálculo (MVP)

| Verba | Regra |
|---|---|
| Saldo de salário | dias trabalhados no mês × (base ÷ 30) |
| Aviso prévio indenizado | 30 dias + 3 por ano completo, máx. 90 (Lei 12.506/2011) — projeta o fim do contrato |
| 13º proporcional | avos de jan–dez com ≥15 dias na projeção |
| Férias proporcionais + 1/3 | avos do período aquisitivo vigente com ≥15 dias na projeção |
| Férias vencidas + 1/3 | condicional (período anterior não quitado) |
| Multa de 40% FGTS | 40% × (saldo informado + depósito rescisório de 8%); sem saldo, estimada |
| Pedido de demissão | sem aviso indenizado e sem multa de 40% |

Fora do MVP: justa causa, contrato determinado, acordo 484-A, descontos de
INSS/IRRF, interface visual dentro do ChatGPT (fase 2).

## Rodar

```bash
npm install
npm test        # 12 testes, aritmética conferida centavo a centavo
npm start       # MCP em http://localhost:3000/mcp
node test/smoke-mcp.mjs   # smoke ponta a ponta (client MCP oficial)
```

## Estimativa ≠ direito

O app produz **estimativa de verbas brutas**. O documento oficial — e único valor
com força legal — é o **TRCT** emitido na demissão. Descontos de INSS/IRRF,
consignados e verbas condicionais podem alterar o líquido.

## Documentação completa

- [Documento de Arquitetura](docs/ARQUITETURA.md) — componentes, fluxo, ADRs, segurança
- [Especificação Técnica](docs/ESPECIFICACAO-TECNICA.md) — schemas, regras de cálculo formais, matriz de testes
- [PRD](PRD.md) · [Specs SDD](specs/) · [STUDY](STUDY.md) · [Custo de IA](docs/CUSTO-IA.md)

## Licença

MIT
