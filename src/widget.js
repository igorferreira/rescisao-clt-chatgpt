// Widget visual do app "Calculadora de Rescisão CLT" para o ChatGPT (Apps SDK).
// Vanilla JS inline (zero build-step), renderizado em iframe sandbox pelo host.
// Dados chegam via structuredContent da tool — MESMOS centavos dos testes unitários.
// Shape de structuredContent = retorno de calcularRescisao() + args_base (dados originais).

const WIDGET_HTML = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  :root {
    --bg: #ffffff; --card: #f7f7f8; --text: #1a1a1a; --muted: #6b6b70;
    --accent: #10a37f; --border: #e4e4e7; --warn-bg: #fff7ed; --warn-border: #fdba74;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --bg: #1e1e20; --card: #2a2a2d; --text: #f4f4f5; --muted: #a1a1aa;
      --border: #3f3f46; --warn-bg: #3b2a15; --warn-border: #92610f;
    }
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, "Segoe UI", Roboto, sans-serif; background: var(--bg); color: var(--text); padding: 14px; }
  .total { background: var(--card); border: 1px solid var(--border); border-radius: 14px; padding: 16px; text-align: center; }
  .total .rotulo { font-size: 12px; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); }
  .total .valor { font-size: 32px; font-weight: 700; color: var(--accent); margin-top: 4px; }
  .total .sub { font-size: 12px; color: var(--muted); margin-top: 4px; }
  .verbas { margin-top: 12px; border: 1px solid var(--border); border-radius: 14px; overflow: hidden; }
  .verba { display: flex; justify-content: space-between; gap: 12px; padding: 10px 14px; border-bottom: 1px solid var(--border); font-size: 14px; }
  .verba:last-child { border-bottom: none; }
  .verba .nome { font-weight: 600; }
  .verba .det { font-size: 12px; color: var(--muted); }
  .verba .val { white-space: nowrap; font-variant-numeric: tabular-nums; }
  .multa { margin-top: 12px; background: var(--warn-bg); border: 1px solid var(--warn-border); border-radius: 14px; padding: 12px 14px; font-size: 13px; }
  .multa b { font-size: 15px; }
  .aviso { margin-top: 12px; font-size: 11px; color: var(--muted); line-height: 1.5; }
  .variacoes { margin-top: 14px; display: flex; gap: 8px; flex-wrap: wrap; }
  .variacoes button {
    font: inherit; font-size: 13px; padding: 7px 12px; border-radius: 999px;
    border: 1px solid var(--border); background: var(--card); color: var(--text); cursor: pointer;
  }
  .variacoes button:hover { border-color: var(--accent); }
  .variacoes button:disabled { opacity: .5; cursor: wait; }
  .erro { margin-top: 12px; color: #e5484d; font-size: 13px; display: none; }
  .oculto { display: none; }
</style>
</head>
<body>
  <div class="total">
    <div class="rotulo">Total bruto estimado</div>
    <div class="valor" id="total">—</div>
    <div class="sub" id="sub"></div>
  </div>

  <div class="verbas" id="verbas"></div>
  <div class="multa" id="multa"></div>

  <div class="variacoes" id="variacoes"></div>
  <div class="erro" id="erro"></div>

  <div class="aviso">⚠️ Estimativa de verbas brutas. O documento oficial com força legal é o TRCT emitido na demissão. Descontos de INSS/IRRF, consignados e verbas condicionais podem alterar o líquido.</div>

<script>
(function () {
  var MOTIVO_ROTULO = { sem_justa_causa: "Demissão sem justa causa", pedido_demissao: "Pedido de demissão" };

  function brl(c) {
    var neg = c < 0;
    var v = (Math.abs(c) / 100).toFixed(2).replace(".", ",");
    v = v.replace(/(\\d)(?=(\\d{3})+(?!\\d))/g, "$1.");
    return (neg ? "-R$ " : "R$ ") + v;
  }

  function output() {
    var o = window.openai && window.openai.toolOutput;
    return o && (o.structuredContent || o);
  }

  function render(d) {
    if (!d || !d.totais) return;
    document.getElementById("total").textContent = brl(d.totais.total_geral_bruto_centavos);
    document.getElementById("sub").textContent =
      (MOTIVO_ROTULO[d.motivo] || d.motivo) +
      " · aviso " + (d.aviso === "trabalhado" ? "trabalhado" : "indenizado") +
      (d.dias_aviso ? " (" + d.dias_aviso + " dias)" : "");

    var box = document.getElementById("verbas");
    box.innerHTML = "";
    (d.verbas || []).forEach(function (v) {
      if (!v.centavos) return;
      var linha = document.createElement("div");
      linha.className = "verba";
      var esq = document.createElement("div");
      var nome = document.createElement("div"); nome.className = "nome";
      nome.textContent = v.verba + (v.condicional ? " (condicional — confirme no TRCT)" : "");
      var det = document.createElement("div"); det.className = "det";
      det.textContent = v.base || "";
      esq.appendChild(nome); esq.appendChild(det);
      var dir = document.createElement("div");
      dir.className = "val";
      dir.textContent = brl(v.centavos);
      linha.appendChild(esq); linha.appendChild(dir);
      box.appendChild(linha);
    });

    var m = document.getElementById("multa");
    if (d.totais.multa_fgts_40_centavos) {
      m.innerHTML = "<b>Multa de 40% do FGTS:</b> " + brl(d.totais.multa_fgts_40_centavos) +
        (d.totais.multa_fgts_estimada ? " <span style='opacity:.7'>(estimada — informe o saldo do FGTS para o valor exato)</span>" : "") +
        "<br><small>" + brl(d.totais.fgts_deposito_rescisorio_centavos) + " depositados na sua conta do FGTS</small>";
      m.classList.remove("oculto");
    } else {
      m.classList.add("oculto");
    }
  }

  function botVariacao(rotulo, args) {
    var b = document.createElement("button");
    b.textContent = rotulo;
    b.onclick = function () {
      if (!window.openai || !window.openai.callTool) return;
      b.disabled = true;
      window.openai.callTool("calcular_rescisao", args)
        .then(function (r) {
          var d = r && (r.structuredContent || (r.toolOutput && r.toolOutput.structuredContent));
          if (d) render(d);
          else throw new Error("sem dados");
        })
        .catch(function () {
          var e = document.getElementById("erro");
          e.textContent = "Não foi possível recalcular aqui — peça a variação na conversa.";
          e.style.display = "block";
        })
        .finally(function () { b.disabled = false; });
    };
    document.getElementById("variacoes").appendChild(b);
  }

  var d = output();
  if (d) {
    render(d);
    // Variações reutilizam os argumentos originais, trocando só o campo alvo (D7 da spec 002)
    var base = d.args_base || {};
    botVariacao("Sem justa causa", Object.assign({}, base, { motivo: "sem_justa_causa", aviso: "indenizado" }));
    botVariacao("Pedido de demissão", Object.assign({}, base, { motivo: "pedido_demissao" }));
    botVariacao("Aviso trabalhado", Object.assign({}, base, { aviso: "trabalhado" }));
    botVariacao("Aviso indenizado", Object.assign({}, base, { aviso: "indenizado" }));
  }
})();
</script>
</body>
</html>`;

export default WIDGET_HTML;
