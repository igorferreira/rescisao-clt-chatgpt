/**
 * calculo.js — módulo puro de cálculo de verbas rescisórias CLT (Brasil).
 *
 * Regras portadas do skill `calculo-rescisao-clt` (Hermes), versão genérica:
 * - Aviso prévio indenizado: Lei 12.506/2011 → 30 dias + 3 por ano completo, máx 90.
 * - Aviso indenizado PROJETA o fim do contrato (comunicação + dias de aviso).
 * - 13º proporcional: avos jan–dez do ano da demissão; conta mês civil com ≥15 dias
 *   dentro da projeção.
 * - Férias proporcionais: avos do período aquisitivo vigente (meses com ≥15 dias,
 *   contando a projeção do aviso); + 1/3 constitucional.
 * - Férias vencidas + 1/3: apenas se o período aquisitivo anterior não foi quitado
 *   (flag do chamador) — verba condicional.
 * - FGTS: depósito de 8% sobre as verbas; multa de 40% sobre (saldo informado +
 *   depósitos). Sem saldo informado, multa ESTIMADA só sobre o depósito rescisório.
 * - Pedido de demissão: sem aviso indenizado e sem multa de 40%.
 *
 * ARITMÉTICA: todos os valores em CENTAVOS inteiros. Nunca float no resultado.
 * Arredondamento: half-up por verba, a partir do valor exato da fração.
 */

const DIAS_NO_MES = 30; // convenção CLT: todo mês tem 30 dias para verbas diárias
const MAX_AVISO_DIAS = 90;
const AVISO_BASE = 30;
const AVISO_POR_ANO = 3;

/** Porcentagem inteira: pct(centavos, 8) = 8% de centavos, arredondado half-up, sem float. */
function pct(centavos, n) {
  return Math.floor((centavos * n + 50) / 100);
}

/** Converte um valor BRL (número ou string) para centavos inteiros com half-up. */
export function brlParaCentavos(valor) {
  if (valor === null || valor === undefined || valor === "") {
    throw new Error("Valor monetário ausente");
  }
  const texto = String(valor).trim().replace("R$", "").replace(/\s/g, "");
  // aceita "1234.56" e "1.234,56"
  const normalizado = texto.includes(",")
    ? texto.replace(/\./g, "").replace(",", ".")
    : texto;
  const numero = Number(normalizado);
  if (!Number.isFinite(numero) || numero < 0) {
    throw new Error(`Valor monetário inválido: ${valor}`);
  }
  return Math.round(numero * 100);
}

/** Formata centavos como BRL ("R$ 1.234,56"). */
export function formatarBRL(centavos) {
  const negativo = centavos < 0;
  const abs = Math.abs(centavos);
  const inteiro = Math.floor(abs / 100);
  const cent = abs % 100;
  const milhar = inteiro.toLocaleString("pt-BR");
  const s = `${milhar},${String(cent).padStart(2, "0")}`;
  return `${negativo ? "-" : ""}R$ ${s}`;
}

/** Parse "YYYY-MM-DD" → Date UTC (evita deslocamento de fuso). */
export function parseData(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || "")) {
    throw new Error(`Data inválida (esperado YYYY-MM-DD): ${iso}`);
  }
  const [y, m, d] = iso.split("-").map(Number);
  const data = new Date(Date.UTC(y, m - 1, d));
  if (data.getUTCFullYear() !== y || data.getUTCMonth() !== m - 1 || data.getUTCDate() !== d) {
    throw new Error(`Data inexistente: ${iso}`);
  }
  return data;
}

/** Diferença em anos completos entre duas datas UTC. */
function anosCompletos(admissao, demissao) {
  let anos = demissao.getUTCFullYear() - admissao.getUTCFullYear();
  const aniversario = new Date(
    Date.UTC(demissao.getUTCFullYear(), admissao.getUTCMonth(), admissao.getUTCDate())
  );
  if (aniversario > demissao) anos -= 1;
  return Math.max(anos, 0);
}

/** Soma `n` meses a uma data UTC mantendo o dia (clamp no fim do mês). */
function addMeses(data, n) {
  const y = data.getUTCFullYear();
  const m = data.getUTCMonth();
  const d = data.getUTCDate();
  const alvo = new Date(Date.UTC(y, m + n, 1));
  const ultimoDia = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
  return new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth(), Math.min(d, ultimoDia)));
}

/**
 * Conta quantos meses civis do intervalo [inicio, fim] têm ≥15 dias cobertos.
 * O primeiro mês conta só a partir de `inicio` (mês de admissão com <15 dias = 0 avos).
 */
