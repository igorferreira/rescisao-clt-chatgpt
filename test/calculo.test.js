import { test } from "node:test";
import assert from "node:assert/strict";
import { calcularRescisao, brlParaCentavos, formatarBRL, parseData } from "../src/calculo.js";

// ===== Helpers de verificação =====
const verba = (r, nome) => r.verbas.find((v) => v.verba === nome);
const total = (r) => r.totais.total_geral_bruto_centavos;

// ===== Conversão BRL =====
test("brlParaCentavos aceita formatos BR e US", () => {
  assert.equal(brlParaCentavos("1.234,56"), 123456);
  assert.equal(brlParaCentavos("1234.56"), 123456);
  assert.equal(brlParaCentavos(3000), 300000);
  assert.equal(brlParaCentavos("R$ 5.000,00"), 500000);
  assert.equal(brlParaCentavos(0.05), 5);
});

test("brlParaCentavos rejeita lixo", () => {
  assert.throws(() => brlParaCentavos("abc"));
  assert.throws(() => brlParaCentavos(-1));
  assert.throws(() => brlParaCentavos(""));
});

test("formatarBRL produz formato pt-BR", () => {
  assert.equal(formatarBRL(123456), "R$ 1.234,56");
  assert.equal(formatarBRL(5), "R$ 0,05");
  assert.equal(formatarBRL(-100), "-R$ 1,00");
});

test("parseData rejeita datas inválidas", () => {
  assert.throws(() => parseData("2026-02-30"));
  assert.throws(() => parseData("15/03/2026"));
});

// ===== Caso A: sem justa causa, aviso indenizado com projeção =====
// base R$ 3.000 (dia = R$ 100), admissão 01/01/2025, demissão 15/03/2026
// aviso: 30 + 3×1 ano = 33 dias → projeção até 17/04/2026
test("Caso A — sem justa causa: verbas conferem centavo a centavo", () => {
  const r = calcularRescisao({
    salario_bruto: 3000,
    data_admissao: "2025-01-01",
    data_demissao: "2026-03-15",
    motivo: "sem_justa_causa",
  });

  assert.equal(verba(r, "Saldo de salário").centavos, 150000); // 15 dias × 100
  assert.equal(r.dias_aviso, 33);
  assert.equal(verba(r, "Aviso prévio indenizado").centavos, 330000); // 33 × 100
  assert.equal(r.projecao_fim_contrato, "2026-04-17");

  // 13º: jan–abr/2026 com ≥15 dias na projeção = 4 avos → 4/12 × 3000 = 1.000
  assert.equal(r.avos_decimo, 4);
  assert.equal(verba(r, "13º salário proporcional").centavos, 100000);

  // férias proporcionais: período aquisitivo 2026 (vigente) → 4 avos
  assert.equal(r.avos_ferias_proporcionais, 4);
  assert.equal(verba(r, "Férias proporcionais").centavos, 100000);
  assert.equal(verba(r, "1/3 constitucional sobre férias proporcionais").centavos, 33333);

  // FGTS sem saldo informado: depósito 8% de 713.333 + multa 40% (estimada)
  assert.equal(r.totais.fgts_deposito_rescisorio_centavos, 57067);
  assert.equal(r.totais.multa_fgts_40_centavos, 22827);
  assert.equal(r.totais.multa_fgts_estimada, true);

  // total TRCT: 1500 + 3300 + 1000 + 1000 + 333,33 = 7.133,33
  assert.equal(r.totais.verbas_trct_centavos, 713333);
  assert.equal(total(r), 713333 + 22827);
});

// ===== Caso B: com saldo FGTS informado → multa exata =====
test("Caso B — multa 40% usa saldo informado + depósito rescisório", () => {
  const r = calcularRescisao({
    salario_bruto: 3000,
    data_admissao: "2025-01-01",
    data_demissao: "2026-03-15",
    motivo: "sem_justa_causa",
    fgts_saldo: "10.000,00",
  });
  // multa = 40% × (10.000,00 + 570,67) = 4.228,27
  assert.equal(r.totais.multa_fgts_40_centavos, 422827);
  assert.equal(r.totais.multa_fgts_estimada, false);
});

// ===== Caso C: pedido de demissão — sem aviso indenizado, sem multa =====
// base R$ 3.000, admissão 10/01/2025, demissão 20/06/2026, aviso trabalhado
test("Caso C — pedido de demissão: verbas e ausências corretas", () => {
  const r = calcularRescisao({
    salario_bruto: 3000,
    data_admissao: "2025-01-01",
    data_demissao: "2026-06-20",
    motivo: "pedido_demissao",
  });

  assert.equal(r.dias_aviso, 0);
  assert.ok(!verba(r, "Aviso prévio indenizado"));
  assert.equal(verba(r, "Saldo de salário").centavos, 200000); // 20 dias × 100
  // 13º jan–jun = 6 avos (sem projeção) → 1.500
  assert.equal(r.avos_decimo, 6);
  assert.equal(verba(r, "13º salário proporcional").centavos, 150000);
  // férias proporcionais: vigente desde 10/01/2026 → jan (22 dias ✓)–jun = 6 avos
  assert.equal(r.avos_ferias_proporcionais, 6);
  assert.equal(verba(r, "Férias proporcionais").centavos, 150000);
  assert.equal(verba(r, "1/3 constitucional sobre férias proporcionais").centavos, 50000);
  assert.equal(r.totais.multa_fgts_40_centavos, 0);
  assert.equal(r.totais.total_geral_bruto_centavos, 200000 + 150000 + 150000 + 50000);
});

