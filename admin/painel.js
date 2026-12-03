/* =====================================================================
   PAINEL DA JORDANA
   1. Confere a sessão (antes de qualquer coisa)
   2. Lê as tabelas, cada uma por conta própria (se uma faltar, as outras seguem)
   3. Desenha a aba escolhida no menu
   ===================================================================== */
(async function () {
  "use strict";

  /* ---------- 1. CONFERIR A SESSÃO ---------- */
  const LOGIN = "../login/";
  const sb = window.banco ? window.banco() : null;
  if (!sb) {
    document.getElementById("carregando").textContent = "Não consegui ligar com o banco. Confira a internet e recarregue a página.";
    return;
  }
  let sessao = null;
  try { const r = await sb.auth.getSession(); sessao = r.data && r.data.session; } catch (e) { sessao = null; }
  if (!sessao) { location.replace(LOGIN); return; }
  const emailLogado = String((sessao.user && sessao.user.email) || "");
  if (emailLogado.toLowerCase() !== String(window.BANCO.emailDona).toLowerCase()) {
    try { await sb.auth.signOut(); } catch (e) { /* segue pro login */ }
    location.replace(LOGIN);
    return;
  }
  sb.auth.onAuthStateChange((evento, s) => { if (evento === "SIGNED_OUT" || (evento !== "INITIAL_SESSION" && !s)) location.replace(LOGIN); });

  /* sessão conferida: agora sim o painel aparece */
  document.getElementById("carregando").remove();
  document.getElementById("app").hidden = false;
  document.getElementById("email-logado").textContent = emailLogado;

  /* ---------- AJUDANTES ---------- */
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => [...(el || document).querySelectorAll(s)];
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  /* textos da biblioteca têm <b> e <em>: deixa só essas duas marcas passarem */
  const rico = (t) => esc(t).replace(/&lt;(\/?)(b|em)&gt;/g, "<$1$2>");
  const pad = (n) => String(n).padStart(2, "0");
  const isoLocal = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const hoje = () => isoLocal(new Date());
  const paraData = (iso) => { const [a, m, d] = String(iso).slice(0, 10).split("-").map(Number); return new Date(a, m - 1, d); };
  const somaDias = (iso, n) => { const d = paraData(iso); d.setDate(d.getDate() + n); return isoLocal(d); };
  const diasEntre = (de, ate) => { const a = paraData(de), b = paraData(ate); return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5); };
  const dataValida = (iso) => typeof iso === "string" && /^\d{4}-\d{2}-\d{2}/.test(iso);
  const dataBR = (iso) => dataValida(iso) ? paraData(iso).toLocaleDateString("pt-BR") : "";
  const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
  const reais = (v) => num(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  const compara = (a, b) => String(a || "").localeCompare(String(b || ""), "pt-BR", { sensitivity: "base", numeric: true });

  const IC = {
    editar: '<svg class="ic" viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/></svg>',
    apagar: '<svg class="ic" viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    olho: '<svg class="ic" viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    olhoFechado: '<svg class="ic" viewBox="0 0 24 24"><path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.5 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7c1.8 0 3.3-.5 4.6-1.2"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>',
    alca: '<svg class="ic" viewBox="0 0 24 24"><circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/></svg>',
    estrela: '<svg class="ic" viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg>',
    mais: '<svg class="ic" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    baixar: '<svg class="ic" viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
    busca: '<svg class="ic" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>',
    whats: '<svg class="ic" viewBox="0 0 24 24" style="width:12px;height:12px"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.8z"/><path d="M9.5 9.5c.5 2 2 3.5 4 4l1-1 1.8.8c-.3 1-1 1.7-2 1.7-3 0-6.3-3.3-6.3-6.3 0-1 .7-1.7 1.7-2l.8 1.8z"/></svg>',
    esq: '<svg class="ic" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    dir: '<svg class="ic" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
    fechar: '<svg class="ic" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    descer: '<svg class="ic seta-s" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
    assistir: '<svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l6-3.5z"/></svg>'
  };

  /* ---------- AVISOS (o que faltou no banco) E RECADOS ---------- */
  const avisos = new Map();
  function avisar(chave, texto) { avisos.set(chave, texto); desenharAvisos(); }
  function desenharAvisos() {
    $("#avisos").innerHTML = [...avisos].map(([k, t]) =>
      `<div class="faixa-aviso info"><span>${esc(t)}</span><button type="button" data-fechar-aviso="${esc(k)}" aria-label="Fechar aviso">×</button></div>`).join("");
  }
  $("#avisos").addEventListener("click", (e) => {
    const b = e.target.closest("[data-fechar-aviso]");
    if (b) { avisos.delete(b.dataset.fecharAviso); desenharAvisos(); }
  });
  function recado(texto, erro) {
    const r = document.createElement("div");
    r.className = "recado" + (erro ? " erro" : "");
    r.textContent = texto;
    $("#recados").appendChild(r);
    setTimeout(() => r.remove(), erro ? 6000 : 2600);
  }

  /* traduz os erros do banco pra português simples */
  function explicarErro(e, tabela) {
    const cod = String((e && e.code) || "");
    const msg = String((e && e.message) || "");
    const m = msg.toLowerCase();
    if (cod === "PGRST205" || cod === "42P01" || m.includes("could not find the table") || (m.includes("relation") && m.includes("does not exist")))
      return { tipo: "tabela", texto: `A tabela "${tabela}" ainda não existe no banco. Rode o banco.sql no Supabase. O resto do painel continua funcionando.` };
    if (cod === "PGRST204" || cod === "42703" || (m.includes("column") && (m.includes("does not exist") || m.includes("could not find")))) {
      const achou = msg.match(/'([^']+)' column/) || msg.match(/column [a-z_]+\.([a-z_]+) does not exist/i) || msg.match(/column "([^"]+)"/i);
      return { tipo: "campo", texto: `Na tabela "${tabela}" está faltando o campo ${achou ? `"${achou[1]}"` : ""}. Rode o banco.sql de novo no Supabase. O resto continua funcionando.` };
    }
    if (cod === "42501" || m.includes("row-level security") || m.includes("permission denied") || m.includes("jwt"))
      return { tipo: "tranca", texto: "O banco recusou a mudança. Saia e entre de novo no painel." };
    if (cod === "23514" || cod === "22P02") return { tipo: "valor", texto: "O banco não aceitou um dos valores. Confira o que foi preenchido." };
    if (m.includes("fetch") || m.includes("network") || m.includes("failed to")) return { tipo: "rede", texto: "Sem conexão com a internet. Confira e tente de novo." };
    return { tipo: "outro", texto: "Não deu certo agora. Tente de novo em instantes." };
  }

  /* ---------- 2. LER E GRAVAR NO BANCO ---------- */
  const CAMPOS = {
    videos: ["titulo", "link", "nicho", "formato", "marca", "destaque", "ordem", "visivel", "exemplo"],
    marcas: ["nome", "instagram", "email", "telefone", "situacao", "obs", "ultimo_contato", "exemplo"],
    calendario: ["titulo", "marca", "tipo", "data", "status", "exemplo"],
    campanhas: ["campanha", "cliente", "tipo", "status", "qtd", "valor", "prazo", "pagamento", "ativa", "favorita", "exemplo"],
    marcados: ["chave", "marcado"],
    visitas: ["data", "pagina", "origem"],
    conteudo: ["chave", "valor"]
  };
  const tabelaOk = {};

  async function conferirCampos(tabela, linhas) {
    const esperados = CAMPOS[tabela];
    if (linhas.length) {
      const faltam = esperados.filter((c) => !(c in linhas[0]));
      if (faltam.length) avisar("campo-" + tabela, `Na tabela "${tabela}" está faltando: ${faltam.join(", ")}. Rode o banco.sql de novo no Supabase. O resto continua funcionando.`);
      return;
    }
    /* tabela vazia: pergunta direto pelos campos pra saber se algum falta */
    const { error } = await sb.from(tabela).select(esperados.join(",")).limit(1);
    if (error) { const x = explicarErro(error, tabela); if (x.tipo === "campo") avisar("campo-" + tabela, x.texto); }
  }

  async function ler(tabela, montar) {
    try {
      const todas = [];
      for (let de = 0; ; de += 1000) {          /* o Supabase entrega no máximo 1000 por vez */
        let q = sb.from(tabela).select("*");
        if (montar) q = montar(q);
        const { data, error } = await q.range(de, de + 999);
        if (error) throw error;
        todas.push(...(data || []));
        if (!data || data.length < 1000) break;
      }
      tabelaOk[tabela] = true;
      avisos.delete("ler-" + tabela);
      await conferirCampos(tabela, todas);
      return todas;
    } catch (e) {
      tabelaOk[tabela] = false;
      const x = explicarErro(e, tabela);
      avisar("ler-" + tabela, (x.tipo === "tabela" || x.tipo === "campo") ? x.texto : `Não consegui ler "${tabela}". ${x.texto}`);
      return [];
    }
  }

  async function gravar(tabela, valores, id) {
    try {
      const q = id ? sb.from(tabela).update(valores).eq("id", id).select() : sb.from(tabela).insert(valores).select();
      const { data, error } = await q;
      if (error) throw error;
      if (!data || !data.length) throw { code: "42501", message: "row-level security" };
      return data[0];
    } catch (e) {
      recado(explicarErro(e, tabela).texto, true);
      return null;
    }
  }
  async function apagar(tabela, id) {
    try {
      const { error } = await sb.from(tabela).delete().eq("id", id);
      if (error) throw error;
      return true;
    } catch (e) { recado(explicarErro(e, tabela).texto, true); return false; }
  }

  /* ---------- ESTADO ---------- */
  const E = {
    videos: [], marcas: [], calendario: [], campanhas: [], visitas: [], marcados: new Set(), conteudo: [], textosEdit: {},
    marcasUI: { busca: "", situacao: "todas" },
    calUI: { ano: new Date().getFullYear(), mes: new Date().getMonth(), filtro: "todos" },
    campUI: { filtro: "todas", busca: "", col: "prazo", dir: 1 },
    chkUI: { sub: "checklist", abertas: new Set(), estilo: "todos", revisados: new Set() }
  };
  const real = (lista) => lista.filter((x) => !x.exemplo);

  async function carregarTudo() {
    const desde = somaDias(hoje(), -13);
    const [v, m, c, p, mk, vi, ct] = await Promise.all([
      ler("videos"), ler("marcas"), ler("calendario"), ler("campanhas"), ler("marcados"),
      ler("visitas", (q) => q.gte("data", desde)), ler("conteudo")
    ]);
    E.conteudo = ct;
    E.videos = v; E.marcas = m; E.calendario = c; E.campanhas = p; E.visitas = vi;
    E.marcados = new Set(mk.filter((x) => x.marcado !== false).map((x) => x.chave));
    ordenarVideos();
  }
  const ordenarVideos = () => E.videos.sort((a, b) => num(a.ordem) - num(b.ordem) || compara(a.criado_em, b.criado_em));

  /* ---------- JANELA (formulário de adicionar e editar) ---------- */
  const janela = $("#janela");
  janela.addEventListener("click", (e) => { if (e.target === janela) janela.close(); });
  function abrirJanela(htmlCab, htmlMeio, htmlPe, larga) {
    janela.className = "janela" + (larga ? " larga" : "");
    janela.innerHTML = `<div class="cab"><h2>${htmlCab}</h2><button type="button" class="icone-btn" data-fechar aria-label="Fechar">${IC.fechar}</button></div>
      <div class="meio">${htmlMeio}</div>${htmlPe ? `<div class="pe">${htmlPe}</div>` : ""}`;
    $("[data-fechar]", janela).addEventListener("click", () => janela.close());
    if (!janela.open) janela.showModal();
  }

  /* campos: [{ nome, rotulo, tipo: text|email|tel|date|number|textarea|select|checkbox, opcoes, sugestoes, ajuda, obrigatorio, inteiro }] */
  function abrirFormulario({ titulo, campos, valores, aoSalvar, aoApagar }) {
    const v = valores || {};
    const corpo = campos.map((c, i) => {
      const id = "f-" + c.nome, val = v[c.nome];
      const classe = "campo" + (c.inteiro || c.tipo === "textarea" ? " inteiro" : "");
      if (c.tipo === "checkbox") return `<div class="${classe}"><label class="check"><input type="checkbox" id="${id}" name="${c.nome}" ${val ? "checked" : ""}> ${esc(c.rotulo)}</label>${c.ajuda ? `<span class="ajuda">${esc(c.ajuda)}</span>` : ""}</div>`;
      let campo;
      if (c.tipo === "select") campo = `<select id="${id}" name="${c.nome}">${c.opcoes.map(([ov, ot]) => `<option value="${esc(ov)}" ${String(val) === String(ov) ? "selected" : ""}>${esc(ot)}</option>`).join("")}</select>`;
      else if (c.tipo === "textarea") campo = `<textarea id="${id}" name="${c.nome}" placeholder="${esc(c.placeholder || "")}">${esc(val)}</textarea>`;
      else campo = `<input id="${id}" name="${c.nome}" type="${c.tipo || "text"}" value="${esc(c.tipo === "date" ? (dataValida(val) ? String(val).slice(0, 10) : "") : (val == null ? "" : val))}"
        ${c.tipo === "number" ? `step="${c.passo || "1"}" min="0" inputmode="decimal"` : ""} ${c.sugestoes ? `list="lista-${c.nome}"` : ""} placeholder="${esc(c.placeholder || "")}" ${c.obrigatorio ? "required" : ""}>
        ${c.sugestoes ? `<datalist id="lista-${c.nome}">${[...new Set(c.sugestoes.filter(Boolean))].map((s) => `<option value="${esc(s)}">`).join("")}</datalist>` : ""}`;
      return `<div class="${classe}"><label for="${id}">${esc(c.rotulo)}</label>${campo}${c.ajuda ? `<span class="ajuda">${esc(c.ajuda)}</span>` : ""}</div>`;
    }).join("");
    abrirJanela(esc(titulo),
      `<form id="form-janela" class="grade-form" novalidate>${corpo}<button type="submit" hidden></button></form>`,
      `${aoApagar ? `<button type="button" class="botao perigo esq" id="j-apagar">${IC.apagar} Apagar</button>` : ""}
       <button type="button" class="botao" data-fechar2>Cancelar</button>
       <button type="button" class="botao principal" id="j-salvar">Salvar</button>`);
    const form = $("#form-janela", janela);
    $("[data-fechar2]", janela).addEventListener("click", () => janela.close());
    const salvar = async () => {
      const obj = {};
      for (const c of campos) {
        const el = form.elements[c.nome];
        if (c.tipo === "checkbox") obj[c.nome] = el.checked;
        else if (c.tipo === "number") obj[c.nome] = num(String(el.value).replace(",", "."));
        else if (c.tipo === "date") obj[c.nome] = el.value || null;
        else obj[c.nome] = el.value.trim();
        if (c.obrigatorio && (obj[c.nome] === "" || obj[c.nome] == null)) { el.focus(); el.style.borderColor = "var(--vermelho)"; recado(`Preencha: ${c.rotulo}`, true); return; }
      }
      const b = $("#j-salvar", janela); b.disabled = true; b.textContent = "Salvando...";
      const deu = await aoSalvar(obj);
      if (deu) { janela.close(); recado("Salvo"); }
      else { b.disabled = false; b.textContent = "Salvar"; }
    };
    $("#j-salvar", janela).addEventListener("click", salvar);
    form.addEventListener("submit", (e) => { e.preventDefault(); salvar(); });
    if (aoApagar) $("#j-apagar", janela).addEventListener("click", async () => {
      if (!confirm("Apagar de vez? Isso não dá pra desfazer.")) return;
      if (await aoApagar()) { janela.close(); recado("Apagado"); }
    });
    const primeiro = form.querySelector("input:not([type=checkbox]),select,textarea");
    if (primeiro) setTimeout(() => primeiro.focus(), 30);
  }

  function baixarCSV(nome, cabecalho, linhas) {
    const celula = (t) => { const s = String(t == null ? "" : t); return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const texto = "﻿" + [cabecalho, ...linhas].map((l) => l.map(celula).join(";")).join("\r\n");
    const url = URL.createObjectURL(new Blob([texto], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = `${nome}-${hoje()}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /* =====================================================================
     ABA 1. PORTFÓLIO
     ===================================================================== */
  function telaPortfolio(el) {
    const dias = Array.from({ length: 14 }, (_, i) => somaDias(hoje(), i - 13));
    const porDia = Object.fromEntries(dias.map((d) => [d, 0]));
    E.visitas.forEach((v) => { const d = String(v.data || "").slice(0, 10); if (d in porDia) porDia[d]++; });
    const total = dias.reduce((t, d) => t + porDia[d], 0);
    const hojeN = porDia[hoje()] || 0;
    const maxDia = Math.max(0, ...dias.map((d) => porDia[d]));

    const origens = {};
    E.visitas.forEach((v) => { const d = String(v.data || "").slice(0, 10); if (d in porDia) { const o = v.origem || "Direto"; origens[o] = (origens[o] || 0) + 1; } });
    const listaOrigens = Object.entries(origens).sort((a, b) => b[1] - a[1]);

    const videosReais = real(E.videos);
    const noAr = videosReais.filter((v) => v.visivel !== false);
    const porNicho = {};
    noAr.forEach((v) => { const n = (v.nicho || "").trim(); if (n && n.toLowerCase() !== "destaques") porNicho[n] = (porNicho[n] || 0) + 1; });
    const nichoForte = Object.entries(porNicho).sort((a, b) => b[1] - a[1])[0];
    const topOrigem = listaOrigens[0];

    el.innerHTML = `
      <div class="faixa-numeros">
        <div><span>Visitas em 14 dias</span><strong>${total}</strong></div>
        <div><span>Visitas hoje</span><strong>${hojeN}</strong></div>
        <div><span>Vídeos no ar</span><strong>${noAr.length}</strong></div>
        <div><span>Nicho mais forte</span><strong>${nichoForte ? esc(nichoForte[0]) : "Nenhum ainda"}</strong>${nichoForte ? `<small>${plural(nichoForte[1], "vídeo no ar", "vídeos no ar")}</small>` : ""}</div>
        <div><span>De onde mais vêm</span><strong>${topOrigem ? esc(topOrigem[0]) : "Sem visitas ainda"}</strong>${topOrigem && total ? `<small>${Math.round((topOrigem[1] / total) * 100)}% das visitas</small>` : ""}</div>
      </div>
      <div class="duas-colunas bloco-grafico">
        <section class="cartao">
          <h2>Visitas nos últimos 14 dias</h2>
          ${total === 0
            ? `<p class="vazio">Ainda não tem nenhuma visita registrada. Quando alguém abrir o seu portfólio, cada um dos últimos 14 dias ganha uma barra aqui, e você vê quais dias tiveram mais movimento.</p>`
            : `<div class="barras" role="img" aria-label="Visitas por dia nos últimos 14 dias">${dias.map((d) => {
                const n = porDia[d], alt = maxDia ? Math.max(2, Math.round((n / maxDia) * 100)) : 2;
                return `<div class="col ${d === hoje() ? "hoje" : ""}" title="${dataBR(d)}: ${plural(n, "visita", "visitas")}">
                  <span class="valor">${n || ""}</span><div class="barra ${n ? "" : "zero"}" style="height:${alt}%"></div>
                  <span class="dia">${d === hoje() ? "hoje" : paraData(d).getDate() + "/" + (paraData(d).getMonth() + 1)}</span></div>`;
              }).join("")}</div>`}
        </section>
        <section class="cartao">
          <h2>Por onde chegaram</h2>
          ${listaOrigens.length === 0
            ? `<p class="vazio">Quando as pessoas começarem a visitar, aqui aparece por onde elas chegaram: Instagram, WhatsApp, Google ou link direto.</p>`
            : `<ul class="limpa lista-origem">${listaOrigens.map(([o, n]) => `<li><span>${esc(o)}</span><b>${n}</b><span class="trilho"><i style="width:${Math.round((n / listaOrigens[0][1]) * 100)}%"></i></span></li>`).join("")}</ul>`}
        </section>
      </div>
      <section class="cartao">
        <div class="cartao-topo">
          <h2>Meus vídeos <span class="pilula cinza">${videosReais.length}</span></h2>
          <button type="button" class="botao principal" id="add-video">${IC.mais} Adicionar vídeo</button>
        </div>
        <p class="ajuda" style="font-size:12px;color:var(--apagado);margin-bottom:10px">A ordem desta lista é a ordem do site. Arraste pela alcinha pra mudar. O olhinho mostra ou esconde do site na hora.</p>
        ${tabelaOk.videos === false ? `<p class="vazio">A tabela de vídeos não abriu. Veja o aviso lá em cima.</p>` : `
        <div class="tabela-wrap"><table class="tabela" id="tabela-videos">
          <thead><tr><th style="width:34px"></th><th>Título</th><th>Nicho</th><th>Formato</th><th>Marca</th><th>Destaque</th><th class="acoes"></th></tr></thead>
          <tbody>${E.videos.length ? E.videos.map(linhaVideo).join("") : `<tr><td colspan="7" class="vazio">Nenhum vídeo ainda. Clique em "Adicionar vídeo".</td></tr>`}</tbody>
        </table></div>`}
      </section>`;

    $("#add-video", el).addEventListener("click", () => formVideo());
    const tbody = $("#tabela-videos tbody", el);
    if (tbody) {
      tbody.addEventListener("click", async (e) => {
        const tr = e.target.closest("tr[data-id]"); if (!tr) return;
        const v = E.videos.find((x) => x.id === tr.dataset.id); if (!v) return;
        if (e.target.closest(".alca")) return;
        if (e.target.closest("[data-olho]")) {
          const salvo = await gravar("videos", { visivel: v.visivel === false }, v.id);
          if (salvo) { Object.assign(v, salvo); recado(salvo.visivel ? "Agora aparece no site" : "Escondido do site"); desenhar(); }
          return;
        }
        if (e.target.closest("[data-apagar]")) {
          if (!confirm(`Apagar o vídeo "${v.titulo}"? Isso não dá pra desfazer.`)) return;
          if (await apagar("videos", v.id)) { E.videos = E.videos.filter((x) => x !== v); recado("Apagado"); desenhar(); }
          return;
        }
        formVideo(v);
      });
      ligarArraste(tbody);
    }
  }

  function linhaVideo(v) {
    const visivel = v.visivel !== false;
    return `<tr data-id="${esc(v.id)}" class="clicavel ${visivel ? "" : "escondido"}">
      <td><button type="button" class="alca" aria-label="Arrastar pra mudar a ordem de ${esc(v.titulo)}" title="Arraste pra mudar a ordem">${IC.alca}</button></td>
      <td class="corta" title="${esc(v.link)}"><b>${esc(v.titulo || "Sem título")}</b> ${v.exemplo ? '<span class="pilula exemplo">exemplo</span>' : ""}<br><small class="apagada">${esc(v.link)}</small></td>
      <td>${esc(v.nicho)}</td><td>${esc(v.formato)}</td><td>${esc(v.marca)}</td>
      <td>${v.destaque ? `<span class="pilula caramelo">${esc(v.destaque)}</span>` : ""}</td>
      <td class="acoes">
        <button type="button" class="icone-btn" data-olho aria-label="${visivel ? "Esconder do site" : "Mostrar no site"}" title="${visivel ? "Aparece no site. Clique pra esconder" : "Escondido. Clique pra mostrar no site"}">${visivel ? IC.olho : IC.olhoFechado}</button>
        <button type="button" class="icone-btn" aria-label="Editar" title="Editar">${IC.editar}</button>
        <button type="button" class="icone-btn" data-apagar aria-label="Apagar" title="Apagar">${IC.apagar}</button>
      </td></tr>`;
  }

  function formVideo(v) {
    const nichos = E.videos.map((x) => x.nicho).concat(["Destaques"]);
    abrirFormulario({
      titulo: v ? "Editar vídeo" : "Adicionar vídeo",
      valores: v || { visivel: true },
      campos: [
        { nome: "titulo", rotulo: "Título", obrigatorio: true, inteiro: true },
        { nome: "link", rotulo: "Link do vídeo", inteiro: true, placeholder: "videos/nome-do-arquivo.mp4",
          ajuda: "Pra tocar dentro do site: videos/nome-do-arquivo.mp4 (o vídeo e a capa .webp com o mesmo nome ficam na pasta videos). Link do Instagram, TikTok ou YouTube também funciona: abre numa aba nova." },
        { nome: "nicho", rotulo: "Nicho", sugestoes: nichos, ajuda: "Escreva \"Destaques\" pra aparecer só na faixa de destaques." },
        { nome: "formato", rotulo: "Formato", sugestoes: E.videos.map((x) => x.formato) },
        { nome: "marca", rotulo: "Marca", sugestoes: E.marcas.map((x) => x.nome) },
        { nome: "destaque", rotulo: "Destaque", placeholder: "2,4M views", ajuda: "Preenchido, o vídeo entra na faixa de destaques do site." },
        { nome: "visivel", rotulo: "Aparece no site", tipo: "checkbox", inteiro: true }
      ],
      aoSalvar: async (obj) => {
        if (!v) obj.ordem = E.videos.reduce((m, x) => Math.max(m, num(x.ordem)), 0) + 10;
        const salvo = await gravar("videos", obj, v && v.id);
        if (!salvo) return false;
        if (v) Object.assign(v, salvo); else E.videos.push(salvo);
        ordenarVideos(); desenhar();
        return true;
      },
      aoApagar: v ? async () => { const ok = await apagar("videos", v.id); if (ok) { E.videos = E.videos.filter((x) => x !== v); desenhar(); } return ok; } : null
    });
  }

  /* arrastar pela alcinha (funciona com mouse e com o dedo) */
  function ligarArraste(tbody) {
    tbody.addEventListener("pointerdown", (e) => {
      const alca = e.target.closest(".alca"); if (!alca) return;
      e.preventDefault();
      const linha = alca.closest("tr");
      linha.classList.add("arrastando");
      try { alca.setPointerCapture(e.pointerId); } catch (x) { /* ok */ }
      const ordemAntes = $$("tr[data-id]", tbody).map((r) => r.dataset.id).join();
      const mover = (ev) => {
        if (ev.clientY < 70) window.scrollBy(0, -14);
        else if (ev.clientY > innerHeight - 70) window.scrollBy(0, 14);
        const outras = $$("tr[data-id]", tbody).filter((r) => r !== linha);
        const depois = outras.find((r) => { const b = r.getBoundingClientRect(); return ev.clientY < b.top + b.height / 2; });
        if (depois) { if (linha.nextElementSibling !== depois) tbody.insertBefore(linha, depois); }
        else if (tbody.lastElementChild !== linha) tbody.appendChild(linha);
      };
      const soltar = () => {
        window.removeEventListener("pointermove", mover);
        window.removeEventListener("pointerup", soltar);
        window.removeEventListener("pointercancel", soltar);
        linha.classList.remove("arrastando");
        const ids = $$("tr[data-id]", tbody).map((r) => r.dataset.id);
        if (ids.join() !== ordemAntes) salvarOrdem(ids);
      };
      window.addEventListener("pointermove", mover);
      window.addEventListener("pointerup", soltar);
      window.addEventListener("pointercancel", soltar);
    });
    /* pelo teclado: setas pra cima e pra baixo na alcinha */
    tbody.addEventListener("keydown", (e) => {
      const alca = e.target.closest(".alca"); if (!alca || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
      e.preventDefault();
      const linha = alca.closest("tr");
      const vizinha = e.key === "ArrowUp" ? linha.previousElementSibling : linha.nextElementSibling;
      if (!vizinha) return;
      if (e.key === "ArrowUp") tbody.insertBefore(linha, vizinha); else tbody.insertBefore(vizinha, linha);
      alca.focus();
      salvarOrdem($$("tr[data-id]", tbody).map((r) => r.dataset.id));
    });
  }
  let filaOrdem = Promise.resolve();
  function salvarOrdem(ids) {
    filaOrdem = filaOrdem.then(async () => {
      const mudancas = [];
      ids.forEach((id, i) => {
        const v = E.videos.find((x) => x.id === id);
        const nova = (i + 1) * 10;
        if (v && num(v.ordem) !== nova) { v.ordem = nova; mudancas.push(sb.from("videos").update({ ordem: nova }).eq("id", id)); }
      });
      if (!mudancas.length) return;
      const res = await Promise.all(mudancas);
      const falha = res.find((r) => r.error);
      if (falha) { recado(explicarErro(falha.error, "videos").texto, true); E.videos = await ler("videos"); }
      else recado("Ordem salva. O site já mostra assim.");
      ordenarVideos();
      if (E.aba === "portfolio") desenhar();
    });
  }

  /* =====================================================================
     ABA 2. MARCAS
     ===================================================================== */
  const SITUACOES = [["lead", "Lead", "azul"], ["conversando", "Conversando", "amarelo"], ["cliente", "Cliente", "verde"], ["parada", "Parada", "cinza"]];
  const situacao = (s) => SITUACOES.find((x) => x[0] === s) || [s, s || "Sem situação", "cinza"];
  const linkWhats = (tel) => { let d = String(tel || "").replace(/\D/g, ""); if (d.length === 10 || d.length === 11) d = "55" + d; return d.length >= 12 ? `https://wa.me/${d}` : ""; };
  const arroba = (ig) => String(ig || "").trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/[/?#].*$/, "");

  function telaMarcas(el) {
    const base = real(E.marcas);
    const conta = (s) => base.filter((m) => m.situacao === s).length;
    el.innerHTML = `
      <div class="ferramentas">
        <label class="busca">${IC.busca}<input type="search" id="busca-marcas" placeholder="Buscar por nome, @ ou e-mail" value="${esc(E.marcasUI.busca)}" aria-label="Buscar marca"></label>
        <div class="chips" id="chips-situacao">
          <button type="button" class="chip ${E.marcasUI.situacao === "todas" ? "ativo" : ""}" data-sit="todas">Todas<small>${base.length}</small></button>
          ${SITUACOES.map(([v, t]) => `<button type="button" class="chip ${E.marcasUI.situacao === v ? "ativo" : ""}" data-sit="${v}">${t}<small>${conta(v)}</small></button>`).join("")}
        </div>
        <span class="espaco"></span>
        <button type="button" class="botao" id="baixar-marcas">${IC.baixar} Baixar CSV</button>
        <button type="button" class="botao principal" id="add-marca">${IC.mais} Adicionar marca</button>
      </div>
      <div class="tabela-wrap"><table class="tabela">
        <thead><tr><th>Marca</th><th>Instagram</th><th>E-mail</th><th>Telefone</th><th>Situação</th><th>Observação</th><th>Último contato</th></tr></thead>
        <tbody id="corpo-marcas"></tbody>
      </table></div>`;
    desenharMarcas();
    $("#busca-marcas", el).addEventListener("input", (e) => { E.marcasUI.busca = e.target.value; desenharMarcas(); });
    $("#chips-situacao", el).addEventListener("click", (e) => {
      const b = e.target.closest("[data-sit]"); if (!b) return;
      E.marcasUI.situacao = b.dataset.sit;
      $$(".chip", e.currentTarget).forEach((c) => c.classList.toggle("ativo", c === b));
      desenharMarcas();
    });
    $("#add-marca", el).addEventListener("click", () => formMarca());
    $("#baixar-marcas", el).addEventListener("click", () => {
      baixarCSV("marcas", ["Marca", "Instagram", "E-mail", "Telefone", "Situação", "Observação", "Último contato"],
        real(E.marcas).map((m) => [m.nome, m.instagram, m.email, m.telefone, situacao(m.situacao)[1], m.obs, dataBR(m.ultimo_contato)]));
    });
    $("#corpo-marcas", el).addEventListener("click", (e) => {
      if (e.target.closest("a")) return;
      const tr = e.target.closest("tr[data-id]"); if (!tr) return;
      const m = E.marcas.find((x) => x.id === tr.dataset.id); if (m) formMarca(m);
    });
  }
  function desenharMarcas() {
    const corpo = $("#corpo-marcas"); if (!corpo) return;
    if (tabelaOk.marcas === false) { corpo.innerHTML = `<tr><td colspan="7" class="vazio">A tabela de marcas não abriu. Veja o aviso lá em cima.</td></tr>`; return; }
    const termo = E.marcasUI.busca.trim().toLowerCase();
    const lista = E.marcas
      .filter((m) => E.marcasUI.situacao === "todas" || m.situacao === E.marcasUI.situacao)
      .filter((m) => !termo || [m.nome, m.instagram, m.email].some((t) => String(t || "").toLowerCase().includes(termo)))
      .sort((a, b) => compara(b.criado_em, a.criado_em));
    if (!lista.length) { corpo.innerHTML = `<tr><td colspan="7" class="vazio">${E.marcas.length ? "Nenhuma marca com esse filtro." : "Nenhuma marca ainda. Clique em \"Adicionar marca\"."}</td></tr>`; return; }
    corpo.innerHTML = lista.map((m) => {
      const [, sitTexto, sitCor] = situacao(m.situacao);
      const ig = arroba(m.instagram), wa = linkWhats(m.telefone);
      return `<tr data-id="${esc(m.id)}" class="clicavel">
        <td><b>${esc(m.nome || "Sem nome")}</b> ${m.exemplo ? '<span class="pilula exemplo">exemplo</span>' : ""}</td>
        <td>${ig ? `<a class="link-ig" href="https://www.instagram.com/${encodeURIComponent(ig)}/" target="_blank" rel="noopener">@${esc(ig)}</a>` : ""}</td>
        <td class="corta">${m.email ? `<a class="link-ig" href="mailto:${esc(m.email)}">${esc(m.email)}</a>` : ""}</td>
        <td style="white-space:nowrap">${esc(m.telefone)}${wa ? `<a class="mini-acao" href="${wa}" target="_blank" rel="noopener" title="Abrir no WhatsApp">${IC.whats} WhatsApp</a>` : ""}</td>
        <td><span class="pilula ${sitCor}"><i class="bolinha"></i>${esc(sitTexto)}</span></td>
        <td class="corta" title="${esc(m.obs)}">${esc(m.obs)}</td>
        <td style="white-space:nowrap">${dataBR(m.ultimo_contato)}</td></tr>`;
    }).join("");
  }
  function formMarca(m) {
    abrirFormulario({
      titulo: m ? "Editar marca" : "Adicionar marca",
      valores: m || { situacao: "lead", ultimo_contato: hoje() },
      campos: [
        { nome: "nome", rotulo: "Marca", obrigatorio: true, inteiro: true },
        { nome: "instagram", rotulo: "Instagram", placeholder: "@perfil" },
        { nome: "email", rotulo: "E-mail", tipo: "email" },
        { nome: "telefone", rotulo: "Telefone", tipo: "tel", placeholder: "(35) 90000-0000" },
        { nome: "situacao", rotulo: "Situação", tipo: "select", opcoes: SITUACOES.map(([v, t]) => [v, t]) },
        { nome: "ultimo_contato", rotulo: "Último contato", tipo: "date" },
        { nome: "obs", rotulo: "Observação", tipo: "textarea" }
      ],
      aoSalvar: async (obj) => {
        const salvo = await gravar("marcas", obj, m && m.id);
        if (!salvo) return false;
        if (m) Object.assign(m, salvo); else E.marcas.push(salvo);
        desenhar(); return true;
      },
      aoApagar: m ? async () => { const ok = await apagar("marcas", m.id); if (ok) { E.marcas = E.marcas.filter((x) => x !== m); desenhar(); } return ok; } : null
    });
  }

  /* =====================================================================
     ABA 3. CALENDÁRIO
     ===================================================================== */
  const TIPOS_CAL = [["gravar", "Gravar"], ["editar", "Editar"], ["postar", "Postar"]];
  const STATUS = ["Briefing", "Roteiro", "Aprovação Roteiro", "Gravação", "Edição", "Aprovado", "Entregue"];

  /* junta o que está no calendário com os prazos das campanhas */
  function itensDoCalendario() {
    const f = E.calUI.filtro;
    const itens = [];
    if (f !== "prazo") E.calendario.forEach((c) => {
      if (!dataValida(c.data)) return;
      if (f !== "todos" && c.tipo !== f) return;
      itens.push({ origem: "cal", ref: c, data: c.data.slice(0, 10), tipo: c.tipo || "gravar", titulo: c.titulo, marca: c.marca, feito: c.status === "feito" });
    });
    if (f === "todos" || f === "prazo") E.campanhas.forEach((p) => {
      if (!dataValida(p.prazo)) return;
      itens.push({ origem: "camp", ref: p, data: p.prazo.slice(0, 10), tipo: "prazo", titulo: "Prazo: " + (p.campanha || "campanha"), marca: p.cliente, feito: p.status === "Entregue" });
    });
    return itens;
  }
  function itemHTML(it, i) {
    return `<button type="button" class="item ${esc(it.tipo)} ${it.feito ? "feito" : ""}" data-item="${i}" title="${esc(it.titulo)}${it.marca ? " · " + esc(it.marca) : ""}"><i class="bolinha"></i><span>${esc(it.titulo || "Sem título")}</span></button>`;
  }

  function telaCalendario(el) {
    const { ano, mes, filtro } = E.calUI;
    const primeiro = new Date(ano, mes, 1);
    const recuo = (primeiro.getDay() + 6) % 7;            /* semana começa na segunda */
    const diasNoMes = new Date(ano, mes + 1, 0).getDate();
    const celulas = Math.ceil((recuo + diasNoMes) / 7) * 7;
    const inicio = isoLocal(new Date(ano, mes, 1 - recuo));
    const itens = itensDoCalendario();
    const porDia = {};
    itens.forEach((it, i) => { it.i = i; (porDia[it.data] = porDia[it.data] || []).push(it); });
    Object.values(porDia).forEach((l) => l.sort((a, b) => Number(a.feito) - Number(b.feito)));
    const nomeMes = primeiro.toLocaleDateString("pt-BR", { month: "long" }).replace(/^./, (c) => c.toUpperCase()) + " de " + ano;

    let grade = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"].map((d) => `<div class="semana">${d}</div>`).join("");
    for (let k = 0; k < celulas; k++) {
      const d = somaDias(inicio, k), dt = paraData(d);
      const doDia = porDia[d] || [];
      grade += `<div class="cal-dia ${dt.getMonth() !== mes ? "fora" : ""} ${d === hoje() ? "hoje" : ""}" data-dia="${d}">
        <span class="num-dia">${dt.getDate()}</span>
        <button type="button" class="mais-dia" data-novo="${d}" aria-label="Adicionar em ${dataBR(d)}">${IC.mais}</button>
        ${doDia.slice(0, 3).map((it) => itemHTML(it, it.i)).join("")}
        ${doDia.length > 3 ? `<button type="button" class="mais-itens" data-ver-dia="${d}">+${doDia.length - 3} mais</button>` : ""}
      </div>`;
    }

    /* ficou pra trás */
    const h = hoje();
    const atrasados = [
      ...E.calendario.filter((c) => dataValida(c.data) && c.data.slice(0, 10) < h && c.status !== "feito")
        .map((c) => ({ origem: "cal", ref: c, data: c.data.slice(0, 10), tipo: c.tipo, titulo: c.titulo, marca: c.marca })),
      ...E.campanhas.filter((p) => dataValida(p.prazo) && p.prazo.slice(0, 10) < h && p.status !== "Entregue" && p.ativa !== false)
        .map((p) => ({ origem: "camp", ref: p, data: p.prazo.slice(0, 10), tipo: "prazo", titulo: "Prazo: " + (p.campanha || "campanha"), marca: p.cliente }))
    ].sort((a, b) => compara(a.data, b.data));
    const rotTipo = { gravar: ["Gravar", "rosa"], editar: ["Editar", "azul"], postar: ["Postar", "verde"], prazo: ["Prazo", "caramelo"] };

    el.innerHTML = `
      <div class="cal-barra">
        <button type="button" class="icone-btn" id="mes-ant" aria-label="Mês anterior">${IC.esq}</button>
        <span class="mes">${esc(nomeMes)}</span>
        <button type="button" class="icone-btn" id="mes-prox" aria-label="Próximo mês">${IC.dir}</button>
        <button type="button" class="botao mini" id="este-mes">Este mês</button>
        <span class="espaco" style="flex:1"></span>
        <div class="chips" id="filtro-cal">
          ${[["todos", "Todos"], ...TIPOS_CAL, ["prazo", "Prazos"]].map(([v, t]) => `<button type="button" class="chip ${filtro === v ? "ativo" : ""}" data-filtro="${v}">${t}</button>`).join("")}
        </div>
        <button type="button" class="botao principal" id="add-cal">${IC.mais} Adicionar</button>
      </div>
      ${tabelaOk.calendario === false ? `<div class="faixa-aviso info">A tabela do calendário não abriu, então aparecem só os prazos das campanhas.</div>` : ""}
      <div class="cal-grade" id="grade-cal">${grade}</div>
      <div class="legenda-cal">
        <span><i style="background:var(--rosa)"></i>Gravar</span><span><i style="background:var(--azul)"></i>Editar</span>
        <span><i style="background:var(--verde)"></i>Postar</span><span><i style="background:var(--caramelo);border-radius:2px"></i>Prazo de campanha (vem da aba Campanhas)</span>
      </div>
      <section class="cartao" style="margin-top:16px">
        <h2>Ficou pra trás</h2>
        ${atrasados.length ? `<ul class="limpa atrasados">${atrasados.map((a, k) => {
          const dias = diasEntre(a.data, h), [rt, rc] = rotTipo[a.tipo] || ["Item", "cinza"];
          return `<li><span class="pilula ${rc}">${rt}</span><span class="titulo"><b>${esc(a.titulo || "Sem título")}</b>${a.marca ? ` <span class="apagada">· ${esc(a.marca)}</span>` : ""}</span>
            <span class="pilula vermelho">há ${plural(dias, "dia", "dias")}</span>
            ${a.origem === "cal" ? `<button type="button" class="botao mini" data-feito="${k}">Marcar feito</button>` : `<button type="button" class="botao mini" data-abrir-atraso="${k}">Abrir</button>`}</li>`;
        }).join("")}</ul>` : `<p class="vazio">Nada atrasado. Tudo em dia!</p>`}
      </section>`;

    const mudarMes = (n) => { const d = new Date(E.calUI.ano, E.calUI.mes + n, 1); E.calUI.ano = d.getFullYear(); E.calUI.mes = d.getMonth(); desenhar(); };
    $("#mes-ant", el).addEventListener("click", () => mudarMes(-1));
    $("#mes-prox", el).addEventListener("click", () => mudarMes(1));
    $("#este-mes", el).addEventListener("click", () => { const d = new Date(); E.calUI.ano = d.getFullYear(); E.calUI.mes = d.getMonth(); desenhar(); });
    $("#filtro-cal", el).addEventListener("click", (e) => { const b = e.target.closest("[data-filtro]"); if (b) { E.calUI.filtro = b.dataset.filtro; desenhar(); } });
    $("#add-cal", el).addEventListener("click", () => formCal(null, hoje()));
    $("#grade-cal", el).addEventListener("click", (e) => {
      const it = e.target.closest("[data-item]");
      if (it) { abrirItem(itens[Number(it.dataset.item)]); return; }
      const ver = e.target.closest("[data-ver-dia]");
      if (ver) { verDia(ver.dataset.verDia); return; }
      const novo = e.target.closest("[data-novo]");
      if (novo) { formCal(null, novo.dataset.novo); return; }
      const dia = e.target.closest("[data-dia]");
      if (dia) formCal(null, dia.dataset.dia);
    });
    el.querySelector(".atrasados") && el.querySelector(".atrasados").addEventListener("click", async (e) => {
      const f = e.target.closest("[data-feito]");
      if (f) { const a = atrasados[Number(f.dataset.feito)]; await marcarFeito(a.ref, true); return; }
      const ab = e.target.closest("[data-abrir-atraso]");
      if (ab) abrirItem(atrasados[Number(ab.dataset.abrirAtraso)]);
    });
  }
  function abrirItem(it) {
    if (!it) return;
    if (it.origem === "camp") formCampanha(it.ref);
    else formCal(it.ref);
  }
  async function marcarFeito(c, feito) {
    const salvo = await gravar("calendario", { status: feito ? "feito" : "a fazer" }, c.id);
    if (salvo) { Object.assign(c, salvo); recado(feito ? "Marcado como feito" : "Voltou pra a fazer"); desenhar(); }
    return !!salvo;
  }
  function verDia(d) {
    const doDia = itensDoCalendario().filter((it) => it.data === d).sort((a, b) => Number(a.feito) - Number(b.feito));
    abrirJanela(esc(paraData(d).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })),
      doDia.length ? `<ul class="limpa atrasados">${doDia.map((it, k) => `<li>
        ${it.origem === "cal" ? `<input type="checkbox" data-check-dia="${k}" ${it.feito ? "checked" : ""} aria-label="Feito" style="accent-color:var(--caramelo);width:16px;height:16px">` : ""}
        <span class="titulo"><button type="button" class="item ${esc(it.tipo)} ${it.feito ? "feito" : ""}" data-abrir-dia="${k}"><i class="bolinha"></i><span>${esc(it.titulo || "Sem título")}${it.marca ? " · " + esc(it.marca) : ""}</span></button></span></li>`).join("")}</ul>`
        : `<p class="vazio">Nada neste dia.</p>`,
      `<button type="button" class="botao principal" id="add-no-dia">${IC.mais} Adicionar neste dia</button>`);
    $("#add-no-dia", janela).addEventListener("click", () => formCal(null, d));
    $(".meio", janela).addEventListener("click", async (e) => {
      const ch = e.target.closest("[data-check-dia]");
      if (ch) { const ok = await marcarFeito(doDia[Number(ch.dataset.checkDia)].ref, ch.checked); if (ok) verDia(d); else ch.checked = !ch.checked; return; }
      const ab = e.target.closest("[data-abrir-dia]");
      if (ab) abrirItem(doDia[Number(ab.dataset.abrirDia)]);
    });
  }
  function formCal(c, data) {
    abrirFormulario({
      titulo: c ? "Editar no calendário" : "Adicionar no calendário",
      valores: c || { tipo: "gravar", status: "a fazer", data },
      campos: [
        { nome: "titulo", rotulo: "O que é", obrigatorio: true, inteiro: true },
        { nome: "marca", rotulo: "Marca", sugestoes: E.marcas.map((x) => x.nome).concat(E.campanhas.map((x) => x.cliente)) },
        { nome: "tipo", rotulo: "Tipo", tipo: "select", opcoes: TIPOS_CAL },
        { nome: "data", rotulo: "Data", tipo: "date", obrigatorio: true },
        { nome: "status", rotulo: "Status", tipo: "select", opcoes: [["a fazer", "A fazer"], ["feito", "Feito"]] }
      ],
      aoSalvar: async (obj) => {
        const salvo = await gravar("calendario", obj, c && c.id);
        if (!salvo) return false;
        if (c) Object.assign(c, salvo); else E.calendario.push(salvo);
        desenhar(); return true;
      },
      aoApagar: c ? async () => { const ok = await apagar("calendario", c.id); if (ok) { E.calendario = E.calendario.filter((x) => x !== c); desenhar(); } return ok; } : null
    });
  }

  /* =====================================================================
     ABA 4. CAMPANHAS
     ===================================================================== */
  const COR_STATUS = { "Briefing": "cinza", "Roteiro": "azul", "Aprovação Roteiro": "amarelo", "Gravação": "rosa", "Edição": "caramelo", "Aprovado": "verde", "Entregue": "verde" };
  const COLUNAS = [
    ["favorita", "", (a, b) => Number(!!b.favorita) - Number(!!a.favorita)],
    ["campanha", "Campanha", (a, b) => compara(a.campanha, b.campanha)],
    ["cliente", "Cliente", (a, b) => compara(a.cliente, b.cliente)],
    ["tipo", "Tipo", (a, b) => compara(a.tipo, b.tipo)],
    ["status", "Status", (a, b) => posStatus(a.status) - posStatus(b.status)],
    ["qtd", "Qtd", (a, b) => num(a.qtd) - num(b.qtd)],
    ["valor", "Valor", (a, b) => num(a.valor) - num(b.valor)],
    ["prazo", "Prazo", null],
    ["pagamento", "Pagamento", (a, b) => Number(a.pagamento === "pago") - Number(b.pagamento === "pago")]
  ];
  function posStatus(s) { const i = STATUS.indexOf(s); return i < 0 ? STATUS.length : i; }

  function avisoPrazo(p) {
    if (!dataValida(p.prazo) || p.status === "Entregue") return "";
    const d = diasEntre(hoje(), p.prazo);
    if (d < 0) return `<span class="pilula vermelho">atrasado ${plural(-d, "dia", "dias")}</span>`;
    if (d === 0) return `<span class="pilula amarelo">vence hoje</span>`;
    if (d === 1) return `<span class="pilula amarelo">vence amanhã</span>`;
    if (d <= 3) return `<span class="pilula amarelo">vence em ${d} dias</span>`;
    return "";
  }

  function telaCampanhas(el) {
    const base = real(E.campanhas);
    const valorTotal = base.reduce((t, p) => t + num(p.valor), 0);
    const videosTotal = base.reduce((t, p) => t + num(p.qtd), 0);
    const ticket = videosTotal > 0 ? valorTotal / videosTotal : 0;
    const aReceber = base.filter((p) => p.pagamento !== "pago").reduce((t, p) => t + num(p.valor), 0);
    const recebido = base.filter((p) => p.pagamento === "pago").reduce((t, p) => t + num(p.valor), 0);
    const ui = E.campUI;
    el.innerHTML = `
      <div class="faixa-numeros">
        <div><span>Campanhas</span><strong>${base.length}</strong></div>
        <div><span>Ativas</span><strong>${base.filter((p) => p.ativa !== false).length}</strong></div>
        <div><span>Valor total</span><strong>${reais(valorTotal)}</strong><small>ticket médio por vídeo: ${reais(ticket)}</small></div>
        <div><span>A receber</span><strong>${reais(aReceber)}</strong><small>já recebido: ${reais(recebido)}</small></div>
      </div>
      <div class="ferramentas">
        <div class="chips" id="filtro-camp">
          ${[["todas", "Todas"], ["ativas", "Ativas"], ["finalizadas", "Finalizadas"]].map(([v, t]) => `<button type="button" class="chip ${ui.filtro === v ? "ativo" : ""}" data-f="${v}">${t}</button>`).join("")}
        </div>
        <label class="busca">${IC.busca}<input type="search" id="busca-camp" placeholder="Buscar campanha ou cliente" value="${esc(ui.busca)}" aria-label="Buscar campanha"></label>
        <span class="espaco"></span>
        <button type="button" class="botao" id="baixar-camp">${IC.baixar} Baixar CSV</button>
        <button type="button" class="botao principal" id="add-camp">${IC.mais} Adicionar campanha</button>
      </div>
      <div class="tabela-wrap"><table class="tabela">
        <thead><tr id="cab-camp"></tr></thead>
        <tbody id="corpo-camp"></tbody>
      </table></div>`;
    desenharCampanhas();
    $("#filtro-camp", el).addEventListener("click", (e) => {
      const b = e.target.closest("[data-f]"); if (!b) return;
      ui.filtro = b.dataset.f; $$(".chip", e.currentTarget).forEach((c) => c.classList.toggle("ativo", c === b)); desenharCampanhas();
    });
    $("#busca-camp", el).addEventListener("input", (e) => { ui.busca = e.target.value; desenharCampanhas(); });
    $("#add-camp", el).addEventListener("click", () => formCampanha());
    $("#baixar-camp", el).addEventListener("click", () => {
      baixarCSV("campanhas", ["Favorita", "Campanha", "Cliente", "Tipo", "Status", "Qtd", "Valor", "Prazo", "Pagamento", "Ativa"],
        listaCampanhas().filter((p) => !p.exemplo).map((p) => [p.favorita ? "sim" : "", p.campanha, p.cliente, p.tipo, p.status, num(p.qtd), num(p.valor).toFixed(2).replace(".", ","), dataBR(p.prazo), p.pagamento, p.ativa === false ? "não" : "sim"]));
    });
    $("#cab-camp", el).addEventListener("click", (e) => {
      const th = e.target.closest("th[data-col]"); if (!th) return;
      if (ui.col === th.dataset.col) ui.dir *= -1; else { ui.col = th.dataset.col; ui.dir = 1; }
      desenharCampanhas();
    });
    $("#cab-camp", el).addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.closest("th[data-col]")) { e.preventDefault(); e.target.click(); } });
    $("#corpo-camp", el).addEventListener("click", async (e) => {
      const tr = e.target.closest("tr[data-id]"); if (!tr) return;
      const p = E.campanhas.find((x) => x.id === tr.dataset.id); if (!p) return;
      if (e.target.closest("[data-estrela]")) {
        const salvo = await gravar("campanhas", { favorita: !p.favorita }, p.id);
        if (salvo) { Object.assign(p, salvo); desenharCampanhas(); }
        return;
      }
      formCampanha(p);
    });
  }
    function listaCampanhas() {
    const ui = E.campUI, termo = ui.busca.trim().toLowerCase();
    const col = COLUNAS.find((c) => c[0] === ui.col) || COLUNAS[7];
    const lista = E.campanhas
      .filter((p) => ui.filtro === "todas" || (ui.filtro === "ativas" ? p.ativa !== false : p.ativa === false))
      .filter((p) => !termo || [p.campanha, p.cliente].some((t) => String(t || "").toLowerCase().includes(termo)));
    if (col[0] === "prazo") {
      /* sem prazo vai sempre pro fim, nos dois sentidos */
      lista.sort((a, b) => {
        const ta = dataValida(a.prazo), tb = dataValida(b.prazo);
        if (!ta || !tb) return Number(ta === false) - Number(tb === false);
        return compara(a.prazo, b.prazo) * ui.dir;
      });
    } else lista.sort((a, b) => col[2](a, b) * ui.dir || compara(a.campanha, b.campanha));
    return lista;
  }
  function desenharCampanhas() {
    const ui = E.campUI;
    const cab = $("#cab-camp"), corpo = $("#corpo-camp"); if (!cab || !corpo) return;
    cab.innerHTML = COLUNAS.map(([k, t]) => {
      const ativa = ui.col === k;
      const seta = ativa ? (ui.dir === 1 ? "↑" : "↓") : "↕";
      const nome = k === "favorita" ? "Favoritas" : t;
      return `<th class="ordena ${ativa ? "ativa" : ""} ${["qtd", "valor"].includes(k) ? "num" : ""}" data-col="${k}" tabindex="0" aria-sort="${ativa ? (ui.dir === 1 ? "ascending" : "descending") : "none"}" title="Ordenar por ${esc(nome.toLowerCase())}">${k === "favorita" ? '<span aria-hidden="true">★</span>' : esc(t)}<span class="seta" aria-hidden="true">${seta}</span></th>`;
    }).join("");
    if (tabelaOk.campanhas === false) { corpo.innerHTML = `<tr><td colspan="9" class="vazio">A tabela de campanhas não abriu. Veja o aviso lá em cima.</td></tr>`; return; }
    const lista = listaCampanhas();
    if (!lista.length) { corpo.innerHTML = `<tr><td colspan="9" class="vazio">${E.campanhas.length ? "Nenhuma campanha com esse filtro." : "Nenhuma campanha ainda. Clique em \"Adicionar campanha\"."}</td></tr>`; return; }
    corpo.innerHTML = lista.map((p) => `<tr data-id="${esc(p.id)}" class="clicavel ${p.favorita ? "favorita" : ""} ${p.ativa === false ? "escondido" : ""}">
      <td><button type="button" class="estrela ${p.favorita ? "on" : ""}" data-estrela aria-label="${p.favorita ? "Tirar o destaque" : "Destacar"}" aria-pressed="${!!p.favorita}">${IC.estrela}</button></td>
      <td><b>${esc(p.campanha || "Sem nome")}</b> ${p.exemplo ? '<span class="pilula exemplo">exemplo</span>' : ""} ${p.ativa === false ? '<span class="pilula cinza">finalizada</span>' : ""}</td>
      <td>${esc(p.cliente)}</td>
      <td><span class="pilula ${p.tipo === "Publicidade" ? "rosa" : "caramelo"}">${esc(p.tipo || "")}</span></td>
      <td><span class="pilula ${COR_STATUS[p.status] || "cinza"}">${p.status === "Entregue" ? "✓ " : ""}${esc(p.status || "")}</span></td>
      <td class="num">${num(p.qtd)}</td>
      <td class="num">${reais(p.valor)}</td>
      <td style="white-space:nowrap">${dataBR(p.prazo)} ${avisoPrazo(p)}</td>
      <td><span class="pilula ${p.pagamento === "pago" ? "verde" : "amarelo"}">${p.pagamento === "pago" ? "Pago" : "Pendente"}</span></td>
    </tr>`).join("");
  }
  function formCampanha(p) {
    abrirFormulario({
      titulo: p ? "Editar campanha" : "Adicionar campanha",
      valores: p || { tipo: "Conteúdo", status: "Briefing", qtd: 1, valor: 0, pagamento: "pendente", ativa: true, favorita: false },
      campos: [
        { nome: "campanha", rotulo: "Campanha", obrigatorio: true, inteiro: true },
        { nome: "cliente", rotulo: "Cliente", sugestoes: E.marcas.map((x) => x.nome) },
        { nome: "tipo", rotulo: "Tipo", tipo: "select", opcoes: [["Conteúdo", "Conteúdo"], ["Publicidade", "Publicidade"]] },
        { nome: "status", rotulo: "Status", tipo: "select", opcoes: STATUS.map((s) => [s, s]) },
        { nome: "prazo", rotulo: "Prazo", tipo: "date", ajuda: "Aparece sozinho no calendário." },
        { nome: "qtd", rotulo: "Quantidade de vídeos", tipo: "number" },
        { nome: "valor", rotulo: "Valor (R$)", tipo: "number", passo: "0.01" },
        { nome: "pagamento", rotulo: "Pagamento", tipo: "select", opcoes: [["pendente", "Pendente"], ["pago", "Pago"]] },
        { nome: "ativa", rotulo: "Campanha ativa (desmarque quando finalizar)", tipo: "checkbox", inteiro: true },
        { nome: "favorita", rotulo: "Destacar com estrela", tipo: "checkbox", inteiro: true }
      ],
      aoSalvar: async (obj) => {
        obj.qtd = Math.round(num(obj.qtd));
        const salvo = await gravar("campanhas", obj, p && p.id);
        if (!salvo) return false;
        if (p) Object.assign(p, salvo); else E.campanhas.push(salvo);
        desenhar(); return true;
      },
      aoApagar: p ? async () => { const ok = await apagar("campanhas", p.id); if (ok) { E.campanhas = E.campanhas.filter((x) => x !== p); desenhar(); } return ok; } : null
    });
  }

  /* =====================================================================
     ABA 5. CHECKLIST PORTFÓLIO (conteúdo do js/biblioteca.js, sem mudar nada)
     ===================================================================== */
  const B = window.Biblioteca || null;
  const SUBS = [["checklist", "Checklist do portfólio"], ["referencias", "Referências de vídeo"], ["roteiros", "Roteiros"], ["ideias", "Ideias por nicho"], ["revisar", "Revisar meu roteiro"]];
  const chave = (sec, i) => `checklist:${sec.id}:${i}`;
  const barra = (feitos, total, texto) => { const pct = total ? Math.round((feitos / total) * 100) : 0; return `<div class="progresso"><span class="trilho"><i style="width:${pct}%"></i></span><span>${texto != null ? texto : `${feitos}/${total}`}</span></div>`; };

  function telaChecklist(el) {
    if (!B) { el.innerHTML = `<div class="faixa-aviso info">Não encontrei o arquivo js/biblioteca.js, então o conteúdo do checklist não carregou. As outras abas continuam funcionando.</div>`; return; }
    const ui = E.chkUI;
    el.innerHTML = `<div class="sub-abas" role="tablist">${SUBS.map(([v, t]) => `<button type="button" role="tab" aria-selected="${ui.sub === v}" class="${ui.sub === v ? "ativo" : ""}" data-sub="${v}">${t}</button>`).join("")}</div><div id="sub-tela"></div>`;
    $(".sub-abas", el).addEventListener("click", (e) => { const b = e.target.closest("[data-sub]"); if (b) { ui.sub = b.dataset.sub; desenhar(); } });
    const alvo = $("#sub-tela", el);
    try {
      ({ checklist: subChecklist, referencias: subReferencias, roteiros: subRoteiros, ideias: subIdeias, revisar: subRevisar })[ui.sub](alvo);
    } catch (e) {
      console.error(e);
      alvo.innerHTML = `<div class="faixa-aviso info">Esta parte não abriu. As outras continuam funcionando.</div>`;
    }
  }

  function subChecklist(el) {
    const secoes = B.CHECKLIST || [];
    const totalItens = secoes.reduce((t, s) => t + (s.itens || []).length, 0);
    el.innerHTML = `
      <section class="cartao"><div class="cartao-topo"><h2>Quanto do portfólio já está pronto</h2></div><div id="prog-geral"></div>
        ${tabelaOk.marcados === false ? `<p class="ajuda" style="font-size:12px;color:var(--apagado);margin-top:8px">A tabela "marcados" não abriu: dá pra marcar, mas não fica salvo.</p>` : ""}</section>
      ${secoes.map((s) => `
        <details class="sanfona" data-sec="${esc(s.id)}" ${E.chkUI.abertas.has(s.id) ? "open" : ""}>
          <summary><span class="emo" aria-hidden="true">${esc(s.emoji)}</span><h3>${esc(s.nome)}</h3>
            <span class="lado"><span class="prog-sec" data-prog="${esc(s.id)}"></span>${IC.descer}</span>
            <p>${esc(s.resumo)}</p></summary>
          <div class="corpo">
            <p class="porque"><b>Por que importa:</b> ${esc(s.porque)}</p>
            <ul class="limpa itens-check">${(s.itens || []).map((it, i) => {
              const k = chave(s, i), id = "ck-" + s.id + "-" + i;
              return `<li class="${E.marcados.has(k) ? "ok" : ""}"><input type="checkbox" id="${esc(id)}" data-chave="${esc(k)}" ${E.marcados.has(k) ? "checked" : ""}>
                <label for="${esc(id)}"><span class="t">${esc(it.t)}</span><br><span class="d">${esc(it.d)}</span></label></li>`;
            }).join("")}</ul>
          </div>
        </details>`).join("")}`;
    const atualizar = () => {
      let feitosGeral = 0;
      secoes.forEach((s) => {
        const feitos = (s.itens || []).filter((_, i) => E.marcados.has(chave(s, i))).length;
        feitosGeral += feitos;
        const alvo = el.querySelector(`[data-prog="${CSS.escape(s.id)}"]`);
        if (alvo) alvo.innerHTML = barra(feitos, (s.itens || []).length);
      });
      $("#prog-geral", el).innerHTML = barra(feitosGeral, totalItens, `${feitosGeral} de ${totalItens} itens · ${totalItens ? Math.round((feitosGeral / totalItens) * 100) : 0}%`);
    };
    atualizar();
    el.addEventListener("toggle", (e) => {
      const d = e.target.closest && e.target.closest("details[data-sec]");
      if (d) { if (d.open) E.chkUI.abertas.add(d.dataset.sec); else E.chkUI.abertas.delete(d.dataset.sec); }
    }, true);
    el.addEventListener("change", async (e) => {
      const cb = e.target.closest("[data-chave]"); if (!cb) return;
      const k = cb.dataset.chave, marcado = cb.checked;
      if (marcado) E.marcados.add(k); else E.marcados.delete(k);
      cb.closest("li").classList.toggle("ok", marcado);
      atualizar();
      if (tabelaOk.marcados === false) return;
      try {
        const { error } = marcado
          ? await sb.from("marcados").upsert({ chave: k, marcado: true, atualizado_em: new Date().toISOString() })
          : await sb.from("marcados").delete().eq("chave", k);
        if (error) throw error;
      } catch (err) {
        recado(explicarErro(err, "marcados").texto, true);
        if (marcado) E.marcados.delete(k); else E.marcados.add(k);
        cb.checked = !marcado; cb.closest("li").classList.toggle("ok", !marcado); atualizar();
      }
    });
  }

  function subReferencias(el) {
    const refs = B.REFERENCIAS || [];
    const estilos = B.ESTILOS || [...new Set(refs.map((r) => r.estilo))];
    const ui = E.chkUI;
    const lista = refs.filter((r) => ui.estilo === "todos" || r.estilo === ui.estilo);
    el.innerHTML = `
      <div class="ferramentas"><div class="chips" id="filtro-estilo">
        <button type="button" class="chip ${ui.estilo === "todos" ? "ativo" : ""}" data-estilo="todos">Todos</button>
        ${estilos.map((s) => `<button type="button" class="chip ${ui.estilo === s ? "ativo" : ""}" data-estilo="${esc(s)}">${esc(s)}</button>`).join("")}
      </div></div>
      ${lista.length ? `<div class="grade-ref">${lista.map((r) => `
        <button type="button" class="cartao-ref" data-ref="${esc(r.id)}">
          <span class="capa cor-${/^[a-z]+$/.test(r.cor || "") ? r.cor : "padrao"}"><span aria-hidden="true">${esc(r.emoji)}</span><span class="est">${esc(r.estilo)}</span><span class="dur">${esc(r.duracao)}</span></span>
          <span class="info"><b>${esc(r.titulo)}</b><small>${esc(r.marca)}</small></span>
        </button>`).join("")}</div>` : `<p class="vazio">Nenhuma referência nesse estilo.</p>`}`;
    $("#filtro-estilo", el).addEventListener("click", (e) => { const b = e.target.closest("[data-estilo]"); if (b) { ui.estilo = b.dataset.estilo; subReferencias(el); } });
    el.querySelectorAll("[data-ref]").forEach((b) => b.addEventListener("click", () => fichaReferencia(refs.find((r) => r.id === b.dataset.ref))));
  }
  function fichaReferencia(r) {
    if (!r) return;
    const audiencia = (B.AUDIENCIAS || []).find((a) => a.v === r.audiencia);
    const linkSeguro = /^https:\/\//.test(r.youtube || "") ? r.youtube : "";
    abrirJanela(`${esc(r.emoji)} ${esc(r.titulo)}`, `
      <div class="ficha">
        <p style="display:flex;gap:6px;flex-wrap:wrap"><span class="pilula caramelo">${esc(r.estilo)}</span><span class="pilula cinza">${esc(r.duracao)}</span><span class="pilula cinza">${esc(r.marca)}</span>${audiencia ? `<span class="pilula azul">${esc(audiencia.t)}</span>` : ""}</p>
        <h3>Gancho</h3><p class="gancho">${esc(r.gancho)}</p>
        <h3>Por que funciona</h3><p>${esc(r.porque)}</p>
        <h3>O diferencial</h3><p>${esc(r.diferencial)}</p>
        <h3>Erro comum</h3><p>${esc(r.erro)}</p>
        <h3>Roteiro em blocos</h3>
        <ul class="limpa blocos-tempo">${(r.roteiro || []).map((b) => `<li><span class="tempo">${esc(b.t)}</span><span>${rico(b.o)}</span></li>`).join("")}</ul>
      </div>`,
      linkSeguro ? `<a class="botao principal" href="${esc(linkSeguro)}" target="_blank" rel="noopener">${IC.assistir} Assistir</a>` : "", true);
  }

  function subRoteiros(el) {
    el.innerHTML = (B.TIPOS || []).map((t) => `
      <details class="sanfona">
        <summary><span class="emo" aria-hidden="true">${esc(t.emoji)}</span><h3>${esc(t.nome)}</h3><span class="lado"><span class="pilula cinza">${esc(t.duracao)}</span>${IC.descer}</span><p>${esc(t.porque)}</p></summary>
        <div class="corpo">
          <p class="porque"><b>Quando usar:</b> ${esc(t.porque)}</p>
          <ul class="limpa blocos-tempo">${(t.beats || []).map((b) => `<li><span class="tempo">${esc(b.t)}</span><span>${rico(b.o)}</span></li>`).join("")}</ul>
          ${(t.erros || []).length ? `<p style="margin-top:12px;font-weight:800;font-size:12.5px">Erros comuns</p><ul class="lista-erros">${t.erros.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
        </div>
      </details>`).join("") || `<p class="vazio">Nenhum roteiro na biblioteca.</p>`;
  }

  function subIdeias(el) {
    el.innerHTML = `
      ${(B.COMO_USAR || []).length ? `<section class="cartao"><h2>Como usar os ganchos</h2><ul class="lista-erros" style="margin:0">${B.COMO_USAR.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></section>` : ""}
      ${(B.NICHOS || []).map((n) => `
        <details class="sanfona">
          <summary><span class="emo" aria-hidden="true">${esc(n.emoji)}</span><h3>${esc(n.nome)}</h3><span class="lado"><span class="pilula cinza">${plural((n.ideias || []).length, "ideia", "ideias")}</span>${IC.descer}</span><p>Ideias e ganchos prontos pra gravar</p></summary>
          <div class="corpo"><ul class="limpa ideias">${(n.ideias || []).map((i) => `<li><b>${esc(i.t)}</b><p>Gancho: <em>${esc(i.gancho)}</em></p></li>`).join("")}</ul></div>
        </details>`).join("")}`;
  }

  function subRevisar(el) {
    const ui = E.chkUI;
    let texto = "";
    try { texto = localStorage.getItem("roteiro-em-revisao") || ""; } catch (e) { texto = ""; }
    const blocos = B.REVISAO || [];
    const total = blocos.reduce((t, b) => t + (b.itens || []).length, 0);
    el.innerHTML = `
      <div class="revisar">
        <section class="cartao">
          <div class="cartao-topo"><h2>Cole o seu roteiro</h2><span class="apagada" id="palavras" style="font-size:12px"></span></div>
          <textarea id="roteiro" placeholder="Cole aqui o roteiro que você quer revisar">${esc(texto)}</textarea>
          <p class="ajuda" style="font-size:11.5px;color:var(--apagado);margin-top:6px">Fica guardado só neste computador.</p>
        </section>
        <section>
          <section class="cartao"><div class="cartao-topo"><h2>Conferência</h2><button type="button" class="botao mini" id="recomecar">Começar de novo</button></div><div id="prog-rev"></div></section>
          ${blocos.map((b, bi) => `<section class="cartao"><h2>${esc(b.emoji)} ${esc(b.bloco)}</h2>
            <ul class="limpa itens-check">${(b.itens || []).map((it, i) => { const k = bi + ":" + i, id = "rv-" + bi + "-" + i; return `<li class="${ui.revisados.has(k) ? "ok" : ""}"><input type="checkbox" id="${id}" data-rev="${k}" ${ui.revisados.has(k) ? "checked" : ""}><label for="${id}"><span class="t">${esc(it.t)}</span><br><span class="d">${esc(it.d)}</span></label></li>`; }).join("")}</ul></section>`).join("")}
        </section>
      </div>`;
    const prog = () => { $("#prog-rev", el).innerHTML = barra(ui.revisados.size, total, `${ui.revisados.size} de ${total} conferidos`); };
    const contar = () => { const n = ($("#roteiro", el).value.trim().match(/\S+/g) || []).length; $("#palavras", el).textContent = n ? plural(n, "palavra", "palavras") : ""; };
    prog(); contar();
    $("#roteiro", el).addEventListener("input", (e) => { try { localStorage.setItem("roteiro-em-revisao", e.target.value); } catch (x) { /* ok */ } contar(); });
    el.addEventListener("change", (e) => {
      const cb = e.target.closest("[data-rev]"); if (!cb) return;
      if (cb.checked) ui.revisados.add(cb.dataset.rev); else ui.revisados.delete(cb.dataset.rev);
      cb.closest("li").classList.toggle("ok", cb.checked); prog();
    });
    $("#recomecar", el).addEventListener("click", () => { ui.revisados.clear(); subRevisar(el); });
  }

  /* =====================================================================
     ABA 6. TEXTOS DO SITE (tabela "conteudo")
     Cada parte do site vira uma lista de linhas pra editar.
     ===================================================================== */
  const VR = [["valor", "Número", ""], ["rotulo", "Texto", ""]];
  const TEXTOS = [
    { chave: "numerosCapa", titulo: "Números da capa", ajuda: "Os números que aparecem logo no começo do site.", campos: VR },
    { chave: "alcance", titulo: "Alcance e impacto", ajuda: "Os quadradinhos da faixa escura de alcance.", campos: VR },
    { chave: "publico", titulo: "Público", ajuda: "Um bloco por grupo. Em cada linha: nome, dois pontos e a porcentagem. Exemplo: 25 a 34: 42,5", tipo: "grupos",
      campos: [["grupo", "Grupo", ""], ["itens", "Linhas (nome: porcentagem)", "linhas"]] },
    { chave: "interesses", titulo: "Interesses do público", ajuda: "As etiquetas embaixo do público.", tipo: "textos", campos: [["t", "Interesse", ""]] },
    { chave: "conversoes", titulo: "Conversões", ajuda: "Os números do cartão de vendas no orgânico.", campos: VR },
    { chave: "impulsionadoPor", titulo: "Impulsionado por", ajuda: "As etiquetas do cartão de conversões.", tipo: "textos", campos: [["t", "Texto", ""]] },
    { chave: "metricas", titulo: "Métricas com contador", ajuda: "Os números que sobem animados. Em Número, só o número, sem ponto (exemplo: 26700).",
      campos: [["prefixo", "Antes", "curto"], ["valor", "Número", "num"], ["sufixo", "Depois", "curto"], ["rotulo", "Texto", ""]] },
    { chave: "resultados", titulo: "Resultados de campanha", ajuda: "O primeiro aparece grande, com as fotos da série. Os outros viram cartões menores.",
      campos: [["destaque", "Destaque", ""], ["titulo", "Título", ""], ["texto", "Texto", "longo"]] },
    { chave: "depoimentos", titulo: "Depoimentos", ajuda: "Os elogios de marcas e do público.",
      campos: [["texto", "Depoimento", "longo"], ["nome", "Nome", ""], ["empresa", "Empresa ou contexto", ""]] },
    { chave: "servicos", titulo: "Serviços", ajuda: "Os serviços, sem valores.", campos: [["titulo", "Serviço", ""], ["descricao", "Descrição", "longo"]] },
    { chave: "formatos", titulo: "Formatos de trabalho", ajuda: "Os cartões de formatos, com um emoji cada.",
      campos: [["icone", "Emoji", "curto"], ["titulo", "Título", ""], ["texto", "Texto", "longo"]] },
    { chave: "processo", titulo: "Processo criativo", ajuda: "As etapas, na ordem. O número de cada uma é feito sozinho.", campos: [["titulo", "Etapa", ""], ["texto", "Texto", "longo"]] },
    { chave: "usoConteudo", titulo: "Uso do conteúdo", ajuda: "Onde a marca pode usar o vídeo.", tipo: "pares", campos: [["a", "Emoji", "curto"], ["b", "Texto", ""]] },
    { chave: "equipamentos", titulo: "Equipamentos", ajuda: "O que você usa pra gravar e editar.", tipo: "pares", campos: [["a", "Emoji", "curto"], ["b", "Texto", ""]] },
    { chave: "estrategia", titulo: "Como eu monto a sua campanha", ajuda: "As colunas da estratégia. Em Itens, um por linha.", tipo: "estrategia",
      campos: [["titulo", "Coluna", ""], ["itens", "Itens (um por linha)", "linhas"]] }
  ];

  /* do formato do site pra linhas de edição, e de volta */
  function paraLinhas(sec, valor) {
    if (sec.tipo === "textos") return (Array.isArray(valor) ? valor : []).map((t) => ({ t: String(t) }));
    if (sec.tipo === "pares") return (Array.isArray(valor) ? valor : []).map((p) => ({ a: String((p || [])[0] || ""), b: String((p || [])[1] || "") }));
    if (sec.tipo === "estrategia") return (Array.isArray(valor) ? valor : []).map((e) => ({ titulo: String(e.titulo || ""), itens: (e.itens || []).join("\n") }));
    if (sec.tipo === "grupos") return Object.entries(valor && typeof valor === "object" && !Array.isArray(valor) ? valor : {})
      .map(([g, itens]) => ({ grupo: g, itens: (itens || []).map((i) => `${i[0]}: ${String(i[1]).replace(".", ",")}`).join("\n") }));
    return (Array.isArray(valor) ? valor : []).map((o) => Object.assign({}, o));
  }
  function deLinhas(sec, linhas) {
    const vazia = (l) => sec.campos.every(([c]) => String(l[c] == null ? "" : l[c]).trim() === "");
    const cheias = linhas.filter((l) => !vazia(l));
    if (sec.tipo === "textos") return cheias.map((l) => String(l.t).trim());
    if (sec.tipo === "pares") return cheias.map((l) => [String(l.a).trim(), String(l.b).trim()]);
    if (sec.tipo === "estrategia") return cheias.map((l) => ({ titulo: String(l.titulo).trim(), itens: String(l.itens || "").split("\n").map((x) => x.trim()).filter(Boolean) }));
    if (sec.tipo === "grupos") {
      const obj = {};
      for (const l of cheias) {
        const itens = String(l.itens || "").split("\n").map((x) => x.trim()).filter(Boolean).map((x) => {
          const k = x.lastIndexOf(":");
          const numero = k < 0 ? NaN : Number(x.slice(k + 1).trim().replace("%", "").replace(",", "."));
          if (!Number.isFinite(numero)) throw new Error(`No grupo "${l.grupo}", a linha "${x}" precisa terminar com dois pontos e a porcentagem.`);
          return [x.slice(0, k).trim(), numero];
        });
        if (itens.length) obj[String(l.grupo).trim() || "Grupo"] = itens;
      }
      return obj;
    }
    return cheias.map((l) => {
      const o = Object.assign({}, l);
      sec.campos.forEach(([c, , t]) => { o[c] = t === "num" ? num(String(l[c]).replace(/\./g, "").replace(",", ".")) : String(l[c] == null ? "" : l[c]).trim(); });
      return o;
    });
  }

  function telaTextos(el) {
    if (tabelaOk.conteudo === false) { el.innerHTML = `<p class="vazio">A tabela de textos não abriu. Veja o aviso lá em cima.</p>`; return; }
    E.textosEdit = E.textosEdit || {};
    el.innerHTML = `
      <p class="ajuda" style="font-size:12.5px;color:var(--tinta-suave);margin-bottom:12px">Tudo que você salvar aqui aparece no site na hora, sem publicar de novo. Linhas vazias são ignoradas.
        <a class="link-ig" href="../" target="_blank" rel="noopener">Abrir o site</a></p>
      ${TEXTOS.map((sec) => `<details class="sanfona" data-texto="${sec.chave}" ${E.chkUI.abertas.has("t:" + sec.chave) ? "open" : ""}>
        <summary><span class="emo" aria-hidden="true"></span><h3>${esc(sec.titulo)}</h3>
          <span class="lado"><span class="pilula amarelo" data-sujo hidden>não salvo</span><span class="pilula cinza" data-conta></span>${IC.descer}</span>
          <p>${esc(sec.ajuda)}</p></summary>
        <div class="corpo" data-corpo></div>
      </details>`).join("")}`;
    TEXTOS.forEach((sec) => desenharSecaoTexto(el, sec));
    el.addEventListener("toggle", (e) => {
      const d = e.target.closest && e.target.closest("details[data-texto]");
      if (d) { const k = "t:" + d.dataset.texto; if (d.open) E.chkUI.abertas.add(k); else E.chkUI.abertas.delete(k); }
    }, true);
  }
  function linhasSalvas(sec) { const r = E.conteudo.find((c) => c.chave === sec.chave); return paraLinhas(sec, r ? r.valor : null); }

  function desenharSecaoTexto(el, sec) {
    const det = el.querySelector(`details[data-texto="${sec.chave}"]`);
    const corpo = det.querySelector("[data-corpo]");
    if (!E.textosEdit[sec.chave]) E.textosEdit[sec.chave] = { linhas: linhasSalvas(sec), sujo: false };
    const ed = E.textosEdit[sec.chave];
    const colunas = sec.campos.map(([, , t]) => t === "curto" ? "70px" : t === "num" ? "110px" : t === "longo" || t === "linhas" ? "2fr" : "1fr").join(" ") + " auto";
    const salvo = E.conteudo.some((c) => c.chave === sec.chave);
    corpo.innerHTML = `
      ${salvo ? "" : `<p class="faixa-aviso info" style="margin-top:12px">Esta parte ainda não está no banco, então o site mostra o texto antigo. Rode o banco.sql de novo ou preencha aqui e salve.</p>`}
      <div class="linhas-texto">${ed.linhas.map((l, i) => `
        <div class="linha-texto" style="grid-template-columns:${colunas}" data-i="${i}">
          ${sec.campos.map(([c, rot, t]) => `<label class="campo"><span>${esc(rot)}</span>${t === "longo" || t === "linhas"
            ? `<textarea data-campo="${c}" rows="${t === "linhas" ? 4 : 2}">${esc(l[c])}</textarea>`
            : `<input type="text" data-campo="${c}" value="${esc(l[c] == null ? "" : l[c])}" ${t === "num" ? 'inputmode="numeric"' : ""}>`}</label>`).join("")}
          <div class="acoes-linha">
            <button type="button" class="icone-btn" data-mover="-1" aria-label="Subir" title="Subir" ${i === 0 ? "disabled" : ""}>↑</button>
            <button type="button" class="icone-btn" data-mover="1" aria-label="Descer" title="Descer" ${i === ed.linhas.length - 1 ? "disabled" : ""}>↓</button>
            <button type="button" class="icone-btn" data-tirar aria-label="Tirar esta linha" title="Tirar esta linha">${IC.apagar}</button>
          </div>
        </div>`).join("") || `<p class="vazio">Nenhuma linha. Clique em "Adicionar linha".</p>`}</div>
      <div class="rodape-texto">
        <button type="button" class="botao" data-add>${IC.mais} Adicionar linha</button>
        <span class="espaco" style="flex:1"></span>
        <button type="button" class="botao" data-desfazer ${ed.sujo ? "" : "disabled"}>Desfazer</button>
        <button type="button" class="botao principal" data-salvar ${ed.sujo ? "" : "disabled"}>Salvar</button>
      </div>`;
    det.querySelector("[data-conta]").textContent = plural(ed.linhas.length, "linha", "linhas");
    det.querySelector("[data-sujo]").hidden = !ed.sujo;

    const marcarSujo = () => {
      ed.sujo = true;
      det.querySelector("[data-sujo]").hidden = false;
      corpo.querySelector("[data-salvar]").disabled = false;
      corpo.querySelector("[data-desfazer]").disabled = false;
    };
    corpo.oninput = (e) => {
      const campo = e.target.closest("[data-campo]"); if (!campo) return;
      ed.linhas[Number(campo.closest("[data-i]").dataset.i)][campo.dataset.campo] = campo.value;
      marcarSujo();
    };
    corpo.onclick = async (e) => {
      const linha = e.target.closest("[data-i]");
      const i = linha ? Number(linha.dataset.i) : -1;
      if (e.target.closest("[data-mover]")) {
        const j = i + Number(e.target.closest("[data-mover]").dataset.mover);
        if (j < 0 || j >= ed.linhas.length) return;
        [ed.linhas[i], ed.linhas[j]] = [ed.linhas[j], ed.linhas[i]];
        ed.sujo = true; desenharSecaoTexto(el, sec); return;
      }
      if (e.target.closest("[data-tirar]")) { ed.linhas.splice(i, 1); ed.sujo = true; desenharSecaoTexto(el, sec); return; }
      if (e.target.closest("[data-add]")) {
        ed.linhas.push(Object.fromEntries(sec.campos.map(([c]) => [c, ""])));
        ed.sujo = true; desenharSecaoTexto(el, sec);
        const ult = corpo.querySelector(".linha-texto:last-child [data-campo]"); if (ult) ult.focus();
        return;
      }
      if (e.target.closest("[data-desfazer]")) { E.textosEdit[sec.chave] = null; desenharSecaoTexto(el, sec); return; }
      if (e.target.closest("[data-salvar]")) {
        let valor;
        try { valor = deLinhas(sec, ed.linhas); } catch (err) { recado(err.message, true); return; }
        if ((Array.isArray(valor) && !valor.length) || (!Array.isArray(valor) && !Object.keys(valor).length)) {
          recado("Deixe pelo menos uma linha preenchida. Vazia, o site volta a mostrar o texto antigo.", true); return;
        }
        const b = e.target.closest("[data-salvar]"); b.disabled = true; b.textContent = "Salvando...";
        try {
          const { data, error } = await sb.from("conteudo").upsert({ chave: sec.chave, valor, atualizado_em: new Date().toISOString() }).select();
          if (error) throw error;
          if (!data || !data.length) throw { code: "42501", message: "row-level security" };
          E.conteudo = E.conteudo.filter((c) => c.chave !== sec.chave).concat(data[0]);
          E.textosEdit[sec.chave] = null;
          recado("Salvo. O site já mostra assim.");
          desenharSecaoTexto(el, sec);
        } catch (err) {
          recado(explicarErro(err, "conteudo").texto, true);
          b.disabled = false; b.textContent = "Salvar";
        }
      }
    };
  }

  /* =====================================================================
     3. MENU, ABAS E SAIR
     ===================================================================== */
  const ABAS = {
    portfolio: ["Portfólio", telaPortfolio],
    marcas: ["Marcas", telaMarcas],
    textos: ["Textos do site", telaTextos],
    calendario: ["Calendário", telaCalendario],
    campanhas: ["Campanhas", telaCampanhas],
    checklist: ["Checklist do portfólio", telaChecklist]
  };
  function desenhar() {
    const tela = $("#tela");
    try { ABAS[E.aba][1](tela); }
    catch (e) {
      console.error(e);
      tela.innerHTML = `<div class="faixa-aviso erro">Esta aba teve um problema pra abrir. As outras abas continuam funcionando.</div>`;
    }
  }
  function irPara() {
    const pedida = location.hash.replace("#", "");
    E.aba = ABAS[pedida] ? pedida : "portfolio";
    $$(".menu-lateral nav a").forEach((a) => { const on = a.dataset.aba === E.aba; a.classList.toggle("ativo", on); if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    $("#titulo-aba").textContent = ABAS[E.aba][0];
    document.title = `${ABAS[E.aba][0]} | Painel`;
    $("#app").classList.remove("menu-aberto");
    if (janela.open) janela.close();
    desenhar();
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", irPara);
  $("#abrir-menu").addEventListener("click", () => $("#app").classList.add("menu-aberto"));
  $("#fundo-menu").addEventListener("click", () => $("#app").classList.remove("menu-aberto"));
  $("#sair").addEventListener("click", async () => {
    try { await sb.auth.signOut(); } catch (e) { /* segue */ }
    location.replace(LOGIN);
  });

  $("#tela").innerHTML = `<p class="vazio">Carregando os seus dados...</p>`;
  await carregarTudo();
  irPara();
})();