function avosComQuinzeDias(inicio, fim) {
  if (fim < inicio) return 0;
  let avos = 0;
  let cursor = new Date(Date.UTC(inicio.getUTCFullYear(), inicio.getUTCMonth(), 1));
  while (cursor <= fim) {
    const primeiroDoMes = cursor;
    const proximoMes = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1));
    const comecoEfetivo = inicio > primeiroDoMes ? inicio : primeiroDoMes;
    const fimEfetivo = fim < proximoMes ? fim : new Date(proximoMes - 1);
    // Datas UTC: diferença em ms é múltiplo exato de 86400000 → dias inteiros
    const diasCobertos = Math.floor((fimEfetivo - comecoEfetivo) / 86400000) + 1;
    if (diasCobertos >= 15) avos += 1;
    cursor = proximoMes;
  }
  return avos;
}

/**
 * Calcula a rescisão.
 * @param {object} entrada
 * @param {number|string} entrada.salario_bruto - salário mensal bruto em BRL
 * @param {string} entrada.data_admissao - "YYYY-MM-DD"
 * @param {string} entrada.data_demissao - "YYYY-MM-DD"
 * @param {"sem_justa_causa"|"pedido_demissao"} entrada.motivo
 * @param {number|string} [entrada.fgts_saldo] - saldo FGTS (base da multa) em BRL
 * @param {boolean} [entrada.ferias_vencidas_nao_quitadas=false] - férias vencidas em aberto
 * @param {"indenizado"|"trabalhado"} [entrada.aviso="indenizado"] - (sem justa causa)
 */