// ===== Caso D: férias vencidas condicionais =====
test("Caso D — férias vencidas entram condicionais quando marcadas", () => {
  const r = calcularRescisao({
    salario_bruto: 3000,
    data_admissao: "2025-01-01",
    data_demissao: "2026-03-15",
    motivo: "sem_justa_causa",
    ferias_vencidas_nao_quitadas: true,
  });
  assert.equal(verba(r, "Férias vencidas").centavos, 300000);
  assert.equal(verba(r, "Férias vencidas").condicional, true);
  assert.equal(verba(r, "1/3 constitucional sobre férias vencidas").centavos, 100000);
  // total TRCT sobe exatamente 400.000
  assert.equal(r.totais.verbas_trct_centavos, 713333 + 400000);
});

// ===== Caso E: aviso teto 90 dias =====
test("Caso E — aviso limitado a 90 dias ( funcionário antigo )", () => {
  const r = calcularRescisao({
    salario_bruto: 5000,
    data_admissao: "2010-01-10",
    data_demissao: "2026-06-30",
    motivo: "sem_justa_causa",
  });
  // 30 + 3×16 = 78... 16 anos completos em 10/01/2026 → 78 dias (não bate teto ainda)
  // com 21+ anos: 30+63=93 → teto 90. Usa 40 anos de casa:
  const r2 = calcularRescisao({
    salario_bruto: 5000,
    data_admissao: "1980-01-10",
    data_demissao: "2026-06-30",
    motivo: "sem_justa_causa",
  });
  assert.equal(r2.dias_aviso, 90);
  assert.ok(r.dias_aviso > 0);
});

// ===== Caso F: base não divisível por 30 → arredondamento no total da verba =====
test("Caso F — base R$ 5.000: dia fracionário arredonda no total, não no dia", () => {
  const r = calcularRescisao({
    salario_bruto: 5000,
    data_admissao: "2021-03-01",
    data_demissao: "2027-01-15",
    motivo: "sem_justa_causa",
  });
  // 5000/30 = 166,6667 → 15 dias = 2.500,00 (não 2.499,90)
  assert.equal(verba(r, "Saldo de salário").centavos, 250000);
  // 5 anos completos (aniversário 01/03 ainda não chegou em 15/01/2027) → 45 dias = 7.500,00
  assert.equal(r.dias_aviso, 45);
  assert.equal(verba(r, "Aviso prévio indenizado").centavos, 750000);
  assert.equal(r.projecao_fim_contrato, "2027-03-01");
});

// ===== Caso G (regressão bug avos): poucos dias cobertos NÃO contam avo =====
// Admitido 28/11/2024, pedido de demissão 01/12/2024 (sem projeção de aviso):
// nov cobre 3 dias, dez cobre 1 dia — nenhum tem ≥15 → 0 avos de 13º e de férias.
test("Caso G — dias < 15 no mês não geram avo (bug ms≠dias)", () => {
  const r = calcularRescisao({
    salario_bruto: 3000,
    data_admissao: "2024-11-28",
    data_demissao: "2024-12-01",
    motivo: "pedido_demissao",
  });
  assert.equal(r.avos_decimo, 0);
  assert.equal(r.avos_ferias_proporcionais, 0);
  assert.equal(verba(r, "13º salário proporcional").centavos, 0);
  assert.equal(verba(r, "Férias proporcionais").centavos, 0);
  assert.equal(verba(r, "Saldo de salário").centavos, 10000); // 1 dia × 100
});

// ===== Caso H: fronteira exata — 15 dias conta, 14 não =====
test("Caso H — limite de 15 dias civis no mês", () => {
  const quinze = calcularRescisao({
    salario_bruto: 3000,
    data_admissao: "2025-01-17",
    data_demissao: "2025-01-31",
    motivo: "pedido_demissao",
  });
  assert.equal(quinze.avos_decimo, 1); // 17→31 = 15 dias

  const quatorze = calcularRescisao({
    salario_bruto: 3000,
    data_admissao: "2025-01-18",
    data_demissao: "2025-01-31",
    motivo: "pedido_demissao",
  });
  assert.equal(quatorze.avos_decimo, 0); // 18→31 = 14 dias
});

// ===== Caso I (segurança — auditoria devsecops): limites de valor e horizonte =====
test("Caso I — valores e horizontes absurdos são rejeitados com erro amigável", () => {
  assert.throws(
    () => calcularRescisao({ salario_bruto: 2e9, data_admissao: "2025-01-01", data_demissao: "2025-06-01", motivo: "sem_justa_causa" }),
    /limite suportado/
  );
  assert.throws(
    () => calcularRescisao({ salario_bruto: 5000, data_admissao: "2021-01-01", data_demissao: "9999-12-31", motivo: "sem_justa_causa" }),
    /50 anos/
  );
});

// ===== Validações =====
test("validações de entrada", () => {
  assert.throws(
    () => calcularRescisao({ salario_bruto: 3000, data_admissao: "2025-01-01", data_demissao: "2026-03-15", motivo: "justa_causa" }),
    /Motivo inválido/
  );
  assert.throws(
    () => calcularRescisao({ salario_bruto: 0, data_admissao: "2025-01-01", data_demissao: "2026-03-15", motivo: "sem_justa_causa" }),
    /maior que zero/
  );
  assert.throws(
    () => calcularRescisao({ salario_bruto: 3000, data_admissao: "2026-01-01", data_demissao: "2025-03-15", motivo: "sem_justa_causa" }),
    /anterior/
  );
});
