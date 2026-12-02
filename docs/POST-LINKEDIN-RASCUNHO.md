# Rascunho de post — LinkedIn (NÃO PUBLICAR AINDA)

> Status: RASCUNHO · 02/12/2026 05:40 (BRT) · Aprovação e publicação: só o Igor
> Contexto: fase 002 concluída; CA3/CA6 (teste no ChatGPT modo dev) pendentes — só publicar depois disso.
> Imagem sugerida: screenshot do widget no ChatGPT (total em destaque) OU o diagrama de arquitetura.

---

Fui demitido sem justa causa. Quanto vou receber?

Se você já digitou isso no Google, sabe o que encontra: sites lotados de anúncios, calculadoras desatualizadas e nenhuma explicação de onde vem cada número.

Então eu fiz o contrário: **construí um app que responde essa pergunta DENTRO da conversa do ChatGPT.**

Você pergunta "fui demitido sem justa causa, quanto vou receber?", o ChatGPT pergunta seu salário e as datas, e o app devolve verba por verba — saldo de salário, aviso prévio (Lei 12.506), 13º proporcional, férias + 1/3, multa de 40% do FGTS — com um painel visual na tela e a estimativa atualizando em tempo real quando você muda o cenário ("e se eu pedir demissão?").

O que tem por trás:

🔹 Servidor MCP (Model Context Protocol) — o mesmo protocolo que conecta agentes de IA a sistemas reais
▸ Cálculo 100% em centavos inteiros, arredondamento auditável — zero erro de float
▸ 14 testes automatizados com fixtures conferidos centavo a centavo
▸ Testes ponta a ponta com o client MCP oficial
▸ Deploy serverless, stateless, com proteção contra DNS-rebinding

E a parte que mais me ensinou: na revisão do código, um bug de datas quase impossível de ver a olho nu — a diferença entre duas datas em JavaScript devolve MILISSEGUNDOS, e eu comparava com "15 dias". Qualquer 1 dia trabalhado contava como mês completo. Foi um teste de fronteira que pegou. Isso virou lição documentada.

Por que eu fiz isso (a parte sincera):

Não é pra monetizar o app em si — a OpenAI ainda não tem cobrança nativa. É pra mostrar, com código público e funcionando, como eu construo soluções de IA: arquitetura documentada, decisões registradas, testes que pegam bug de fronteira, e uma API desenhada pra ser descoberta pelo usuário final ("calculadora rescisão" é o nome do app — a query é a keyword).

A base toda — protocolo MCP, arquitetura de agentes, apps com UI dentro do ChatGPT — é a mesma que uso pra projetar soluções de IA em escala enterprise.

Repo público com a documentação completa (arquitetura + especificação técnica + ADRs) nos comentários.

E você: já passou pela dor de calcular rescisão na mão? Conta aí nos comentários o que mais te confunde — as próximas versões saem daí.

#InteligenciaArtificial #ChatGPT #MCP #EngenhariaDeSoftware #ArquiteturaDeSoftware #DesenvolvimentoDeSoftware #IA

---

## Notas de publicação (apagar antes de postar)
- [ ] Só publicar APÓS CA3/CA6 (widget testado no ChatGPT modo dev) — o post promete app funcionando.
- [ ] Anexar nos comentários: link do repo github.com/igorferreira/rescisao-clt-chatgpt (+1 link só, pra não reduzir alcance).
- [ ] Melhor horário: terça a quinta, 8h-10h.
- [ ] Se der, gravar vídeo de 30s do widget respondendo uma pergunta real — vídeo > imagem.
- [ ] Fases seguintes do post (2º e 3º post do plano): (a) lições técnicas da stack MCP/Apps SDK; (b) números de uso, se o app pegar tração.