export function calcularRescisao(entrada) {
  const {
    salario_bruto,
    data_admissao,
    data_demissao,
    motivo,
    fgts_saldo = null,
    ferias_vencidas_nao_quitadas = false,
    aviso = "indenizado",
  } = entrada || {};

  if (!["sem_justa_causa", "pedido_demissao"].includes(motivo)) {
    throw new Error('Motivo inválido: use "sem_justa_causa" ou "pedido_demissao"');
  }

  const baseC = brlParaCentavos(salario_bruto);
  if (baseC <= 0) throw new Error("Salário bruto deve ser maior que zero");

  const admissao = parseData(data_admissao);
  const demissao = parseData(data_demissao);
  if (demissao < admissao) throw new Error("Data de demissão anterior à admissão");
  // Limites defensivos (auditoria devsecops 02/12/2026): teto de valor e de horizonte
  if (baseC > 1e11) throw new Error("Salário bruto acima do limite suportado (R$ 1 bilhão)");
  if (demissao.getTime() - admissao.getTime() > 50 * 365.25 * 86400000) {
    throw new Error("Período contrato-demissão acima do limite suportado (50 anos)");
  }

  const centavosPorDia = baseC / DIAS_NO_MES; // fração exata; arredonda no total da verba
  const verbas = [];
  const addVerba = (nome, baseTexto, centavos, condicional = false) => {
    if (centavos !== 0 || !condicional) {
      verbas.push({ verba: nome, base: baseTexto, centavos, condicional });
    }
  };

  // 1) Saldo de salário: dias trabalhados no mês da demissão (dia da demissão incluso)
  const diasSaldo = demissao.getUTCDate();
  const saldoSalarioC = Math.round(centavosPorDia * diasSaldo);
  addVerba("Saldo de salário", `${diasSaldo} dias × ${formatarBRL(baseC)}/30`, saldoSalarioC);

  // Aviso prévio indenizado (só sem justa causa) + projeção
  const anos = anosCompletos(admissao, demissao);
  let diasAviso = 0;
  let fimProjetado = demissao;
  if (motivo === "sem_justa_causa" && aviso === "indenizado") {
  diasAviso = Math.min(AVISO_BASE + AVISO_POR_ANO * anos, MAX_AVISO_DIAS);
  const avisoC = Math.round(centavosPorDia * diasAviso);
    addVerba("Aviso prévio indenizado", `${diasAviso} dias (${AVISO_BASE} + ${AVISO_POR_ANO}/ano, máx ${MAX_AVISO_DIAS}) — Lei 12.506/2011`, avisoC);
    fimProjetado = new Date(demissao.getTime() + diasAviso * 24 * 3600 * 1000);
  }

  // 2) 13º proporcional: avos jan–dez do ANO da demissão (com projeção),
  //    contando apenas o período em que o contrato estava ativo
  const inicioAno = new Date(Date.UTC(demissao.getUTCFullYear(), 0, 1));
  const inicio13 = admissao > inicioAno ? admissao : inicioAno;
  const avos13 = avosComQuinzeDias(inicio13, fimProjetado);
  const decimoC = Math.round((baseC * avos13) / 12);
  addVerba("13º salário proporcional", `${avos13}/12 de ${formatarBRL(baseC)}`, decimoC);

  // 3) Férias proporcionais do período aquisitivo vigente (com projeção) + 1/3
  const fimAquisitoAnterior = addMeses(admissao, 12 * (anos > 0 ? anos : 0));
  const inicioAquisitoVigente = fimAquisitoAnterior < demissao ? fimAquisitoAnterior : admissao;
  const avosFer = avosComQuinzeDias(inicioAquisitoVigente, fimProjetado);
  const feriasPropC = Math.round((baseC * avosFer) / 12);
  const tercoPropC = Math.round(feriasPropC / 3);
  addVerba("Férias proporcionais", `${avosFer}/12 de ${formatarBRL(baseC)}`, feriasPropC);
  addVerba("1/3 constitucional sobre férias proporcionais", "1/3 de " + formatarBRL(feriasPropC), tercoPropC);

  // 4) Férias vencidas + 1/3 (condicional)
  let feriasVencidasC = 0;
  let tercoVencidasC = 0;
  if (ferias_vencidas_nao_quitadas) {
    feriasVencidasC = baseC;
    tercoVencidasC = Math.round(baseC / 3);
    addVerba("Férias vencidas", `12/12 de ${formatarBRL(baseC)} — CONDICIONAL: confirme no TRCT`, feriasVencidasC, true);
    addVerba("1/3 constitucional sobre férias vencidas", "1/3 de " + formatarBRL(baseC), tercoVencidasC, true);
  }

  // Total das verbas do TRCT (sem FGTS)
  const totalVerbasC =
    saldoSalarioC +
    (motivo === "sem_justa_causa" && aviso === "indenizado" ? Math.round(centavosPorDia * diasAviso) : 0) +
    decimoC +
    feriasPropC +
    tercoPropC +
    feriasVencidasC +
    tercoVencidasC;

  // 5) FGTS: depósito de 8% + multa de 40% (só sem justa causa)
  let multaC = 0;
  let depositoC = pct(totalVerbasC, 8);
  let multaEstimada = true;
  if (motivo === "sem_justa_causa") {
    const saldoFgtsC = fgts_saldo !== null && fgts_saldo !== undefined ? brlParaCentavos(fgts_saldo) : null;
    if (saldoFgtsC !== null) {
      multaEstimada = false;
      multaC = pct(saldoFgtsC + depositoC, 40);
    } else {
      multaC = pct(depositoC, 40);
    }
    addVerba(
      "Multa de 40% do FGTS",
      saldoFgtsC !== null
        ? `40% × (${formatarBRL(saldoFgtsC)} + depósito rescisório 8%)`
        : `40% × depósito rescisório estimado (8% × ${formatarBRL(totalVerbasC)}) — ESTIMATIVA: informe o saldo FGTS para valor exato`,
      multaC,
      saldoFgtsC === null
    );
  }

  const totalGeralC = totalVerbasC + multaC;

  return {
    motivo,
    aviso: motivo === "sem_justa_causa" ? aviso : "trabalhado",
    salario_base_centavos: baseC,
    dias_aviso: motivo === "sem_justa_causa" ? diasAviso : 0,
    projecao_fim_contrato: fimProjetado.toISOString().slice(0, 10),
    avos_decimo: avos13,
    avos_ferias_proporcionais: avosFer,
    verbas,
    totais: {
      verbas_trct_centavos: totalVerbasC,
      fgts_deposito_rescisorio_centavos: motivo === "sem_justa_causa" ? depositoC : 0,
      multa_fgts_40_centavos: multaC,
      multa_fgts_estimada: motivo === "sem_justa_causa" ? multaEstimada : false,
      total_geral_bruto_centavos: totalGeralC,
    },
    avisos: [
      "Estimativa de verbas BRUTAS — não substitui o TRCT (termo de rescisão) oficial.",
      "Descontos de INSS/IRRF não estão incluídos nesta versão.",
      ...(motivo === "sem_justa_causa"
        ? ["Trabalhador optante pelo saque-aniversário saca APENAS a multa de 40%; o saldo do FGTS fica retido (fgts.gov.br)."]
        : ["Pedido de demissão: sem multa de 40% e, sem cumprimento do aviso, o aviso pode ser DESCONTADO."]),
    ],
  };
}
