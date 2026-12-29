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
  /* texto sem acento e em minúsculas, pra comparar e buscar */
  const norm = (t) => String(t == null ? "" : t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  /* só deixa passar endereço de site de verdade (http ou https) */
  const linkSeguro = (u) => { try { const x = new URL(String(u || "").trim()); return /^https?:$/.test(x.protocol) ? x.href : ""; } catch (e) { return ""; } };
  async function copiar(texto, aviso) {
    const t = String(texto || "");
    if (!t.trim()) { recado("Não tem nada pra copiar ainda.", true); return false; }
    try { await navigator.clipboard.writeText(t); }
    catch (e) {
      const a = document.createElement("textarea"); a.value = t; a.style.position = "fixed"; a.style.opacity = "0";
      (janela.open ? janela : document.body).appendChild(a); a.select();
      try { document.execCommand("copy"); } catch (x) { /* sem jeito */ }
      a.remove();
    }
    recado(aviso || "Copiado");
    return true;
  }
  /* duração do roteiro: 2,56 palavras por segundo */
  const palavras = (t) => (String(t || "").match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) || []).length;
  const duracao = (t) => {
    const s = Math.round(palavras(t) / 2.56);
    if (!s) return "";
    return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${pad(s % 60)} s`;
  };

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
    while ($("#recados").children.length > 3) $("#recados").firstElementChild.remove();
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
    marcas: ["nome", "instagram", "email", "telefone", "situacao", "obs", "ultimo_contato", "exemplo",
      "logo", "tipo_marca", "link_login", "link_vendas", "cupom", "comissao_pct", "canal", "canal_nome", "no_site", "soma_contador"],
    calendario: ["titulo", "marca", "tipo", "data", "status", "exemplo"],
    campanhas: ["campanha", "cliente", "tipo", "status", "qtd", "valor", "prazo", "pagamento", "ativa", "favorita", "exemplo",
      "marca_id", "roteiro", "contrato", "contrato_data", "fechamento", "permuta", "forma_pagamento", "data_pagamento", "inicio", "fim", "direitos", "direitos_ate", "produto"],
    marcados: ["chave", "marcado"],
    visitas: ["data", "pagina", "origem"],
    conteudo: ["chave", "valor"],
    pastas: ["nome", "pai", "ordem"],
    referencias: ["link", "plataforma", "titulo", "autor", "pasta_id", "assunto", "transcricao", "gancho", "desenvolvimento", "cta",
      "expressoes", "observacoes", "o_que_prende", "por_que_viralizou", "por_que_funciona", "diferencial",
      "views", "curtidas", "comentarios", "compartilhamentos", "salvamentos", "minha_versao"],
    ganchos: ["tipo", "texto", "nicho", "origem"],
    entregas: ["titulo", "formato", "data", "hora", "marca_id", "campanha_id", "situacao", "obs", "origem", "mes", "data_antes", "referencia_id", "referencia_link", "roteiro_id", "roteiro", "narracao", "video_link"],
    roteiros: ["titulo", "marca_id", "campanha_id", "formato", "gancho", "desenvolvimento", "cta", "texto", "narracao", "legenda", "obs", "situacao", "origem"],
    vendas: ["marca_id", "mes", "qtd_vendas", "valor_vendido", "comissao", "obs"],
    anexos: ["marca_id", "campanha_id", "entrega_id", "tipo", "nome", "caminho", "link", "tamanho"],
    ajustes: ["chave", "valor"],
    metas: ["tipo", "titulo", "fonte", "alvo", "passos", "data", "feita_em"],
    seguidores_dia: ["data", "total"],
    lancamentos: ["data", "tipo", "categoria", "descricao", "marca_id", "valor", "situacao", "recorrente", "ate", "obs"],
    cupons: ["produto", "marca", "cupom", "desconto", "link", "foto", "ordem", "visivel", "tipo", "categoria", "validade", "preco", "exemplo"],
    cliques: ["item_id", "botao"],
    posts: ["ig_id", "perfil", "link", "tipo", "legenda", "data", "comentarios", "views", "salvamentos", "compartilhamentos", "seguidores", "obs"],
    metricas_semana: ["semana", "perfil", "views", "salvamentos", "seguidores", "compartilhamentos", "alcance"],
    concorrentes: ["arroba", "nicho", "link", "porque", "situacao"],
    refazer: ["titulo", "nicho", "link", "criador", "ideia", "situacao", "prioridade", "referencia_id"],
    proprio: ["ideia", "categoria", "formato", "situacao", "data", "notas"],
    agendados: ["tema", "legenda", "plataformas", "quando", "situacao", "video"]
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
    pastas: [], referencias: [], ganchos: [], entregas: [], vendas: [], anexos: [], ajustes: [], roteiros: [], lancamentos: [], cupons: [], cliques: [], linksUI: { tipo: "todos" },
    marcasUI: { busca: "", situacao: "todas", mes: "", data: "", status: "", estado: "todas", valorMin: "", ordem: "recentes" },
    refUI: { busca: "", nicho: "", cat: "", formato: "", assunto: "", abertos: new Set(), sub: "videos" },
    ganUI: { busca: "", tipo: "todos", nicho: "" },
    entUI: { inicio: null, formato: "todos", sub: "semana", buscaPlano: "", soMarcadas: false, planoPadrao: true },
    calUI: { ano: new Date().getFullYear(), mes: new Date().getMonth(), filtro: "todos" },
    campUI: { filtro: "todas", busca: "", col: "prazo", dir: 1 },
    chkUI: { sub: "checklist", abertas: new Set(), estilo: "todos", revisados: new Set() }
  };
  const real = (lista) => lista.filter((x) => !x.exemplo);

  async function carregarTudo() {
    const desde = somaDias(hoje(), -13);
    const [v, m, c, p, mk, vi, ct, pa, rf, ga, en, ve, an, aj, ro, la, cu, cl] = await Promise.all([
      ler("videos"), ler("marcas"), ler("calendario"), ler("campanhas"), ler("marcados"),
      ler("visitas", (q) => q.gte("data", desde)), ler("conteudo"),
      ler("pastas"), ler("referencias"), ler("ganchos"), ler("entregas"), ler("vendas"), ler("anexos"), ler("ajustes"), ler("roteiros"), ler("lancamentos"),
      ler("cupons"), ler("cliques", (q) => q.select("item_id, botao"))
    ]);
    E.roteiros = ro; E.lancamentos = la; E.cupons = cu; ordenarCupons();
    E.cliques = cl;
    E.conteudo = ct;
    E.pastas = pa; E.referencias = rf; E.ganchos = ga; E.entregas = en.filter((e) => e.data); E.aEncaixar = en.filter((e) => !e.data); E.vendas = ve; E.anexos = an; E.ajustes = aj;
    E.videos = v; E.marcas = m; E.calendario = c; E.campanhas = p; E.visitas = vi;
    E.marcados = new Set(mk.filter((x) => x.marcado !== false).map((x) => x.chave));
    ordenarVideos();
    await carregarConteudo();
  }
  const ordenarVideos = () => E.videos.sort((a, b) => num(a.ordem) - num(b.ordem) || compara(a.criado_em, b.criado_em));
  const ordenarCupons = () => E.cupons.sort((a, b) => num(a.ordem) - num(b.ordem) || compara(a.criado_em, b.criado_em));
  /* visitas da página de links (bio) x visitas do portfólio */
  const ehLinks = (v) => /\/links(\/|\/index\.html)?$/.test(String(v.pagina || ""));

  /* ---------- JANELA (formulário de adicionar e editar) ---------- */
  const janela = $("#janela");
  janela.addEventListener("click", (e) => { if (e.target === janela) janela.close(); });
  /* cada janela nova desliga os "ouvidos" da anterior */
  let ctrlJanela = new AbortController();
  const sinalJanela = () => ctrlJanela.signal;
  function abrirJanela(htmlCab, htmlMeio, htmlPe, larga) {
    ctrlJanela.abort(); ctrlJanela = new AbortController();
    janela.className = "janela" + (larga === "xl" ? " xl" : larga ? " larga" : "");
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
      if (c.tipo === "select") campo = `<select id="${id}" name="${c.nome}">${c.opcoes.map(([ov, ot]) => `<option value="${esc(ov)}" ${(val == null ? "" : String(val)) === String(ov) ? "selected" : ""}>${esc(ot)}</option>`).join("")}</select>`;
      else if (c.tipo === "textarea") campo = `<textarea id="${id}" name="${c.nome}" placeholder="${esc(c.placeholder || "")}">${esc(val)}</textarea>`;
      else campo = `<input id="${id}" name="${c.nome}" type="${c.tipo || "text"}" value="${esc(c.tipo === "date" ? (dataValida(val) ? String(val).slice(0, 10) : "") : c.tipo === "time" ? String(val || "").slice(0, 5) : (val == null ? "" : val))}"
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
        else if (c.tipo === "date" || c.tipo === "time") obj[c.nome] = el.value || null;
        else obj[c.nome] = el.value.trim();
        if (c.nulo && obj[c.nome] === "") obj[c.nome] = null;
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
    const visitasSite = E.visitas.filter((v) => !ehLinks(v));
    visitasSite.forEach((v) => { const d = String(v.data || "").slice(0, 10); if (d in porDia) porDia[d]++; });
    const total = dias.reduce((t, d) => t + porDia[d], 0);
    const hojeN = porDia[hoje()] || 0;
    const maxDia = Math.max(0, ...dias.map((d) => porDia[d]));

    const origens = {};
    visitasSite.forEach((v) => { const d = String(v.data || "").slice(0, 10); if (d in porDia) { const o = v.origem || "Direto"; origens[o] = (origens[o] || 0) + 1; } });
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

  /* =====================================================================
     ABA PÁGINA DE LINKS (a página da bio do Instagram)
     ===================================================================== */
  const URL_LINKS = "https://jordanalopes94-gif.github.io/jordanalopes2026/links/";
  const doLinks = (m) => /^pedido pela p[aá]gina de links/i.test(String(m.obs || ""));
  function telaLinks(el) {
    const dias = Array.from({ length: 14 }, (_, i) => somaDias(hoje(), i - 13));
    const porDia = Object.fromEntries(dias.map((d) => [d, 0]));
    const visitas = E.visitas.filter(ehLinks);
    visitas.forEach((v) => { const d = String(v.data || "").slice(0, 10); if (d in porDia) porDia[d]++; });
    const total = dias.reduce((t, d) => t + porDia[d], 0);
    const hojeN = porDia[hoje()] || 0;
    const maxDia = Math.max(0, ...dias.map((d) => porDia[d]));
    const origens = {};
    visitas.forEach((v) => { const d = String(v.data || "").slice(0, 10); if (d in porDia) { const o = v.origem || "Direto"; origens[o] = (origens[o] || 0) + 1; } });
    const listaOrigens = Object.entries(origens).sort((a, b) => b[1] - a[1]);
    const foiPortfolio = E.visitas.filter((v) => !ehLinks(v) && v.origem === "Página de links").length;
    const pedidos = real(E.marcas).filter(doLinks).sort((a, b) => compara(b.criado_em, a.criado_em));
    const noAr = E.cupons.filter(itemNoAr);
    const cliquesPorItem = {}, cliquesFixos = {};
    E.cliques.forEach((k) => {
      if (k.item_id) { const x = cliquesPorItem[k.item_id] || (cliquesPorItem[k.item_id] = { total: 0 }); x.total++; x[k.botao] = (x[k.botao] || 0) + 1; }
      else cliquesFixos[k.botao] = (cliquesFixos[k.botao] || 0) + 1;
    });
    const filtroTipo = E.linksUI.tipo;
    const listaItens = E.cupons.filter((c) => filtroTipo === "todos" || tipoItem(c) === filtroTipo);
    const maisClicados = E.cupons.map((c) => [c, (cliquesPorItem[c.id] || {}).total || 0]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, 5);

    el.innerHTML = `
      <div class="faixa-numeros">
        <div><span>Visitas em 14 dias</span><strong>${total}</strong></div>
        <div><span>Visitas hoje</span><strong>${hojeN}</strong></div>
        <div><span>Foram pro portfólio</span><strong>${foiPortfolio}</strong><small>saindo da página de links</small></div>
        <div><span>Pedidos de marcas</span><strong>${pedidos.length}</strong><small>pelo botão "Sou marca"</small></div>
        <div><span>Itens no ar</span><strong>${noAr.length}</strong><small>cupons, marcas e achadinhos</small></div>
        <div><span>Cliques</span><strong>${E.cliques.length}</strong><small>em todos os botões</small></div>
      </div>
      <section class="cartao">
        <div class="cartao-topo">
          <h2>Sua página da bio</h2>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="botao" id="copiar-link-bio">Copiar o link</button>
            <a class="botao principal" href="${URL_LINKS}" target="_blank" rel="noopener">Abrir a página</a>
          </div>
        </div>
        <p class="ajuda" style="font-size:13px;color:var(--tinta-suave);margin:0">${esc(URL_LINKS)}</p>
      </section>
      <div class="duas-colunas bloco-grafico">
        <section class="cartao">
          <h2>Visitas nos últimos 14 dias</h2>
          ${total === 0
            ? `<p class="vazio">Ainda não tem visita registrada na página de links. Quando alguém tocar no link da sua bio, cada dia ganha uma barra aqui. As suas visitas, com o painel aberto neste navegador, não contam.</p>`
            : `<div class="barras" role="img" aria-label="Visitas na página de links por dia nos últimos 14 dias">${dias.map((d) => {
                const n = porDia[d], alt = maxDia ? Math.max(2, Math.round((n / maxDia) * 100)) : 2;
                return `<div class="col ${d === hoje() ? "hoje" : ""}" title="${dataBR(d)}: ${plural(n, "visita", "visitas")}">
                  <span class="valor">${n || ""}</span><div class="barra ${n ? "" : "zero"}" style="height:${alt}%"></div>
                  <span class="dia">${d === hoje() ? "hoje" : paraData(d).getDate() + "/" + (paraData(d).getMonth() + 1)}</span></div>`;
              }).join("")}</div>`}
        </section>
        <section class="cartao">
          <h2>Por onde chegaram</h2>
          ${listaOrigens.length === 0
            ? `<p class="vazio">Aqui aparece de onde as pessoas vieram: Instagram, TikTok, WhatsApp ou link direto.</p>`
            : `<ul class="limpa lista-origem">${listaOrigens.map(([o, n]) => `<li><span>${esc(o)}</span><b>${n}</b><span class="trilho"><i style="width:${Math.round((n / listaOrigens[0][1]) * 100)}%"></i></span></li>`).join("")}</ul>`}
        </section>
      </div>
      <section class="cartao">
        <h2>Cupom rápido</h2>
        <p class="ajuda" style="font-size:12px;color:var(--apagado);margin-bottom:10px">Cole o link e o cupom e toque em "Pôr na página". Ele entra em Cupons e promoções, no topo da lista. Pra completar depois (foto, descrição, validade), é só abrir ele na lista.</p>
        <form id="cupom-rapido" class="grade-form" novalidate>
          <div class="campo inteiro"><label for="cr-link">Link de compra</label><input id="cr-link" name="link" type="url" inputmode="url" placeholder="https://..." required></div>
          <div class="campo"><label for="cr-cupom">Cupom</label><input id="cr-cupom" name="cupom" placeholder="vazio se não tiver" autocapitalize="characters"></div>
          <div class="campo"><label for="cr-marca">Marca</label><input id="cr-marca" name="marca" list="cr-marcas" placeholder="nome da marca"><datalist id="cr-marcas">${E.marcas.map((x) => `<option value="${esc(x.nome)}">`).join("")}</datalist></div>
          <div class="campo"><label for="cr-titulo">O que está em promoção</label><input id="cr-titulo" name="produto" placeholder="ex.: 15% em todo o site"></div>
          <div class="campo"><label for="cr-validade">Válido até (opcional)</label><input id="cr-validade" name="validade" type="date"></div>
          <div class="campo inteiro"><button type="submit" class="botao principal">${IC.mais} Pôr na página</button></div>
        </form>
      </section>
      <section class="cartao">
        <div class="cartao-topo">
          <h2>O que aparece na página <span class="pilula cinza">${E.cupons.length}</span></h2>
          <button type="button" class="botao principal" id="add-cupom">${IC.mais} Adicionar</button>
        </div>
        <div class="filtros-tipo" id="filtro-tipo" role="group" aria-label="Mostrar só um tipo" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
          ${[["todos", "Tudo"], ...TIPOS_ITEM].map(([v, t]) => `<button type="button" class="botao ${filtroTipo === v ? "principal" : ""}" data-tipo="${v}" style="padding:6px 12px;font-size:13px">${t} <span class="pilula cinza">${v === "todos" ? E.cupons.length : E.cupons.filter((c) => tipoItem(c) === v).length}</span></button>`).join("")}
        </div>
        <p class="ajuda" style="font-size:12px;color:var(--apagado);margin-bottom:10px">A ordem desta lista é a ordem da página. Arraste pela alcinha pra mudar. O olhinho mostra ou esconde da página na hora. Promoção com validade some sozinha depois do dia. Os itens com a etiqueta "exemplo" estão aí pra você trocar pelos de verdade: é só abrir, trocar os dados e salvar.</p>
        ${tabelaOk.cupons === false ? `<p class="vazio">A tabela de cupons ainda não existe no banco. Veja o aviso lá em cima.</p>` : `
        <div class="tabela-wrap"><table class="tabela" id="tabela-cupons">
          <thead><tr><th style="width:34px"></th><th>Item</th><th>Tipo</th><th>Cupom</th><th>Validade</th><th>Cliques</th><th class="acoes"></th></tr></thead>
          <tbody>${listaItens.length ? listaItens.map((c) => linhaCupom(c, cliquesPorItem[c.id])).join("") : `<tr><td colspan="7" class="vazio">Nada aqui ainda. Clique em "Adicionar".</td></tr>`}</tbody>
        </table></div>`}
      </section>
      <section class="cartao">
        <h2>Onde mais clicaram</h2>
        <p class="ajuda" style="font-size:12px;color:var(--apagado);margin-bottom:10px">Conta cada toque desde que o contador foi ligado. Os seus cliques, com o painel aberto neste navegador, não contam.</p>
        <div class="duas-colunas">
          <ul class="limpa lista-origem">
            ${[["sou-marca", "Botão Sou marca"], ["tiktok", "Botão do TikTok"], ["tiktok-icone", "Ícone do TikTok"], ["instagram", "Ícone do Instagram"]].map(([k, t]) => `<li><span>${t}</span><b>${cliquesFixos[k] || 0}</b></li>`).join("")}
          </ul>
          ${maisClicados.length
            ? `<ul class="limpa lista-origem">${maisClicados.map(([c, n]) => `<li><span>${esc(tituloItem(c))}</span><b>${n}</b><span class="trilho"><i style="width:${Math.round((n / maisClicados[0][1]) * 100)}%"></i></span></li>`).join("")}</ul>`
            : `<p class="vazio">Quando alguém tocar num cupom, numa marca ou num achadinho, os mais clicados aparecem aqui.</p>`}
        </div>
      </section>
      <section class="cartao">
        <div class="cartao-topo"><h2>Pedidos pelo botão "Sou marca" <span class="pilula cinza">${pedidos.length}</span></h2></div>
        <p class="ajuda" style="font-size:12px;color:var(--apagado);margin-bottom:10px">Cada pedido também chega no seu e-mail, com o botão pra aprovar o envio do portfólio. Aqui eles entram como "lead" na aba Marcas.</p>
        ${pedidos.length
          ? `<div class="tabela-wrap"><table class="tabela" id="tabela-pedidos-links">
              <thead><tr><th>Marca</th><th>E-mail</th><th>WhatsApp</th><th>Situação</th><th>Data</th></tr></thead>
              <tbody>${pedidos.slice(0, 30).map((m) => `<tr class="clicavel" data-id="${esc(m.id)}">
                <td><b>${esc(m.nome || "Sem nome")}</b></td><td class="corta">${esc(m.email)}</td><td>${esc(m.telefone)}</td>
                <td><span class="pilula ${m.situacao === "lead" ? "caramelo" : "cinza"}">${esc(m.situacao || "")}</span></td>
                <td>${dataBR(String(m.criado_em || m.ultimo_contato || "").slice(0, 10))}</td></tr>`).join("")}</tbody>
            </table></div>`
          : `<p class="vazio">Nenhum pedido ainda. Quando uma marca preencher o formulário da página, ela aparece aqui.</p>`}
      </section>`;

    $("#copiar-link-bio", el).addEventListener("click", () => copiar(URL_LINKS, "Link copiado. É só colar na bio."));
    $("#add-cupom", el).addEventListener("click", () => formCupom(null, filtroTipo === "todos" ? "promocao" : filtroTipo));
    $("#cupom-rapido", el).addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.currentTarget, d = Object.fromEntries(new FormData(f));
      const link = String(d.link || "").trim(), marca = String(d.marca || "").trim(), cupom = String(d.cupom || "").trim().toUpperCase();
      if (!linkSeguro(link)) { recado("Cole o link de compra (começa com https://).", true); f.link.focus(); return; }
      if (!marca && !String(d.produto || "").trim()) { recado("Escreva a marca ou o que está em promoção.", true); f.marca.focus(); return; }
      const produto = String(d.produto || "").trim() || (cupom ? `Cupom ${marca}` : `Promoção ${marca}`);
      const menor = E.cupons.reduce((m, x) => Math.min(m, num(x.ordem)), 10);
      const botao = f.querySelector("button[type=submit]"); botao.disabled = true;
      const salvo = await gravar("cupons", { tipo: "promocao", link, cupom, marca, produto, validade: d.validade || null, visivel: true, exemplo: false, ordem: menor - 10 });
      botao.disabled = false;
      if (!salvo) return;
      E.cupons.push(salvo); ordenarCupons(); recado("Pronto, já está na página."); desenhar();
    });
    $("#filtro-tipo", el).addEventListener("click", (e) => {
      const b = e.target.closest("[data-tipo]"); if (!b) return;
      E.linksUI.tipo = b.dataset.tipo; desenhar();
    });
    const tp = $("#tabela-pedidos-links tbody", el);
    if (tp) tp.addEventListener("click", (e) => {
      const tr = e.target.closest("tr[data-id]"); if (!tr) return;
      const m = E.marcas.find((x) => x.id === tr.dataset.id); if (m) fichaMarca(m);
    });
    const tbody = $("#tabela-cupons tbody", el);
    if (tbody) {
      tbody.addEventListener("click", async (e) => {
        const tr = e.target.closest("tr[data-id]"); if (!tr) return;
        const c = E.cupons.find((x) => x.id === tr.dataset.id); if (!c) return;
        if (e.target.closest(".alca")) return;
        if (e.target.closest("[data-olho]")) {
          const salvo = await gravar("cupons", { visivel: c.visivel === false }, c.id);
          if (salvo) { Object.assign(c, salvo); recado(salvo.visivel ? "Agora aparece na página" : "Escondido da página"); desenhar(); }
          return;
        }
        if (e.target.closest("[data-apagar]")) {
          if (!confirm(`Apagar "${tituloItem(c)}"? Isso não dá pra desfazer.`)) return;
          if (await apagar("cupons", c.id)) { E.cupons = E.cupons.filter((x) => x !== c); recado("Apagado"); desenhar(); }
          return;
        }
        formCupom(c);
      });
      ligarArraste(tbody, salvarOrdemCupons);
    }
  }

  const TIPOS_ITEM = [["promocao", "Cupons e promoções"], ["marca", "Marcas parceiras"], ["achadinho", "Achadinhos"]];
  const NOME_TIPO = { promocao: "Cupom ou promoção", marca: "Marca parceira", achadinho: "Achadinho" };
  const CATEGORIAS_LINKS = ["autocuidado", "cabelo", "fitness", "suplementos", "casa", "country"];
  const LOJAS_ACHADOS = [["tiktokshop", "Loja: TikTok Shop"], ["shein", "Loja: Shein"], ["shopee", "Loja: Shopee"]];
  const tipoItem = (c) => c.tipo || "promocao";
  const tituloItem = (c) => tipoItem(c) === "marca" ? (c.marca || "Sem nome") : (c.produto || "Sem nome");
  const venceu = (c) => !!c.validade && String(c.validade).slice(0, 10) < hoje();
  const itemNoAr = (c) => c.visivel !== false && linkSeguro(c.link) && !venceu(c) && (tipoItem(c) === "marca" ? !!c.marca : !!c.produto);

  function linhaCupom(c, cl) {
    const visivel = c.visivel !== false;
    const semLink = !linkSeguro(c.link);
    const tipo = tipoItem(c);
    const sub = tipo === "marca" ? (c.categoria || "") : [c.marca, tipo === "achadinho" && c.preco ? "por volta de " + c.preco : c.desconto].filter(Boolean).join(" · ");
    const detalhe = cl ? Object.entries(cl).filter(([k]) => k !== "total").map(([k, n]) => `${k}: ${n}`).join(", ") : "";
    return `<tr data-id="${esc(c.id)}" class="clicavel ${visivel && !venceu(c) ? "" : "escondido"}">
      <td><button type="button" class="alca" aria-label="Arrastar pra mudar a ordem de ${esc(tituloItem(c))}" title="Arraste pra mudar a ordem">${IC.alca}</button></td>
      <td class="corta" title="${esc(c.link)}"><b>${esc(tituloItem(c))}</b>${c.exemplo ? ' <span class="pilula exemplo">exemplo</span>' : ""}${semLink ? ' <span class="pilula exemplo">sem link</span>' : ""}<br><small class="apagada">${esc(sub)}</small></td>
      <td><span class="pilula cinza">${NOME_TIPO[tipo] || tipo}</span></td>
      <td>${c.cupom ? `<span class="pilula caramelo">${esc(c.cupom)}</span>` : ""}</td>
      <td>${c.validade ? (venceu(c) ? `<span class="pilula exemplo">venceu ${dataBR(String(c.validade).slice(0, 10))}</span>` : `até ${dataBR(String(c.validade).slice(0, 10))}`) : ""}</td>
      <td title="${esc(detalhe)}"><b>${(cl && cl.total) || 0}</b></td>
      <td class="acoes">
        <button type="button" class="icone-btn" data-olho aria-label="${visivel ? "Esconder da página" : "Mostrar na página"}" title="${visivel ? "Aparece na página. Clique pra esconder" : "Escondido. Clique pra mostrar na página"}">${visivel ? IC.olho : IC.olhoFechado}</button>
        <button type="button" class="icone-btn" aria-label="Editar" title="Editar">${IC.editar}</button>
        <button type="button" class="icone-btn" data-apagar aria-label="Apagar" title="Apagar">${IC.apagar}</button>
      </td></tr>`;
  }

  function formCupom(c, tipoNovo) {
    const tipo = c ? tipoItem(c) : (tipoNovo || "promocao");
    abrirFormulario({
      titulo: (c ? "Editar " : "Adicionar ") + (NOME_TIPO[tipo] || "item").toLowerCase(),
      valores: c || { visivel: true, tipo },
      campos: [
        { nome: "tipo", rotulo: "Onde aparece", tipo: "select", opcoes: TIPOS_ITEM, inteiro: true },
        { nome: "marca", rotulo: "Marca", sugestoes: E.marcas.map((x) => x.nome), ajuda: "Nas marcas parceiras, é o nome que aparece." },
        { nome: "produto", rotulo: "Título", placeholder: "o que está em promoção ou o nome do produto", ajuda: "Obrigatório em cupons e achadinhos." },
        { nome: "desconto", rotulo: "Descrição curta", inteiro: true, placeholder: "ex.: o desconto do jeito que a marca falou" },
        { nome: "cupom", rotulo: "Cupom (código)", placeholder: "vazio se não tiver cupom" },
        { nome: "validade", rotulo: "Válido até", tipo: "date", ajuda: "Vazio = não vence. Depois do dia, some sozinho da página." },
        { nome: "categoria", rotulo: "Categoria ou loja", tipo: "select", opcoes: [["", "Sem categoria"], ...LOJAS_ACHADOS, ...CATEGORIAS_LINKS.map((x) => [x, x])], ajuda: "Achadinho: escolha a loja (TikTok Shop, Shein ou Shopee). Marca parceira: a categoria do filtro." },
        { nome: "preco", rotulo: "Preço aproximado", placeholder: "ex.: R$ 89", ajuda: "Só aparece nos achadinhos." },
        { nome: "link", rotulo: "Link (de afiliada ou de compra)", obrigatorio: true, inteiro: true, placeholder: "https://...", ajuda: "Tem que começar com https://. Sem link o item não aparece na página." },
        { nome: "foto", rotulo: "Imagem ou logo (opcional)", inteiro: true, placeholder: "https://... endereço da imagem", ajuda: "Na loja, toque e segure na foto e copie o endereço da imagem." },
        { nome: "visivel", rotulo: "Ativo (aparece na página)", tipo: "checkbox", inteiro: true }
      ],
      aoSalvar: async (obj) => {
        if (obj.tipo === "marca" ? !obj.marca : !obj.produto) { recado(obj.tipo === "marca" ? "Escreva o nome da marca." : "Escreva o título.", true); return false; }
        if (!linkSeguro(obj.link)) { recado("O link tem que começar com https://", true); return false; }
        if (obj.foto && !linkSeguro(obj.foto)) { recado("O endereço da imagem tem que começar com https://", true); return false; }
        obj.exemplo = false; /* salvou com os seus dados: deixa de ser exemplo */
        if (!c) obj.ordem = E.cupons.reduce((m, x) => Math.max(m, num(x.ordem)), 0) + 10;
        const salvo = await gravar("cupons", obj, c && c.id);
        if (!salvo) return false;
        if (c) Object.assign(c, salvo); else E.cupons.push(salvo);
        ordenarCupons(); desenhar();
        return true;
      },
      aoApagar: c ? async () => { const ok = await apagar("cupons", c.id); if (ok) { E.cupons = E.cupons.filter((x) => x !== c); desenhar(); } return ok; } : null
    });
  }

  function salvarOrdemCupons(ids) {
    filaOrdem = filaOrdem.then(async () => {
      const mudancas = [];
      ids.forEach((id, i) => {
        const c = E.cupons.find((x) => x.id === id);
        const nova = (i + 1) * 10;
        if (c && num(c.ordem) !== nova) { c.ordem = nova; mudancas.push(sb.from("cupons").update({ ordem: nova }).eq("id", id)); }
      });
      if (!mudancas.length) return;
      const res = await Promise.all(mudancas);
      const falha = res.find((r) => r.error);
      if (falha) { recado(explicarErro(falha.error, "cupons").texto, true); E.cupons = await ler("cupons"); }
      else recado("Ordem salva. A página já mostra assim.");
      ordenarCupons();
      if (E.aba === "links") desenhar();
    });
  }

  /* arrastar pela alcinha (funciona com mouse e com o dedo) */
  function ligarArraste(tbody, salvarOrdem = salvarOrdemVideos) {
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
  function salvarOrdemVideos(ids) {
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
     ABA 2. MARCAS (lista com filtros e a ficha completa de cada marca)
     ===================================================================== */
  const SITUACOES = [["lead", "Lead", "azul"], ["conversando", "Conversando", "amarelo"], ["cliente", "Cliente", "verde"], ["parada", "Parada", "cinza"]];
  const situacao = (s) => SITUACOES.find((x) => x[0] === s) || [s, s || "Sem situação", "cinza"];
  const linkWhats = (tel) => { let d = String(tel || "").replace(/\D/g, ""); if (d.length === 10 || d.length === 11) d = "55" + d; return d.length >= 12 ? `https://wa.me/${d}` : ""; };
  const arroba = (ig) => String(ig || "").trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/[/?#].*$/, "");
  const CANAIS = [["direto", "Direto"], ["agencia", "Agência"], ["plataforma", "Plataforma"]];
  const canalTexto = (m) => { const c = (CANAIS.find((x) => x[0] === m.canal) || CANAIS[0])[1]; return m.canal && m.canal !== "direto" && m.canal_nome ? `${c}: ${m.canal_nome}` : c; };
  const ROTEIRO = [["a fazer", "A fazer"], ["escrevendo", "Escrevendo"], ["enviado", "Enviado pra marca"], ["ajustes", "Pediram ajustes"], ["aprovado", "Aprovado"]];
  const CONTRATO = [["sem contrato", "Sem contrato"], ["enviado", "Enviado"], ["assinado", "Assinado"]];
  const TIPOS_ANEXO = [["briefing", "Briefing"], ["roteiro", "Roteiro"], ["contrato", "Contrato"], ["video", "Vídeo"], ["outro", "Outro"]];

  /* as campanhas de uma marca: ligadas pela ficha, ou (as antigas) pelo nome do cliente */
  const campanhasDaMarca = (m) => E.campanhas.filter((p) => p.marca_id ? p.marca_id === m.id : (norm(m.nome) && norm(p.cliente) === norm(m.nome)));
  const marcaDaCampanha = (p) => p.marca_id ? E.marcas.find((m) => m.id === p.marca_id) : E.marcas.find((m) => norm(m.nome) && norm(m.nome) === norm(p.cliente));
  const nomeMarca = (id) => { const m = E.marcas.find((x) => x.id === id); return m ? m.nome : ""; };
  const pendente = (p) => p.pagamento !== "pago" && !p.permuta && num(p.valor) > 0;
  const datasDaCampanha = (p) => [p.inicio, p.fim, p.prazo, p.fechamento, p.data_pagamento, p.contrato_data].filter(dataValida).map((d) => d.slice(0, 10));
  function campanhaNoMes(p, mes) {
    if (datasDaCampanha(p).some((d) => d.slice(0, 7) === mes)) return true;
    if (dataValida(p.inicio) && dataValida(p.fim)) return p.inicio.slice(0, 7) <= mes && p.fim.slice(0, 7) >= mes;
    return false;
  }
  function campanhaNaData(p, d) {
    if (datasDaCampanha(p).includes(d)) return true;
    return dataValida(p.inicio) && dataValida(p.fim) && p.inicio.slice(0, 10) <= d && p.fim.slice(0, 10) >= d;
  }
  function campanhaPassa(p) {
    const u = E.marcasUI;
    if (u.mes && !campanhaNoMes(p, u.mes)) return false;
    if (u.data && !campanhaNaData(p, u.data)) return false;
    if (u.status && p.status !== u.status) return false;
    if (u.estado === "ativa" && p.ativa === false) return false;
    if (u.estado === "finalizada" && p.ativa !== false) return false;
    if (u.estado === "paga" && p.pagamento !== "pago") return false;
    if (u.estado === "pendente" && p.pagamento === "pago") return false;
    if (u.valorMin !== "" && num(String(u.valorMin).replace(",", ".")) > num(p.valor)) return false;
    return true;
  }
  const filtroDeCampanhaLigado = () => { const u = E.marcasUI; return !!(u.mes || u.data || u.status || u.estado !== "todas" || u.valorMin !== ""); };

  /* logos e anexos ficam na gaveta trancada "anexos": pra mostrar, pede um endereço que vale 1 hora */
  const urlsAssinadas = new Map();
  async function urlsDe(caminhos) {
    const faltam = [...new Set(caminhos.filter((c) => c && !urlsAssinadas.has(c)))];
    if (faltam.length) {
      try {
        const { data } = await sb.storage.from("anexos").createSignedUrls(faltam, 3600);
        (data || []).forEach((d) => { if (d && d.signedUrl) urlsAssinadas.set(d.path, d.signedUrl); });
      } catch (e) { /* fica a inicial */ }
    }
  }
  async function pintarLogos(raiz) {
    const els = $$("[data-logo]", raiz);
    await urlsDe(els.map((e) => e.dataset.logo).filter((c) => !/^https:\/\//.test(c)));
    els.forEach((e) => { const u = /^https:\/\//.test(e.dataset.logo) ? e.dataset.logo : urlsAssinadas.get(e.dataset.logo); if (u) { e.style.backgroundImage = `url("${u}")`; e.textContent = ""; e.classList.add("com-imagem"); } });
  }
  const logoHTML = (m, grande) => `<span class="logo-marca ${grande ? "grande" : ""}" ${m.logo ? `data-logo="${esc(m.logo)}"` : ""}>${esc(String(m.nome || "?").trim().charAt(0).toUpperCase())}</span>`;
  const nomeArquivo = (n) => String(n || "arquivo").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w.-]+/g, "-").replace(/-+/g, "-").slice(-80);
  const tamanhoTexto = (b) => { b = num(b); return b >= 1048576 ? (b / 1048576).toFixed(1).replace(".", ",") + " MB" : b >= 1024 ? Math.round(b / 1024) + " KB" : b ? b + " B" : ""; };
  async function abrirArquivo(caminho) {
    const aba = window.open("", "_blank");
    try {
      const { data, error } = await sb.storage.from("anexos").createSignedUrl(caminho, 600);
      if (error || !data) throw error || new Error("sem endereço");
      if (aba) aba.location = data.signedUrl; else location.href = data.signedUrl;
    } catch (e) { if (aba) aba.close(); recado("Não consegui abrir o arquivo agora. Tente de novo.", true); }
  }
  async function guardarArquivo(arquivo, pasta) {
    if (arquivo.size > 50 * 1048576) { recado(`"${arquivo.name}" passa de 50 MB. Guarde o link do Drive no lugar.`, true); return null; }
    const caminho = `${pasta}/${Date.now()}-${nomeArquivo(arquivo.name)}`;
    const { error } = await sb.storage.from("anexos").upload(caminho, arquivo, { upsert: false, contentType: arquivo.type || undefined });
    if (error) {
      const m = String(error.message || "").toLowerCase();
      recado(m.includes("bucket") ? "A gaveta de arquivos ainda não existe. Rode o banco.sql de novo no Supabase." : m.includes("size") || m.includes("large") ? "Arquivo grande demais (máximo 50 MB)." : "Não consegui guardar o arquivo. Tente de novo.", true);
      return null;
    }
    return caminho;
  }

  function telaMarcas(el) {
    const base = real(E.marcas), u = E.marcasUI;
    const conta = (s) => base.filter((m) => m.situacao === s).length;
    const meses = [...new Set(E.campanhas.flatMap((p) => datasDaCampanha(p).map((d) => d.slice(0, 7))))].sort().reverse();
    el.innerHTML = `
      <div class="ferramentas">
        <label class="busca">${IC.busca}<input type="search" id="busca-marcas" placeholder="Buscar por nome, @, cupom ou e-mail" value="${esc(u.busca)}" aria-label="Buscar marca"></label>
        <div class="chips" id="chips-situacao">
          <button type="button" class="chip ${u.situacao === "todas" ? "ativo" : ""}" data-sit="todas">Todas<small>${base.length}</small></button>
          ${SITUACOES.map(([v, t]) => `<button type="button" class="chip ${u.situacao === v ? "ativo" : ""}" data-sit="${v}">${t}<small>${conta(v)}</small></button>`).join("")}
        </div>
        <span class="espaco"></span>
        <button type="button" class="botao" id="baixar-marcas">${IC.baixar} Baixar CSV</button>
        <button type="button" class="botao principal" id="add-marca">${IC.mais} Adicionar marca</button>
      </div>
      <div class="ferramentas filtros-camp" id="filtros-camp">
        <span class="rot-filtro">Pelas campanhas:</span>
        <select id="f-mes" aria-label="Mês"><option value="">Qualquer mês</option>${meses.map((m) => `<option value="${m}" ${u.mes === m ? "selected" : ""}>${esc(nomeDoMes(m))}</option>`).join("")}</select>
        <input type="date" id="f-data" value="${esc(u.data)}" aria-label="Data" title="Campanhas com alguma data neste dia">
        <select id="f-status" aria-label="Status"><option value="">Qualquer status</option>${STATUS.map((s) => `<option ${u.status === s ? "selected" : ""}>${esc(s)}</option>`).join("")}</select>
        <div class="chips" id="f-estado">${[["todas", "Todas"], ["ativa", "Ativas"], ["finalizada", "Finalizadas"], ["paga", "Pagas"], ["pendente", "Pendentes"]].map(([v, t]) => `<button type="button" class="chip ${u.estado === v ? "ativo" : ""}" data-estado="${v}">${t}</button>`).join("")}</div>
        <input type="text" id="f-valor" inputmode="decimal" placeholder="Valor mínimo" value="${esc(u.valorMin)}" aria-label="Valor mínimo" style="width:120px">
        <select id="f-ordem" aria-label="Ordenar">${[["recentes", "Mais recentes"], ["nome", "Nome"], ["maior", "Maior valor"], ["menor", "Menor valor"]].map(([v, t]) => `<option value="${v}" ${u.ordem === v ? "selected" : ""}>${t}</option>`).join("")}</select>
        <button type="button" class="link-texto" id="f-limpar">Limpar filtros</button>
      </div>
      <div class="tabela-wrap"><table class="tabela">
        <thead><tr><th>Marca</th><th>Tipo</th><th>Fechada</th><th class="num">Campanhas</th><th class="num">Valor</th><th class="num">A receber</th><th>Situação</th><th>Contato</th></tr></thead>
        <tbody id="corpo-marcas"></tbody>
      </table></div>`;
    desenharMarcas();
    $("#busca-marcas", el).addEventListener("input", (e) => { u.busca = e.target.value; desenharMarcas(); });
    $("#chips-situacao", el).addEventListener("click", (e) => {
      const b = e.target.closest("[data-sit]"); if (!b) return;
      u.situacao = b.dataset.sit;
      $$(".chip", e.currentTarget).forEach((c) => c.classList.toggle("ativo", c === b));
      desenharMarcas();
    });
    const f = $("#filtros-camp", el);
    f.addEventListener("change", (e) => {
      if (e.target.id === "f-mes") u.mes = e.target.value;
      if (e.target.id === "f-data") u.data = e.target.value;
      if (e.target.id === "f-status") u.status = e.target.value;
      if (e.target.id === "f-ordem") u.ordem = e.target.value;
      desenharMarcas();
    });
    $("#f-valor", el).addEventListener("input", (e) => { u.valorMin = e.target.value.trim(); desenharMarcas(); });
    $("#f-estado", el).addEventListener("click", (e) => {
      const b = e.target.closest("[data-estado]"); if (!b) return;
      u.estado = b.dataset.estado; $$(".chip", e.currentTarget).forEach((c) => c.classList.toggle("ativo", c === b)); desenharMarcas();
    });
    $("#f-limpar", el).addEventListener("click", () => { Object.assign(u, { mes: "", data: "", status: "", estado: "todas", valorMin: "", ordem: "recentes" }); desenhar(); });
    $("#add-marca", el).addEventListener("click", () => formMarca());
    $("#baixar-marcas", el).addEventListener("click", () => {
      baixarCSV("marcas", ["Marca", "Tipo", "Fechada", "Instagram", "E-mail", "Telefone", "Situação", "Cupom", "Comissão %", "Link de vendas", "Campanhas", "Valor", "A receber", "Observação", "Último contato"],
        listaMarcas().filter((x) => !x.m.exemplo).map(({ m, camps }) => [m.nome, m.tipo_marca, canalTexto(m), m.instagram, m.email, m.telefone, situacao(m.situacao)[1], m.cupom, num(m.comissao_pct),
          m.link_vendas, camps.length, num(camps.reduce((t, p) => t + num(p.valor), 0)).toFixed(2).replace(".", ","),
          num(camps.filter(pendente).reduce((t, p) => t + num(p.valor), 0)).toFixed(2).replace(".", ","), m.obs, dataBR(m.ultimo_contato)]));
    });
    $("#corpo-marcas", el).addEventListener("click", (e) => {
      if (e.target.closest("a")) return;
      const tr = e.target.closest("tr[data-id]"); if (!tr) return;
      const m = E.marcas.find((x) => x.id === tr.dataset.id); if (m) fichaMarca(m);
    });
  }
  function nomeDoMes(m) { const [a, n] = m.split("-").map(Number); return new Date(a, n - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" }).replace(/^./, (c) => c.toUpperCase()); }
  function listaMarcas() {
    const u = E.marcasUI, termo = norm(u.busca), comCamp = filtroDeCampanhaLigado();
    const lista = E.marcas
      .filter((m) => u.situacao === "todas" || m.situacao === u.situacao)
      .filter((m) => !termo || [m.nome, m.instagram, m.email, m.cupom, m.tipo_marca, m.canal_nome].some((t) => norm(t).includes(termo)))
      .map((m) => ({ m, camps: campanhasDaMarca(m).filter(campanhaPassa) }))
      .filter((x) => !comCamp || x.camps.length);
    const valor = (x) => x.camps.reduce((t, p) => t + num(p.valor), 0);
    if (u.ordem === "nome") lista.sort((a, b) => compara(a.m.nome, b.m.nome));
    else if (u.ordem === "maior") lista.sort((a, b) => valor(b) - valor(a));
    else if (u.ordem === "menor") lista.sort((a, b) => valor(a) - valor(b));
    else lista.sort((a, b) => compara(b.m.criado_em, a.m.criado_em));
    return lista;
  }
  function desenharMarcas() {
    const corpo = $("#corpo-marcas"); if (!corpo) return;
    if (tabelaOk.marcas === false) { corpo.innerHTML = `<tr><td colspan="8" class="vazio">A tabela de marcas não abriu. Veja o aviso lá em cima.</td></tr>`; return; }
    const lista = listaMarcas();
    if (!lista.length) { corpo.innerHTML = `<tr><td colspan="8" class="vazio">${E.marcas.length ? "Nenhuma marca com esse filtro." : "Nenhuma marca ainda. Clique em \"Adicionar marca\"."}</td></tr>`; return; }
    corpo.innerHTML = lista.map(({ m, camps }) => {
      const [, sitTexto, sitCor] = situacao(m.situacao);
      const ig = arroba(m.instagram), wa = linkWhats(m.telefone);
      const ativas = camps.filter((p) => p.ativa !== false).length;
      const aReceber = camps.filter(pendente).reduce((t, p) => t + num(p.valor), 0);
      return `<tr data-id="${esc(m.id)}" class="clicavel">
        <td><span class="marca-cel">${logoHTML(m)}<span><b>${esc(m.nome || "Sem nome")}</b> ${m.exemplo ? '<span class="pilula exemplo">exemplo</span>' : ""}${m.cupom ? `<br><small class="apagada">cupom ${esc(m.cupom)}</small>` : ""}</span></span></td>
        <td>${esc(m.tipo_marca)}</td>
        <td>${esc(canalTexto(m))}</td>
        <td class="num">${camps.length ? `${camps.length}${ativas ? ` <small class="apagada">(${ativas} ativa${ativas > 1 ? "s" : ""})</small>` : ""}` : "0"}</td>
        <td class="num">${reais(camps.reduce((t, p) => t + num(p.valor), 0))}</td>
        <td class="num">${aReceber ? `<span class="pilula amarelo">${reais(aReceber)}</span>` : `<span class="apagada">${reais(0)}</span>`}</td>
        <td><span class="pilula ${sitCor}"><i class="bolinha"></i>${esc(sitTexto)}</span></td>
        <td style="white-space:nowrap">${ig ? `<a class="link-ig" href="https://www.instagram.com/${encodeURIComponent(ig)}/" target="_blank" rel="noopener">@${esc(ig)}</a>` : ""}${wa ? `<a class="mini-acao" href="${wa}" target="_blank" rel="noopener" title="Abrir no WhatsApp">${IC.whats} WhatsApp</a>` : ""}</td></tr>`;
    }).join("");
    pintarLogos(corpo);
  }

  function formMarca(m, depois) {
    abrirFormulario({
      titulo: m ? "Editar dados da marca" : "Adicionar marca",
      valores: m || { situacao: "lead", ultimo_contato: hoje(), canal: "direto", comissao_pct: 0 },
      campos: [
        { nome: "nome", rotulo: "Marca (cliente)", obrigatorio: true, inteiro: true },
        { nome: "tipo_marca", rotulo: "Tipo de marca", sugestoes: ["Beleza", "Maquiagem", "Skincare", "Moda", "Calçados", "Fitness", "Suplementos", "Country", "Alimentação", "App", "Loja", "Serviço"].concat(E.marcas.map((x) => x.tipo_marca)) },
        { nome: "situacao", rotulo: "Situação", tipo: "select", opcoes: SITUACOES.map(([v, t]) => [v, t]) },
        { nome: "canal", rotulo: "Fechada", tipo: "select", opcoes: [["direto", "Direto com a marca"], ["agencia", "Por agência"], ["plataforma", "Por plataforma"]] },
        { nome: "canal_nome", rotulo: "Nome da agência ou plataforma", sugestoes: E.marcas.map((x) => x.canal_nome) },
        { nome: "instagram", rotulo: "Instagram", placeholder: "@perfil" },
        { nome: "email", rotulo: "E-mail", tipo: "email" },
        { nome: "telefone", rotulo: "Telefone", tipo: "tel", placeholder: "(35) 90000-0000" },
        { nome: "ultimo_contato", rotulo: "Último contato", tipo: "date" },
        { nome: "link_login", rotulo: "Link pra conferir as comissões", tipo: "url", inteiro: true, placeholder: "https://", ajuda: "O endereço da página onde você entra pra ver as comissões. Senha nunca fica guardada aqui." },
        { nome: "link_vendas", rotulo: "Link de vendas", tipo: "url", inteiro: true, placeholder: "https://" },
        { nome: "cupom", rotulo: "Cupom" },
        { nome: "comissao_pct", rotulo: "Comissão (%)", tipo: "number", passo: "0.01" },
        { nome: "obs", rotulo: "Observação", tipo: "textarea" }
      ],
      aoSalvar: async (obj) => {
        if (obj.canal === "direto") obj.canal_nome = "";
        for (const k of ["link_login", "link_vendas"]) if (obj[k] && !/^https?:\/\//i.test(obj[k])) obj[k] = "https://" + obj[k];
        const salvo = await gravar("marcas", obj, m && m.id);
        if (!salvo) return false;
        if (m) Object.assign(m, salvo); else E.marcas.push(salvo);
        desenhar();
        if (depois) setTimeout(() => depois(m || salvo), 0);
        return true;
      },
      aoApagar: m ? async () => { const ok = await apagar("marcas", m.id); if (ok) { E.marcas = E.marcas.filter((x) => x !== m); desenhar(); } return ok; } : null
    });
  }

  /* ---------- a ficha completa da marca ---------- */
  function fichaMarca(m) {
    const camps = campanhasDaMarca(m).sort((a, b) => compara(b.inicio || b.prazo || b.criado_em, a.inicio || a.prazo || a.criado_em));
    const vendas = E.vendas.filter((v) => v.marca_id === m.id).sort((a, b) => compara(b.mes, a.mes));
    const anexos = E.anexos.filter((a) => a.marca_id === m.id).sort((a, b) => compara(b.criado_em, a.criado_em));
    const [, sitTexto, sitCor] = situacao(m.situacao);
    const ig = arroba(m.instagram), wa = linkWhats(m.telefone);
    const login = linkSeguro(m.link_login), vendasLink = linkSeguro(m.link_vendas);
    const totalCom = vendas.reduce((t, v) => t + num(v.comissao), 0);
    const nomeCamp = (id) => { const p = E.campanhas.find((x) => x.id === id); return p ? p.campanha : ""; };
    const info = (rot, val) => val ? `<div><span>${rot}</span><b>${val}</b></div>` : "";
    abrirJanela(`<span class="marca-cel">${logoHTML(m, true)}<span>${esc(m.nome || "Sem nome")} <span class="pilula ${sitCor}" style="vertical-align:middle">${esc(sitTexto)}</span></span></span>`, `
      <div class="ficha-botoes">
        <button type="button" class="botao" data-acao="editar">${IC.editar} Editar dados</button>
        <label class="botao">${IC.mais} ${m.logo ? "Trocar logo" : "Pôr logo"}<input type="file" accept="image/*" data-acao="logo" hidden></label>
        ${login ? `<a class="botao" href="${esc(login)}" target="_blank" rel="noopener">Conferir comissões</a>` : ""}
        ${vendasLink ? `<a class="botao" href="${esc(vendasLink)}" target="_blank" rel="noopener">Abrir vendas</a>` : ""}
        ${m.cupom ? `<button type="button" class="botao" data-copiar="${esc(m.cupom)}">Copiar cupom ${esc(m.cupom)}</button>` : ""}
      </div>
      <div class="grade-info">
        ${info("Tipo", esc(m.tipo_marca))}${info("Fechada", esc(canalTexto(m)))}
        ${info("Instagram", ig ? `<a class="link-ig" href="https://www.instagram.com/${encodeURIComponent(ig)}/" target="_blank" rel="noopener">@${esc(ig)}</a>` : "")}
        ${info("E-mail", m.email ? `<a class="link-ig" href="mailto:${esc(m.email)}">${esc(m.email)}</a>` : "")}
        ${info("Telefone", m.telefone ? `${esc(m.telefone)}${wa ? ` <a class="mini-acao" href="${wa}" target="_blank" rel="noopener">${IC.whats} WhatsApp</a>` : ""}` : "")}
        ${info("Cupom", esc(m.cupom))}${info("Comissão", num(m.comissao_pct) ? String(num(m.comissao_pct)).replace(".", ",") + "%" : "")}
        ${info("Último contato", dataBR(m.ultimo_contato))}
      </div>
      ${m.obs ? `<p class="porque">${esc(m.obs)}</p>` : ""}
      <div class="faixa-portfolio ${m.no_site !== false ? "on" : ""}">
        <span>${m.situacao !== "cliente" ? "Quando virar <b>cliente</b>, o logo entra no portfólio e a marca soma no número de marcas atendidas."
          : m.no_site === false ? "O logo desta marca <b>não aparece</b> no portfólio."
          : /^https:\/\//.test(m.logo || "") ? "O logo desta marca <b>aparece no portfólio</b>."
          : "Ponha o logo e ele <b>aparece no portfólio</b> sozinho."}${m.soma_contador && m.situacao === "cliente" ? " Ela já soma no número de marcas atendidas." : ""}</span>
        <button type="button" class="botao mini" data-acao="no-site">${m.no_site === false ? "Mostrar no portfólio" : "Tirar do portfólio"}</button>
      </div>

      <div class="ficha-secao"><h3>Campanhas</h3><button type="button" class="botao mini" data-acao="nova-camp">${IC.mais} Nova campanha</button></div>
      ${camps.length ? `<div class="tabela-wrap"><table class="tabela"><thead><tr><th>Campanha</th><th>Status</th><th>Roteiro</th><th>Contrato</th><th class="num">Valor</th><th>Pagamento</th><th>Datas</th></tr></thead><tbody>
        ${camps.map((p) => `<tr class="clicavel ${p.ativa === false ? "escondido" : ""}" data-camp="${esc(p.id)}">
          <td><b>${esc(p.campanha || "Sem nome")}</b>${p.tipo === "Publicidade" ? ' <span class="pilula rosa">publi</span>' : ""}${p.ativa === false ? ' <span class="pilula cinza">finalizada</span>' : ""}</td>
          <td><span class="pilula ${COR_STATUS[p.status] || "cinza"}">${esc(p.status || "")}</span></td>
          <td>${esc((ROTEIRO.find((r) => r[0] === p.roteiro) || [, p.roteiro || ""])[1])}</td>
          <td>${esc((CONTRATO.find((r) => r[0] === p.contrato) || [, p.contrato || ""])[1])}${dataValida(p.contrato_data) ? `<br><small class="apagada">${dataBR(p.contrato_data)}</small>` : ""}</td>
          <td class="num">${p.permuta ? '<span class="pilula caramelo">permuta</span>' : reais(p.valor)}</td>
          <td>${p.permuta ? "" : `<span class="pilula ${p.pagamento === "pago" ? "verde" : "amarelo"}">${p.pagamento === "pago" ? "Pago" : "Pendente"}</span>`}${p.forma_pagamento ? ` <small>${esc(p.forma_pagamento)}</small>` : ""}${dataValida(p.data_pagamento) ? `<br><small class="apagada">${dataBR(p.data_pagamento)}</small>` : ""}</td>
          <td style="white-space:nowrap"><small>${[dataValida(p.inicio) ? "de " + dataBR(p.inicio) : "", dataValida(p.fim) ? "até " + dataBR(p.fim) : "", dataValida(p.prazo) ? "prazo " + dataBR(p.prazo) : ""].filter(Boolean).join("<br>")}</small></td>
        </tr>`).join("")}</tbody></table></div>` : `<p class="vazio">Nenhuma campanha desta marca ainda.</p>`}

      <div class="ficha-secao"><h3>Vendas e comissão</h3>
        <span><button type="button" class="botao mini" data-acao="importar">${IC.baixar} Importar planilha</button>
        <button type="button" class="botao mini" data-acao="nova-venda">${IC.mais} Lançar mês</button></span></div>
      <p class="ajuda-p">As plataformas não deixam o painel puxar as vendas sozinho sem uma chave secreta. Lance o mês aqui ou importe a planilha de relatório que a plataforma deixa baixar.</p>
      ${vendas.length ? `<div class="tabela-wrap"><table class="tabela"><thead><tr><th>Mês</th><th class="num">Vendas</th><th class="num">Valor vendido</th><th class="num">Comissão</th><th>Obs</th></tr></thead><tbody>
        ${vendas.map((v) => `<tr class="clicavel" data-venda="${esc(v.id)}"><td>${dataValida(v.mes) ? esc(nomeDoMes(v.mes.slice(0, 7))) : ""}</td><td class="num">${num(v.qtd_vendas)}</td><td class="num">${reais(v.valor_vendido)}</td><td class="num"><b>${reais(v.comissao)}</b></td><td class="corta">${esc(v.obs)}</td></tr>`).join("")}
        <tr><td><b>Total</b></td><td class="num">${vendas.reduce((t, v) => t + num(v.qtd_vendas), 0)}</td><td class="num">${reais(vendas.reduce((t, v) => t + num(v.valor_vendido), 0))}</td><td class="num"><b>${reais(totalCom)}</b></td><td></td></tr>
      </tbody></table></div>` : ""}

      <div class="ficha-secao"><h3>Anexos</h3></div>
      <div class="anexar">
        <select data-anexo-tipo aria-label="Tipo de arquivo">${TIPOS_ANEXO.map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}</select>
        <select data-anexo-camp aria-label="Campanha"><option value="">Sem campanha</option>${camps.map((p) => `<option value="${esc(p.id)}">${esc(p.campanha)}</option>`).join("")}</select>
        <label class="botao principal">${IC.mais} Escolher arquivo<input type="file" multiple data-acao="anexar" hidden></label>
        <button type="button" class="botao" data-acao="anexar-link">Guardar link</button>
      </div>
      ${anexos.length ? `<ul class="limpa lista-anexos">${anexos.map((a) => `<li>
          <span class="pilula ${a.tipo === "contrato" ? "verde" : a.tipo === "briefing" ? "azul" : a.tipo === "roteiro" ? "caramelo" : a.tipo === "video" ? "rosa" : "cinza"}">${esc((TIPOS_ANEXO.find((t) => t[0] === a.tipo) || [, "Outro"])[1])}</span>
          <span class="titulo"><b>${esc(a.nome || "arquivo")}</b>${a.campanha_id ? ` <small class="apagada">· ${esc(nomeCamp(a.campanha_id))}</small>` : ""}${a.tamanho ? ` <small class="apagada">· ${tamanhoTexto(a.tamanho)}</small>` : ""}</span>
          <button type="button" class="botao mini" data-abrir-anexo="${esc(a.id)}">Abrir</button>
          <button type="button" class="icone-btn" data-apagar-anexo="${esc(a.id)}" aria-label="Apagar anexo" title="Apagar">${IC.apagar}</button></li>`).join("")}</ul>`
        : `<p class="vazio">Nenhum arquivo ainda. Briefing, roteiro, contrato e vídeo (até 50 MB cada).</p>`}`,
      `<button type="button" class="botao" data-fechar2>Fechar</button>`, "xl");
    const meio = $(".meio", janela);
    $("[data-fechar2]", janela).addEventListener("click", () => janela.close());
    pintarLogos(janela);
    meio.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-acao],[data-camp],[data-venda],[data-copiar],[data-abrir-anexo],[data-apagar-anexo]"); if (!b) return;
      if (b.dataset.copiar) { copiar(b.dataset.copiar); return; }
      if (b.dataset.camp) { const p = E.campanhas.find((x) => x.id === b.dataset.camp); if (p) formCampanha(p, null, () => fichaMarca(m)); return; }
      if (b.dataset.venda) { const v = E.vendas.find((x) => x.id === b.dataset.venda); if (v) formVenda(m, v); return; }
      if (b.dataset.abrirAnexo) {
        const a = E.anexos.find((x) => x.id === b.dataset.abrirAnexo); if (!a) return;
        if (a.caminho) abrirArquivo(a.caminho); else if (linkSeguro(a.link)) window.open(linkSeguro(a.link), "_blank", "noopener");
        return;
      }
      if (b.dataset.apagarAnexo) {
        const a = E.anexos.find((x) => x.id === b.dataset.apagarAnexo); if (!a) return;
        if (!confirm(`Apagar "${a.nome}"? Isso não dá pra desfazer.`)) return;
        if (a.caminho) { const { error } = await sb.storage.from("anexos").remove([a.caminho]); if (error) { recado("Não consegui apagar o arquivo. Tente de novo.", true); return; } }
        if (await apagar("anexos", a.id)) { E.anexos = E.anexos.filter((x) => x !== a); recado("Apagado"); fichaMarca(m); }
        return;
      }
      const acao = b.dataset.acao;
      if (acao === "editar") formMarca(m, (mm) => fichaMarca(mm));
      else if (acao === "no-site") { const s2 = await gravar("marcas", { no_site: m.no_site === false }, m.id); if (s2) { Object.assign(m, s2); recado(s2.no_site ? "Vai aparecer no portfólio" : "Tirado do portfólio"); fichaMarca(m); } }
      else if (acao === "nova-camp") formCampanha(null, m, () => fichaMarca(m));
      else if (acao === "nova-venda") formVenda(m);
      else if (acao === "importar") importarVendas(m);
      else if (acao === "anexar-link") {
        const link = prompt("Cole o link do arquivo (Google Drive, WeTransfer, Dropbox...):"); if (!link) return;
        const seguro = linkSeguro(/^https?:\/\//i.test(link.trim()) ? link.trim() : "https://" + link.trim());
        if (!seguro) { recado("Esse link não parece um endereço de site.", true); return; }
        const nome = prompt("Que nome dar pra esse arquivo?", "Vídeo") || "Link";
        const salvo = await gravar("anexos", { marca_id: m.id, campanha_id: $("[data-anexo-camp]", meio).value || null, tipo: $("[data-anexo-tipo]", meio).value, nome, link: seguro });
        if (salvo) { E.anexos.push(salvo); recado("Link guardado"); fichaMarca(m); }
      }
    });
    meio.addEventListener("change", async (e) => {
      const inp = e.target.closest("input[type=file]"); if (!inp || !inp.files.length) return;
      if (inp.dataset.acao === "logo") {
        const arq = inp.files[0];
        if (!/^image\//.test(arq.type)) { recado("Escolha uma imagem (PNG, JPG, WEBP ou SVG).", true); return; }
        if (arq.size > 5 * 1048576) { recado("Logo grande demais (máximo 5 MB).", true); return; }
        recado("Guardando o logo...");
        const caminho = `${m.id}-${Date.now()}-${nomeArquivo(arq.name)}`;
        const { error } = await sb.storage.from("logos-site").upload(caminho, arq, { upsert: false, contentType: arq.type });
        if (error) { recado(String(error.message || "").toLowerCase().includes("bucket") ? "A gaveta de logos ainda não existe. Rode o banco.sql de novo no Supabase." : "Não consegui guardar o logo. Tente de novo.", true); return; }
        const url = sb.storage.from("logos-site").getPublicUrl(caminho).data.publicUrl;
        const antigo = m.logo;
        const salvo = await gravar("marcas", { logo: url }, m.id);
        if (salvo) {
          Object.assign(m, salvo);
          if (antigo && !/^https:\/\//.test(antigo)) sb.storage.from("anexos").remove([antigo]).catch(() => {});
          else if (antigo && antigo.includes("/logos-site/")) sb.storage.from("logos-site").remove([decodeURIComponent(antigo.split("/logos-site/")[1])]).catch(() => {});
          recado(m.no_site !== false && m.situacao === "cliente" ? "Logo salvo. Já aparece no portfólio." : "Logo salvo"); fichaMarca(m); desenhar();
        }
        return;
      }
      if (inp.dataset.acao === "anexar") {
        const tipo = $("[data-anexo-tipo]", meio).value, camp = $("[data-anexo-camp]", meio).value || null;
        const arquivos = [...inp.files];
        let ok = 0;
        for (const arq of arquivos) {
          recado(`Guardando "${arq.name}"...`);
          const caminho = await guardarArquivo(arq, m.id); if (!caminho) continue;
          const salvo = await gravar("anexos", { marca_id: m.id, campanha_id: camp, tipo, nome: arq.name, caminho, tamanho: arq.size });
          if (salvo) { E.anexos.push(salvo); ok++; }
        }
        if (ok) { recado(ok === 1 ? "Arquivo guardado" : `${ok} arquivos guardados`); fichaMarca(m); }
      }
    });
  }

  function formVenda(m, v) {
    abrirFormulario({
      titulo: v ? "Editar vendas do mês" : `Lançar vendas de ${m.nome}`,
      valores: v ? Object.assign({}, v, { mes: String(v.mes || "").slice(0, 7) }) : { mes: hoje().slice(0, 7), qtd_vendas: 0, valor_vendido: 0, comissao: 0 },
      campos: [
        { nome: "mes", rotulo: "Mês", tipo: "month", obrigatorio: true },
        { nome: "qtd_vendas", rotulo: "Quantidade de vendas", tipo: "number" },
        { nome: "valor_vendido", rotulo: "Valor vendido (R$)", tipo: "number", passo: "0.01" },
        { nome: "comissao", rotulo: "Comissão (R$)", tipo: "number", passo: "0.01", ajuda: num(m.comissao_pct) ? `Deixe 0 pra calcular ${String(num(m.comissao_pct)).replace(".", ",")}% do valor vendido.` : "" },
        { nome: "obs", rotulo: "Observação", tipo: "textarea" }
      ],
      aoSalvar: async (obj) => {
        obj.mes = /^\d{4}-\d{2}$/.test(obj.mes) ? obj.mes + "-01" : hoje().slice(0, 7) + "-01";
        obj.qtd_vendas = Math.round(num(obj.qtd_vendas));
        if (!num(obj.comissao) && num(m.comissao_pct)) obj.comissao = Math.round(num(obj.valor_vendido) * num(m.comissao_pct)) / 100;
        obj.marca_id = m.id;
        const salvo = await gravar("vendas", obj, v && v.id);
        if (!salvo) return false;
        if (v) Object.assign(v, salvo); else E.vendas.push(salvo);
        setTimeout(() => fichaMarca(m), 0);
        return true;
      },
      aoApagar: v ? async () => { const ok = await apagar("vendas", v.id); if (ok) { E.vendas = E.vendas.filter((x) => x !== v); setTimeout(() => fichaMarca(m), 0); } return ok; } : null
    });
  }

  /* importa a planilha (CSV) que a plataforma deixa baixar: soma por mês */
  function lerCSV(texto) {
    texto = texto.replace(/^﻿/, "");
    const primeira = texto.split(/\r?\n/)[0] || "";
    const sep = (primeira.match(/;/g) || []).length > (primeira.match(/,/g) || []).length ? ";" : (primeira.includes("\t") ? "\t" : ",");
    const linhas = []; let campo = "", linha = [], aspas = false;
    for (let i = 0; i < texto.length; i++) {
      const c = texto[i];
      if (aspas) { if (c === '"') { if (texto[i + 1] === '"') { campo += '"'; i++; } else aspas = false; } else campo += c; continue; }
      if (c === '"') aspas = true;
      else if (c === sep) { linha.push(campo); campo = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && texto[i + 1] === "\n") i++; linha.push(campo); campo = ""; if (linha.some((x) => x.trim())) linhas.push(linha); linha = []; }
      else campo += c;
    }
    linha.push(campo); if (linha.some((x) => x.trim())) linhas.push(linha);
    return linhas;
  }
  function numeroBR(t) {
    let s = String(t || "").replace(/[^\d,.-]/g, "");
    if (s.includes(",") && s.includes(".")) s = s.lastIndexOf(",") > s.lastIndexOf(".") ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
    else if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
    return num(parseFloat(s));
  }
  function mesDe(t) {
    const s = String(t || "").trim();
    let m = s.match(/^(\d{4})-(\d{2})/); if (m) return `${m[1]}-${m[2]}`;
    m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/); if (m) { const a = m[3].length === 2 ? "20" + m[3] : m[3]; return `${a}-${pad(m[2])}`; }
    return "";
  }
  function importarVendas(m) {
    abrirJanela(`Importar planilha de ${esc(m.nome)}`, `
      <p class="ajuda-p" style="margin-top:0">Baixe o relatório de vendas na plataforma (Hotmart, Shopee, Amazon, TikTok Shop, Awin...) em CSV e escolha aqui. O painel soma as vendas por mês.</p>
      <input type="file" accept=".csv,text/csv,.txt" id="csv-arquivo">
      <div id="csv-mapa"></div>`,
      `<button type="button" class="botao" data-fechar2>Cancelar</button><button type="button" class="botao principal" id="csv-ok" disabled>Importar</button>`);
    $("[data-fechar2]", janela).addEventListener("click", () => fichaMarca(m));
    let linhas = [];
    $("#csv-arquivo", janela).addEventListener("change", async (e) => {
      const arq = e.target.files[0]; if (!arq) return;
      linhas = lerCSV(await arq.text());
      if (linhas.length < 2) { $("#csv-mapa", janela).innerHTML = `<p class="faixa-aviso info">Não achei linhas nessa planilha.</p>`; return; }
      const cab = linhas[0];
      const acha = (...ps) => { const i = cab.findIndex((c) => ps.some((p) => norm(c).includes(p))); return i; };
      const sel = (id, rot, idx, opcional) => `<div class="campo"><label for="${id}">${rot}</label><select id="${id}">${opcional ? `<option value="-1">Contar cada linha como 1 venda</option>` : ""}${cab.map((c, i) => `<option value="${i}" ${i === idx ? "selected" : ""}>${esc(c || "coluna " + (i + 1))}</option>`).join("")}</select></div>`;
      $("#csv-mapa", janela).innerHTML = `<p class="ajuda-p">Achei ${linhas.length - 1} linhas. Confira qual coluna é cada coisa:</p>
        <div class="grade-form">${sel("csv-data", "Data", acha("data", "date"))}${sel("csv-valor", "Valor vendido", acha("valor", "total", "preco", "price", "amount"))}
        ${sel("csv-com", "Comissão", acha("comiss", "commission", "ganho", "earning"))}${sel("csv-qtd", "Quantidade", acha("quant", "qtd", "qty", "itens"), true)}</div>`;
      if (acha("quant", "qtd", "qty", "itens") < 0) $("#csv-qtd", janela).value = "-1";
      $("#csv-ok", janela).disabled = false;
    });
    $("#csv-ok", janela).addEventListener("click", async () => {
      const iD = Number($("#csv-data", janela).value), iV = Number($("#csv-valor", janela).value), iC = Number($("#csv-com", janela).value), iQ = Number($("#csv-qtd", janela).value);
      const porMes = {};
      linhas.slice(1).forEach((l) => {
        const mes = mesDe(l[iD]); if (!mes) return;
        const t = porMes[mes] = porMes[mes] || { qtd: 0, valor: 0, com: 0 };
        t.qtd += iQ >= 0 ? Math.round(numeroBR(l[iQ])) : 1; t.valor += numeroBR(l[iV]); t.com += numeroBR(l[iC]);
      });
      const meses = Object.keys(porMes).sort();
      if (!meses.length) { recado("Não reconheci as datas dessa coluna.", true); return; }
      const b = $("#csv-ok", janela); b.disabled = true; b.textContent = "Importando...";
      for (const mes of meses) {
        const t = porMes[mes], ja = E.vendas.find((v) => v.marca_id === m.id && String(v.mes).slice(0, 7) === mes);
        const obj = { marca_id: m.id, mes: mes + "-01", qtd_vendas: t.qtd, valor_vendido: Math.round(t.valor * 100) / 100, comissao: Math.round(t.com * 100) / 100, obs: "importado da planilha" };
        const salvo = await gravar("vendas", obj, ja && ja.id);
        if (salvo) { if (ja) Object.assign(ja, salvo); else E.vendas.push(salvo); }
      }
      recado(`${plural(meses.length, "mês importado", "meses importados")}`);
      fichaMarca(m);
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
    if (f === "todos" || TIPOS_CAL.some((t) => t[0] === f)) E.calendario.forEach((c) => {
      if (!dataValida(c.data)) return;
      if (f !== "todos" && c.tipo !== f) return;
      itens.push({ origem: "cal", ref: c, data: c.data.slice(0, 10), tipo: c.tipo || "gravar", titulo: c.titulo, marca: c.marca, feito: c.status === "feito" });
    });
    if (f === "todos" || f === "prazo") E.campanhas.forEach((p) => {
      if (!dataValida(p.prazo)) return;
      itens.push({ origem: "camp", ref: p, data: p.prazo.slice(0, 10), tipo: "prazo", titulo: "Prazo: " + (p.campanha || "campanha"), marca: p.cliente, feito: p.status === "Entregue" });
    });
    if (f === "todos" || f === "campanha") E.campanhas.forEach((p) => {
      if (dataValida(p.inicio)) itens.push({ origem: "camp", ref: p, data: p.inicio.slice(0, 10), tipo: "campanha", titulo: "Começa: " + (p.campanha || "campanha"), marca: p.cliente, feito: p.ativa === false });
      if (dataValida(p.fim) && (!dataValida(p.inicio) || p.fim.slice(0, 10) !== p.inicio.slice(0, 10))) itens.push({ origem: "camp", ref: p, data: p.fim.slice(0, 10), tipo: "campanha", titulo: "Termina: " + (p.campanha || "campanha"), marca: p.cliente, feito: p.ativa === false });
    });
    if (f === "todos" || f === "pagamento") E.campanhas.forEach((p) => {
      if (!dataValida(p.data_pagamento) || p.permuta) return;
      itens.push({ origem: "camp", ref: p, data: p.data_pagamento.slice(0, 10), tipo: "pagamento", titulo: `Pagamento: ${reais(p.valor)}`, marca: p.cliente || p.campanha, feito: p.pagamento === "pago" });
    });
    /* stories do plano automático viram um item só por dia, pra não esconder o resto */
    const storiesDia = {};
    if (f === "todos" || f === "entrega") E.entregas.forEach((e) => {
      if (!dataValida(e.data)) return;
      if (e.origem === "plano" && e.formato === "stories") { const d = e.data.slice(0, 10); (storiesDia[d] = storiesDia[d] || []).push(e); return; }
      itens.push({ origem: "ent", ref: e, data: e.data.slice(0, 10), tipo: "entrega", titulo: `${e.hora ? String(e.hora).slice(0, 5) + " " : ""}${e.origem === "plano" ? "" : formatoEnt(e.formato) + ": "}${e.titulo || ""}`, marca: e.marca_id ? nomeMarca(e.marca_id) : "", feito: e.situacao === "postado" });
    });
    Object.entries(storiesDia).forEach(([d, l]) => {
      const feitos = l.filter((e) => e.situacao === "postado").length;
      itens.push({ origem: "stories", ref: null, data: d, tipo: "entrega", titulo: `Stories de ${plural(l.length, "marca", "marcas")}${feitos ? ` (${feitos} feitos)` : ""}`, marca: l.map((e) => nomeMarca(e.marca_id)).filter(Boolean).join(", "), feito: feitos === l.length });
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
        .map((p) => ({ origem: "camp", ref: p, data: p.prazo.slice(0, 10), tipo: "prazo", titulo: "Prazo: " + (p.campanha || "campanha"), marca: p.cliente })),
      ...E.campanhas.filter((p) => pendente(p) && dataValida(p.data_pagamento) && p.data_pagamento.slice(0, 10) < h)
        .map((p) => ({ origem: "camp", ref: p, data: p.data_pagamento.slice(0, 10), tipo: "pagamento", titulo: `Pagamento: ${reais(p.valor)}`, marca: p.cliente || p.campanha })),
      ...E.entregas.filter((e) => dataValida(e.data) && e.data.slice(0, 10) < h && e.situacao !== "postado")
        .map((e) => ({ origem: "ent", ref: e, data: e.data.slice(0, 10), tipo: "entrega", titulo: `${formatoEnt(e.formato)}: ${e.titulo || ""}`, marca: e.marca_id ? nomeMarca(e.marca_id) : "" }))
    ].sort((a, b) => compara(a.data, b.data));
    const rotTipo = { gravar: ["Gravar", "rosa"], editar: ["Editar", "azul"], postar: ["Postar", "verde"], prazo: ["Prazo", "caramelo"], pagamento: ["Pagamento", "verde"], entrega: ["Entrega", "azul"], campanha: ["Campanha", "cinza"] };

    el.innerHTML = `
      <div class="cal-barra">
        <button type="button" class="icone-btn" id="mes-ant" aria-label="Mês anterior">${IC.esq}</button>
        <span class="mes">${esc(nomeMes)}</span>
        <button type="button" class="icone-btn" id="mes-prox" aria-label="Próximo mês">${IC.dir}</button>
        <button type="button" class="botao mini" id="este-mes">Este mês</button>
        <span class="espaco" style="flex:1"></span>
        <div class="chips" id="filtro-cal">
          ${[["todos", "Todos"], ...TIPOS_CAL, ["entrega", "Entregas"], ["prazo", "Prazos"], ["campanha", "Campanhas"], ["pagamento", "Pagamentos"]].map(([v, t]) => `<button type="button" class="chip ${filtro === v ? "ativo" : ""}" data-filtro="${v}">${t}</button>`).join("")}
        </div>
        <button type="button" class="botao principal" id="add-cal">${IC.mais} Adicionar</button>
      </div>
      ${tabelaOk.calendario === false ? `<div class="faixa-aviso info">A tabela do calendário não abriu, então aparecem só os prazos das campanhas.</div>` : ""}
      <div class="cal-grade" id="grade-cal">${grade}</div>
      <div class="legenda-cal">
        <span><i style="background:var(--rosa)"></i>Gravar</span><span><i style="background:var(--azul)"></i>Editar</span>
        <span><i style="background:var(--verde)"></i>Postar</span><span><i style="background:var(--caramelo);border-radius:2px"></i>Prazo de campanha</span>
        <span><i style="background:#6b5bd2"></i>Entrega (Stories, Reels, TikTok)</span><span><i style="background:#1f8a7a;border-radius:2px"></i>Pagamento</span>
        <span><i style="background:var(--cinza)"></i>Começo e fim de campanha</span>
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
    if (it.origem === "camp") { const m = marcaDaCampanha(it.ref); if (m) fichaMarca(m); else formCampanha(it.ref); }
    else if (it.origem === "ent") fichaEntrega(it.ref);
    else if (it.origem === "stories") { if (janela.open) janela.close(); E.entUI.inicio = segundaDe(it.data); E.entUI.sub = "semana"; location.hash = "entregas"; }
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
  function formCampanha(p, marcaFixa, depois, preset) {
    const marcasOrdem = real(E.marcas).concat(E.marcas.filter((x) => x.exemplo)).sort((a, b) => compara(a.nome, b.nome));
    const marcaAtual = p ? marcaDaCampanha(p) : marcaFixa;
    const valores = p ? Object.assign({}, p, { marca_id: marcaAtual ? marcaAtual.id : "" })
      : { tipo: "Conteúdo", status: "Briefing", roteiro: "a fazer", contrato: "sem contrato", qtd: 1, valor: 0, pagamento: "pendente", ativa: true, favorita: false, permuta: false, marca_id: marcaFixa ? marcaFixa.id : "", fechamento: hoje() };
    if (!p && preset) Object.assign(valores, preset);
    abrirFormulario({
      titulo: p ? "Editar campanha" : preset && preset.permuta ? "Nova permuta" : "Adicionar campanha",
      valores,
      campos: [
        { nome: "campanha", rotulo: "Campanha", obrigatorio: true, inteiro: true },
        { nome: "marca_id", rotulo: "Marca", tipo: "select", nulo: true, opcoes: [["", p && !marcaAtual && p.cliente ? `${p.cliente} (sem ficha)` : "Sem marca"]].concat(marcasOrdem.map((x) => [x.id, x.nome])) },
        { nome: "tipo", rotulo: "É publicidade?", tipo: "select", opcoes: [["Conteúdo", "Não, só conteúdo (UGC)"], ["Publicidade", "Sim, publicidade no meu perfil"]] },
        { nome: "status", rotulo: "Status", tipo: "select", opcoes: STATUS.map((s) => [s, s]) },
        { nome: "roteiro", rotulo: "Situação do roteiro", tipo: "select", opcoes: ROTEIRO },
        { nome: "contrato", rotulo: "Contrato", tipo: "select", opcoes: CONTRATO },
        { nome: "contrato_data", rotulo: "Assinatura do contrato", tipo: "date" },
        { nome: "fechamento", rotulo: "Fechamento", tipo: "date" },
        { nome: "inicio", rotulo: "Começo da campanha", tipo: "date", ajuda: "Aparece sozinho no calendário." },
        { nome: "fim", rotulo: "Fim da campanha", tipo: "date" },
        { nome: "prazo", rotulo: "Prazo de entrega", tipo: "date" },
        { nome: "qtd", rotulo: "Quantidade de vídeos", tipo: "number" },
        { nome: "valor", rotulo: "Valor (R$)", tipo: "number", passo: "0.01" },
        { nome: "permuta", rotulo: "É permuta (paga em produto)", tipo: "checkbox" },
        { nome: "produto", rotulo: "Produto recebido (se for permuta)", ajuda: "No valor, coloque o preço de loja do produto." },
        { nome: "direitos", rotulo: "Direito de uso combinado", sugestoes: ["Uso em anúncio por 30 dias", "Uso em anúncio por 90 dias", "Só no perfil da marca", "Só no meu perfil"] },
        { nome: "direitos_ate", rotulo: "Uso do vídeo até", tipo: "date", ajuda: "O painel avisa quando estiver acabando." },
        { nome: "forma_pagamento", rotulo: "Forma de pagamento", sugestoes: ["Pix", "Transferência", "Boleto", "Pela plataforma", "Pela agência", "Nota fiscal"].concat(E.campanhas.map((x) => x.forma_pagamento)) },
        { nome: "pagamento", rotulo: "Situação do pagamento", tipo: "select", opcoes: [["pendente", "Pendente"], ["pago", "Pago"]] },
        { nome: "data_pagamento", rotulo: "Data do pagamento", tipo: "date", ajuda: "Aparece sozinho no calendário." },
        { nome: "ativa", rotulo: "Campanha ativa (desmarque quando finalizar)", tipo: "checkbox", inteiro: true },
        { nome: "favorita", rotulo: "Destacar com estrela", tipo: "checkbox", inteiro: true }
      ],
      aoSalvar: async (obj) => {
        obj.qtd = Math.round(num(obj.qtd));
        const mk = obj.marca_id ? E.marcas.find((x) => x.id === obj.marca_id) : null;
        obj.cliente = mk ? mk.nome : (p ? p.cliente || "" : "");
        const salvo = await gravar("campanhas", obj, p && p.id);
        if (!salvo) return false;
        if (p) Object.assign(p, salvo); else E.campanhas.push(salvo);
        desenhar();
        if (depois) setTimeout(depois, 0);
        return true;
      },
      aoApagar: p ? async () => { const ok = await apagar("campanhas", p.id); if (ok) { E.campanhas = E.campanhas.filter((x) => x !== p); desenhar(); if (depois) setTimeout(depois, 0); } return ok; } : null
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
      ${TEXTOS.map((sec) => `<details class="sanfona sem-emoji" data-texto="${sec.chave}" ${E.chkUI.abertas.has("t:" + sec.chave) ? "open" : ""}>
        <summary><h3>${esc(sec.titulo)}</h3>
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
     INÍCIO: o resumo do dia
     ===================================================================== */
  const SIT_ENT = [["planejado", "Planejado", "cinza"], ["roteiro pronto", "Roteiro pronto", "azul"], ["gravado", "Gravado", "rosa"], ["editado", "Editado", "caramelo"], ["aprovado", "Aprovado", "amarelo"], ["postado", "Postado", "verde"]];
  const FORMATOS_ENT = [["stories", "Stories"], ["reels", "Reels"], ["feed", "Feed"], ["tiktok", "TikTok"], ["video", "Enviar vídeo"]];
  const sitEnt = (s) => SIT_ENT.find((x) => x[0] === s) || SIT_ENT[0];
  const formatoEnt = (f) => (FORMATOS_ENT.find((x) => x[0] === f) || [f, f || ""])[1];
  const horaAgora = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  function entregaAtrasada(e) {
    if (e.situacao === "postado" || !dataValida(e.data)) return false;
    const d = e.data.slice(0, 10), h = hoje();
    return d < h || (d === h && e.hora && String(e.hora).slice(0, 5) < horaAgora());
  }
  const ordemEntrega = (a, b) => compara(a.data, b.data) || compara(a.hora || "99", b.hora || "99");
  const selectSituacao = (e) => `<select class="sit-select sit-${esc(sitEnt(e.situacao)[2])}" data-sit-ent="${esc(e.id)}" aria-label="Situação">${SIT_ENT.map(([v, t]) => `<option value="${v}" ${e.situacao === v ? "selected" : ""}>${t}</option>`).join("")}</select>`;
  function linhaEntrega(e, comData) {
    const marca = e.marca_id ? nomeMarca(e.marca_id) : "";
    return `<li class="${entregaAtrasada(e) ? "atrasada" : ""}" data-ent="${esc(e.id)}">
      <span class="pilula ${e.formato === "stories" ? "rosa" : e.formato === "tiktok" ? "azul" : e.formato === "feed" ? "verde" : e.formato === "video" ? "cinza" : "caramelo"}">${esc(formatoEnt(e.formato))}</span>
      <span class="titulo"><b>${esc(e.titulo || "Sem título")}</b>${marca ? ` <span class="apagada">· ${esc(marca)}</span>` : ""}<br>
        <small class="apagada">${comData ? dataBR(e.data) + " " : ""}${e.hora ? String(e.hora).slice(0, 5) : ""}</small>${etiquetasMateriais(e)}</span>
      ${selectSituacao(e)}</li>`;
  }
  async function mudarSituacao(sel) {
    const e = E.entregas.find((x) => x.id === sel.dataset.sitEnt); if (!e) return;
    const salvo = await gravar("entregas", { situacao: sel.value }, e.id);
    if (salvo) { Object.assign(e, salvo); recado(salvo.situacao === "postado" ? "Postado! Uma a menos." : "Situação salva"); desenhar(); }
    else sel.value = e.situacao;
  }
  function ligarListaEntregas(raiz) {
    raiz.addEventListener("change", async (ev) => {
      const s = ev.target.closest("[data-sit-ent]"); if (s) { mudarSituacao(s); return; }
      const p = ev.target.closest("[data-postado]"); if (!p) return;
      const e = E.entregas.find((x) => x.id === p.dataset.postado); if (!e) return;
      const salvo = await gravar("entregas", { situacao: p.checked ? "postado" : "planejado" }, e.id);
      if (salvo) { Object.assign(e, salvo); recado(p.checked ? "Postado!" : "Voltou pra planejado"); desenhar(); } else p.checked = !p.checked;
    });
    raiz.addEventListener("click", (ev) => {
      if (ev.target.closest("select,input,label")) return;
      const li = ev.target.closest("[data-ent]"); if (!li) return;
      const e = E.entregas.find((x) => x.id === li.dataset.ent); if (e) fichaEntrega(e);
    });
  }

  function telaInicio(el) {
    const h = hoje(), mes = h.slice(0, 7);
    const entHoje = E.entregas.filter((e) => String(e.data).slice(0, 10) === h).sort(ordemEntrega);
    const entAtras = E.entregas.filter(entregaAtrasada).sort(ordemEntrega);
    const prazosAtras = real(E.campanhas).filter((p) => dataValida(p.prazo) && p.prazo.slice(0, 10) < h && p.status !== "Entregue" && p.ativa !== false);
    const pagAtras = real(E.campanhas).filter((p) => pendente(p) && dataValida(p.data_pagamento) && p.data_pagamento.slice(0, 10) < h);
    const aReceber = real(E.campanhas).filter(pendente).sort((a, b) => compara(a.data_pagamento || "9999", b.data_pagamento || "9999"));
    const totalReceber = aReceber.reduce((t, p) => t + num(p.valor), 0);
    const recebidoMes = real(E.campanhas).filter((p) => p.pagamento === "pago" && !p.permuta && dataValida(p.data_pagamento) && p.data_pagamento.slice(0, 7) === mes).reduce((t, p) => t + num(p.valor), 0)
      + E.lancamentos.filter((l) => l.tipo === "entrada" && l.situacao === "recebido" && lancNoMes(l, mes)).reduce((t, l) => t + num(l.valor), 0);
    const vendasMes = E.vendas.filter((v) => String(v.mes || "").slice(0, 7) === mes);
    const comMes = vendasMes.reduce((t, v) => t + num(v.comissao), 0);
    const metaAj = E.ajustes.find((a) => a.chave === "meta_mes");
    const meta = metaAj ? num(metaAj.valor) : 0;
    const calHoje = E.calendario.filter((c) => !c.exemplo && String(c.data).slice(0, 10) === h && c.status !== "feito");
    const proximas = E.entregas.filter((e) => { const d = String(e.data).slice(0, 10); return d > h && d <= somaDias(h, 7) && e.situacao !== "postado"; }).sort(ordemEntrega);
    const totalAtrasos = entAtras.length + prazosAtras.length + pagAtras.length;
    const saud = new Date().getHours() < 12 ? "Bom dia" : new Date().getHours() < 18 ? "Boa tarde" : "Boa noite";

    el.innerHTML = `
      <header class="oi"><div><p class="oi-data">${esc(paraData(h).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }))}</p>
        <p class="oi-nome">${saud}, Jordana!</p>
        <p>${totalAtrasos ? `Tem ${plural(totalAtrasos, "coisa atrasada", "coisas atrasadas")} pra resolver primeiro.` : entHoje.length ? `${plural(entHoje.length, "entrega", "entregas")} pra hoje. Bora!` : "Tudo em dia por aqui."}</p></div>
        <a href="#vida" class="oi-meta">${(() => { const mt = E.metas.find((m) => m.fonte === "seguidores" && !m.feita_em), dt = E.metas.filter((m) => m.tipo === "data" && !m.feita_em && m.data >= h).sort((a, b) => compara(a.data, b.data))[0];
          return `${mt ? `<span><b>${inteiro(progresso(mt).falta)}</b> pra ${esc(mt.titulo)}</span>` : ""}${dt ? `<span><b>${inteiro(diasEntre(h, dt.data))}</b> dias pra ${esc(dt.titulo)}</span>` : ""}<em>Ver o meu 2027</em>`; })()}</a></header>
      <div class="faixa-numeros">
        <div><span>Entregas de hoje</span><strong>${entHoje.length}</strong><small>${entHoje.filter((e) => e.situacao === "postado").length} já postada(s)</small></div>
        <div><span>Atrasos</span><strong class="${totalAtrasos ? "texto-vermelho" : ""}">${totalAtrasos}</strong><small>${totalAtrasos ? "entregas, prazos e pagamentos" : "tudo em dia"}</small></div>
        <div><span>A receber</span><strong>${reais(totalReceber)}</strong><small>${plural(aReceber.length, "campanha", "campanhas")}</small></div>
        <div><span>Comissões do mês</span><strong>${reais(comMes)}</strong><small>${plural(vendasMes.length, "lançamento", "lançamentos")}</small></div>
        <div><span>Recebido no mês</span><strong>${reais(recebidoMes)}</strong>${meta ? `<small>${recebidoMes + comMes >= meta ? "meta batida!" : `faltam ${reais(meta - recebidoMes - comMes)} pra meta de ${reais(meta)}`}</small>` : ""}</div>
      </div>
      <div class="duas-colunas iguais">
        <section class="cartao">
          <div class="cartao-topo"><h2>Hoje</h2><button type="button" class="botao mini" id="ini-add">${IC.mais} Entrega</button></div>
          ${entHoje.length || calHoje.length ? `<ul class="limpa lista-ent" id="ini-hoje">${entHoje.map((e) => linhaEntrega(e)).join("")}
            ${calHoje.map((c) => `<li data-cal="${esc(c.id)}"><span class="pilula ${c.tipo === "gravar" ? "rosa" : c.tipo === "editar" ? "azul" : "verde"}">${esc((TIPOS_CAL.find((t) => t[0] === c.tipo) || [, c.tipo])[1])}</span><span class="titulo"><b>${esc(c.titulo)}</b>${c.marca ? ` <span class="apagada">· ${esc(c.marca)}</span>` : ""}</span></li>`).join("")}</ul>`
            : `<p class="vazio">Nada marcado pra hoje.</p>`}
        </section>
        <section class="cartao">
          <h2>Atrasados</h2>
          ${totalAtrasos ? `<ul class="limpa lista-ent" id="ini-atras">${entAtras.map((e) => linhaEntrega(e, true)).join("")}
            ${prazosAtras.map((p) => `<li data-abrir-camp="${esc(p.id)}"><span class="pilula caramelo">Prazo</span><span class="titulo"><b>${esc(p.campanha)}</b> <span class="apagada">· ${esc(p.cliente)}</span><br><small class="apagada">${dataBR(p.prazo)}</small></span><span class="pilula vermelho">há ${plural(diasEntre(p.prazo, h), "dia", "dias")}</span></li>`).join("")}
            ${pagAtras.map((p) => `<li data-abrir-camp="${esc(p.id)}"><span class="pilula verde">Pagamento</span><span class="titulo"><b>${reais(p.valor)}</b> <span class="apagada">· ${esc(p.cliente || p.campanha)}</span><br><small class="apagada">era pra ${dataBR(p.data_pagamento)}</small></span><span class="pilula vermelho">há ${plural(diasEntre(p.data_pagamento, h), "dia", "dias")}</span></li>`).join("")}</ul>`
            : `<p class="vazio">Nada atrasado. Tudo em dia!</p>`}
        </section>
        ${direitosVencendo(15).length ? `<section class="cartao"><h2>Direitos de uso acabando</h2><ul class="limpa lista-ent">${direitosVencendo(15).map((p) => `<li data-abrir-camp="${esc(p.id)}"><span class="titulo"><b>${esc(p.cliente || "Sem marca")}</b> <span class="apagada">· ${esc(p.campanha)}</span><br><small class="apagada">até ${dataBR(p.direitos_ate)}</small></span><span class="pilula ${prazoDireito(p)[0]}">${prazoDireito(p)[1]}</span></li>`).join("")}</ul></section>` : ""}
        <section class="cartao">
          <h2>Valores a receber</h2>
          ${aReceber.length ? `<ul class="limpa lista-ent">${aReceber.slice(0, 8).map((p) => `<li data-abrir-camp="${esc(p.id)}"><span class="titulo"><b>${esc(p.cliente || "Sem marca")}</b> <span class="apagada">· ${esc(p.campanha)}</span><br>
              <small class="apagada">${dataValida(p.data_pagamento) ? "pagamento " + dataBR(p.data_pagamento) : "sem data de pagamento"}${p.forma_pagamento ? " · " + esc(p.forma_pagamento) : ""}</small></span><b class="valor-lista">${reais(p.valor)}</b></li>`).join("")}</ul>
              ${aReceber.length > 8 ? `<p class="ajuda-p"><a class="link-ig" href="#marcas">Ver todas na aba Marcas</a></p>` : ""}`
            : `<p class="vazio">Nenhum valor pendente.</p>`}
        </section>
        <section class="cartao">
          <h2>Comissões de ${esc(nomeDoMes(mes).split(" ")[0].toLowerCase())}</h2>
          ${vendasMes.length ? `<ul class="limpa lista-ent">${vendasMes.map((v) => `<li data-abrir-marca="${esc(v.marca_id)}"><span class="titulo"><b>${esc(nomeMarca(v.marca_id) || "Marca")}</b><br><small class="apagada">${num(v.qtd_vendas)} venda(s) · ${reais(v.valor_vendido)} vendidos</small></span><b class="valor-lista">${reais(v.comissao)}</b></li>`).join("")}</ul>`
            : `<p class="vazio">Nenhuma comissão lançada neste mês. Lance na ficha de cada marca.</p>`}
        </section>
      </div>
      <section class="cartao">
        <div class="cartao-topo"><h2>Próximos 7 dias</h2><a class="botao mini" href="#entregas">Ver a semana</a></div>
        ${proximas.length ? `<ul class="limpa lista-ent" id="ini-prox">${proximas.map((e) => linhaEntrega(e, true)).join("")}</ul>` : `<p class="vazio">Nenhuma entrega nos próximos dias.</p>`}
      </section>`;
    ligarListaEntregas(el);
    $("#ini-add", el).addEventListener("click", () => formEntrega(null, h));
    el.addEventListener("click", (ev) => {
      const c = ev.target.closest("[data-abrir-camp]");
      if (c) { const p = E.campanhas.find((x) => x.id === c.dataset.abrirCamp); if (p) { const m = marcaDaCampanha(p); if (m) fichaMarca(m); else formCampanha(p); } return; }
      const mk = ev.target.closest("[data-abrir-marca]");
      if (mk) { const m = E.marcas.find((x) => x.id === mk.dataset.abrirMarca); if (m) fichaMarca(m); return; }
      const cal = ev.target.closest("[data-cal]");
      if (cal) { const c2 = E.calendario.find((x) => x.id === cal.dataset.cal); if (c2) formCal(c2); }
    });
  }

  /* =====================================================================
     ENTREGAS DA SEMANA
     ===================================================================== */
  const segundaDe = (iso) => somaDias(iso, -((paraData(iso).getDay() + 6) % 7));
  function telaEntregas(el) {
    const u = E.entUI;
    if (!u.sub) u.sub = "semana";
    el.innerHTML = `<div class="sub-abas" role="tablist">${[["semana", "Semana"], ["plano", "Planejar a semana"]].map(([v, t]) => `<button type="button" role="tab" aria-selected="${u.sub === v}" class="${u.sub === v ? "ativo" : ""}" data-sub-ent="${v}">${t}</button>`).join("")}</div><div></div>`;
    $(".sub-abas", el).addEventListener("click", (e) => { const b = e.target.closest("[data-sub-ent]"); if (b) { u.sub = b.dataset.subEnt; desenhar(); } });
    (u.sub === "plano" ? telaPlano : telaSemanaEnt)(el.lastElementChild);
  }
  function telaSemanaEnt(el) {
    const u = E.entUI;
    if (!u.inicio) u.inicio = segundaDe(hoje());
    const dias = Array.from({ length: 7 }, (_, i) => somaDias(u.inicio, i));
    const passa = (e) => u.formato === "todos" || e.formato === u.formato;
    const daSemana = E.entregas.filter((e) => dias.includes(String(e.data).slice(0, 10)) && passa(e));
    const atrasadas = E.entregas.filter((e) => entregaAtrasada(e) && passa(e)).sort(ordemEntrega);
    const fmt = (d) => paraData(d).toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(".", "");
    el.innerHTML = `
      <div class="cal-barra">
        <button type="button" class="icone-btn" id="sem-ant" aria-label="Semana anterior">${IC.esq}</button>
        <span class="mes">${esc(fmt(dias[0]))} a ${esc(fmt(dias[6]))}</span>
        <button type="button" class="icone-btn" id="sem-prox" aria-label="Próxima semana">${IC.dir}</button>
        <button type="button" class="botao mini" id="esta-sem">Esta semana</button>
        <span style="flex:1"></span>
        <div class="chips" id="filtro-ent">${[["todos", "Todos"], ...FORMATOS_ENT].map(([v, t]) => `<button type="button" class="chip ${u.formato === v ? "ativo" : ""}" data-f="${v}">${t}</button>`).join("")}</div>
        <button type="button" class="botao principal" id="add-ent">${IC.mais} Adicionar entrega</button>
      </div>
      <div class="semana-grade" id="semana-grade">${dias.map((d) => {
        const doDia = daSemana.filter((e) => String(e.data).slice(0, 10) === d).sort(ordemEntrega);
        const dt = paraData(d);
        return `<div class="sem-dia ${d === hoje() ? "hoje" : ""}">
          <div class="sem-cab"><span><b>${esc(dt.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", ""))}</b> ${dt.getDate()}/${dt.getMonth() + 1}</span>
            <button type="button" class="icone-btn" data-novo-ent="${d}" aria-label="Adicionar em ${dataBR(d)}">${IC.mais}</button></div>
          ${doDia.map((e) => {
            const marca = e.marca_id ? nomeMarca(e.marca_id) : "";
            /* stories do plano automático ficam numa linha só, com um quadradinho de "postado" */
            if (e.formato === "stories" && e.origem === "plano") return `<div class="mini-ent ${entregaAtrasada(e) ? "atrasada" : ""} ${e.situacao === "postado" ? "feito" : ""}" data-ent="${esc(e.id)}">
              <input type="checkbox" data-postado="${esc(e.id)}" ${e.situacao === "postado" ? "checked" : ""} aria-label="Postado: ${esc(e.titulo)}"><span>${esc(e.titulo)}</span>${e.situacao !== "postado" ? `<button type="button" class="link-texto" data-devolver="${esc(e.id)}" title="Voltar pra lista A encaixar" aria-label="Voltar pra lista">↩</button>` : ""}</div>`;
            return `<div class="cartao-ent ${entregaAtrasada(e) ? "atrasada" : ""} ${e.situacao === "postado" ? "feito" : ""} f-${esc(e.formato)}" data-ent="${esc(e.id)}">
              <div class="linha1"><span class="hora">${e.hora ? String(e.hora).slice(0, 5) : "sem hora"}</span><span class="fmt">${esc(formatoEnt(e.formato))}</span></div>
              <b>${esc(e.titulo || "Sem título")}</b>${marca ? `<small>${esc(marca)}</small>` : ""}
              ${etiquetasMateriais(e)}${selectSituacao(e)}${e.situacao !== "postado" ? `<button type="button" class="link-texto" data-devolver="${esc(e.id)}" style="font-size:12px">↩ voltar pra lista</button>` : ""}</div>`;
          }).join("") || `<p class="sem-vazio">Livre</p>`}
        </div>`;
      }).join("")}</div>
      <div class="faixa-numeros">
        <div><span>Nesta semana</span><strong>${daSemana.length}</strong></div>
        <div><span>Postadas</span><strong>${daSemana.filter((e) => e.situacao === "postado").length}</strong></div>
        ${FORMATOS_ENT.map(([v, t]) => `<div><span>${t}</span><strong>${daSemana.filter((e) => e.formato === v).length}</strong></div>`).join("")}
        <div><span>Atrasadas</span><strong class="${atrasadas.length ? "texto-vermelho" : ""}">${atrasadas.length}</strong></div>
      </div>
      ${listaEncaixar(dias, passa)}
      ${atrasadas.length ? `<section class="cartao destaque-atraso"><h2>Atrasadas</h2><ul class="limpa lista-ent">${atrasadas.map((e) => linhaEntrega(e, true)).join("")}</ul></section>` : ""}`;
    const mudar = (n) => { u.inicio = somaDias(u.inicio, n * 7); desenhar(); };
    $("#sem-ant", el).addEventListener("click", () => mudar(-1));
    $("#sem-prox", el).addEventListener("click", () => mudar(1));
    $("#esta-sem", el).addEventListener("click", () => { u.inicio = segundaDe(hoje()); desenhar(); });
    $("#filtro-ent", el).addEventListener("click", (e) => { const b = e.target.closest("[data-f]"); if (b) { u.formato = b.dataset.f; desenhar(); } });
    $("#add-ent", el).addEventListener("click", () => formEntrega(null, dias.includes(hoje()) ? hoje() : dias[0]));
    el.addEventListener("click", (e) => { const n = e.target.closest("[data-novo-ent]"); if (n) formEntrega(null, n.dataset.novoEnt); });
    el.addEventListener("change", async (ev) => {
      const s = ev.target.closest("[data-encaixar]"); if (!s || !s.value) return;
      ev.stopPropagation();
      const x = E.aEncaixar.find((y) => y.id === s.dataset.encaixar); if (!x) return;
      s.disabled = true;
      const salvo = await gravar("entregas", { data: s.value, hora: HORA_PADRAO[x.formato] || null }, x.id);
      if (!salvo) { s.disabled = false; s.value = ""; return; }
      E.aEncaixar = E.aEncaixar.filter((y) => y !== x); E.entregas.push(Object.assign(x, salvo));
      recado(`Encaixado em ${dataBR(salvo.data)}. Saiu da lista.`); desenhar();
    }, true);
    el.addEventListener("click", async (ev) => {
      const b = ev.target.closest("[data-devolver]"); if (!b) return;
      ev.stopPropagation();
      const x = E.entregas.find((y) => y.id === b.dataset.devolver); if (!x) return;
      const salvo = await gravar("entregas", { data: null, hora: null, mes: (x.data ? String(x.data).slice(0, 7) : mesAtual()) + "-01" }, x.id);
      if (!salvo) return;
      E.entregas = E.entregas.filter((y) => y !== x); E.aEncaixar.push(Object.assign(x, salvo));
      recado("Voltou pra lista A encaixar"); desenhar();
    }, true);
    ligarListaEntregas(el);
  }
  /* lista do mês: tudo que precisa ser postado e ainda não tem dia.
     Ela escolhe o dia e o item sai da lista (vai pro calendário). */
  function listaEncaixar(dias, passa) {
    const E2 = E.encUI = E.encUI || { abertas: new Set() };
    const itens = (E.aEncaixar || []).filter(passa);
    if (!(E.aEncaixar || []).length) return `<section class="cartao"><div class="cartao-topo"><h2>A encaixar</h2></div><p class="vazio">Tudo encaixado! Nada esperando dia.</p></section>`;
    const fmtDia = (d) => { const dt = paraData(d); return `${dt.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "")} ${dt.getDate()}/${dt.getMonth() + 1}`; };
    const opcoesDia = `<option value="">Encaixar em...</option>${dias.filter((d) => d >= hoje()).map((d) => `<option value="${d}">${esc(fmtDia(d))}</option>`).join("")}`;
    const porMarca = {};
    itens.forEach((x) => { const k = x.marca_id ? nomeMarca(x.marca_id) || "Sem marca" : "Sem marca"; (porMarca[k] = porMarca[k] || []).push(x); });
    const ordemF = { reels: 0, tiktok: 1, video: 2, feed: 3, stories: 4 };
    const conta = (f) => itens.filter((x) => x.formato === f).length;
    const meses = [...new Set(itens.map((x) => String(x.mes || "").slice(0, 7)).filter(Boolean))].sort();
    return `<section class="cartao" id="a-encaixar">
      <div class="cartao-topo"><h2>A encaixar${meses.length ? " em " + esc(meses.map((m) => nomeDoMes(m).split(" ")[0].toLowerCase()).join(" e ")) : ""} <span class="pilula amarelo">${itens.length}</span></h2>
        <small class="apagada">${FORMATOS_ENT.filter(([v]) => conta(v)).map(([v, t]) => `${conta(v)} ${t.toLowerCase()}`).join(" · ")}</small></div>
      <p class="ajuda-p" style="margin-top:0">Tudo que você precisa postar e ainda não tem dia. Escolha o dia de cada um: ele sai da lista e vai pra semana. Pra outra semana, use as setas lá em cima.</p>
      ${!dias.some((d) => d >= hoje()) ? `<p class="vazio">Esta semana já passou. Vá pra semana atual pra encaixar.</p>` : ""}
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px">
      ${Object.keys(porMarca).sort(compara).map((m) => { const xs = porMarca[m].sort((a, b) => (ordemF[a.formato] ?? 9) - (ordemF[b.formato] ?? 9) || compara(a.data_antes, b.data_antes));
        return `<div style="border:1px solid var(--linha);border-radius:var(--raio-p, 10px);padding:10px;background:var(--papel)">
          <p style="margin:0 0 6px"><b>${esc(m)}</b> <span class="pilula cinza">${xs.length}</span></p>
          <ul class="limpa" style="display:grid;gap:6px">${xs.map((x) => `<li style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <span class="pilula ${x.formato === "stories" ? "rosa" : x.formato === "tiktok" ? "azul" : x.formato === "feed" ? "verde" : x.formato === "video" ? "cinza" : "caramelo"}">${esc(formatoEnt(x.formato))}</span>
            ${x.roteiro || x.roteiro_id ? '<span class="pilula verde" title="Já tem roteiro escrito">roteiro</span>' : ""}
            <span style="flex:1"></span>
            <select data-encaixar="${esc(x.id)}" aria-label="Encaixar ${esc(x.titulo)}" style="max-width:140px">${opcoesDia}</select></li>`).join("")}</ul></div>`; }).join("")}
      </div></section>`;
  }
  /* =====================================================================
     PLANEJAR A SEMANA: escolhe as marcas, quanto de cada coisa e quando,
     e o painel distribui as entregas nos dias (e elas caem no calendário)
     ===================================================================== */
  const TIPOS_PLANO = [["reels", "Reels"], ["stories", "Stories"], ["feed", "Feed"], ["tiktok", "TikTok"], ["video", "Enviar vídeo"]];
  const HORA_PADRAO = { reels: "19:00:00", feed: "12:00:00", tiktok: "20:00:00", stories: null, video: null };
  const DIAS_SEM = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];
  const DIAS_SEM_LONGO = ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"];
  const copia = (o) => JSON.parse(JSON.stringify(o));
  function planoSalvo(seg) {
    const a = E.ajustes.find((x) => x.chave === "plano:" + seg);
    if (a && a.valor && a.valor.marcas) return copia(a.valor);
    const p = E.ajustes.find((x) => x.chave === "plano_padrao");
    return p && p.valor && p.valor.marcas ? copia(p.valor) : { marcas: {} };
  }
  const itemPlano = (pl, id) => pl.marcas[id] || (pl.marcas[id] = { on: false, reels: 0, stories: 0, feed: 0, tiktok: 0, video: 0, quando: "livre", dias: [], ate: 4 });
  const totalItem = (it) => TIPOS_PLANO.reduce((t, [k]) => t + num(it[k]), 0);
  function regraTexto(it) {
    if (it.quando === "dias") return it.dias.length ? "Dias: " + it.dias.slice().sort().map((i) => DIAS_SEM[i]).join(", ") : "Dias certos (nenhum marcado)";
    if (it.quando === "ate") return "Prazo final: até " + DIAS_SEM_LONGO[num(it.ate)];
    return "Qualquer dia";
  }

  function telaPlano(el) {
    const u = E.entUI;
    if (!u.inicio) u.inicio = segundaDe(hoje());
    E.planoEdit = E.planoEdit || {};
    if (!E.planoEdit[u.inicio]) E.planoEdit[u.inicio] = { plano: planoSalvo(u.inicio), sujo: false };
    const ed = E.planoEdit[u.inicio], pl = ed.plano;
    const dias = Array.from({ length: 7 }, (_, i) => somaDias(u.inicio, i));
    const fmt = (d) => paraData(d).toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(".", "");
    const termo = norm(u.buscaPlano || "");
    const marcas = real(E.marcas).filter((m) => (!termo || norm(m.nome).includes(termo)) && (!u.soMarcadas || (pl.marcas[m.id] && pl.marcas[m.id].on)))
      .sort((a, b) => Number(!!(pl.marcas[b.id] && pl.marcas[b.id].on)) - Number(!!(pl.marcas[a.id] && pl.marcas[a.id].on)) || Number(b.situacao === "cliente") - Number(a.situacao === "cliente") || compara(a.nome, b.nome));
    const ligadas = Object.entries(pl.marcas).filter(([id, it]) => it.on && E.marcas.some((m) => m.id === id));
    const somaTipo = (k) => ligadas.reduce((t, [, it]) => t + num(it[k]), 0);
    const jaPlanejadas = E.entregas.filter((e) => e.origem === "plano" && dias.includes(String(e.data).slice(0, 10))).length;
    el.innerHTML = `
      <div class="cal-barra">
        <button type="button" class="icone-btn" id="pl-ant" aria-label="Semana anterior">${IC.esq}</button>
        <span class="mes">${esc(fmt(dias[0]))} a ${esc(fmt(dias[6]))}</span>
        <button type="button" class="icone-btn" id="pl-prox" aria-label="Próxima semana">${IC.dir}</button>
        <button type="button" class="botao mini" id="pl-esta">Esta semana</button>
        <span style="flex:1"></span>
        ${ed.sujo ? '<span class="pilula amarelo">não salvo</span>' : ""}
        <button type="button" class="botao" id="pl-salvar">Salvar plano</button>
        <button type="button" class="botao principal" id="pl-distribuir">Distribuir na semana</button>
      </div>
      <div class="faixa-numeros">
        <div><span>Marcas na semana</span><strong>${ligadas.length}</strong></div>
        ${TIPOS_PLANO.map(([k, t]) => `<div><span>${t}</span><strong>${somaTipo(k)}</strong></div>`).join("")}
      </div>
      <p class="ajuda-p">Marque as marcas da semana, diga quanto de cada coisa e quando. Depois clique em <b>Distribuir na semana</b>: o painel espalha as entregas pelos dias, sem amontoar tudo no mesmo dia, e elas aparecem sozinhas na semana e no calendário.${jaPlanejadas ? ` Esta semana já tem ${jaPlanejadas} entregas distribuídas: distribuir de novo troca as que ainda estão como "Planejado" e mantém as que você já adiantou.` : ""}</p>
      <div class="ferramentas">
        <label class="busca">${IC.busca}<input type="search" id="pl-busca" placeholder="Buscar marca" value="${esc(u.buscaPlano || "")}" aria-label="Buscar marca"></label>
        <label class="check"><input type="checkbox" id="pl-so" ${u.soMarcadas ? "checked" : ""}> Só as marcadas</label>
        <label class="check"><input type="checkbox" id="pl-padrao" ${u.planoPadrao !== false ? "checked" : ""}> Usar como base das próximas semanas</label>
      </div>
      <div class="tabela-wrap"><table class="tabela tabela-plano">
        <thead><tr><th>Marca</th>${TIPOS_PLANO.map(([, t]) => `<th class="num">${t}</th>`).join("")}<th>Quando</th></tr></thead>
        <tbody id="pl-corpo">${marcas.map((m) => {
          const it = pl.marcas[m.id] || { on: false, reels: 0, stories: 0, feed: 0, tiktok: 0, video: 0, quando: "livre", dias: [], ate: 4 };
          return `<tr data-m="${esc(m.id)}" class="${it.on ? "ligada" : ""}">
            <td><label class="check marca-cel"><input type="checkbox" data-on ${it.on ? "checked" : ""}>${logoHTML(m)}<span><b>${esc(m.nome)}</b>${m.obs ? `<br><small class="apagada corta-obs" title="${esc(m.obs)}">${esc(m.obs)}</small>` : ""}</span></label></td>
            ${TIPOS_PLANO.map(([k, t]) => `<td class="num"><input type="number" min="0" max="31" inputmode="numeric" class="qtd-plano" data-k="${k}" value="${num(it[k]) || ""}" placeholder="0" aria-label="${t} de ${esc(m.nome)}"></td>`).join("")}
            <td class="quando">
              <select data-quando aria-label="Quando entregar">${[["livre", "Qualquer dia"], ["dias", "Dias certos"], ["ate", "Prazo final"]].map(([v, t]) => `<option value="${v}" ${it.quando === v ? "selected" : ""}>${t}</option>`).join("")}</select>
              ${it.quando === "dias" ? `<span class="dias-sem">${DIAS_SEM.map((d, i) => `<button type="button" class="dia-sem ${it.dias.includes(i) ? "ativo" : ""}" data-dia="${i}" aria-pressed="${it.dias.includes(i)}">${d}</button>`).join("")}</span>` : ""}
              ${it.quando === "ate" ? `<select data-ate aria-label="Até que dia">${DIAS_SEM_LONGO.map((d, i) => `<option value="${i}" ${num(it.ate) === i ? "selected" : ""}>até ${d} (${fmt(dias[i])})</option>`).join("")}</select>` : ""}
            </td></tr>`;
        }).join("") || `<tr><td colspan="7" class="vazio">${E.marcas.length ? "Nenhuma marca com esse filtro." : "Cadastre as marcas na aba Marcas primeiro."}</td></tr>`}</tbody>
      </table></div>`;
    pintarLogos(el);
    const mudar = (n) => { u.inicio = somaDias(u.inicio, n * 7); desenhar(); };
    $("#pl-ant", el).addEventListener("click", () => mudar(-1));
    $("#pl-prox", el).addEventListener("click", () => mudar(1));
    $("#pl-esta", el).addEventListener("click", () => { u.inicio = segundaDe(hoje()); desenhar(); });
    $("#pl-busca", el).addEventListener("input", (e) => { u.buscaPlano = e.target.value; const pos = e.target.selectionStart; desenhar(); const i = $("#pl-busca"); if (i) { i.focus(); i.setSelectionRange(pos, pos); } });
    $("#pl-so", el).addEventListener("change", (e) => { u.soMarcadas = e.target.checked; desenhar(); });
    $("#pl-padrao", el).addEventListener("change", (e) => { u.planoPadrao = e.target.checked; });
    const corpo = $("#pl-corpo", el);
    const sujar = () => { ed.sujo = true; };
    corpo.addEventListener("input", (e) => {
      const q = e.target.closest(".qtd-plano"); if (!q) return;
      const tr = q.closest("tr"), it = itemPlano(pl, tr.dataset.m);
      it[q.dataset.k] = Math.max(0, Math.min(31, Math.round(num(q.value))));
      if (it[q.dataset.k] > 0 && !it.on) { it.on = true; tr.classList.add("ligada"); $("[data-on]", tr).checked = true; }
      sujar();
    });
    corpo.addEventListener("change", (e) => {
      const tr = e.target.closest("tr[data-m]"); if (!tr) return;
      const it = itemPlano(pl, tr.dataset.m);
      if (e.target.matches("[data-on]")) { it.on = e.target.checked; sujar(); desenhar(); return; }
      if (e.target.matches("[data-quando]")) { it.quando = e.target.value; sujar(); desenhar(); return; }
      if (e.target.matches("[data-ate]")) { it.ate = Number(e.target.value); sujar(); }
      if (e.target.matches(".qtd-plano")) desenhar();
    });
    corpo.addEventListener("click", (e) => {
      const b = e.target.closest("[data-dia]"); if (!b) return;
      const it = itemPlano(pl, b.closest("tr").dataset.m), i = Number(b.dataset.dia);
      it.dias = it.dias.includes(i) ? it.dias.filter((x) => x !== i) : it.dias.concat(i);
      b.classList.toggle("ativo"); b.setAttribute("aria-pressed", String(it.dias.includes(i))); sujar();
    });
    $("#pl-salvar", el).addEventListener("click", async () => { if (await salvarPlano(u.inicio, pl)) { ed.sujo = false; recado("Plano salvo"); desenhar(); } });
    $("#pl-distribuir", el).addEventListener("click", async (e) => {
      const b = e.currentTarget; b.disabled = true; b.textContent = "Distribuindo...";
      if (!(await salvarPlano(u.inicio, pl))) { b.disabled = false; b.textContent = "Distribuir na semana"; return; }
      ed.sujo = false;
      const n = await distribuir(u.inicio, pl);
      if (n != null) { u.sub = "semana"; desenhar(); }
      else { b.disabled = false; b.textContent = "Distribuir na semana"; }
    });
  }

  async function salvarPlano(seg, pl) {
    /* guarda só as marcas que têm alguma coisa, pra não pesar */
    const limpo = { marcas: {} };
    Object.entries(pl.marcas).forEach(([id, it]) => { if (it.on || totalItem(it) || it.quando !== "livre") limpo.marcas[id] = it; });
    const linhas = [{ chave: "plano:" + seg, valor: limpo, atualizado_em: new Date().toISOString() }];
    if (E.entUI.planoPadrao !== false) linhas.push({ chave: "plano_padrao", valor: limpo, atualizado_em: new Date().toISOString() });
    try {
      const { data, error } = await sb.from("ajustes").upsert(linhas).select();
      if (error) throw error;
      const chaves = linhas.map((l) => l.chave);
      E.ajustes = E.ajustes.filter((a) => !chaves.includes(a.chave)).concat(data || []);
      return true;
    } catch (e) { recado(explicarErro(e, "ajustes").texto, true); return false; }
  }

  /* espalha as entregas pelos dias da semana */
  async function distribuir(seg, pl) {
    const dias = Array.from({ length: 7 }, (_, i) => somaDias(seg, i));
    const h = hoje();
    const livres = dias.map((d, i) => d >= h ? i : -1).filter((i) => i >= 0);
    if (!livres.length) { recado("Essa semana já passou. Escolha esta semana ou a próxima.", true); return null; }
    const ligadas = Object.entries(pl.marcas).filter(([id, it]) => it.on && totalItem(it) > 0 && E.marcas.some((m) => m.id === id));
    if (!ligadas.length) { recado("Marque pelo menos uma marca e diga quanto entregar.", true); return null; }
    /* tira as entregas automáticas antigas desta semana que ainda nem começaram */
    const velhas = E.entregas.filter((e) => e.origem === "plano" && dias.includes(String(e.data).slice(0, 10)) && e.situacao === "planejado");
    if (velhas.length) {
      const { error } = await sb.from("entregas").delete().in("id", velhas.map((e) => e.id));
      if (error) { recado(explicarErro(error, "entregas").texto, true); return null; }
      E.entregas = E.entregas.filter((e) => !velhas.includes(e));
    }
    /* quanto cada dia já tem */
    const carga = dias.map(() => ({ total: 0, reels: 0, stories: 0, feed: 0, tiktok: 0, video: 0 }));
    E.entregas.forEach((e) => { const i = dias.indexOf(String(e.data).slice(0, 10)); if (i >= 0) { carga[i].total++; if (carga[i][e.formato] != null) carga[i][e.formato]++; } });
    /* quem tem dia marcado escolhe primeiro */
    const ordem = { dias: 0, ate: 1, livre: 2 };
    ligadas.sort((a, b) => ordem[a[1].quando] - ordem[b[1].quando] || totalItem(b[1]) - totalItem(a[1]));
    const novos = [], avisosPlano = [];
    for (const [id, it] of ligadas) {
      const m = E.marcas.find((x) => x.id === id);
      let permitidos = livres.slice();
      if (it.quando === "dias") permitidos = permitidos.filter((i) => it.dias.includes(i));
      if (it.quando === "ate") permitidos = permitidos.filter((i) => i <= num(it.ate));
      if (!permitidos.length) { permitidos = [livres[0]]; avisosPlano.push(m.nome); }
      for (const [k] of TIPOS_PLANO) {
        const n = num(it[k]); if (!n) continue;
        const escolhidos = [];
        for (let x = 0; x < n; x++) {
          let cands = permitidos;
          if (n <= permitidos.length) cands = permitidos.filter((i) => !escolhidos.includes(i));
          let melhor = null, melhorNota = Infinity;
          cands.forEach((i) => {
            const dist = escolhidos.length ? Math.min(...escolhidos.map((j) => Math.abs(i - j))) : 0;
            const nota = carga[i][k] * 10 + carga[i].total - dist * 3 + escolhidos.filter((j) => j === i).length * 50;
            if (nota < melhorNota) { melhorNota = nota; melhor = i; }
          });
          escolhidos.push(melhor); carga[melhor][k]++; carga[melhor].total++;
        }
        const porDia = {};
        escolhidos.forEach((i) => { porDia[i] = (porDia[i] || 0) + 1; });
        Object.entries(porDia).forEach(([i, c]) => {
          const nome = { reels: c > 1 ? "Reels" : "Reel", stories: c > 1 ? "stories" : "Story", feed: c > 1 ? "posts no feed" : "Post no feed", tiktok: c > 1 ? "TikToks" : "TikTok" }[k];
          novos.push({
            data: dias[Number(i)], formato: k, hora: HORA_PADRAO[k], marca_id: id, situacao: "planejado", origem: "plano",
            titulo: k === "video" ? `Enviar ${c > 1 ? c + " vídeos" : "vídeo"} pra ${m.nome}` : `${c > 1 ? c + " " : ""}${nome} · ${m.nome}`,
            obs: regraTexto(it)
          });
        });
      }
    }
    if (!novos.length) { recado("Nada pra distribuir.", true); return null; }
    try {
      const { data, error } = await sb.from("entregas").insert(novos).select();
      if (error) throw error;
      E.entregas.push(...(data || []));
      recado(`${plural((data || []).length, "entrega distribuída", "entregas distribuídas")} na semana. Já estão no calendário.${avisosPlano.length ? ` Atenção: o prazo de ${avisosPlano.join(", ")} já passou, coloquei no primeiro dia livre.` : ""}`);
      return (data || []).length;
    } catch (e) { recado(explicarErro(e, "entregas").texto, true); return null; }
  }

  /* =====================================================================
     FICHA DA ENTREGA: vídeo de referência, roteiro, narração e vídeo pronto
     ===================================================================== */
  const temMateriais = (e) => [
    (e.referencia_id || e.referencia_link) && "referência",
    String(e.roteiro || "").trim() && "roteiro",
    (String(e.narracao || "").trim() || E.anexos.some((a) => a.entrega_id === e.id && a.tipo === "narracao")) && "narração",
    (e.video_link || E.anexos.some((a) => a.entrega_id === e.id && a.tipo === "video")) && "vídeo pronto"
  ].filter(Boolean);
  const etiquetasMateriais = (e) => { const t = temMateriais(e); return t.length ? `<span class="etiq-mat">${t.map((x) => `<i>${x}</i>`).join("")}</span>` : ""; };

  function fichaEntrega(e) {
    const marca = e.marca_id ? E.marcas.find((m) => m.id === e.marca_id) : null;
    const camp = e.campanha_id ? E.campanhas.find((p) => p.id === e.campanha_id) : null;
    const anexos = E.anexos.filter((a) => a.entrega_id === e.id).sort((a, b) => compara(b.criado_em, a.criado_em));
    const refs = E.referencias.slice().sort((a, b) => compara(b.criado_em, a.criado_em));
    const rots = E.roteiros.slice().sort((a, b) => Number(b.marca_id === e.marca_id) - Number(a.marca_id === e.marca_id) || compara(b.criado_em, a.criado_em));
    const listaAnexos = (tipo) => anexos.filter((a) => tipo ? a.tipo === tipo : !["narracao", "video"].includes(a.tipo));
    const linhaAnexo = (a) => `<li><span class="titulo"><b>${esc(a.nome || "arquivo")}</b>${a.tamanho ? ` <small class="apagada">· ${tamanhoTexto(a.tamanho)}</small>` : ""}</span>
      <button type="button" class="botao mini" data-abrir-anexo="${esc(a.id)}">Abrir</button>
      <button type="button" class="icone-btn" data-apagar-anexo="${esc(a.id)}" aria-label="Apagar" title="Apagar">${IC.apagar}</button></li>`;
    const area = (campo, rot, linhas) => `<div class="campo bloco-texto"><div class="rot-linha"><label for="fe-${campo}">${rot}</label><span class="dur-campo" data-dur="${campo}"></span><button type="button" class="link-texto" data-copiar-campo="${campo}">copiar</button></div>
      <textarea id="fe-${campo}" data-campo="${campo}" rows="${linhas}">${esc(e[campo])}</textarea></div>`;
    abrirJanela(`${esc(e.titulo || "Entrega")}`, `
      <div class="ficha-botoes">
        <button type="button" class="botao" data-acao="editar">${IC.editar} Editar dados</button>
        ${selectSituacao(e)}
        <span class="apagada">${dataBR(e.data)}${e.hora ? " · " + String(e.hora).slice(0, 5) : ""} · ${esc(formatoEnt(e.formato))}${marca ? " · " + esc(marca.nome) : ""}${camp ? " · " + esc(camp.campanha) : ""}</span>
      </div>
      ${e.obs ? `<p class="porque">${esc(e.obs)}</p>` : ""}

      <div class="ficha-secao"><h3>Vídeo de referência</h3></div>
      <div class="grade-form">
        <div class="campo"><label for="fe-ref">Das minhas referências</label><select id="fe-ref" data-campo="referencia_id"><option value="">Nenhuma</option>${refs.map((r) => `<option value="${esc(r.id)}" ${e.referencia_id === r.id ? "selected" : ""}>${esc(r.titulo || r.link)}</option>`).join("")}</select></div>
        <div class="campo"><label for="fe-reflink">Ou cole o link</label><input type="url" id="fe-reflink" data-campo="referencia_link" value="${esc(e.referencia_link)}" placeholder="https://www.instagram.com/reel/..."></div>
      </div>
      <div class="ficha-botoes"><button type="button" class="botao mini" data-acao="ver-ref">${IC.assistir} Ver a referência</button><span class="apagada" id="fe-ref-info"></span></div>
      <div class="video-embutido" id="fe-video" hidden></div>

      <div class="ficha-secao"><h3>Roteiro</h3><span>
        <select id="fe-usar-rot" aria-label="Usar um roteiro salvo"><option value="">Usar um roteiro salvo...</option>${rots.map((r) => `<option value="${esc(r.id)}">${esc(r.titulo || "Roteiro")}${r.marca_id ? " · " + esc(nomeMarca(r.marca_id)) : ""}</option>`).join("")}</select>
        <button type="button" class="botao mini" data-acao="guardar-rot">Guardar em Roteiros</button></span></div>
      ${area("roteiro", "Roteiro", 7)}

      <div class="ficha-secao"><h3>Narração</h3><label class="botao mini">${IC.mais} Pôr áudio<input type="file" accept="audio/*,video/*" data-subir="narracao" hidden></label></div>
      ${area("narracao", "Texto da narração", 4)}
      ${listaAnexos("narracao").length ? `<ul class="limpa lista-anexos">${listaAnexos("narracao").map(linhaAnexo).join("")}</ul>` : ""}

      <div class="ficha-secao"><h3>Vídeo pronto</h3><label class="botao mini">${IC.mais} Pôr arquivo (até 50 MB)<input type="file" accept="video/*" data-subir="video" hidden></label></div>
      <div class="campo"><label for="fe-video-link">Link do vídeo pronto (Drive, WeTransfer...)</label><input type="url" id="fe-video-link" data-campo="video_link" value="${esc(e.video_link)}" placeholder="https://drive.google.com/..."></div>
      ${listaAnexos("video").length ? `<ul class="limpa lista-anexos">${listaAnexos("video").map(linhaAnexo).join("")}</ul>` : ""}

      <div class="ficha-secao"><h3>Outros arquivos</h3><label class="botao mini">${IC.mais} Pôr arquivo<input type="file" multiple data-subir="outro" hidden></label></div>
      ${listaAnexos(null).length ? `<ul class="limpa lista-anexos">${listaAnexos(null).map(linhaAnexo).join("")}</ul>` : `<p class="ajuda-p">Briefing, fotos, prints de aprovação, o que precisar.</p>`}`,
      `<button type="button" class="botao" data-fechar2>Fechar</button><button type="button" class="botao principal" data-acao="salvar">Salvar</button>`, "xl");

    let sujo = false;
    const sinal = { signal: sinalJanela() };
    const campo = (k) => $(`[data-campo="${k}"]`, janela);
    const lerTela = () => {
      const o = {};
      $$("[data-campo]", janela).forEach((x) => { o[x.dataset.campo] = x.value.trim(); });
      o.referencia_id = o.referencia_id || null;
      o.roteiro_id = e.roteiro_id || null;
      if (o.referencia_link && !/^https?:\/\//i.test(o.referencia_link)) o.referencia_link = "https://" + o.referencia_link;
      if (o.video_link && !/^https?:\/\//i.test(o.video_link)) o.video_link = "https://" + o.video_link;
      return o;
    };
    const durs = () => $$("[data-dur]", janela).forEach((s) => { const t = campo(s.dataset.dur).value; const d = duracao(t); s.textContent = d ? `${palavras(t)} palavras · ${d}` : ""; });
    const infoRef = () => {
      const o = lerTela(), r = o.referencia_id && E.referencias.find((x) => x.id === o.referencia_id);
      $("#fe-ref-info", janela).textContent = r ? [r.gancho && "Gancho: " + r.gancho, r.autor].filter(Boolean).join(" · ") : "";
    };
    durs(); infoRef();
    const salvar = async (fechar) => {
      const obj = lerTela();
      const salvo = await gravar("entregas", obj, e.id);
      if (!salvo) return false;
      Object.assign(e, salvo); sujo = false; recado("Salvo"); desenhar();
      if (fechar) janela.close();
      return true;
    };
    $("[data-fechar2]", janela).addEventListener("click", () => janela.close());
    janela.addEventListener("close", () => { if (sujo) salvar(false); }, { once: true, signal: sinalJanela() });
    janela.addEventListener("input", (ev) => { if (ev.target.closest("[data-campo]")) { sujo = true; durs(); } }, sinal);
    janela.addEventListener("change", async (ev) => {
      const t = ev.target;
      if (t.matches("[data-sit-ent]")) { const s = await gravar("entregas", { situacao: t.value }, e.id); if (s) { Object.assign(e, s); recado("Situação salva"); desenhar(); } return; }
      if (t.id === "fe-ref") { sujo = true; infoRef(); $("#fe-video", janela).hidden = true; return; }
      if (t.id === "fe-usar-rot" && t.value) {
        const r = E.roteiros.find((x) => x.id === t.value); if (!r) return;
        if (campo("roteiro").value.trim() && !confirm("Trocar o roteiro que já está aqui?")) { t.value = ""; return; }
        campo("roteiro").value = r.texto || textoRoteiro(r);
        if (r.narracao && !campo("narracao").value.trim()) campo("narracao").value = r.narracao;
        e.roteiro_id = r.id; sujo = true; durs(); t.value = ""; return;
      }
      if (t.matches("input[type=file][data-subir]") && t.files.length) {
        const tipo = t.dataset.subir; let ok = 0;
        for (const arq of [...t.files]) {
          recado(`Guardando "${arq.name}"...`);
          const caminho = await guardarArquivo(arq, `${e.marca_id || "entregas"}/${e.id}`); if (!caminho) continue;
          const s = await gravar("anexos", { marca_id: e.marca_id || null, campanha_id: e.campanha_id || null, entrega_id: e.id, tipo, nome: arq.name, caminho, tamanho: arq.size });
          if (s) { E.anexos.push(s); ok++; }
        }
        if (ok) { if (sujo) await salvar(false); recado(ok === 1 ? "Arquivo guardado" : `${ok} arquivos guardados`); fichaEntrega(e); }
      }
    }, sinal);
    janela.addEventListener("click", async (ev) => {
      const cc = ev.target.closest("[data-copiar-campo]"); if (cc) { copiar(campo(cc.dataset.copiarCampo).value); return; }
      const ab = ev.target.closest("[data-abrir-anexo]");
      if (ab) { const a = E.anexos.find((x) => x.id === ab.dataset.abrirAnexo); if (a) { if (a.caminho) abrirArquivo(a.caminho); else if (linkSeguro(a.link)) window.open(linkSeguro(a.link), "_blank", "noopener"); } return; }
      const ap = ev.target.closest("[data-apagar-anexo]");
      if (ap) {
        const a = E.anexos.find((x) => x.id === ap.dataset.apagarAnexo); if (!a || !confirm(`Apagar "${a.nome}"? Isso não dá pra desfazer.`)) return;
        if (a.caminho) { const { error } = await sb.storage.from("anexos").remove([a.caminho]); if (error) { recado("Não consegui apagar o arquivo.", true); return; } }
        if (await apagar("anexos", a.id)) { E.anexos = E.anexos.filter((x) => x !== a); if (sujo) await salvar(false); fichaEntrega(e); }
        return;
      }
      const b = ev.target.closest("[data-acao]"); if (!b) return;
      const acao = b.dataset.acao;
      if (acao === "salvar") salvar(true);
      else if (acao === "editar") { if (sujo) await salvar(false); formEntrega(e); }
      else if (acao === "ver-ref") {
        const o = lerTela(), r = o.referencia_id && E.referencias.find((x) => x.id === o.referencia_id);
        const link = r ? r.link : o.referencia_link;
        if (!link) { recado("Escolha uma referência ou cole o link.", true); return; }
        const emb = embedDe(link), box = $("#fe-video", janela);
        if (!emb) { window.open(linkSeguro(link), "_blank", "noopener"); return; }
        box.innerHTML = `<iframe src="${esc(emb)}" title="Vídeo de referência" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe>`; box.hidden = false;
      } else if (acao === "guardar-rot") {
        const texto = campo("roteiro").value.trim(); if (!texto) { recado("Escreva ou cole o roteiro primeiro.", true); return; }
        const s = await gravar("roteiros", { titulo: e.titulo, marca_id: e.marca_id || null, campanha_id: e.campanha_id || null, formato: formatoEnt(e.formato), texto, narracao: campo("narracao").value.trim(), situacao: "aprovado", origem: "entrega" });
        if (s) { E.roteiros.push(s); e.roteiro_id = s.id; sujo = true; recado("Guardado em Referências › Roteiros"); }
      }
    }, sinal);
  }

  /* =====================================================================
     ROTEIROS (dentro de Referências)
     ===================================================================== */
  const SIT_ROT = [["rascunho", "Rascunho", "cinza"], ["enviado", "Enviado pra marca", "azul"], ["ajustes", "Pediram ajustes", "amarelo"], ["aprovado", "Aprovado", "verde"], ["gravado", "Gravado", "rosa"], ["postado", "Postado", "caramelo"]];
  const sitRot = (s) => SIT_ROT.find((x) => x[0] === s) || SIT_ROT[0];
  const textoDoRoteiro = (r) => String(r.texto || "").trim() || textoRoteiro(r);
  function telaRoteiros(el) {
    const u = E.rotUI = E.rotUI || { busca: "", marca: "" };
    const termo = norm(u.busca);
    const lista = E.roteiros.filter((r) => (!u.marca || r.marca_id === u.marca) && (!termo || norm([r.titulo, textoDoRoteiro(r), r.narracao, r.legenda, nomeMarca(r.marca_id)].join(" ")).includes(termo))).sort((a, b) => compara(b.criado_em, a.criado_em));
    const marcasCom = [...new Set(E.roteiros.map((r) => r.marca_id).filter(Boolean))].map((id) => [id, nomeMarca(id)]).filter((x) => x[1]).sort((a, b) => compara(a[1], b[1]));
    el.innerHTML = `
      <div class="ferramentas">
        <label class="busca">${IC.busca}<input type="search" id="rot-busca" placeholder="Buscar roteiro" value="${esc(u.busca)}" aria-label="Buscar roteiro"></label>
        <select id="rot-marca" aria-label="Marca"><option value="">Todas as marcas</option>${marcasCom.map(([id, n]) => `<option value="${esc(id)}" ${u.marca === id ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>
        <span class="espaco"></span>
        <button type="button" class="botao principal" id="rot-novo">${IC.mais} Novo roteiro</button>
      </div>
      ${tabelaOk.roteiros === false ? `<p class="vazio">A tabela de roteiros não abriu. Veja o aviso lá em cima.</p>` : lista.length ? `<div class="grade-roteiros">${lista.map((r) => {
        const [, st, cor] = sitRot(r.situacao), t = textoDoRoteiro(r);
        return `<article class="cartao roteiro-card" data-rot="${esc(r.id)}">
          <div class="cartao-topo"><h2>${esc(r.titulo || "Roteiro sem título")}</h2><span class="pilula ${cor}">${esc(st)}</span></div>
          <p class="apagada" style="font-size:12px">${[r.marca_id && esc(nomeMarca(r.marca_id)), r.formato && esc(r.formato), duracao(t), r.origem === "chat" ? "veio do chat do Claude" : ""].filter(Boolean).join(" · ")}</p>
          <p class="previa-rot">${esc(t.slice(0, 220))}${t.length > 220 ? "..." : ""}</p>
          <div class="meta"><button type="button" class="botao mini" data-copiar-rot>Copiar</button>${r.legenda ? `<button type="button" class="botao mini" data-copiar-leg>Copiar legenda</button>` : ""}</div>
        </article>`;
      }).join("")}</div>` : `<p class="vazio">${E.roteiros.length ? "Nenhum roteiro com esse filtro." : "Nenhum roteiro ainda. Crie aqui, guarde pela ficha de uma entrega ou mande pelo chat do Claude."}</p>`}`;
    $("#rot-busca", el).addEventListener("input", (ev) => { u.busca = ev.target.value; const pos = ev.target.selectionStart; desenhar(); const i = $("#rot-busca"); if (i) { i.focus(); i.setSelectionRange(pos, pos); } });
    $("#rot-marca", el).addEventListener("change", (ev) => { u.marca = ev.target.value; desenhar(); });
    $("#rot-novo", el).addEventListener("click", () => formRoteiro());
    el.addEventListener("click", (ev) => {
      const c = ev.target.closest("[data-rot]"); if (!c) return;
      const r = E.roteiros.find((x) => x.id === c.dataset.rot); if (!r) return;
      if (ev.target.closest("[data-copiar-rot]")) { copiar(textoDoRoteiro(r)); return; }
      if (ev.target.closest("[data-copiar-leg]")) { copiar(r.legenda); return; }
      formRoteiro(r);
    });
  }
  function formRoteiro(r) {
    const marcasOrdem = real(E.marcas).sort((a, b) => compara(a.nome, b.nome));
    abrirFormulario({
      titulo: r ? "Editar roteiro" : "Novo roteiro",
      valores: r || { situacao: "rascunho", marca_id: "", campanha_id: "" },
      campos: [
        { nome: "titulo", rotulo: "Título", obrigatorio: true, inteiro: true },
        { nome: "marca_id", rotulo: "Marca", tipo: "select", nulo: true, opcoes: [["", "Sem marca (conteúdo meu)"]].concat(marcasOrdem.map((m) => [m.id, m.nome])) },
        { nome: "campanha_id", rotulo: "Campanha", tipo: "select", nulo: true, opcoes: [["", "Nenhuma"]].concat(real(E.campanhas).map((p) => [p.id, `${p.campanha}${p.cliente ? " · " + p.cliente : ""}`])) },
        { nome: "formato", rotulo: "Formato", sugestoes: ["Reels", "Stories", "TikTok", "TikTok Shop", "UGC", "Feed"] },
        { nome: "situacao", rotulo: "Situação", tipo: "select", opcoes: SIT_ROT.map(([v, t]) => [v, t]) },
        { nome: "texto", rotulo: "Roteiro completo", tipo: "textarea", ajuda: "Cole o roteiro inteiro aqui. Gancho, desenvolvimento e CTA abaixo são opcionais." },
        { nome: "gancho", rotulo: "Gancho", tipo: "textarea" },
        { nome: "desenvolvimento", rotulo: "Desenvolvimento", tipo: "textarea" },
        { nome: "cta", rotulo: "CTA", tipo: "textarea" },
        { nome: "narracao", rotulo: "Narração", tipo: "textarea" },
        { nome: "legenda", rotulo: "Legenda do post", tipo: "textarea" },
        { nome: "obs", rotulo: "Observação", tipo: "textarea" }
      ],
      aoSalvar: async (obj) => {
        if (!r) obj.origem = "painel";
        const s = await gravar("roteiros", obj, r && r.id);
        if (!s) return false;
        if (r) Object.assign(r, s); else E.roteiros.push(s);
        desenhar(); return true;
      },
      aoApagar: r ? async () => { const ok = await apagar("roteiros", r.id); if (ok) { E.roteiros = E.roteiros.filter((x) => x !== r); desenhar(); } return ok; } : null
    });
  }

  /* =====================================================================
     ENTREGAS DO MÊS: todas as marcas, o que entregar na semana e no mês,
     cupom, links e comissão. Distribui tudo no calendário.
     ===================================================================== */
  const mesAtual = () => hoje().slice(0, 7);
  const diasDoMes = (mes) => { const [a, m] = mes.split("-").map(Number); const n = new Date(a, m, 0).getDate(); return Array.from({ length: n }, (_, i) => `${mes}-${pad(i + 1)}`); };
  const somaMes = (mes, n) => { const [a, m] = mes.split("-").map(Number); const d = new Date(a, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
  function planoBase() { const p = E.ajustes.find((x) => x.chave === "plano_padrao"); return p && p.valor && p.valor.marcas ? copia(p.valor) : { marcas: {} }; }
  const comissaoDoMes = (marcaId, mes) => E.vendas.filter((v) => v.marca_id === marcaId && String(v.mes || "").slice(0, 7) === mes).reduce((t, v) => t + num(v.comissao), 0);

  function telaMes(el) {
    const u = E.mesUI = E.mesUI || { mes: mesAtual(), busca: "", filtro: "todas" };
    if (!E.planoMes) E.planoMes = { plano: planoBase(), sujo: false };
    const ed = E.planoMes, pl = ed.plano;
    const termo = norm(u.busca);
    const it = (m) => pl.marcas[m.id] || {};
    const temEntrega = (m) => !!(it(m).on || it(m).mes_on);
    const todas = real(E.marcas);
    const lista = todas
      .filter((m) => !termo || [m.nome, m.cupom, m.tipo_marca].some((t) => norm(t).includes(termo)))
      .filter((m) => u.filtro === "todas" || (u.filtro === "com" ? temEntrega(m) : u.filtro === "sem" ? !temEntrega(m) : !!m.cupom))
      .sort((a, b) => Number(temEntrega(b)) - Number(temEntrega(a)) || Number(b.situacao === "cliente") - Number(a.situacao === "cliente") || compara(a.nome, b.nome));
    const ligSem = todas.filter((m) => it(m).on), ligMes = todas.filter((m) => it(m).mes_on);
    const soma = (ms, k) => ms.reduce((t, m) => t + num(it(m)[k]), 0);
    const comMes = todas.reduce((t, m) => t + comissaoDoMes(m.id, u.mes), 0);
    const aReceber = real(E.campanhas).filter(pendente).reduce((t, p) => t + num(p.valor), 0) + E.lancamentos.filter((l) => l.tipo === "entrada" && l.situacao === "a receber").reduce((t, l) => t + num(l.valor), 0);
    const jaNoMes = E.entregas.filter((e) => e.origem === "plano" && String(e.data).slice(0, 7) === u.mes).length;
    const num0 = (v) => num(v) || "";
    const qtd = (m, k, rot) => `<input type="number" min="0" max="31" inputmode="numeric" class="qtd-plano" data-k="${k}" value="${num0(it(m)[k])}" placeholder="0" aria-label="${rot} de ${esc(m.nome)}">`;
    el.innerHTML = `
      <div class="cal-barra">
        <button type="button" class="icone-btn" id="mes-ant2" aria-label="Mês anterior">${IC.esq}</button>
        <span class="mes">${esc(nomeDoMes(u.mes))}</span>
        <button type="button" class="icone-btn" id="mes-prox2" aria-label="Próximo mês">${IC.dir}</button>
        <button type="button" class="botao mini" id="mes-este">Este mês</button>
        <span style="flex:1"></span>
        ${ed.sujo ? '<span class="pilula amarelo">não salvo</span>' : ""}
        <button type="button" class="botao" id="mes-csv">${IC.baixar} CSV</button>
        <button type="button" class="botao" id="mes-salvar">Salvar</button>
        <button type="button" class="botao principal" id="mes-distribuir">Distribuir no mês</button>
      </div>
      <div class="faixa-numeros">
        <div><span>Marcas com entrega</span><strong>${todas.filter(temEntrega).length}</strong><small>de ${todas.length}</small></div>
        <div><span>Por semana</span><strong>${soma(ligSem, "stories")} stories</strong><small>${soma(ligSem, "reels")} reels · ${soma(ligSem, "feed")} feed · ${soma(ligSem, "tiktok")} TikTok</small></div>
        <div><span>Além disso, no mês</span><strong>${soma(ligMes, "m_reels") + soma(ligMes, "m_feed")} reels/feed</strong><small>${soma(ligMes, "m_stories")} stories · ${soma(ligMes, "m_tiktok")} TikTok · ${soma(ligMes, "m_video")} vídeos</small></div>
        <div><span>Comissões do mês</span><strong>${reais(comMes)}</strong></div>
        <div><span>A receber</span><strong>${reais(aReceber)}</strong></div>
      </div>
      <p class="ajuda-p">Marque <b>Semana</b> pro que se repete toda semana e <b>Mês</b> pro que é só algumas vezes no mês. Escolha quando (qualquer dia, dias certos ou prazo) e clique em <b>Distribuir no mês</b>: as entregas vão pros dias, aparecem na semana e no calendário, e você marca o que já fez em Entregas da semana.${jaNoMes ? ` Este mês já tem ${jaNoMes} entregas distribuídas: distribuir de novo troca só as que ainda estão "Planejado".` : ""}</p>
      <div class="ferramentas">
        <label class="busca">${IC.busca}<input type="search" id="mes-busca" placeholder="Buscar marca ou cupom" value="${esc(u.busca)}" aria-label="Buscar"></label>
        <div class="chips" id="mes-filtro">${[["todas", "Todas"], ["com", "Com entrega"], ["sem", "Sem entrega"], ["cupom", "Com cupom"]].map(([v, t]) => `<button type="button" class="chip ${u.filtro === v ? "ativo" : ""}" data-f="${v}">${t}</button>`).join("")}</div>
      </div>
      <div class="tabela-wrap"><table class="tabela tabela-plano tabela-mes">
        <thead>
          <tr><th rowspan="2">Marca</th><th colspan="5" class="grupo">Toda semana</th><th colspan="6" class="grupo">No mês</th><th rowspan="2">Quando</th><th rowspan="2">Cupom e links</th><th rowspan="2" class="num">Comissão<br>${esc(nomeDoMes(u.mes).split(" ")[0].toLowerCase())}</th></tr>
          <tr><th>Tem</th><th class="num">Stories</th><th class="num">Reels</th><th class="num">Feed</th><th class="num">TikTok</th><th>Tem</th><th class="num">Stories</th><th class="num">Reels</th><th class="num">Feed</th><th class="num">TikTok</th><th class="num">Vídeo</th></tr>
        </thead>
        <tbody id="mes-corpo">${lista.map((m) => {
          const x = it(m), login = linkSeguro(m.link_login), vendas = linkSeguro(m.link_vendas), com = comissaoDoMes(m.id, u.mes);
          return `<tr data-m="${esc(m.id)}" class="${temEntrega(m) ? "ligada" : ""}">
            <td><span class="marca-cel">${logoHTML(m)}<span><button type="button" class="link-texto nome-marca" data-ficha>${esc(m.nome)}</button>${m.obs ? `<br><small class="apagada corta-obs" title="${esc(m.obs)}">${esc(m.obs)}</small>` : ""}</span></span></td>
            <td><input type="checkbox" data-on="on" ${x.on ? "checked" : ""} aria-label="Tem entrega toda semana"></td>
            <td class="num">${qtd(m, "stories", "Stories por semana")}</td><td class="num">${qtd(m, "reels", "Reels por semana")}</td><td class="num">${qtd(m, "feed", "Feed por semana")}</td><td class="num">${qtd(m, "tiktok", "TikTok por semana")}</td>
            <td><input type="checkbox" data-on="mes_on" ${x.mes_on ? "checked" : ""} aria-label="Tem entrega no mês"></td>
            <td class="num">${qtd(m, "m_stories", "Stories no mês")}</td><td class="num">${qtd(m, "m_reels", "Reels no mês")}</td><td class="num">${qtd(m, "m_feed", "Feed no mês")}</td><td class="num">${qtd(m, "m_tiktok", "TikTok no mês")}</td><td class="num">${qtd(m, "m_video", "Vídeos pra marca no mês")}</td>
            <td class="quando">
              <select data-quando aria-label="Quando entregar">${[["livre", "Qualquer dia"], ["dias", "Dias certos"], ["ate", "Prazo na semana"]].map(([v, t]) => `<option value="${v}" ${(x.quando || "livre") === v ? "selected" : ""}>${t}</option>`).join("")}</select>
              ${x.quando === "dias" ? `<span class="dias-sem">${DIAS_SEM.map((d, i) => `<button type="button" class="dia-sem ${(x.dias || []).includes(i) ? "ativo" : ""}" data-dia="${i}">${d}</button>`).join("")}</span>` : ""}
              ${x.quando === "ate" ? `<select data-ate aria-label="Até que dia da semana">${DIAS_SEM_LONGO.map((d, i) => `<option value="${i}" ${num(x.ate) === i ? "selected" : ""}>até ${d}</option>`).join("")}</select>` : ""}
            </td>
            <td class="links-marca">
              ${m.cupom ? `<button type="button" class="pilula caramelo" data-copiar="${esc(m.cupom)}" title="Copiar o cupom">${esc(m.cupom)}</button>` : `<span class="apagada">sem cupom</span>`}
              <span class="acoes-links">${vendas ? `<a class="botao mini" href="${esc(vendas)}" target="_blank" rel="noopener">Vendas</a>` : ""}${login ? `<a class="botao mini" href="${esc(login)}" target="_blank" rel="noopener">Comissões</a>` : ""}
              <button type="button" class="icone-btn" data-editar-marca aria-label="Editar cupom e links" title="Editar cupom e links">${IC.editar}</button></span>
            </td>
            <td class="num"><input type="text" inputmode="decimal" class="qtd-plano comissao" data-comissao value="${com ? String(com).replace(".", ",") : ""}" placeholder="R$ 0" aria-label="Comissão do mês de ${esc(m.nome)}"></td>
          </tr>`;
        }).join("") || `<tr><td colspan="15" class="vazio">${todas.length ? "Nenhuma marca com esse filtro." : "Cadastre as marcas na aba Marcas."}</td></tr>`}</tbody>
      </table></div>`;
    pintarLogos(el);
    const mudar = (n) => { u.mes = somaMes(u.mes, n); desenhar(); };
    $("#mes-ant2", el).addEventListener("click", () => mudar(-1));
    $("#mes-prox2", el).addEventListener("click", () => mudar(1));
    $("#mes-este", el).addEventListener("click", () => { u.mes = mesAtual(); desenhar(); });
    $("#mes-busca", el).addEventListener("input", (e) => { u.busca = e.target.value; const pos = e.target.selectionStart; desenhar(); const i = $("#mes-busca"); if (i) { i.focus(); i.setSelectionRange(pos, pos); } });
    $("#mes-filtro", el).addEventListener("click", (e) => { const b = e.target.closest("[data-f]"); if (b) { u.filtro = b.dataset.f; desenhar(); } });
    $("#mes-csv", el).addEventListener("click", () => baixarCSV("entregas-do-mes", ["Marca", "Semana", "Stories/sem", "Reels/sem", "Feed/sem", "TikTok/sem", "Mês", "Stories/mês", "Reels/mês", "Feed/mês", "TikTok/mês", "Vídeos/mês", "Quando", "Cupom", "Link de vendas", "Link das comissões", "Comissão do mês"],
      todas.map((m) => { const x = it(m); return [m.nome, x.on ? "sim" : "", num(x.stories), num(x.reels), num(x.feed), num(x.tiktok), x.mes_on ? "sim" : "", num(x.m_stories), num(x.m_reels), num(x.m_feed), num(x.m_tiktok), num(x.m_video), regraTexto(Object.assign({ dias: [] }, x)), m.cupom, m.link_vendas, m.link_login, comissaoDoMes(m.id, u.mes).toFixed(2).replace(".", ",")]; })));
    const corpo = $("#mes-corpo", el);
    const item = (tr) => itemPlano(pl, tr.dataset.m);
    corpo.addEventListener("input", (e) => {
      const q = e.target.closest(".qtd-plano:not([data-comissao])"); if (!q) return;
      const tr = q.closest("tr"), x = item(tr), k = q.dataset.k;
      x[k] = Math.max(0, Math.min(31, Math.round(num(q.value))));
      const flag = k.startsWith("m_") ? "mes_on" : "on";
      if (x[k] > 0 && !x[flag]) { x[flag] = true; const c = $(`[data-on="${flag}"]`, tr); if (c) c.checked = true; tr.classList.add("ligada"); }
      ed.sujo = true;
    });
    corpo.addEventListener("change", async (e) => {
      const tr = e.target.closest("tr[data-m]"); if (!tr) return;
      const x = item(tr);
      if (e.target.matches("[data-on]")) { x[e.target.dataset.on] = e.target.checked; ed.sujo = true; desenhar(); return; }
      if (e.target.matches("[data-quando]")) { x.quando = e.target.value; if (!x.dias) x.dias = []; ed.sujo = true; desenhar(); return; }
      if (e.target.matches("[data-ate]")) { x.ate = Number(e.target.value); ed.sujo = true; return; }
      if (e.target.matches("[data-comissao]")) {
        const valor = numeroBR(e.target.value), m = E.marcas.find((y) => y.id === tr.dataset.m);
        const ja = E.vendas.find((v) => v.marca_id === m.id && String(v.mes || "").slice(0, 7) === u.mes);
        const s = await gravar("vendas", ja ? { comissao: valor } : { marca_id: m.id, mes: u.mes + "-01", comissao: valor, obs: "lançado em Entregas do mês" }, ja && ja.id);
        if (s) { if (ja) Object.assign(ja, s); else E.vendas.push(s); recado(`Comissão de ${m.nome} salva`); desenhar(); }
        return;
      }
      if (e.target.matches(".qtd-plano")) desenhar();
    });
    corpo.addEventListener("click", (e) => {
      const tr = e.target.closest("tr[data-m]"); if (!tr) return;
      const m = E.marcas.find((y) => y.id === tr.dataset.m);
      const d = e.target.closest("[data-dia]");
      if (d) { const x = item(tr), i = Number(d.dataset.dia); x.dias = (x.dias || []).includes(i) ? x.dias.filter((y) => y !== i) : (x.dias || []).concat(i); d.classList.toggle("ativo"); ed.sujo = true; return; }
      if (e.target.closest("[data-copiar]")) { copiar(e.target.closest("[data-copiar]").dataset.copiar, "Cupom copiado"); return; }
      if (e.target.closest("[data-editar-marca]")) { formMarca(m); return; }
      if (e.target.closest("[data-ficha]")) fichaMarca(m);
    });
    const salvar = async () => {
      const limpo = { marcas: {} };
      Object.entries(pl.marcas).forEach(([id, x]) => { if (x.on || x.mes_on || totalItem(x) || TIPOS_PLANO.some(([k]) => num(x["m_" + k]))) limpo.marcas[id] = x; });
      try {
        const { data, error } = await sb.from("ajustes").upsert({ chave: "plano_padrao", valor: limpo, atualizado_em: new Date().toISOString() }).select();
        if (error) throw error;
        E.ajustes = E.ajustes.filter((a) => a.chave !== "plano_padrao").concat(data || []);
        E.planoEdit = {};
        ed.sujo = false; return true;
      } catch (err) { recado(explicarErro(err, "ajustes").texto, true); return false; }
    };
    $("#mes-salvar", el).addEventListener("click", async () => { if (await salvar()) { recado("Salvo"); desenhar(); } });
    $("#mes-distribuir", el).addEventListener("click", async (e) => {
      const b = e.currentTarget; b.disabled = true; b.textContent = "Distribuindo...";
      if (!(await salvar())) { b.disabled = false; b.textContent = "Distribuir no mês"; return; }
      const n = await distribuirPeriodo(diasDoMes(u.mes), pl, { semanal: true, mensal: true });
      if (n != null) { desenhar(); } else { b.disabled = false; b.textContent = "Distribuir no mês"; }
    });
  }

  /* espalha as entregas pelos dias (uma semana ou um mês) */
  async function distribuirPeriodo(dias, pl, op) {
    const h = hoje();
    const livres = dias.filter((d) => d >= h);
    if (!livres.length) { recado("Esse período já passou. Escolha o mês ou a semana de agora.", true); return null; }
    const temSem = (x) => op.semanal && x.on && TIPOS_PLANO.some(([k]) => num(x[k]) > 0);
    const temMes = (x) => op.mensal && x.mes_on && TIPOS_PLANO.some(([k]) => num(x["m_" + k]) > 0);
    const ligadas = Object.entries(pl.marcas).filter(([id, x]) => (temSem(x) || temMes(x)) && E.marcas.some((m) => m.id === id));
    if (!ligadas.length) { recado("Marque pelo menos uma marca e diga quanto entregar.", true); return null; }
    const velhas = E.entregas.filter((e) => e.origem === "plano" && livres.includes(String(e.data).slice(0, 10)) && e.situacao === "planejado");
    if (velhas.length) {
      const { error } = await sb.from("entregas").delete().in("id", velhas.map((e) => e.id));
      if (error) { recado(explicarErro(error, "entregas").texto, true); return null; }
      E.entregas = E.entregas.filter((e) => !velhas.includes(e));
    }
    const pos = Object.fromEntries(livres.map((d, i) => [d, i]));
    const carga = Object.fromEntries(livres.map((d) => [d, { total: 0, reels: 0, stories: 0, feed: 0, tiktok: 0, video: 0 }]));
    E.entregas.forEach((e) => { const c = carga[String(e.data).slice(0, 10)]; if (c) { c.total++; if (c[e.formato] != null) c[e.formato]++; } });
    const diaSem = (d) => (paraData(d).getDay() + 6) % 7;
    const permite = (x, d) => x.quando === "dias" ? (x.dias || []).includes(diaSem(d)) : x.quando === "ate" ? diaSem(d) <= num(x.ate) : true;
    const cheia = (x) => x.quando === "dias" ? ((x.dias || []).length || 7) : x.quando === "ate" ? num(x.ate) + 1 : 7;
    const escolher = (cands, n, k) => {
      const out = [];
      for (let i = 0; i < n; i++) {
        let lista = n <= cands.length ? cands.filter((d) => !out.includes(d)) : cands;
        let melhor = null, nota = Infinity;
        lista.forEach((d) => {
          const dist = out.length ? Math.min(...out.map((o) => Math.abs(pos[d] - pos[o]))) : 0;
          const v = carga[d][k] * 10 + carga[d].total - dist * 3 + out.filter((o) => o === d).length * 50;
          if (v < nota) { nota = v; melhor = d; }
        });
        out.push(melhor); carga[melhor][k]++; carga[melhor].total++;
      }
      return out;
    };
    const ordem = { dias: 0, ate: 1, livre: 2 };
    ligadas.sort((a, b) => (ordem[a[1].quando] || 2) - (ordem[b[1].quando] || 2));
    const novos = [], avisosPlano = [];
    const criar = (m, k, escolhidos, x, doMes) => {
      const porDia = {};
      escolhidos.forEach((d) => { porDia[d] = (porDia[d] || 0) + 1; });
      Object.entries(porDia).forEach(([d, c]) => {
        const nome = { reels: c > 1 ? "Reels" : "Reel", stories: c > 1 ? "stories" : "Story", feed: c > 1 ? "posts no feed" : "Post no feed", tiktok: c > 1 ? "TikToks" : "TikTok" }[k];
        novos.push({ data: d, formato: k, hora: HORA_PADRAO[k], marca_id: m.id, situacao: "planejado", origem: "plano",
          titulo: k === "video" ? `Enviar ${c > 1 ? c + " vídeos" : "vídeo"} pra ${m.nome}` : `${c > 1 ? c + " " : ""}${nome} · ${m.nome}`,
          obs: regraTexto(Object.assign({ dias: [] }, x)) + (doMes ? " · combinado do mês" : " · toda semana") });
      });
    };
    for (const [id, x] of ligadas) {
      const m = E.marcas.find((y) => y.id === id);
      let perm = livres.filter((d) => permite(x, d));
      if (!perm.length) { perm = [livres[0]]; avisosPlano.push(m.nome); }
      if (temSem(x)) {
        const semanas = {};
        perm.forEach((d) => { const s = segundaDe(d); (semanas[s] = semanas[s] || []).push(d); });
        Object.values(semanas).forEach((chunk) => {
          for (const [k] of TIPOS_PLANO) {
            const n = num(x[k]); if (!n) continue;
            const prop = n * chunk.length / cheia(x);
            const nEff = k === "stories" ? Math.round(prop) : Math.min(n, Math.ceil(prop));
            if (nEff > 0) criar(m, k, escolher(chunk, nEff, k), x, false);
          }
        });
      }
      if (temMes(x)) {
        for (const [k] of TIPOS_PLANO) { const n = num(x["m_" + k]); if (n) criar(m, k, escolher(perm, n, k), x, true); }
      }
    }
    if (!novos.length) { recado("Nada pra distribuir nesse período.", true); return null; }
    try {
      const salvos = [];
      for (let i = 0; i < novos.length; i += 500) {
        const { data, error } = await sb.from("entregas").insert(novos.slice(i, i + 500)).select();
        if (error) throw error;
        salvos.push(...(data || []));
      }
      E.entregas.push(...salvos);
      recado(`${plural(salvos.length, "entrega distribuída", "entregas distribuídas")}. Já estão na semana e no calendário.${avisosPlano.length ? ` Atenção: ${avisosPlano.join(", ")} não tinha dia livre na regra, coloquei no primeiro dia.` : ""}`);
      return salvos.length;
    } catch (e) { recado(explicarErro(e, "entregas").texto, true); return null; }
  }

  /* =====================================================================
     VALORES: o que entra e o que sai no mês
     ===================================================================== */
  const CAT_ENTRADA = ["Cachê", "Comissão", "Bônus ou prêmio", "Permuta", "UGC", "Evento", "Outro"];
  const CAT_GASTO = ["Assinatura (CapCut)", "Assinatura (Instagram)", "Assinatura (Claude)", "Aplicativo", "Equipamento", "Internet", "Transporte", "Roupa e produção", "Outro"];
  const lancNoMes = (l, mes) => {
    const ini = String(l.data || "").slice(0, 7);
    if (!l.recorrente) return ini === mes;
    return ini <= mes && (!l.ate || String(l.ate).slice(0, 7) >= mes);
  };
  function telaValores(el) {
    const u = E.valUI = E.valUI || { mes: mesAtual() };
    const mes = u.mes;
    const entradas = E.lancamentos.filter((l) => l.tipo === "entrada" && lancNoMes(l, mes));
    const gastos = E.lancamentos.filter((l) => l.tipo === "gasto" && lancNoMes(l, mes));
    const campPagas = real(E.campanhas).filter((p) => p.pagamento === "pago" && !p.permuta && dataValida(p.data_pagamento) && p.data_pagamento.slice(0, 7) === mes);
    const vendasMes = E.vendas.filter((v) => String(v.mes || "").slice(0, 7) === mes && num(v.comissao));
    const auto = [
      ...campPagas.map((p) => ({ auto: "campanha", ref: p, data: p.data_pagamento, descricao: `${p.campanha}`, marca: p.cliente, categoria: "Cachê (campanha)", valor: num(p.valor), situacao: "recebido" })),
      ...vendasMes.map((v) => ({ auto: "comissao", ref: v, data: v.mes, descricao: "Comissão do mês", marca: nomeMarca(v.marca_id), categoria: "Comissão", valor: num(v.comissao), situacao: "recebido" }))
    ];
    const recebido = entradas.filter((l) => l.situacao === "recebido").reduce((t, l) => t + num(l.valor), 0) + auto.reduce((t, a) => t + a.valor, 0);
    const aReceber = entradas.filter((l) => l.situacao === "a receber").reduce((t, l) => t + num(l.valor), 0) + real(E.campanhas).filter(pendente).reduce((t, p) => t + num(p.valor), 0);
    const totGastos = gastos.reduce((t, l) => t + num(l.valor), 0);
    const fixos = gastos.filter((l) => l.recorrente).reduce((t, l) => t + num(l.valor), 0);
    const metaAj = E.ajustes.find((a) => a.chave === "meta_mes"), meta = metaAj ? num(metaAj.valor) : 0;
    const linha = (l) => `<li data-lanc="${esc(l.id)}">
      <span class="titulo"><b>${esc(l.descricao || l.categoria || "Sem descrição")}</b>${l.marca_id ? ` <span class="apagada">· ${esc(nomeMarca(l.marca_id))}</span>` : ""}<br>
        <small class="apagada">${l.recorrente ? "todo mês" : dataBR(l.data)}${l.categoria ? " · " + esc(l.categoria) : ""}</small></span>
      <span class="pilula ${["recebido", "pago"].includes(l.situacao) ? "verde" : "amarelo"}">${esc(l.situacao)}</span>
      <b class="valor-lista">${reais(l.valor)}</b></li>`;
    el.innerHTML = `
      <div class="cal-barra">
        <button type="button" class="icone-btn" id="val-ant" aria-label="Mês anterior">${IC.esq}</button>
        <span class="mes">${esc(nomeDoMes(mes))}</span>
        <button type="button" class="icone-btn" id="val-prox" aria-label="Próximo mês">${IC.dir}</button>
        <button type="button" class="botao mini" id="val-este">Este mês</button>
        <span style="flex:1"></span>
        <button type="button" class="botao" id="val-pdf">${IC.baixar} PDF</button>
        <button type="button" class="botao" id="val-csv">${IC.baixar} CSV</button>
        <button type="button" class="botao" id="val-gasto">${IC.mais} Gasto</button>
        <button type="button" class="botao principal" id="val-entrada">${IC.mais} Entrada</button>
      </div>
      <div class="faixa-numeros">
        <div><span>Recebido no mês</span><strong>${reais(recebido)}</strong></div>
        <div><span>A receber</span><strong>${reais(aReceber)}</strong></div>
        <div><span>Gastos do mês</span><strong>${reais(totGastos)}</strong><small>fixos: ${reais(fixos)}</small></div>
        <div><span>Sobrou</span><strong class="${recebido - totGastos < 0 ? "texto-vermelho" : ""}">${reais(recebido - totGastos)}</strong></div>
        <div><span>Meta do mês</span><strong>${meta ? reais(meta) : "sem meta"}</strong><small>${meta ? (recebido - totGastos >= meta ? "meta batida!" : `faltam ${reais(meta - (recebido - totGastos))}`) : ""} <button type="button" class="link-texto" id="val-meta">mudar</button></small></div>
      </div>
      <div class="duas-colunas iguais">
        <section class="cartao">
          <div class="cartao-topo"><h2>Entradas</h2><button type="button" class="botao mini" id="val-entrada2">${IC.mais} Entrada</button></div>
          ${entradas.length || auto.length ? `<ul class="limpa lista-ent" id="val-entradas">${entradas.sort((a, b) => compara(b.data, a.data)).map(linha).join("")}
            ${auto.map((a) => `<li class="auto"><span class="titulo"><b>${esc(a.descricao)}</b>${a.marca ? ` <span class="apagada">· ${esc(a.marca)}</span>` : ""}<br><small class="apagada">${a.auto === "campanha" ? "vem da campanha paga" : "vem da comissão lançada em Entregas do mês"}</small></span><span class="pilula verde">recebido</span><b class="valor-lista">${reais(a.valor)}</b></li>`).join("")}</ul>`
            : `<p class="vazio">Nada neste mês ainda. Campanhas pagas e comissões entram aqui sozinhas.</p>`}
        </section>
        <section class="cartao">
          <div class="cartao-topo"><h2>Gastos</h2><button type="button" class="botao mini" id="val-gasto2">${IC.mais} Gasto</button></div>
          ${gastos.length ? `<ul class="limpa lista-ent" id="val-gastos">${gastos.sort((a, b) => Number(b.recorrente) - Number(a.recorrente) || compara(b.data, a.data)).map(linha).join("")}</ul>`
            : `<p class="vazio">Nenhum gasto neste mês. Coloque as assinaturas (CapCut, Instagram...) marcando "todo mês" que elas aparecem sozinhas nos próximos meses.</p>`}
        </section>
      </div>`;
    const mudar = (n) => { u.mes = somaMes(u.mes, n); desenhar(); };
    $("#val-ant", el).addEventListener("click", () => mudar(-1));
    $("#val-prox", el).addEventListener("click", () => mudar(1));
    $("#val-este", el).addEventListener("click", () => { u.mes = mesAtual(); desenhar(); });
    ["#val-entrada", "#val-entrada2"].forEach((s) => $(s, el).addEventListener("click", () => formLancamento(null, "entrada")));
    ["#val-gasto", "#val-gasto2"].forEach((s) => $(s, el).addEventListener("click", () => formLancamento(null, "gasto")));
    $("#val-meta", el).addEventListener("click", async () => {
      const v = prompt("Quanto você quer tirar por mês (R$)?", meta ? String(meta).replace(".", ",") : "");
      if (v == null) return;
      const n = numeroBR(v);
      const { data, error } = await sb.from("ajustes").upsert({ chave: "meta_mes", valor: n, atualizado_em: new Date().toISOString() }).select();
      if (error) { recado(explicarErro(error, "ajustes").texto, true); return; }
      E.ajustes = E.ajustes.filter((a) => a.chave !== "meta_mes").concat(data || []); recado("Meta salva"); desenhar();
    });
    $("#val-pdf", el).addEventListener("click", () => relatorioPDF(u.mes));
    $("#val-csv", el).addEventListener("click", () => baixarCSV("valores-" + mes, ["Data", "Tipo", "Descrição", "Marca", "Categoria", "Valor", "Situação", "Todo mês"],
      [...entradas, ...gastos].map((l) => [dataBR(l.data), l.tipo, l.descricao, nomeMarca(l.marca_id), l.categoria, num(l.valor).toFixed(2).replace(".", ","), l.situacao, l.recorrente ? "sim" : ""])
        .concat(auto.map((a) => [dataBR(a.data), "entrada", a.descricao, a.marca, a.categoria, a.valor.toFixed(2).replace(".", ","), "recebido", ""]))));
    el.addEventListener("click", (e) => { const li = e.target.closest("[data-lanc]"); if (li) { const l = E.lancamentos.find((x) => x.id === li.dataset.lanc); if (l) formLancamento(l); } });
  }
  function formLancamento(l, tipo) {
    const t = l ? l.tipo : tipo;
    abrirFormulario({
      titulo: l ? (t === "gasto" ? "Editar gasto" : "Editar entrada") : (t === "gasto" ? "Novo gasto" : "Nova entrada"),
      valores: l || { data: hoje(), tipo: t, situacao: t === "gasto" ? "pago" : "recebido", valor: 0, recorrente: false, marca_id: "" },
      campos: [
        { nome: "descricao", rotulo: t === "gasto" ? "O que é" : "De onde veio", obrigatorio: true, inteiro: true, placeholder: t === "gasto" ? "Assinatura do CapCut" : "Cachê da campanha de Natal" },
        { nome: "valor", rotulo: "Valor (R$)", tipo: "number", passo: "0.01" },
        { nome: "data", rotulo: "Data", tipo: "date", obrigatorio: true },
        { nome: "categoria", rotulo: "Categoria", sugestoes: t === "gasto" ? CAT_GASTO : CAT_ENTRADA },
        { nome: "situacao", rotulo: "Situação", tipo: "select", opcoes: t === "gasto" ? [["pago", "Pago"], ["a pagar", "A pagar"]] : [["recebido", "Recebido"], ["a receber", "A receber"]] },
        ...(t === "entrada" ? [{ nome: "marca_id", rotulo: "Marca", tipo: "select", nulo: true, opcoes: [["", "Sem marca"]].concat(real(E.marcas).sort((a, b) => compara(a.nome, b.nome)).map((m) => [m.id, m.nome])) }] : []),
        { nome: "recorrente", rotulo: "Se repete todo mês (assinatura, mensalidade)", tipo: "checkbox", inteiro: true },
        { nome: "ate", rotulo: "Até quando (se tiver fim)", tipo: "date" },
        { nome: "obs", rotulo: "Observação", tipo: "textarea" }
      ],
      aoSalvar: async (obj) => {
        obj.tipo = t;
        const s = await gravar("lancamentos", obj, l && l.id);
        if (!s) return false;
        if (l) Object.assign(l, s); else E.lancamentos.push(s);
        desenhar(); return true;
      },
      aoApagar: l ? async () => { const ok = await apagar("lancamentos", l.id); if (ok) { E.lancamentos = E.lancamentos.filter((x) => x !== l); desenhar(); } return ok; } : null
    });
  }

  function formEntrega(e, data) {
    const marcasOrdem = real(E.marcas).sort((a, b) => compara(a.nome, b.nome));
    abrirFormulario({
      titulo: e ? "Editar entrega" : "Adicionar entrega",
      valores: e || { formato: "reels", situacao: "planejado", data, marca_id: "", campanha_id: "" },
      campos: [
        { nome: "titulo", rotulo: "O que vai postar", obrigatorio: true, inteiro: true },
        { nome: "formato", rotulo: "Formato", tipo: "select", opcoes: FORMATOS_ENT },
        { nome: "situacao", rotulo: "Situação", tipo: "select", opcoes: SIT_ENT.map(([v, t]) => [v, t]) },
        { nome: "data", rotulo: "Data", tipo: "date", obrigatorio: true },
        { nome: "hora", rotulo: "Horário", tipo: "time" },
        { nome: "marca_id", rotulo: "Marca", tipo: "select", nulo: true, opcoes: [["", "Sem marca (conteúdo meu)"]].concat(marcasOrdem.map((x) => [x.id, x.nome])) },
        { nome: "campanha_id", rotulo: "Campanha", tipo: "select", nulo: true, opcoes: [["", "Nenhuma"]].concat(real(E.campanhas).filter((p) => p.ativa !== false || (e && e.campanha_id === p.id)).map((p) => [p.id, `${p.campanha}${p.cliente ? " · " + p.cliente : ""}`])) },
        { nome: "obs", rotulo: "Observação", tipo: "textarea" }
      ],
      aoSalvar: async (obj) => {
        if (obj.campanha_id && !obj.marca_id) { const p = E.campanhas.find((x) => x.id === obj.campanha_id); const m = p && marcaDaCampanha(p); if (m) obj.marca_id = m.id; }
        const salvo = await gravar("entregas", obj, e && e.id);
        if (!salvo) return false;
        if (e) Object.assign(e, salvo); else E.entregas.push(salvo);
        desenhar();
        setTimeout(() => fichaEntrega(e || salvo), 0);
        return true;
      },
      aoApagar: e ? async () => { const ok = await apagar("entregas", e.id); if (ok) { E.entregas = E.entregas.filter((x) => x !== e); desenhar(); } return ok; } : null
    });
  }

  /* =====================================================================
     REFERÊNCIAS
     ===================================================================== */
  const JEITO_PADRAO = "Perfil @jordanalopes2. Lifestyle e universo country (festas, rodeio, música sertaneja, moda country), com UGC de beleza, moda e academia. Tom leve, próximo e divertido, como quem conversa com uma amiga. Começo típico: \"E aí, meu povo?!\". Frases curtas, linguagem do dia a dia, nada de palavra difícil nem cara de anúncio. Não usar travessão.";
  const meuJeito = () => { const a = E.ajustes.find((x) => x.chave === "meu_jeito"); return a && typeof a.valor === "string" && a.valor.trim() ? a.valor : JEITO_PADRAO; };
  /* palavras que ajudam a sugerir a pasta (as pastas podem ser renomeadas; o nome da pasta também conta) */
  const PALAVRAS_NICHO = {
    fitness: ["fitness", "academia", "treino", "treinar", "gym", "musculacao", "agachamento", "cardio", "personal", "suplemento", "whey", "creatina", "pre-treino", "pretreino", "pre treino", "legging", "top fitness", "conjunto fitness", "look academia", "dieta", "proteina"],
    maquiagem: ["maquiagem", "make", "makeup", "base", "batom", "rimel", "mascara de cilios", "corretivo", "blush", "sombra", "delineado", "po compacto", "gloss"],
    skincare: ["skincare", "skin care", "pele", "serum", "hidratante", "protetor solar", "acido", "espinha", "acne", "limpeza de pele", "vitamina c", "retinol", "olheira"],
    moda: ["moda", "look", "outfit", "tendencia", "estilo", "combinacao", "lookinho", "provador"],
    roupa: ["roupa", "vestido", "calca", "blusa", "jaqueta", "camisa", "saia", "jeans", "cropped", "short", "body", "macacao"],
    sapato: ["sapato", "bota", "tenis", "sandalia", "salto", "chinelo", "rasteirinha", "scarpin", "calcado", "sapatilha"],
    beleza: ["beleza", "cabelo", "unha", "perfume", "shampoo", "condicionador", "mascara capilar", "escova", "cacho", "manicure"],
    country: ["country", "sertanejo", "rodeio", "cowboy", "cowgirl", "chapeu", "fivela", "bota texana", "berrante", "modao", "agro", "boiadeira"],
    barretos: ["barretos", "festa do peao", "festa do peao de barretos"],
    lifestyle: ["lifestyle", "rotina", "dia a dia", "meu dia", "casa", "organizacao", "manha", "noite"],
    roca: ["roca", "fazenda", "sitio", "horta", "cavalo", "galinha", "vaca", "curral", "interior", "mato"],
    familia: ["familia", "mae", "pai", "filho", "filha", "irmao", "irma", "vo", "avo", "almoco de domingo"],
    relacionamento: ["relacionamento", "namorado", "namorada", "noivo", "noiva", "marido", "esposa", "casal", "namoro", "percio"]
  };
  const PALAVRAS_FORMATO = {
    humor: ["humor", "engracado", "pov", "comedia", "kkk", "meme", "zoeira", "piada", "esquete"],
    "b-roll": ["b-roll", "broll", "b roll", "aesthetic", "sem fala", "cenas", "detalhes"],
    vlog: ["vlog", "rotina", "dia comigo", "arrume-se", "arruma comigo", "grwm", "get ready", "um dia", "acompanha"],
    review: ["review", "resenha", "testei", "vale a pena", "opiniao", "honesta", "avaliacao", "funciona mesmo", "teste"],
    unboxing: ["unboxing", "recebidos", "abrindo", "chegou", "abri", "caixa", "recebi", "pacote"]
  };
  /* palavras das pastas do meio (Fitness: Academia, Profissionais...; Moda e Sapato: Country, Normal...) */
  const PALAVRAS_CATEGORIA = {
    academia: ["academia", "treino", "treinar", "gym", "musculacao", "agachamento", "cardio", "aparelho"],
    profissionais: ["personal", "nutricionista", "nutri", "fisioterapeuta", "medico", "medica", "doutor", "doutora", "dra", "dr", "profissional", "consulta", "clinica"],
    suplementos: ["suplemento", "whey", "creatina", "pre-treino", "pretreino", "pre treino", "proteina", "shot", "capsula", "colageno"],
    roupas: ["roupa", "look", "legging", "top", "conjunto", "short", "moda fitness", "look academia"],
    country: ["country", "bota texana", "chapeu", "fivela", "rodeio", "cowgirl", "cowboy", "boiadeira", "sertanejo"],
    normal: ["look", "outfit", "dia a dia", "basico", "casual", "trabalho"],
    masculina: ["masculino", "masculina", "homem", "namorado", "marido", "noivo", "ele"],
    infantil: ["infantil", "crianca", "filho", "filha", "kids", "bebe", "menino", "menina"]
  };
  const nichos = () => E.pastas.filter((p) => !p.pai).sort((a, b) => num(a.ordem) - num(b.ordem) || compara(a.nome, b.nome));
  const formatosDe = (id) => E.pastas.filter((p) => p.pai === id).sort((a, b) => num(a.ordem) - num(b.ordem) || compara(a.nome, b.nome));
  const pasta = (id) => E.pastas.find((p) => p.id === id);
  const temFilhos = (id) => E.pastas.some((p) => p.pai === id);
  /* do nicho até a pasta: [Fitness, Suplementos, Humor] */
  function cadeia(id) { const out = []; let p = id && pasta(id), g = 0; while (p && g++ < 6) { out.unshift(p); p = p.pai ? pasta(p.pai) : null; } return out; }
  const categoriasDe = (id) => formatosDe(id).filter((c) => temFilhos(c.id));
  const folhasDe = (id) => formatosDe(id).filter((c) => !temFilhos(c.id));
  function caminho(r) {
    const c = cadeia(r.pasta_id);
    if (!c.length) return { nicho: null, categoria: null, formato: null };
    const ult = c[c.length - 1];
    const formato = c.length > 1 && !temFilhos(ult.id) ? ult : null;
    const categoria = c.length >= 3 ? c[1] : (c.length === 2 && !formato ? c[1] : null);
    return { nicho: c[0], categoria, formato };
  }
  const nomeCaminho = (c) => [c.nicho, c.categoria, c.formato].filter(Boolean).map((p) => p.nome).join(" › ");
  function pontuar(texto, nome, lista) {
    const achadas = [];
    const t = " " + texto + " ";
    [norm(nome)].concat(lista || []).forEach((k) => { if (k && t.includes(norm(k)) && !achadas.includes(k)) achadas.push(k); });
    return achadas;
  }
  function sugerirPasta(r) {
    const texto = norm([r.titulo, r.assunto, r.transcricao, r.gancho, r.desenvolvimento, r.cta, r.observacoes, r.link.replace(/[/_.?=&-]+/g, " ")].join(" ")).replace(/[^\w\s-]+/g, " ");
    let melhor = null;
    /* country e Barretos são o seu forte: pesam mais quando aparecem */
    const peso = { barretos: 3, country: 2 };
    nichos().forEach((n) => { const a = pontuar(texto, n.nome, PALAVRAS_NICHO[norm(n.nome)]); const p = a.length * (peso[norm(n.nome)] || 1); if (a.length && (!melhor || p > melhor.pontos)) melhor = { nicho: n, palavras: a, pontos: p }; });
    if (!melhor) return null;
    let ct = null;
    categoriasDe(melhor.nicho.id).forEach((c) => { const a = pontuar(texto, c.nome, PALAVRAS_CATEGORIA[norm(c.nome)]); if (a.length && (!ct || a.length > ct.palavras.length)) ct = { categoria: c, palavras: a }; });
    let fm = null;
    folhasDe(ct ? ct.categoria.id : melhor.nicho.id).forEach((f) => { const a = pontuar(texto, f.nome, PALAVRAS_FORMATO[norm(f.nome)]); if (a.length && (!fm || a.length > fm.palavras.length)) fm = { formato: f, palavras: a }; });
    return { nicho: melhor.nicho, categoria: ct ? ct.categoria : null, formato: fm ? fm.formato : null, palavras: melhor.palavras.concat(ct ? ct.palavras : [], fm ? fm.palavras : []) };
  }
  function plataformaDe(link) {
    const l = String(link || "").toLowerCase();
    if (/youtube\.com|youtu\.be/.test(l)) return "youtube";
    if (/instagram\.com/.test(l)) return "instagram";
    if (/tiktok\.com/.test(l)) return "tiktok";
    return "outro";
  }
  const NOME_PLAT = { youtube: "YouTube", instagram: "Instagram", tiktok: "TikTok", outro: "Link" };
  function idYoutube(link) { const m = String(link).match(/(?:youtu\.be\/|v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/); return m ? m[1] : ""; }
  function embedDe(link) {
    const p = plataformaDe(link);
    if (p === "youtube") { const id = idYoutube(link); return id ? `https://www.youtube.com/embed/${id}` : ""; }
    if (p === "instagram") { const m = String(link).match(/instagram\.com\/(?:[\w.]+\/)?(?:p|reel|reels|tv)\/([\w-]+)/i); return m ? `https://www.instagram.com/p/${m[1]}/embed` : ""; }
    if (p === "tiktok") { const m = String(link).match(/\/video\/(\d+)/); return m ? `https://www.tiktok.com/embed/v2/${m[1]}` : ""; }
    return "";
  }
  function autorDe(link) { const m = String(link).match(/(?:tiktok\.com|youtube\.com)\/@([\w.-]+)/i) || String(link).match(/instagram\.com\/([\w.]+)\/(?:p|reel|reels)\//i); return m ? "@" + m[1] : ""; }
  const capaDe = (link) => { const id = plataformaDe(link) === "youtube" && idYoutube(link); return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : ""; };
  const linkTranscricao = (link) => plataformaDe(link) === "instagram" ? "https://tokscript.com/instagram-transcript-generator" : "https://tokscript.com";
  const separarLinks = (t) => [...new Set((String(t || "").match(/https?:\/\/[^\s<>"']+/gi) || []).map((l) => l.replace(/[),.;!?]+$/, "")).filter(linkSeguro))];
  const textoRoteiro = (r) => [r.gancho, r.desenvolvimento, r.cta].filter((x) => String(x || "").trim()).join("\n\n");
  const metrica = (v) => v == null || v === "" ? null : num(v);
  const numCurto = (n) => n >= 1e6 ? (n / 1e6).toFixed(1).replace(".0", "").replace(".", ",") + " mi" : n >= 1e3 ? (n / 1e3).toFixed(1).replace(".0", "").replace(".", ",") + " mil" : String(n);

  function refsFiltradas() {
    const u = E.refUI, termo = norm(u.busca);
    return E.referencias.filter((r) => {
      const c = caminho(r);
      if (u.nicho === "sem" && r.pasta_id && pasta(r.pasta_id)) return false;
      if (u.nicho && u.nicho !== "sem" && (!c.nicho || c.nicho.id !== u.nicho)) return false;
      if (u.cat && (!c.categoria || c.categoria.id !== u.cat)) return false;
      if (u.formato && (!c.formato || norm(c.formato.nome) !== norm(u.formato))) return false;
      if (u.assunto && norm(r.assunto) !== norm(u.assunto)) return false;
      if (termo && ![r.titulo, r.autor, r.assunto, r.link, r.transcricao, r.gancho, r.desenvolvimento, r.cta, r.expressoes, r.observacoes, r.minha_versao, c.nicho && c.nicho.nome, c.categoria && c.categoria.nome, c.formato && c.formato.nome].some((t) => norm(t).includes(termo))) return false;
      return true;
    }).sort((a, b) => compara(b.criado_em, a.criado_em));
  }

  /* Referências tem duas partes: os vídeos e o banco de ganchos e CTAs */
  function telaReferencias(el) {
    const u = E.refUI;
    if (!u.sub) u.sub = "videos";
    el.innerHTML = `<div class="sub-abas" role="tablist">${[["videos", "Vídeos", E.referencias.length], ["roteiros", "Roteiros", E.roteiros.length], ["ganchos", "Ganchos e CTAs", E.ganchos.length]].map(([v, t, n]) => `<button type="button" role="tab" aria-selected="${u.sub === v}" class="${u.sub === v ? "ativo" : ""}" data-sub-ref="${v}">${t} <small class="apagada">${n}</small></button>`).join("")}</div><div></div>`;
    $(".sub-abas", el).addEventListener("click", (e) => { const b = e.target.closest("[data-sub-ref]"); if (b) { u.sub = b.dataset.subRef; desenhar(); } });
    (u.sub === "ganchos" ? telaGanchos : u.sub === "roteiros" ? telaRoteiros : telaRefVideos)(el.lastElementChild);
  }
  function telaRefVideos(el) {
    const u = E.refUI;
    const semPasta = E.referencias.filter((r) => !r.pasta_id || !pasta(r.pasta_id)).length;
    const contaNicho = (n) => E.referencias.filter((r) => cadeia(r.pasta_id).some((p) => p.id === n.id)).length;
    const contaPasta = contaNicho;
    const acoes = (p, comMais) => `<span class="acoes-no">${comMais ? `<button type="button" data-nova-sub="${esc(p.id)}" title="Nova pasta dentro de ${esc(p.nome)}" aria-label="Nova pasta dentro">${IC.mais}</button>` : ""}<button type="button" data-renomear="${esc(p.id)}" title="Renomear" aria-label="Renomear">${IC.editar}</button><button type="button" data-apagar-pasta="${esc(p.id)}" title="Apagar pasta" aria-label="Apagar pasta">${IC.apagar}</button></span>`;
    const linhaFormato = (n, cat, f, classe) => `<div class="no ${classe} ${u.nicho === n.id && (u.cat || "") === (cat ? cat.id : "") && norm(u.formato) === norm(f.nome) ? "ativo" : ""}">
                <button type="button" class="nome-no" data-filtro-nicho="${esc(n.id)}" data-filtro-cat="${cat ? esc(cat.id) : ""}" data-filtro-formato="${esc(f.nome)}"><span>${esc(f.nome)}</span><small>${contaPasta(f)}</small></button>${acoes(f, false)}</div>`;
    const nomesFormato = [...new Set(E.pastas.filter((p) => p.pai).map((p) => p.nome))].sort(compara);
    const assuntos = [...new Set(E.referencias.map((r) => String(r.assunto || "").trim()).filter(Boolean))].sort(compara);
    el.innerHTML = `
      <section class="cartao colar-links">
        <div class="cartao-topo"><h2>Colar links</h2><button type="button" class="botao mini" id="ref-jeito">Meu jeito de falar</button></div>
        <textarea id="ref-links" rows="3" placeholder="Cole aqui um ou vários links do YouTube, Instagram ou TikTok (um por linha ou tudo junto)"></textarea>
        <div class="rodape-texto"><button type="button" class="botao principal" id="ref-add">${IC.mais} Adicionar vídeos</button>
          <span class="ajuda-p" style="margin:0">Cada link vira uma ficha. A pasta é sugerida pelas palavras do link e da transcrição, e você pode corrigir.</span></div>
      </section>
      <div class="ref-layout">
        <aside class="cartao arvore" id="arvore">
          <button type="button" class="no ${!u.nicho && !u.formato ? "ativo" : ""}" data-filtro-nicho=""><span>Todas</span><small>${E.referencias.length}</small></button>
          <button type="button" class="no ${u.nicho === "sem" ? "ativo" : ""}" data-filtro-nicho="sem"><span>Sem pasta</span><small>${semPasta}</small></button>
          ${tabelaOk.pastas === false ? `<p class="ajuda-p">As pastas não abriram. Veja o aviso lá em cima.</p>` : ""}
          ${nichos().map((n) => {
            const aberto = u.abertos.has(n.id) || u.nicho === n.id;
            return `<div class="grupo-no">
              <div class="no nicho ${u.nicho === n.id && !u.formato && !u.cat ? "ativo" : ""}">
                <button type="button" class="seta-no ${aberto ? "aberto" : ""}" data-abrir-no="${esc(n.id)}" aria-label="${aberto ? "Fechar" : "Abrir"} ${esc(n.nome)}">${IC.dir}</button>
                <button type="button" class="nome-no" data-filtro-nicho="${esc(n.id)}"><span>${esc(n.nome)}</span><small>${contaNicho(n)}</small></button>
                <span class="acoes-no"><button type="button" data-nova-sub="${esc(n.id)}" title="Nova pasta dentro de ${esc(n.nome)}" aria-label="Nova pasta dentro">${IC.mais}</button><button type="button" data-renomear="${esc(n.id)}" title="Renomear" aria-label="Renomear">${IC.editar}</button><button type="button" data-apagar-pasta="${esc(n.id)}" title="Apagar pasta" aria-label="Apagar pasta">${IC.apagar}</button></span>
              </div>
              ${aberto ? formatosDe(n.id).map((f) => {
                if (!temFilhos(f.id)) return linhaFormato(n, null, f, "sub");
                const abertoC = u.abertos.has(f.id) || u.cat === f.id;
                return `<div class="no sub cat ${u.cat === f.id && !u.formato ? "ativo" : ""}">
                  <button type="button" class="seta-no ${abertoC ? "aberto" : ""}" data-abrir-no="${esc(f.id)}" aria-label="${abertoC ? "Fechar" : "Abrir"} ${esc(f.nome)}">${IC.dir}</button>
                  <button type="button" class="nome-no" data-filtro-nicho="${esc(n.id)}" data-filtro-cat="${esc(f.id)}"><span>${esc(f.nome)}</span><small>${contaPasta(f)}</small></button>${acoes(f, true)}</div>
                  ${abertoC ? formatosDe(f.id).map((x) => linhaFormato(n, f, x, "sub2")).join("") : ""}`;
              }).join("") : ""}
            </div>`;
          }).join("")}
          <button type="button" class="botao mini" id="novo-nicho" style="margin-top:10px;width:100%">${IC.mais} Novo nicho</button>
        </aside>
        <div>
          <div class="ferramentas">
            <label class="busca">${IC.busca}<input type="search" id="ref-busca" placeholder="Buscar no título, transcrição, roteiro..." value="${esc(u.busca)}" aria-label="Buscar referência"></label>
            <select id="ref-f-nicho" aria-label="Nicho"><option value="">Todos os nichos</option><option value="sem" ${u.nicho === "sem" ? "selected" : ""}>Sem pasta</option>${nichos().map((n) => `<option value="${esc(n.id)}" ${u.nicho === n.id ? "selected" : ""}>${esc(n.nome)}</option>`).join("")}</select>
            <select id="ref-f-formato" aria-label="Formato"><option value="">Todos os formatos</option>${nomesFormato.map((f) => `<option ${norm(u.formato) === norm(f) ? "selected" : ""}>${esc(f)}</option>`).join("")}</select>
            <select id="ref-f-assunto" aria-label="Assunto"><option value="">Todos os assuntos</option>${assuntos.map((a) => `<option ${u.assunto === a ? "selected" : ""}>${esc(a)}</option>`).join("")}</select>
          </div>
          <div class="grade-ref" id="grade-refs"></div>
        </div>
      </div>`;
    desenharRefs();
    $("#ref-busca", el).addEventListener("input", (e) => { u.busca = e.target.value; desenharRefs(); });
    $("#ref-f-nicho", el).addEventListener("change", (e) => { u.nicho = e.target.value; u.cat = ""; desenhar(); });
    $("#ref-f-formato", el).addEventListener("change", (e) => { u.formato = e.target.value; desenhar(); });
    $("#ref-f-assunto", el).addEventListener("change", (e) => { u.assunto = e.target.value; desenharRefs(); });
    $("#ref-jeito", el).addEventListener("click", formJeito);
    $("#ref-add", el).addEventListener("click", () => adicionarLinks($("#ref-links", el)));
    $("#novo-nicho", el).addEventListener("click", () => novaPasta(null));
    $("#arvore", el).addEventListener("click", async (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.abrirNo) { const id = b.dataset.abrirNo; if (u.abertos.has(id)) u.abertos.delete(id); else u.abertos.add(id); desenhar(); return; }
      if (b.dataset.novaSub) { novaPasta(b.dataset.novaSub); return; }
      if (b.dataset.renomear) { renomearPasta(b.dataset.renomear); return; }
      if (b.dataset.apagarPasta) { apagarPasta(b.dataset.apagarPasta); return; }
      if ("filtroNicho" in b.dataset) { u.nicho = b.dataset.filtroNicho; u.cat = b.dataset.filtroCat || ""; u.formato = b.dataset.filtroFormato || ""; if (u.nicho && u.nicho !== "sem") u.abertos.add(u.nicho); if (u.cat) u.abertos.add(u.cat); desenhar(); }
    });
    $("#grade-refs", el).addEventListener("click", (e) => {
      /* play: toca a prévia dentro do próprio cartão, sem abrir a ficha */
      const play = e.target.closest("[data-play]");
      if (play) {
        e.stopPropagation();
        tocarPrevia(play);
        return;
      }
      if (e.target.closest("[data-fechar-previa]")) { e.stopPropagation(); desenharRefs(); return; }
      if (e.target.closest(".capa.tocando")) return;
      const c = e.target.closest("[data-ref]"); if (!c) return;
      const r = E.referencias.find((x) => x.id === c.dataset.ref); if (r) fichaRef(r);
    });
    async function tocarPrevia(play) {
      let emb = play.dataset.play;
      const link = play.dataset.link;
      /* link curto do TikTok (vm.tiktok.com): pergunta pro TikTok qual é o vídeo */
      if (!emb && link && plataformaDe(link) === "tiktok") {
        play.disabled = true;
        try {
          const j = await fetch("https://www.tiktok.com/oembed?url=" + encodeURIComponent(link)).then((r) => r.ok ? r.json() : null);
          const id = j && (j.embed_product_id || (String(j.html || "").match(/data-video-id="(\d+)"/) || [])[1]);
          if (id) emb = `https://www.tiktok.com/embed/v2/${id}`;
        } catch (x) { /* abre fora */ }
        play.disabled = false;
      }
      if (!emb) {
        if (link) { window.open(link, "_blank", "noopener"); recado("Esse link não deixa tocar aqui dentro, abri na rede."); }
        return;
      }
      const capa = play.closest(".capa");
      capa.classList.add("tocando");
      capa.innerHTML = `<iframe src="${esc(emb)}" title="Prévia do vídeo" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe><button type="button" class="fechar-previa" data-fechar-previa aria-label="Fechar a prévia" title="Fechar a prévia">${IC.fechar}</button>`;
    }
    $("#grade-refs", el).addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-ref]")) { e.preventDefault(); const r = E.referencias.find((x) => x.id === e.target.dataset.ref); if (r) fichaRef(r); }
    });
  }
  function desenharRefs() {
    const g = $("#grade-refs"); if (!g) return;
    if (tabelaOk.referencias === false) { g.innerHTML = `<p class="vazio">A tabela de referências não abriu. Veja o aviso lá em cima.</p>`; return; }
    const lista = refsFiltradas();
    if (!lista.length) { g.innerHTML = `<p class="vazio" style="grid-column:1/-1">${E.referencias.length ? "Nenhum vídeo com esse filtro." : "Nenhuma referência ainda. Cole links ali em cima pra começar."}</p>`; return; }
    g.innerHTML = lista.map((r) => {
      const c = caminho(r), plat = r.plataforma || plataformaDe(r.link), capa = capaDe(r.link), dur = duracao(textoRoteiro(r) || r.transcricao);
      const v = metrica(r.views);
      const emb = embedDe(r.link);
      return `<div class="cartao-ref" role="button" tabindex="0" data-ref="${esc(r.id)}" aria-label="Abrir a ficha de ${esc(r.titulo || "vídeo")}">
        <span class="capa capa-${esc(plat)}" ${capa ? `style="background-image:url('${esc(capa)}')"` : ""}>${capa ? "" : `<span class="plat">${esc(NOME_PLAT[plat] || "Link")}</span>`}
          <button type="button" class="play-capa" data-play="${esc(emb)}" data-link="${esc(linkSeguro(r.link))}" aria-label="Assistir a prévia aqui" title="Assistir a prévia">${IC.assistir}</button>
          ${dur ? `<span class="dur">${dur}</span>` : ""}${v != null ? `<span class="est">${numCurto(v)} views</span>` : ""}</span>
        <span class="info"><b>${esc(r.titulo || NOME_PLAT[plat] || "Vídeo")}</b>
          <small>${c.nicho ? esc(nomeCaminho(c)) : "Sem pasta"}${r.autor ? " · " + esc(r.autor) : ""}</small>
          ${r.assunto ? `<span class="pilula caramelo">${esc(r.assunto)}</span>` : ""}
          <span class="marcadores">${r.transcricao ? '<span title="Tem transcrição">transcrição</span>' : ""}${r.gancho ? '<span title="Roteiro separado">roteiro</span>' : ""}${r.o_que_prende || r.por_que_funciona ? '<span title="Tem análise">análise</span>' : ""}${r.minha_versao ? '<span title="Tem a sua versão">minha versão</span>' : ""}</span></span>
      </div>`;
    }).join("");
  }
  async function adicionarLinks(caixa) {
    const links = separarLinks(caixa.value);
    if (!links.length) { recado("Não achei nenhum link. Cole o endereço completo, começando com https://", true); return; }
    const novos = links.filter((l) => !E.referencias.some((r) => r.link === l));
    const repetidos = links.length - novos.length;
    if (!novos.length) { recado("Esses vídeos já estão nas suas referências.", true); return; }
    const linhas = novos.map((l) => {
      const plat = plataformaDe(l), autor = autorDe(l);
      const r = { link: l, plataforma: plat, autor, titulo: `${NOME_PLAT[plat]}${autor ? " " + autor : ""}`, transcricao: "", assunto: "", gancho: "", desenvolvimento: "", cta: "", observacoes: "" };
      const s = sugerirPasta(r);
      r.pasta_id = s ? (s.formato || s.categoria || s.nicho).id : null;
      return r;
    });
    try {
      const { data, error } = await sb.from("referencias").insert(linhas).select();
      if (error) throw error;
      E.referencias.push(...(data || []));
      caixa.value = "";
      recado(`${plural(data.length, "vídeo adicionado", "vídeos adicionados")}${repetidos ? `, ${repetidos} já estava(m) aqui` : ""}.`);
      desenhar();
      if (data.length === 1) fichaRef(E.referencias.find((x) => x.id === data[0].id));
    } catch (e) { recado(explicarErro(e, "referencias").texto, true); }
  }

  /* ---------- pastas: criar, renomear, apagar ---------- */
  async function novaPasta(pai) {
    const nome = (prompt(pai ? `Nome da nova pasta dentro de ${pasta(pai) ? pasta(pai).nome : "este nicho"}:` : "Nome do novo nicho:") || "").trim();
    if (!nome) return;
    const irmas = E.pastas.filter((p) => (p.pai || null) === (pai || null));
    if (irmas.some((p) => norm(p.nome) === norm(nome))) { recado("Já existe uma pasta com esse nome aqui.", true); return; }
    const salvo = await gravar("pastas", { nome, pai: pai || null, ordem: irmas.reduce((m, p) => Math.max(m, num(p.ordem)), 0) + 10 });
    if (salvo) { E.pastas.push(salvo); if (pai) E.refUI.abertos.add(pai); recado("Pasta criada"); desenhar(); }
  }
  async function renomearPasta(id) {
    const p = pasta(id); if (!p) return;
    const nome = (prompt("Novo nome da pasta:", p.nome) || "").trim();
    if (!nome || nome === p.nome) return;
    const velho = p.nome;
    const salvo = await gravar("pastas", { nome }, id);
    if (salvo) { Object.assign(p, salvo); if (norm(E.refUI.formato) === norm(velho)) E.refUI.formato = nome; recado("Pasta renomeada"); desenhar(); }
  }
  async function apagarPasta(id) {
    const p = pasta(id); if (!p) return;
    const desc = (pid) => E.pastas.filter((x) => x.pai === pid).flatMap((f) => [f, ...desc(f.id)]);
    const filhas = desc(id);
    const ids = [id, ...filhas.map((f) => f.id)];
    const dentro = E.referencias.filter((r) => ids.includes(r.pasta_id));
    if (!confirm(`Apagar a pasta "${p.nome}"${filhas.length ? ` e as ${filhas.length} pastas de dentro` : ""}?${dentro.length ? ` Os ${dentro.length} vídeos dela NÃO são apagados: vão pra "Sem pasta".` : ""}`)) return;
    if (dentro.length) {
      const { error } = await sb.from("referencias").update({ pasta_id: null }).in("pasta_id", ids);
      if (error) { recado(explicarErro(error, "referencias").texto, true); return; }
      dentro.forEach((r) => { r.pasta_id = null; });
    }
    const { error } = await sb.from("pastas").delete().in("id", ids);
    if (error) { recado(explicarErro(error, "pastas").texto, true); return; }
    E.pastas = E.pastas.filter((x) => !ids.includes(x.id));
    if (ids.includes(E.refUI.nicho) || ids.includes(E.refUI.cat)) { E.refUI.nicho = ""; E.refUI.cat = ""; E.refUI.formato = ""; }
    recado("Pasta apagada"); desenhar();
  }

  function formJeito() {
    abrirJanela("Meu jeito de falar", `
      <p class="ajuda-p" style="margin-top:0">Esse texto vai junto em todo pedido pro Claude, pra ele escrever como você. Conte como você fala, palavras que usa, como começa e termina os vídeos.</p>
      <textarea id="jeito-texto" rows="9">${esc(meuJeito())}</textarea>`,
      `<button type="button" class="botao esq" id="jeito-padrao">Voltar ao texto inicial</button><button type="button" class="botao" data-fechar2>Cancelar</button><button type="button" class="botao principal" id="jeito-salvar">Salvar</button>`);
    $("[data-fechar2]", janela).addEventListener("click", () => janela.close());
    $("#jeito-padrao", janela).addEventListener("click", () => { $("#jeito-texto", janela).value = JEITO_PADRAO; });
    $("#jeito-salvar", janela).addEventListener("click", async () => {
      const valor = $("#jeito-texto", janela).value.trim(); if (!valor) { recado("Escreva alguma coisa.", true); return; }
      try {
        const { data, error } = await sb.from("ajustes").upsert({ chave: "meu_jeito", valor, atualizado_em: new Date().toISOString() }).select();
        if (error) throw error;
        E.ajustes = E.ajustes.filter((a) => a.chave !== "meu_jeito").concat(data || []);
        janela.close(); recado("Salvo");
      } catch (e) { recado(explicarErro(e, "ajustes").texto, true); }
    });
  }

  /* ---------- pedidos pro Claude (copiar e colar, de graça) ---------- */
  function abrirClaude(pedido) {
    copiar(pedido, "Pedido copiado. No Claude, é só colar (Ctrl+V) e enviar.");
    const url = "https://claude.ai/new?q=" + encodeURIComponent(pedido);
    window.open(url.length < 7000 ? url : "https://claude.ai/new", "_blank", "noopener");
  }
  function metricasTexto(r) {
    const nomes = [["views", "views"], ["curtidas", "curtidas"], ["comentarios", "comentários"], ["compartilhamentos", "compartilhamentos"], ["salvamentos", "salvamentos"]];
    return nomes.map(([k, t]) => `${t}: ${metrica(r[k]) == null ? "não informado" : num(r[k]).toLocaleString("pt-BR")}`).join("; ");
  }
  function pedidoAnalise(r) {
    const nomesN = nichos().map((n) => n.nome + (categoriasDe(n.id).length ? ` (categorias: ${categoriasDe(n.id).map((c) => c.nome).join(", ")})` : "")).join("; ");
    const nomesF = [...new Set(E.pastas.filter((p) => p.pai && !temFilhos(p.id)).map((p) => p.nome))].join(", ");
    return `Sou criadora de conteúdo UGC. Analise este vídeo de referência pra eu aprender com ele.

Regras:
- Use só o que está na transcrição e nas métricas abaixo. Não invente números nem métricas: o que não foi informado fica "não informado".
- Quando for hipótese, diga "provavelmente".
- Escreva em português simples, sem travessão.
- Responda EXATAMENTE com estes títulos, cada um sozinho na linha, seguido do texto:

GANCHO:
DESENVOLVIMENTO:
CTA:
EXPRESSÕES USADAS:
O QUE PRENDE:
POR QUE PROVAVELMENTE VIRALIZOU:
POR QUE FUNCIONA:
DIFERENCIAL:
ASSUNTO: (duas ou três palavras)
NICHO: (escolha um destes: ${nomesN})
CATEGORIA: (só se o nicho tiver categorias)
FORMATO: (escolha um destes: ${nomesF})

Em GANCHO, DESENVOLVIMENTO e CTA, copie o trecho da fala original que corresponde a cada parte.

Link: ${r.link}
Métricas informadas: ${metricasTexto(r)}
${r.observacoes ? "Minhas observações: " + r.observacoes + "\n" : ""}
Transcrição:
${r.transcricao || "(sem transcrição: analise só pelo que dá pra saber do link e avise que falta a transcrição)"}`;
  }
  function pedidoMinhaVersao(r) {
    const base = textoRoteiro(r) || r.transcricao;
    const alvo = Math.round(palavras(base) / 2.56);
    return `Crie a MINHA versão deste vídeo de referência, pro meu perfil.

Meu jeito de falar:
${meuJeito()}

O que fez o original funcionar:
${[r.o_que_prende && "O que prende: " + r.o_que_prende, r.por_que_funciona && "Por que funciona: " + r.por_que_funciona, r.diferencial && "Diferencial: " + r.diferencial].filter(Boolean).join("\n") || "(ainda sem análise: descubra pela estrutura do roteiro)"}

Roteiro original:
${base || "(sem transcrição)"}

Regras:
- Roteiro NOVO: use a estrutura, o ritmo e o tipo de gancho do original, mas sem copiar frases.
- Fale do jeito que eu falo, como se fosse eu gravando.
- ${alvo ? `Mesma duração do original: cerca de ${alvo} segundos (2,56 palavras por segundo, umas ${Math.round(alvo * 2.56)} palavras).` : "Entre 20 e 40 segundos (2,56 palavras por segundo)."}
- Não invente dado, número ou resultado de produto.
- Sem travessão.
- Responda EXATAMENTE neste formato:

GANCHO:
DESENVOLVIMENTO:
CTA:
DURAÇÃO ESTIMADA:`;
  }
  /* lê a resposta colada do Claude e separa pelos títulos */
  const ROTULOS = [["gancho", "gancho"], ["desenvolvimento", "desenvolvimento"], ["cta", "cta"], ["expressoes usadas", "expressoes"], ["expressoes", "expressoes"],
    ["o que prende", "o_que_prende"], ["por que provavelmente viralizou", "por_que_viralizou"], ["por que viralizou", "por_que_viralizou"], ["por que funciona", "por_que_funciona"],
    ["diferencial", "diferencial"], ["assunto", "assunto"], ["nicho", "nicho"], ["categoria", "categoria"], ["formato", "formato"], ["duracao estimada", "duracao"]];
  function lerResposta(texto) {
    const out = {}; let atual = null;
    String(texto || "").split(/\r?\n/).forEach((linha) => {
      const limpa = norm(linha.replace(/[*#_>]/g, "")).replace(/\s+/g, " ");
      const r = ROTULOS.find(([k]) => limpa.startsWith(k + ":") || limpa === k);
      if (r) {
        atual = r[1];
        const depois = linha.replace(/[*#_>]/g, "").split(":").slice(1).join(":").trim();
        out[atual] = depois ? [depois] : [];
      } else if (atual) out[atual].push(linha);
    });
    Object.keys(out).forEach((k) => { out[k] = out[k].join("\n").replace(/\*\*/g, "").trim(); });
    return out;
  }
  /* separa a transcrição em gancho, desenvolvimento e CTA sem precisar do Claude */
  function separarSozinho(t) {
    const frases = (String(t || "").replace(/\s+/g, " ").match(/[^.!?…]+[.!?…]*/g) || []).map((x) => x.trim()).filter(Boolean);
    if (!frases.length) return null;
    let g = 1; if (frases.length > 3 && palavras(frases[0]) < 6) g = 2;
    const ehCta = (f) => /\b(segue|siga|salva|salve|comenta|comente|compartilha|manda pra|marca (uma|a|o)|link|cupom|bio|clica|clique|corre|garante|garanta|aproveita|compra|chama no|me conta)\b/i.test(f);
    let c = frases.length;
    while (c - 1 > g && ehCta(frases[c - 1])) c--;
    if (c === frases.length && frases.length > g + 1) c = frases.length - 1;
    return { gancho: frases.slice(0, g).join(" "), desenvolvimento: frases.slice(g, c).join(" "), cta: frases.slice(c).join(" ") };
  }

  function fichaRef(r) {
    const c = caminho(r), plat = r.plataforma || plataformaDe(r.link), emb = embedDe(r.link), link = linkSeguro(r.link);
    const area = (campo, rot, linhas, extra) => `<div class="campo bloco-texto"><div class="rot-linha"><label for="rf-${campo}">${rot}</label><span class="dur-campo" data-dur="${campo}"></span><button type="button" class="link-texto" data-copiar-campo="${campo}">copiar</button></div>
      <textarea id="rf-${campo}" data-campo="${campo}" rows="${linhas || 3}">${esc(r[campo])}</textarea>${extra || ""}</div>`;
    const met = (campo, rot) => `<label class="campo"><span>${rot}</span><input type="text" inputmode="numeric" data-campo="${campo}" value="${metrica(r[campo]) == null ? "" : num(r[campo])}" placeholder="não informado"></label>`;
    abrirJanela(`<input type="text" class="titulo-ficha" data-campo="titulo" value="${esc(r.titulo)}" aria-label="Título">`, `
      <div class="ficha-botoes">
        ${emb ? `<button type="button" class="botao principal" data-acao="assistir">${IC.assistir} Assistir aqui</button>` : ""}
        ${link ? `<a class="botao" href="${esc(link)}" target="_blank" rel="noopener">Abrir no ${esc(NOME_PLAT[plat] || "site")}</a>` : ""}
        <button type="button" class="botao" data-copiar-link>Copiar link</button>
        <span class="apagada corta-link" title="${esc(r.link)}">${esc(r.link)}</span>
      </div>
      <div class="video-embutido" id="rf-video" hidden></div>

      <div class="grade-form tres">
        <div class="campo"><label for="rf-nicho">Nicho</label><select id="rf-nicho"><option value="">Sem pasta</option>${nichos().map((n) => `<option value="${esc(n.id)}" ${c.nicho && c.nicho.id === n.id ? "selected" : ""}>${esc(n.nome)}</option>`).join("")}</select></div>
        <div class="campo" id="rf-cat-campo"><label for="rf-cat">Categoria</label><select id="rf-cat"></select></div>
        <div class="campo"><label for="rf-formato">Formato</label><select id="rf-formato"></select></div>
        <div class="campo"><label for="rf-assunto">Assunto</label><input type="text" id="rf-assunto" data-campo="assunto" value="${esc(r.assunto)}" list="rf-assuntos" placeholder="ex: bota texana">
          <datalist id="rf-assuntos">${[...new Set(E.referencias.map((x) => x.assunto).filter(Boolean))].map((a) => `<option value="${esc(a)}">`).join("")}</datalist></div>
      </div>
      <p class="sugestao" id="rf-sugestao"></p>

      <div class="ficha-secao"><h3>Transcrição</h3><span>
        <button type="button" class="botao mini" data-acao="transcrever">Transcrever no TokScript</button></span></div>
      ${area("transcricao", "Fala do vídeo", 6, `<span class="ajuda">O botão copia o link e abre o TokScript. Cole o link lá, copie a transcrição e cole aqui.</span>`)}

      <div class="ficha-secao"><h3>Roteiro do original</h3><span>
        <button type="button" class="botao mini" data-acao="separar">Separar da transcrição</button>
        <button type="button" class="botao mini" data-acao="guardar-ganchos">Guardar gancho e CTA no banco</button></span></div>
      ${area("gancho", "Gancho", 2)}${area("desenvolvimento", "Desenvolvimento", 4)}${area("cta", "CTA", 2)}
      <p class="duracao-total" id="rf-duracao"></p>
      <div class="grade-form">${area("expressoes", "Expressões usadas", 2)}${area("observacoes", "Observações", 2)}</div>

      <div class="ficha-secao"><h3>Métricas</h3></div>
      <p class="ajuda-p">Preencha só com o número que aparece no vídeo. Vazio fica como "não informado". Salvamentos só a dona do vídeo vê.</p>
      <div class="grade-metricas">${met("views", "Views")}${met("curtidas", "Curtidas")}${met("comentarios", "Comentários")}${met("compartilhamentos", "Compartilhamentos")}${met("salvamentos", "Salvamentos")}</div>

      <div class="ficha-secao"><h3>Análise</h3><span><button type="button" class="botao mini principal" data-acao="analisar">Pedir análise ao Claude</button></span></div>
      <details class="colar-resposta"><summary>Colar a resposta do Claude</summary>
        <textarea id="rf-resposta" rows="5" placeholder="Cole aqui a resposta inteira do Claude"></textarea>
        <button type="button" class="botao mini" data-acao="preencher">Preencher a ficha com a resposta</button></details>
      ${area("o_que_prende", "O que prende", 2)}${area("por_que_viralizou", "Por que provavelmente viralizou", 2)}${area("por_que_funciona", "Por que funciona", 2)}${area("diferencial", "Diferencial", 2)}

      <div class="ficha-secao"><h3>Minha versão</h3><span><button type="button" class="botao mini principal" data-acao="minha-versao">Criar minha versão</button></span></div>
      <p class="ajuda-p">Monta o pedido com o seu jeito de falar e o que fez o original funcionar, copia e abre o Claude. Cole a resposta aqui embaixo.</p>
      ${area("minha_versao", "Roteiro novo, do meu jeito", 7)}`,
      `<button type="button" class="botao perigo esq" data-acao="apagar">${IC.apagar} Apagar</button>
       <button type="button" class="botao" data-acao="copiar-tudo">Copiar ficha</button>
       <button type="button" class="botao principal" data-acao="salvar">Salvar</button>`, "xl");

    let sujo = false;
    const campo = (k) => $(`[data-campo="${k}"]`, janela);
    const selN = $("#rf-nicho", janela), selF = $("#rf-formato", janela), selC = $("#rf-cat", janela);
    const encherCats = (catId) => {
      const cs = selN.value ? categoriasDe(selN.value) : [];
      selC.innerHTML = `<option value="">Escolha</option>` + cs.map((x) => `<option value="${esc(x.id)}" ${x.id === catId ? "selected" : ""}>${esc(x.nome)}</option>`).join("");
      $("#rf-cat-campo", janela).hidden = !cs.length;
    };
    const encherFormatos = (formatoId) => {
      const base = selC.value || (selN.value && !categoriasDe(selN.value).length ? selN.value : "");
      const fs = base ? folhasDe(base) : [];
      selF.innerHTML = `<option value="">${base ? "Sem formato" : selN.value ? "Escolha a categoria" : "Escolha o nicho"}</option>` + fs.map((f) => `<option value="${esc(f.id)}" ${f.id === formatoId ? "selected" : ""}>${esc(f.nome)}</option>`).join("");
      selF.disabled = !base;
    };
    encherCats(c.categoria && c.categoria.id);
    encherFormatos(c.formato && c.formato.id);
    const lerTela = () => {
      const o = {};
      $$("[data-campo]", janela).forEach((el) => { o[el.dataset.campo] = el.value; });
      ["views", "curtidas", "comentarios", "compartilhamentos", "salvamentos"].forEach((k) => { const s = String(o[k] || "").replace(/\D/g, ""); o[k] = s === "" ? null : Number(s); });
      o.pasta_id = selF.value || selC.value || selN.value || null;
      Object.keys(o).forEach((k) => { if (typeof o[k] === "string") o[k] = o[k].trim(); });
      return o;
    };
    const atualizarDuracoes = () => {
      $$("[data-dur]", janela).forEach((s) => { const k = s.dataset.dur; const d = ["transcricao", "gancho", "desenvolvimento", "cta", "minha_versao"].includes(k) ? duracao(campo(k).value) : ""; s.textContent = d ? `${palavras(campo(k).value)} palavras · ${d}` : ""; });
      const tot = duracao([campo("gancho").value, campo("desenvolvimento").value, campo("cta").value].join(" "));
      $("#rf-duracao", janela).textContent = tot ? `Roteiro completo: ${tot} (2,56 palavras por segundo)` : "";
    };
    const mostrarSugestao = () => {
      const s = sugerirPasta(Object.assign({}, r, lerTela()));
      const el = $("#rf-sugestao", janela);
      if (!s) { el.innerHTML = selN.value ? "" : `Sem sugestão ainda. Cole a transcrição que eu sugiro uma pasta.`; return; }
      const igual = selN.value === s.nicho.id && (selC.value || "") === (s.categoria ? s.categoria.id : "") && (selF.value || "") === (s.formato ? s.formato.id : "");
      el.innerHTML = igual ? `Pasta confere com as palavras: <i>${esc(s.palavras.slice(0, 5).join(", "))}</i>.`
        : `Sugestão: <b>${esc(nomeCaminho(s))}</b> (palavras: <i>${esc(s.palavras.slice(0, 5).join(", "))}</i>) <button type="button" class="link-texto" data-acao="usar-sugestao">usar</button>`;
      el.dataset.n = s.nicho.id; el.dataset.c = s.categoria ? s.categoria.id : ""; el.dataset.f = s.formato ? s.formato.id : "";
    };
    atualizarDuracoes(); mostrarSugestao();
    const salvar = async (fechar) => {
      const obj = lerTela();
      const salvo = await gravar("referencias", obj, r.id);
      if (!salvo) return false;
      Object.assign(r, salvo); sujo = false;
      recado("Salvo"); desenhar();
      if (fechar) janela.close();
      return true;
    };
    const aoFechar = () => { if (sujo) salvar(false); };
    const sinal = { signal: sinalJanela() };
    janela.addEventListener("close", aoFechar, { once: true, signal: sinalJanela() });
    janela.addEventListener("input", (e) => { if (e.target.closest("[data-campo]")) { sujo = true; atualizarDuracoes(); } }, sinal);
    janela.addEventListener("change", (e) => {
      if (e.target === selN) { encherCats(""); encherFormatos(""); sujo = true; mostrarSugestao(); }
      else if (e.target === selC) { encherFormatos(""); sujo = true; mostrarSugestao(); }
      else if (e.target === selF) { sujo = true; mostrarSugestao(); }
      else if (e.target.id === "rf-transcricao") mostrarSugestao();
    }, sinal);
    janela.addEventListener("focusout", (e) => { if (e.target.id === "rf-transcricao" || e.target.id === "rf-assunto") mostrarSugestao(); }, sinal);
    janela.addEventListener("click", async (e) => {
      if (e.target.closest("[data-copiar-link]")) { copiar(r.link, "Link copiado"); return; }
      const cc = e.target.closest("[data-copiar-campo]"); if (cc) { copiar(campo(cc.dataset.copiarCampo).value); return; }
      const b = e.target.closest("[data-acao]"); if (!b) return;
      const acao = b.dataset.acao, o = lerTela();
      if (acao === "assistir") {
        const box = $("#rf-video", janela);
        if (box.hidden) { box.innerHTML = `<iframe src="${esc(emb)}" title="Vídeo" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe><p class="ajuda-p">Se não aparecer, o vídeo é privado ou foi apagado. Use "Abrir".</p>`; box.hidden = false; b.innerHTML = `${IC.fechar} Fechar vídeo`; }
        else { box.innerHTML = ""; box.hidden = true; b.innerHTML = `${IC.assistir} Assistir aqui`; }
      } else if (acao === "transcrever") {
        await copiar(r.link, "Link copiado. Cole no TokScript e traga a transcrição pra cá.");
        window.open(linkTranscricao(r.link), "_blank", "noopener");
      } else if (acao === "separar") {
        if (!o.transcricao) { recado("Cole a transcrição primeiro.", true); return; }
        if ((o.gancho || o.desenvolvimento || o.cta) && !confirm("Trocar o gancho, desenvolvimento e CTA que já estão preenchidos?")) return;
        const s = separarSozinho(o.transcricao); if (!s) return;
        campo("gancho").value = s.gancho; campo("desenvolvimento").value = s.desenvolvimento; campo("cta").value = s.cta;
        sujo = true; atualizarDuracoes(); recado("Separei. Confira se o corte ficou certo.");
      } else if (acao === "guardar-ganchos") {
        const nichoNome = selN.value && pasta(selN.value) ? pasta(selN.value).nome : "";
        const novos = [["gancho", o.gancho], ["cta", o.cta]].filter(([, t]) => t && !E.ganchos.some((g) => norm(g.texto) === norm(t)))
          .map(([tipo, texto]) => ({ tipo, texto, nicho: nichoNome, origem: o.titulo || NOME_PLAT[plat] }));
        if (!novos.length) { recado(o.gancho || o.cta ? "Esse gancho e CTA já estão no banco." : "Preencha o gancho ou o CTA primeiro.", true); return; }
        const { data, error } = await sb.from("ganchos").insert(novos).select();
        if (error) { recado(explicarErro(error, "ganchos").texto, true); return; }
        E.ganchos.push(...(data || [])); recado(`Guardado em Referências › Ganchos e CTAs`);
      } else if (acao === "usar-sugestao") {
        const el = $("#rf-sugestao", janela); selN.value = el.dataset.n; encherCats(el.dataset.c); encherFormatos(el.dataset.f); sujo = true; mostrarSugestao();
      } else if (acao === "analisar") {
        if (sujo) await salvar(false);
        abrirClaude(pedidoAnalise(Object.assign({}, r, o)));
        const d = $(".colar-resposta", janela); d.open = true;
      } else if (acao === "preencher") {
        const resp = lerResposta($("#rf-resposta", janela).value);
        const ks = ["gancho", "desenvolvimento", "cta", "expressoes", "o_que_prende", "por_que_viralizou", "por_que_funciona", "diferencial", "assunto"].filter((k) => resp[k]);
        if (!ks.length && !resp.nicho) { recado("Não reconheci os títulos na resposta. Cole a resposta inteira do Claude.", true); return; }
        ks.forEach((k) => { campo(k).value = resp[k]; });
        if (resp.nicho) {
          const n = nichos().find((x) => norm(resp.nicho).includes(norm(x.nome)));
          if (n) {
            selN.value = n.id;
            const ct = resp.categoria && categoriasDe(n.id).find((x) => norm(resp.categoria).includes(norm(x.nome)));
            encherCats(ct ? ct.id : "");
            const f = resp.formato && folhasDe(ct ? ct.id : n.id).find((x) => norm(resp.formato).includes(norm(x.nome)));
            encherFormatos(f ? f.id : "");
          }
        }
        $("#rf-resposta", janela).value = ""; $(".colar-resposta", janela).open = false;
        sujo = true; atualizarDuracoes(); mostrarSugestao(); recado("Ficha preenchida. Confira e salve.");
      } else if (acao === "minha-versao") {
        if (!o.transcricao && !o.gancho) { recado("Cole a transcrição primeiro, pra o Claude saber do que o vídeo fala.", true); return; }
        if (sujo) await salvar(false);
        abrirClaude(pedidoMinhaVersao(Object.assign({}, r, o)));
        setTimeout(() => campo("minha_versao").focus(), 300);
      } else if (acao === "copiar-tudo") {
        const cam = caminho(Object.assign({}, r, { pasta_id: o.pasta_id }));
        copiar([`${o.titulo}\n${r.link}`, cam.nicho ? `Pasta: ${nomeCaminho(cam)}` : "", o.assunto && "Assunto: " + o.assunto,
          o.gancho && "GANCHO\n" + o.gancho, o.desenvolvimento && "DESENVOLVIMENTO\n" + o.desenvolvimento, o.cta && "CTA\n" + o.cta,
          o.expressoes && "EXPRESSÕES\n" + o.expressoes, "MÉTRICAS\n" + metricasTexto(o), o.o_que_prende && "O QUE PRENDE\n" + o.o_que_prende,
          o.por_que_viralizou && "POR QUE PROVAVELMENTE VIRALIZOU\n" + o.por_que_viralizou, o.por_que_funciona && "POR QUE FUNCIONA\n" + o.por_que_funciona,
          o.diferencial && "DIFERENCIAL\n" + o.diferencial, o.minha_versao && "MINHA VERSÃO\n" + o.minha_versao, o.observacoes && "OBSERVAÇÕES\n" + o.observacoes].filter(Boolean).join("\n\n"), "Ficha copiada");
      } else if (acao === "salvar") salvar(true);
      else if (acao === "apagar") {
        if (!confirm("Apagar esta referência? Isso não dá pra desfazer.")) return;
        sujo = false;
        if (await apagar("referencias", r.id)) { E.referencias = E.referencias.filter((x) => x !== r); janela.close(); recado("Apagado"); desenhar(); }
      }
    }, sinal);
  }

  /* =====================================================================
     BANCO DE GANCHOS E CTAs (fica dentro de Referências)
     ===================================================================== */
  const jaNoBanco = (t) => E.ganchos.some((g) => norm(g.texto) === norm(t));
  /* o que dá pra tirar de cada referência e ainda não está no banco */
  function pendentesDasRefs() {
    const out = [];
    E.referencias.forEach((r) => {
      const c = caminho(r), nicho = c.nicho ? c.nicho.nome : "";
      const origem = r.titulo || r.autor || NOME_PLAT[r.plataforma || plataformaDe(r.link)] || "referência";
      if (String(r.gancho || "").trim() && !jaNoBanco(r.gancho)) out.push({ r, tipo: "gancho", texto: r.gancho.trim(), nicho, origem });
      if (String(r.cta || "").trim() && !jaNoBanco(r.cta)) out.push({ r, tipo: "cta", texto: r.cta.trim(), nicho, origem });
    });
    return out;
  }
  function pedidoGanchos() {
    const refs = E.referencias.filter((r) => r.gancho || r.cta || r.o_que_prende || r.transcricao);
    return `Crie ganchos e CTAs NOVOS pro meu perfil, inspirados nas minhas referências, sem copiar frases.

Meu jeito de falar:
${meuJeito()}

Minhas referências (o que funcionou nelas):
${refs.map((r, i) => { const c = caminho(r); return `${i + 1}. ${r.titulo || r.link}${c.nicho ? ` (${c.nicho.nome}${c.formato ? " › " + c.formato.nome : ""})` : ""}
   Gancho: ${r.gancho || "(sem)"}
   CTA: ${r.cta || "(sem)"}${r.o_que_prende ? "\n   O que prende: " + r.o_que_prende : ""}`; }).join("\n") || "(ainda sem referências preenchidas)"}

Ganchos e CTAs que já tenho (não repetir):
${E.ganchos.map((g) => `- ${g.tipo === "cta" ? "CTA" : "Gancho"}: ${g.texto}`).join("\n")}

Regras:
- 10 ganchos e 6 CTAs.
- Gancho com curiosidade, dor ou conflito nos primeiros 3 segundos. CTA com um motivo concreto ou uma pergunta que se responde em uma palavra.
- Do meu jeito, sem cara de anúncio, sem travessão.
- Responda EXATAMENTE assim, um por linha, sem numeração:
GANCHO: texto
CTA: texto`;
  }
  function lerSugestoes(texto) {
    const out = [];
    String(texto || "").split(/\r?\n/).forEach((l) => {
      const limpa = l.replace(/^[\s*>#-]*\d*[.)]?\s*/, "").replace(/\*\*/g, "");
      const m = limpa.match(/^(gancho|cta)\s*:\s*(.+)$/i);
      if (m) { const t = m[2].trim().replace(/^["“]|["”]$/g, ""); if (t && !jaNoBanco(t) && !out.some((o) => norm(o.texto) === norm(t))) out.push({ tipo: m[1].toLowerCase() === "cta" ? "cta" : "gancho", texto: t }); }
    });
    return out;
  }
  async function guardarGanchos(lista) {
    if (!lista.length) return 0;
    const { data, error } = await sb.from("ganchos").insert(lista.map(({ tipo, texto, nicho, origem }) => ({ tipo, texto, nicho: nicho || "", origem: origem || "" }))).select();
    if (error) { recado(explicarErro(error, "ganchos").texto, true); return 0; }
    E.ganchos.push(...(data || []));
    return (data || []).length;
  }

  function telaGanchos(el) {
    const u = E.ganUI, termo = norm(u.busca);
    const nichosUsados = [...new Set(E.ganchos.map((g) => g.nicho).filter(Boolean).concat(nichos().map((n) => n.nome)))].sort(compara);
    const origemDe = (g) => /sugest/i.test(g.origem) ? "sugestao" : g.origem === "para começar" || !g.origem ? "meus" : "refs";
    const lista = E.ganchos.filter((g) => (!u.nicho || norm(g.nicho) === norm(u.nicho)) && (u.tipo === "todos" || origemDe(g) === u.tipo) && (!termo || norm(g.texto + " " + g.origem).includes(termo))).sort((a, b) => compara(b.criado_em, a.criado_em));
    const pend = pendentesDasRefs();
    const coluna = (tipo, titulo) => {
      const itens = lista.filter((g) => g.tipo === tipo);
      return `<section class="cartao"><div class="cartao-topo"><h2>${titulo} <span class="pilula cinza">${itens.length}</span></h2><button type="button" class="botao mini" data-novo-gancho="${tipo}">${IC.mais} Adicionar</button></div>
        ${itens.length ? `<ul class="limpa lista-ganchos">${itens.map((g) => `<li data-gancho="${esc(g.id)}">
          <p>${esc(g.texto)}</p>
          <div class="meta">${origemDe(g) === "sugestao" ? '<span class="pilula azul">sugestão</span>' : origemDe(g) === "refs" ? '<span class="pilula verde">da referência</span>' : ""}${g.nicho ? `<span class="pilula caramelo">${esc(g.nicho)}</span>` : ""}${g.origem && origemDe(g) === "refs" ? `<small class="apagada">${esc(g.origem)}</small>` : ""}<small class="apagada">${duracao(g.texto) || ""}</small>
            <span class="espaco" style="flex:1"></span>
            <button type="button" class="botao mini" data-copiar-gancho>Copiar</button>
            <button type="button" class="icone-btn" data-editar-gancho aria-label="Editar" title="Editar">${IC.editar}</button></div></li>`).join("")}</ul>`
          : `<p class="vazio">${E.ganchos.length ? "Nada com esse filtro." : "Vazio ainda."}</p>`}</section>`;
    };
    el.innerHTML = `
      <div class="duas-colunas iguais">
        <section class="cartao">
          <div class="cartao-topo"><h2>Tirar das referências <span class="pilula cinza">${pend.length}</span></h2>
            ${pend.length ? `<button type="button" class="botao mini principal" id="gan-tirar-todos">Guardar todos</button>` : ""}</div>
          ${pend.length ? `<ul class="limpa lista-ganchos" id="gan-pend">${pend.map((p, i) => `<li>
              <p>${esc(p.texto)}</p>
              <div class="meta"><span class="pilula ${p.tipo === "cta" ? "rosa" : "caramelo"}">${p.tipo === "cta" ? "CTA" : "Gancho"}</span><small class="apagada">${esc(p.origem)}</small>
                <span class="espaco" style="flex:1"></span><button type="button" class="botao mini" data-guardar-pend="${i}">Guardar</button></div></li>`).join("")}</ul>`
            : `<p class="vazio">Tudo que as referências têm de gancho e CTA já está no banco. Quando você preencher o roteiro de um vídeo novo, ele aparece aqui.</p>`}
        </section>
        <section class="cartao">
          <div class="cartao-topo"><h2>Sugestões a partir das referências</h2><button type="button" class="botao mini principal" id="gan-pedir">Pedir ao Claude</button></div>
          <p class="ajuda-p" style="margin-top:0">Monta o pedido com os ganchos e CTAs das suas referências e o seu jeito de falar, copia e abre o Claude. Cole a resposta aqui embaixo.</p>
          <textarea id="gan-resposta" rows="5" placeholder="Cole aqui a resposta do Claude (linhas começando com GANCHO: e CTA:)"></textarea>
          <div class="rodape-texto"><button type="button" class="botao mini" id="gan-guardar-resp">Guardar as sugestões no banco</button></div>
        </section>
      </div>
      <div class="ferramentas">
        <label class="busca">${IC.busca}<input type="search" id="gan-busca" placeholder="Buscar gancho ou CTA" value="${esc(u.busca)}" aria-label="Buscar"></label>
        <div class="chips" id="gan-tipo">${[["todos", "Todos"], ["refs", "Das referências"], ["sugestao", "Sugestões"], ["meus", "Meus"]].map(([v, t]) => `<button type="button" class="chip ${u.tipo === v ? "ativo" : ""}" data-t="${v}">${t}</button>`).join("")}</div>
        <select id="gan-nicho" aria-label="Nicho"><option value="">Todos os nichos</option>${nichosUsados.map((n) => `<option ${u.nicho === n ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>
      </div>
      <div class="duas-colunas iguais">${coluna("gancho", "Ganchos")}${coluna("cta", "CTAs")}</div>`;
    $("#gan-busca", el).addEventListener("input", (e) => { u.busca = e.target.value; const pos = e.target.selectionStart; desenhar(); const i = $("#gan-busca"); if (i) { i.focus(); i.setSelectionRange(pos, pos); } });
    $("#gan-nicho", el).addEventListener("change", (e) => { u.nicho = e.target.value; desenhar(); });
    $("#gan-tipo", el).addEventListener("click", (e) => { const b = e.target.closest("[data-t]"); if (b) { u.tipo = b.dataset.t; desenhar(); } });
    $("#gan-pedir", el).addEventListener("click", () => abrirClaude(pedidoGanchos()));
    $("#gan-guardar-resp", el).addEventListener("click", async () => {
      const novos = lerSugestoes($("#gan-resposta", el).value);
      if (!novos.length) { recado("Não achei linhas começando com GANCHO: ou CTA: (ou já estão todas no banco).", true); return; }
      const n = await guardarGanchos(novos.map((x) => Object.assign(x, { origem: "sugestão do Claude (das referências)" })));
      if (n) { recado(`${n} sugestões guardadas`); desenhar(); }
    });
    const tirarTodos = $("#gan-tirar-todos", el);
    if (tirarTodos) tirarTodos.addEventListener("click", async () => { const n = await guardarGanchos(pend); if (n) { recado(`${n} guardados no banco`); desenhar(); } });
    el.addEventListener("click", async (e) => {
      const gp = e.target.closest("[data-guardar-pend]");
      if (gp) { const n = await guardarGanchos([pend[Number(gp.dataset.guardarPend)]]); if (n) { recado("Guardado"); desenhar(); } return; }
      const n = e.target.closest("[data-novo-gancho]"); if (n) { formGancho(null, n.dataset.novoGancho); return; }
      const li = e.target.closest("[data-gancho]"); if (!li) return;
      const g = E.ganchos.find((x) => x.id === li.dataset.gancho); if (!g) return;
      if (e.target.closest("[data-copiar-gancho]")) copiar(g.texto);
      else if (e.target.closest("[data-editar-gancho]")) formGancho(g);
    });
  }
  function formGancho(g, tipo) {
    abrirFormulario({
      titulo: g ? "Editar" : tipo === "cta" ? "Novo CTA" : "Novo gancho",
      valores: g || { tipo: tipo || "gancho", nicho: E.ganUI.nicho || "" },
      campos: [
        { nome: "texto", rotulo: "Texto", tipo: "textarea", obrigatorio: true },
        { nome: "tipo", rotulo: "É um", tipo: "select", opcoes: [["gancho", "Gancho"], ["cta", "CTA"]] },
        { nome: "nicho", rotulo: "Nicho", sugestoes: nichos().map((n) => n.nome) },
        { nome: "origem", rotulo: "De onde veio", inteiro: true, placeholder: "ex: vídeo da @fulana" }
      ],
      aoSalvar: async (obj) => {
        const salvo = await gravar("ganchos", obj, g && g.id);
        if (!salvo) return false;
        if (g) Object.assign(g, salvo); else E.ganchos.push(salvo);
        desenhar(); return true;
      },
      aoApagar: g ? async () => { const ok = await apagar("ganchos", g.id); if (ok) { E.ganchos = E.ganchos.filter((x) => x !== g); desenhar(); } return ok; } : null
    });
  }


  /* =====================================================================
     ÁREA "CONTEÚDO" (14/12/2026)
     Métricas, Concorrentes, Reels pra refazer, Conteúdo próprio,
     Agendador e Tendências de IA. Tabelas em banco_conteudo.sql.
     ===================================================================== */
  E.metas = []; E.seguidores = [];
  E.posts = []; E.metricasSemana = []; E.concorrentes = []; E.refazer = []; E.proprio = []; E.agendados = [];
  E.metUI = { aba: "posts" }; E.refzUI = { situacao: "", busca: "" }; E.tendUI = { dados: null, carregando: false, minimo: 3, salvos: new Set() };

  async function carregarConteudo() {
    const [po, ms, co, rz, pr, ag, mt, sg] = await Promise.all([
      ler("posts"), ler("metricas_semana"), ler("concorrentes"), ler("refazer"), ler("proprio"), ler("agendados"), ler("metas"), ler("seguidores_dia")
    ]);
    E.metas = mt; E.seguidores = sg;
    E.posts = po; E.metricasSemana = ms; E.concorrentes = co; E.refazer = rz; E.proprio = pr; E.agendados = ag;
  }

  /* formulário genérico que grava numa tabela e atualiza a lista do estado */
  function formTabela(tabela, lista, item, titulo, campos, padrao) {
    abrirFormulario({
      titulo: item ? "Editar " + titulo : "Novo " + titulo,
      valores: item || padrao || {},
      campos,
      aoSalvar: async (obj) => {
        const s = await gravar(tabela, obj, item && item.id);
        if (!s) return false;
        if (item) Object.assign(item, s); else E[lista].push(s);
        desenhar(); return true;
      },
      aoApagar: item ? async () => { const ok = await apagar(tabela, item.id); if (ok) { E[lista] = E[lista].filter((x) => x !== item); desenhar(); } return ok; } : null
    });
  }
  const curto = (n) => { n = num(n); return n >= 1e6 ? (n / 1e6).toFixed(1).replace(".", ",") + " mi" : n >= 1e4 ? (n / 1e3).toFixed(1).replace(".", ",") + " mil" : n.toLocaleString("pt-BR"); };
  const legendaCurta = (t) => { const s = String(t || "").split("\n")[0].trim(); return s.length > 70 ? s.slice(0, 70) + "…" : s || "(sem legenda)"; };

  /* ---------- MÉTRICAS ---------- */
  function telaMetricas(el) {
    const u = E.metUI;
    const posts = E.posts.slice().sort((a, b) => compara(b.data, a.data) || compara(b.criado_em, a.criado_em));
    const comViews = posts.filter((p) => p.views != null && num(p.views) > 0);
    const media = comViews.length ? comViews.reduce((t, p) => t + num(p.views), 0) / comViews.length : 0;
    const bombou = (p) => media > 0 && num(p.views) >= media * 2;
    const ini = somaDias(hoje(), -6);
    const daSemana = posts.filter((p) => dataValida(p.data) && p.data >= ini);
    const semanas = E.metricasSemana.slice().sort((a, b) => compara(a.semana, b.semana));
    const ult = semanas[semanas.length - 1], pen = semanas[semanas.length - 2];
    const varia = (c) => ult && pen && num(pen[c]) ? `${num(ult[c]) >= num(pen[c]) ? "+" : ""}${Math.round((num(ult[c]) - num(pen[c])) / num(pen[c]) * 100)}% vs semana anterior` : "";
    const maxV = Math.max(1, ...semanas.slice(-8).map((s) => num(s.views)));
    el.innerHTML = `
      <div class="faixa-aviso info"><span>Os posts vêm do seu Instagram (o Claude puxa quando você pedir "atualiza meus posts no painel"). Views, salvamentos e seguidores o Instagram não libera pelo conector: clique no post pra completar.</span></div>
      <div class="faixa-numeros">
        <div><span>Posts nos últimos 7 dias</span><strong>${daSemana.length}</strong><small>${plural(daSemana.reduce((t, p) => t + num(p.comentarios), 0), "comentário", "comentários")}</small></div>
        <div><span>Views da semana</span><strong>${ult ? curto(ult.views) : "-"}</strong><small>${varia("views")}</small></div>
        <div><span>Salvamentos</span><strong>${ult ? curto(ult.salvamentos) : "-"}</strong><small>${varia("salvamentos")}</small></div>
        <div><span>Novos seguidores</span><strong>${ult ? curto(ult.seguidores) : "-"}</strong><small>${varia("seguidores")}</small></div>
        <div><span>Bombaram</span><strong>${posts.filter(bombou).length}</strong><small>${media ? "o dobro da média de " + curto(Math.round(media)) : "complete as views pra saber"}</small></div>
      </div>
      <div class="duas-colunas iguais">
        <section class="cartao">
          <div class="cartao-topo"><h2>Views por semana</h2><button type="button" class="botao mini" id="met-nova-sem">${IC.mais} Números da semana</button></div>
          ${semanas.length ? `<div style="display:flex;align-items:flex-end;gap:8px;height:160px">${semanas.slice(-8).map((s, i, a) => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:4px" title="${esc(dataBR(s.semana))}: ${esc(curto(s.views))}">
              <small class="apagada">${esc(curto(s.views))}</small>
              <div style="width:100%;max-width:36px;border-radius:4px 4px 0 0;background:var(--caramelo, #b8763e);opacity:${i === a.length - 1 ? 1 : .5};height:${Math.max(2, num(s.views) / maxV * 100)}%"></div>
              <small class="apagada">${esc(dataBR(s.semana).slice(0, 5))}</small></div>`).join("")}</div>
            <ul class="limpa lista-ent" style="margin-top:12px">${semanas.slice().reverse().map((s) => `<li data-sem="${esc(s.id)}"><span class="titulo"><b>Semana de ${esc(dataBR(s.semana))}</b><br><small class="apagada">${esc(s.perfil)} · ${curto(s.salvamentos)} salvamentos · ${curto(s.seguidores)} seguidores</small></span><b class="valor-lista">${curto(s.views)}</b></li>`).join("")}</ul>`
            : `<p class="vazio">Toda segunda, coloque os números da semana (Instagram › Painel profissional). O gráfico aparece aqui.</p>`}
        </section>
        <section class="cartao">
          <div class="cartao-topo"><h2>Bombaram</h2></div>
          ${posts.filter(bombou).length ? `<ul class="limpa lista-ent">${posts.filter(bombou).slice(0, 8).map((p) => `<li data-post="${esc(p.id)}"><span class="titulo"><b>${esc(legendaCurta(p.legenda))}</b><br><small class="apagada">${esc(dataBR(p.data))}</small></span><span class="pilula caramelo">bombou</span><b class="valor-lista">${curto(p.views)}</b></li>`).join("")}</ul>`
            : `<p class="vazio">Um post "bombou" quando tem o dobro da sua média de views. Complete as views dos posts pra ver quais foram.</p>`}
        </section>
      </div>
      <section class="cartao">
        <div class="cartao-topo"><h2>Meus posts <span class="pilula cinza">${posts.length}</span></h2></div>
        ${posts.length ? `<div class="tabela-wrap"><table class="tabela"><thead><tr><th>Data</th><th>Post</th><th>Tipo</th><th class="num">Coment.</th><th class="num">Views</th><th class="num">Salv.</th><th class="num">Seguid.</th><th></th></tr></thead><tbody>
          ${posts.map((p) => `<tr data-post="${esc(p.id)}" style="cursor:pointer"><td>${esc(dataBR(p.data))}</td><td>${esc(legendaCurta(p.legenda))}${bombou(p) ? ' <span class="pilula caramelo">bombou</span>' : ""}</td><td>${esc(p.tipo)}</td>
            <td class="num">${num(p.comentarios)}</td><td class="num">${p.views != null ? curto(p.views) : "-"}</td><td class="num">${p.salvamentos != null ? curto(p.salvamentos) : "-"}</td><td class="num">${p.seguidores != null ? curto(p.seguidores) : "-"}</td>
            <td>${linkSeguro(p.link) ? `<a href="${esc(linkSeguro(p.link))}" target="_blank" rel="noopener" class="link-texto" data-nao-abrir>abrir</a>` : ""}</td></tr>`).join("")}
          </tbody></table></div>` : `<p class="vazio">Nenhum post ainda. Peça no chat: "atualiza meus posts no painel".</p>`}
      </section>`;
    $("#met-nova-sem", el).addEventListener("click", () => formSemana(null));
    el.addEventListener("click", (e) => {
      if (e.target.closest("[data-nao-abrir]")) return;
      const s = e.target.closest("[data-sem]"); if (s) { formSemana(E.metricasSemana.find((x) => x.id === s.dataset.sem)); return; }
      const p = e.target.closest("[data-post]"); if (p) { const x = E.posts.find((y) => y.id === p.dataset.post); if (x) formPost(x); }
    });
  }
  function formSemana(s) {
    formTabela("metricas_semana", "metricasSemana", s, "semana", [
      { nome: "semana", rotulo: "Semana que começa na segunda", tipo: "date", obrigatorio: true },
      { nome: "perfil", rotulo: "Perfil", sugestoes: ["@jordanalopes2", "@eujordanalopes"] },
      { nome: "views", rotulo: "Views", tipo: "number" },
      { nome: "salvamentos", rotulo: "Salvamentos", tipo: "number" },
      { nome: "seguidores", rotulo: "Novos seguidores", tipo: "number" },
      { nome: "compartilhamentos", rotulo: "Compartilhamentos", tipo: "number" },
      { nome: "alcance", rotulo: "Contas alcançadas", tipo: "number" }
    ], { semana: segundaDe(somaDias(hoje(), -7)), perfil: "@jordanalopes2" });
  }
  function formPost(p) {
    formTabela("posts", "posts", p, "post", [
      { nome: "legenda", rotulo: "Legenda", tipo: "textarea" },
      { nome: "data", rotulo: "Postado em", tipo: "date" },
      { nome: "views", rotulo: "Views", tipo: "number" },
      { nome: "salvamentos", rotulo: "Salvamentos", tipo: "number" },
      { nome: "compartilhamentos", rotulo: "Compartilhamentos", tipo: "number" },
      { nome: "seguidores", rotulo: "Seguidores que trouxe", tipo: "number" },
      { nome: "obs", rotulo: "Observação", tipo: "textarea" }
    ]);
  }

  /* ---------- CONCORRENTES ---------- */
  function telaConcorrentes(el) {
    const u = E.concUI = E.concUI || { verRecusados: false };
    const refsDe = (c) => E.referencias.filter((r) => norm(r.autor) === norm(c.arroba));
    const ordem = (a, b) => refsDe(b).length - refsDe(a).length || compara(a.arroba, b.arroba);
    const aprovados = E.concorrentes.filter((c) => c.situacao === "aprovado").sort(ordem);
    const sugestoes = E.concorrentes.filter((c) => c.situacao === "sugestao").sort(ordem);
    const recusados = E.concorrentes.filter((c) => c.situacao === "recusado").sort(ordem);
    const desde = segundaDe(hoje());
    const nomesOk = new Set(aprovados.map((c) => norm(c.arroba)));
    const refsAprov = E.referencias.filter((r) => nomesOk.has(norm(r.autor)));
    const daSemana = refsAprov.filter((r) => String(r.criado_em || "").slice(0, 10) >= desde).length;
    const cartao = (c, modo) => {
      const rs = refsDe(c);
      const nome = linkSeguro(c.link) ? `<a href="${esc(linkSeguro(c.link))}" target="_blank" rel="noopener" class="link-texto" data-nao-abrir>${esc(c.arroba)}</a>` : esc(c.arroba);
      return `<section class="cartao" data-conc="${esc(c.id)}" style="margin:0${modo === "recusado" ? ";opacity:.6" : ""}">
        <div class="cartao-topo"><h2>${nome}</h2><button type="button" class="icone-btn" data-editar-conc aria-label="Editar">${IC.editar}</button></div>
        ${c.nicho ? `<p style="margin:0 0 6px">${c.nicho.split(",").map((n) => n.trim()).filter(Boolean).map((n) => `<span class="pilula caramelo">${esc(n)}</span>`).join(" ")}</p>` : ""}
        ${c.porque ? `<p class="apagada" style="margin:0 0 8px;font-size:13px">${esc(c.porque)}</p>` : ""}
        ${rs.length ? `<ul class="limpa" style="font-size:13px;margin-bottom:8px">${rs.map((r) => `<li>• ${linkSeguro(r.link) ? `<a href="${esc(linkSeguro(r.link))}" target="_blank" rel="noopener" class="link-texto" data-nao-abrir>${esc(r.titulo || r.assunto || "Reels")}</a>` : esc(r.titulo || r.assunto)}</li>`).join("")}</ul>` : modo === "aprovado" ? `<p class="vazio" style="margin:0 0 8px">Nenhum Reels coletado ainda.</p>` : ""}
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${modo === "sugestao" ? `<button type="button" class="botao mini principal" data-sit-conc="aprovado">É concorrente</button><button type="button" class="botao mini" data-sit-conc="recusado">Não é</button>`
            : modo === "recusado" ? `<button type="button" class="botao mini" data-sit-conc="sugestao">Voltar pra sugestões</button>`
            : `<button type="button" class="botao mini" data-sit-conc="recusado">Tirar dos concorrentes</button>`}
        </div></section>`;
    };
    const grade = (lista, modo) => `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px;margin-bottom:20px">${lista.map((c) => cartao(c, modo)).join("")}</div>`;
    el.innerHTML = `
      <div class="faixa-numeros">
        <div><span>Concorrentes aprovados</span><strong>${aprovados.length}</strong></div>
        <div><span>Esperando você aprovar</span><strong>${sugestoes.length}</strong></div>
        <div><span>Reels deles coletados</span><strong>${refsAprov.length}</strong><small>em Referências</small></div>
        <div><span>Coletados esta semana</span><strong>${daSemana}</strong><small>${aprovados.length && !daSemana ? "falta a coleta da semana" : ""}</small></div>
      </div>
      ${sugestoes.length ? `<div class="cartao-topo"><h2>Pra você aprovar <span class="pilula amarelo">${sugestoes.length}</span></h2></div>
        <p class="ajuda-p" style="margin-top:0">O Claude sugeriu estes porque aparecem nas suas referências. Diga quais são concorrentes de verdade.</p>${grade(sugestoes, "sugestao")}` : ""}
      <div class="cartao-topo"><h2>Meus concorrentes <span class="pilula verde">${aprovados.length}</span></h2><button type="button" class="botao principal" id="conc-novo">${IC.mais} Concorrente</button></div>
      ${aprovados.length ? grade(aprovados, "aprovado") : `<p class="vazio">${sugestoes.length ? "Aprove as sugestões acima ou cadastre um concorrente." : "Nenhum concorrente ainda."}</p>`}
      ${recusados.length ? `<p><button type="button" class="link-texto" id="conc-ver-rec">${u.verRecusados ? "Esconder" : "Ver"} os que você disse que não são (${recusados.length})</button></p>${u.verRecusados ? grade(recusados, "recusado") : ""}` : ""}
      <div class="faixa-aviso info"><span>Toda semana, peça no chat "coleta os melhores Reels dos meus concorrentes". O Claude só coleta dos aprovados.</span></div>`;
    $("#conc-novo", el).addEventListener("click", () => formConc(null));
    const ver = $("#conc-ver-rec", el); if (ver) ver.addEventListener("click", () => { u.verRecusados = !u.verRecusados; desenhar(); });
    el.addEventListener("click", async (e) => {
      if (e.target.closest("[data-nao-abrir]")) return;
      const card = e.target.closest("[data-conc]"); if (!card) return;
      const c = E.concorrentes.find((x) => x.id === card.dataset.conc); if (!c) return;
      const b = e.target.closest("[data-sit-conc]");
      if (b) {
        const s = await gravar("concorrentes", { situacao: b.dataset.sitConc }, c.id);
        if (s) { Object.assign(c, s); recado(s.situacao === "aprovado" ? "Aprovado como concorrente" : s.situacao === "recusado" ? "Tirado dos concorrentes" : "Voltou pras sugestões"); desenhar(); }
      } else if (e.target.closest("[data-editar-conc]")) formConc(c);
    });
  }
  function formConc(c) {
    formTabela("concorrentes", "concorrentes", c, "concorrente", [
      { nome: "arroba", rotulo: "Perfil (@)", obrigatorio: true, placeholder: "@criadora" },
      { nome: "nicho", rotulo: "Nicho", sugestoes: nichos().map((n) => n.nome) },
      { nome: "link", rotulo: "Link do perfil", inteiro: true },
      { nome: "situacao", rotulo: "Situação", tipo: "select", opcoes: [["aprovado", "É concorrente"], ["sugestao", "Ainda vou decidir"], ["recusado", "Não é concorrente"]] },
      { nome: "porque", rotulo: "Por que eu acompanho", tipo: "textarea" }
    ], { situacao: "aprovado" });
  }

  /* ---------- REELS PRA REFAZER ---------- */
  const SIT_REFZ = ["quero refazer", "roteirizado", "gravado", "postado"];
  function telaRefazer(el) {
    const u = E.refzUI, termo = norm(u.busca);
    const ordemP = { alta: 0, "média": 1, baixa: 2 };
    const lista = E.refazer.filter((r) => (!u.situacao || r.situacao === u.situacao) && (!termo || norm(r.titulo + " " + r.ideia + " " + r.criador).includes(termo)))
      .sort((a, b) => (ordemP[a.prioridade] ?? 1) - (ordemP[b.prioridade] ?? 1) || compara(b.criado_em, a.criado_em));
    const grupos = {};
    lista.forEach((r) => { const k = r.nicho || "Sem nicho"; (grupos[k] = grupos[k] || []).push(r); });
    el.innerHTML = `
      <div class="faixa-numeros">${SIT_REFZ.map((s) => `<div><span>${esc(s[0].toUpperCase() + s.slice(1))}</span><strong>${E.refazer.filter((r) => r.situacao === s).length}</strong></div>`).join("")}</div>
      <div class="ferramentas">
        <label class="busca">${IC.busca}<input type="search" id="refz-busca" placeholder="Buscar" value="${esc(u.busca)}" aria-label="Buscar"></label>
        <div class="chips" id="refz-sit">${[["", "Todos"]].concat(SIT_REFZ.map((s) => [s, s])).map(([v, t]) => `<button type="button" class="chip ${u.situacao === v ? "ativo" : ""}" data-s="${esc(v)}">${esc(t)}</button>`).join("")}</div>
        <span style="flex:1"></span><button type="button" class="botao principal" id="refz-novo">${IC.mais} Reels</button>
      </div>
      ${Object.keys(grupos).sort(compara).map((n) => `<section class="cartao"><div class="cartao-topo"><h2>${esc(n)} <span class="pilula cinza">${grupos[n].length}</span></h2></div>
        <ul class="limpa lista-ganchos">${grupos[n].map((r) => `<li data-refz="${esc(r.id)}">
          <p><b>${esc(r.titulo)}</b>${r.criador ? ` <small class="apagada">${esc(r.criador)}</small>` : ""}</p>
          ${r.ideia ? `<p class="apagada" style="font-size:13px;white-space:pre-line;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden">${esc(r.ideia)}</p>` : ""}
          <div class="meta"><span class="pilula ${r.prioridade === "alta" ? "vermelho" : r.prioridade === "baixa" ? "cinza" : "amarelo"}">${esc(r.prioridade)}</span>
            <select data-sit-refz aria-label="Etapa">${SIT_REFZ.map((s) => `<option ${r.situacao === s ? "selected" : ""}>${esc(s)}</option>`).join("")}</select>
            <span style="flex:1"></span>
            ${linkSeguro(r.link) ? `<a href="${esc(linkSeguro(r.link))}" target="_blank" rel="noopener" class="botao mini">Ver original</a>` : ""}
            <button type="button" class="icone-btn" data-editar-refz aria-label="Editar">${IC.editar}</button></div></li>`).join("")}</ul></section>`).join("")
        || `<p class="vazio">${E.refazer.length ? "Nada com esse filtro." : "Nenhum Reels pra refazer ainda."}</p>`}`;
    $("#refz-busca", el).addEventListener("input", (e) => { u.busca = e.target.value; const pos = e.target.selectionStart; desenhar(); const i = $("#refz-busca"); if (i) { i.focus(); i.setSelectionRange(pos, pos); } });
    $("#refz-sit", el).addEventListener("click", (e) => { const b = e.target.closest("[data-s]"); if (b) { u.situacao = b.dataset.s; desenhar(); } });
    $("#refz-novo", el).addEventListener("click", () => formRefz(null));
    el.addEventListener("change", async (e) => {
      const s = e.target.closest("[data-sit-refz]"); if (!s) return;
      const r = E.refazer.find((x) => x.id === s.closest("[data-refz]").dataset.refz);
      const salvo = await gravar("refazer", { situacao: s.value }, r.id); if (salvo) { Object.assign(r, salvo); recado("Etapa salva"); desenhar(); }
    });
    el.addEventListener("click", (e) => { const li = e.target.closest("[data-refz]"); if (li && e.target.closest("[data-editar-refz]")) formRefz(E.refazer.find((x) => x.id === li.dataset.refz)); });
  }
  function formRefz(r) {
    formTabela("refazer", "refazer", r, "Reels pra refazer", [
      { nome: "titulo", rotulo: "Do que é o Reels", obrigatorio: true, inteiro: true },
      { nome: "nicho", rotulo: "Nicho", sugestoes: nichos().map((n) => n.nome) },
      { nome: "criador", rotulo: "Criador original", placeholder: "@perfil" },
      { nome: "link", rotulo: "Link", inteiro: true },
      { nome: "situacao", rotulo: "Etapa", tipo: "select", opcoes: SIT_REFZ.map((s) => [s, s]) },
      { nome: "prioridade", rotulo: "Prioridade", tipo: "select", opcoes: [["alta", "Alta"], ["média", "Média"], ["baixa", "Baixa"]] },
      { nome: "ideia", rotulo: "Como eu faria do meu jeito", tipo: "textarea" }
    ], { situacao: "quero refazer", prioridade: "média" });
  }

  /* ---------- CONTEÚDO PRÓPRIO ---------- */
  const SIT_PROP = ["ideia", "roteirizado", "gravado", "editado", "postado"];
  function telaProprio(el) {
    el.innerHTML = `
      <div class="cal-barra"><p class="apagada" style="margin:0">Lifestyle, séries e o que é só seu, sem divulgação.</p><span style="flex:1"></span><button type="button" class="botao principal" id="prop-novo">${IC.mais} Ideia</button></div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;align-items:start">
        ${SIT_PROP.map((s) => { const it = E.proprio.filter((p) => p.situacao === s).sort((a, b) => compara(a.data || "9", b.data || "9")); return `<section class="cartao" style="margin:0">
          <div class="cartao-topo"><h2>${esc(s[0].toUpperCase() + s.slice(1))} <span class="pilula cinza">${it.length}</span></h2></div>
          ${it.length ? `<ul class="limpa lista-ganchos">${it.map((p) => `<li data-prop="${esc(p.id)}" style="cursor:pointer">
            <p><b>${esc(p.ideia)}</b></p>
            <div class="meta">${p.categoria ? `<span class="pilula caramelo">${esc(p.categoria)}</span>` : ""}<span class="pilula cinza">${esc(p.formato)}</span>${p.data ? `<small class="apagada">${esc(dataBR(p.data))}</small>` : ""}</div></li>`).join("")}</ul>` : `<p class="vazio">Vazio</p>`}
        </section>`; }).join("")}
      </div>`;
    $("#prop-novo", el).addEventListener("click", () => formProp(null));
    el.addEventListener("click", (e) => { const li = e.target.closest("[data-prop]"); if (li) formProp(E.proprio.find((x) => x.id === li.dataset.prop)); });
  }
  function formProp(p) {
    formTabela("proprio", "proprio", p, "conteúdo", [
      { nome: "ideia", rotulo: "Ideia", obrigatorio: true, inteiro: true, placeholder: "Arruma comigo pro rodeio" },
      { nome: "categoria", rotulo: "Série ou categoria", sugestoes: [...new Set(E.proprio.map((x) => x.categoria).concat(["Diário da Mudança", "Diário da Roça", "Fé", "Família", "Country", "Lifestyle", "Look"]))] },
      { nome: "formato", rotulo: "Formato", tipo: "select", opcoes: [["reels", "Reels"], ["stories", "Stories"], ["carrossel", "Carrossel"], ["foto", "Foto"], ["tiktok", "TikTok"]] },
      { nome: "situacao", rotulo: "Etapa", tipo: "select", opcoes: SIT_PROP.map((s) => [s, s]) },
      { nome: "data", rotulo: "Quando postar", tipo: "date" },
      { nome: "notas", rotulo: "Notas e roteiro", tipo: "textarea" }
    ], { situacao: "ideia", formato: "reels" });
  }

  /* ---------- AGENDADOR ---------- */
  const PLATAF = { "Instagram": "https://business.facebook.com/latest/content_calendar", "Facebook": "https://business.facebook.com/latest/content_calendar", "TikTok": "https://www.tiktok.com/tiktokstudio/upload", "YouTube Shorts": "https://studio.youtube.com", "Pinterest": "https://www.pinterest.com/pin-creation-tool/" };
  /* no jeito dela: "meu povo" (nunca "gente"), mineirês leve, CTA no final */
  const ABERT = {
    "Leve": ["E aí, meu povo?! 🤠", "Bom dia, meu povo ☀️"],
    "Divertido": ["Uai, sô… eu não aguento 😂", "Alguém mais é assim ou só eu? 🤭"],
    "Fé": ["Bom dia, meu povo 🙏🏽", "Entregando a semana nas mãos de Deus 🙏🏽"],
    "Publi": ["Meu povo, achei um trem bom demais e precisava dividir com vocês ✨", "Vem comigo que eu vou te mostrar uma coisa, meu povo 💛"]
  };
  const CTA_AG = {
    "Comentar": "Comenta aqui pra eu saber se você faria igual ⤵️",
    "Salvar": "Salva pra ver depois e manda pra quem precisa ver isso 📌",
    "Marcar": "Marca aqui quem precisa ver isso ♥️",
    "Enviar pro love": "Envie pro seu love ♥️♥️",
    "Cupom": "Usa o meu cupom, tá na bio 🔗",
    "Amém": "Comenta \"Amém\" se você está nessa comigo 🙏🏽"
  };
  function gerarLegendaAg(tema, tom, cta, marca) {
    const a = ABERT[tom] || ABERT.Leve, ab = a[Math.floor(Math.random() * a.length)];
    let t = String(tema || "").trim().replace(/\.$/, ""); t = t.charAt(0).toUpperCase() + t.slice(1);
    const meio = tom === "Publi" && marca ? `${t}. Quem me acompanha sabe que eu só indico o que eu uso de verdade, e a ${marca} entrou pra minha rotina.` : `${t}.`;
    const tags = ["#lifestyle", "#country", ...(tom === "Fé" ? ["#fe", "#deus"] : []), ...(tom === "Publi" ? ["#publi"] : [])];
    return `${ab}\n\n${meio}\n\n${CTA_AG[cta] || CTA_AG.Comentar}\n.\n.\n.\n${tags.join(" ")}`;
  }
  function telaAgendador(el) {
    const u = E.agUI = E.agUI || { tema: "", tom: "Leve", cta: "Comentar", marca: "", legenda: "", plats: ["Instagram", "TikTok"], quando: somaDias(hoje(), 1) + "T19:00", video: "" };
    const lista = E.agendados.slice().sort((a, b) => compara(a.quando, b.quando));
    const quandoBR = (q) => q ? new Date(q).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "sem data";
    el.innerHTML = `
      <div class="faixa-aviso info"><span>O agendador guarda o post, gera a legenda no seu jeito e abre cada rede já no lugar de agendar (Instagram e Facebook juntos pelo Meta Business Suite). Publicar sozinho precisa ligar as contas, fica pra próxima etapa.</span></div>
      <div class="duas-colunas iguais">
        <section class="cartao"><div class="cartao-topo"><h2>Novo post</h2></div>
          <form class="grade-form" id="ag-form" onsubmit="return false">
            <div class="campo inteiro"><label for="ag-tema">Sobre o que é o post</label><input id="ag-tema" value="${esc(u.tema)}" placeholder="meu look pro rodeio de sábado"></div>
            <div class="campo"><label for="ag-tom">Tom</label><select id="ag-tom">${Object.keys(ABERT).map((t) => `<option ${u.tom === t ? "selected" : ""}>${t}</option>`).join("")}</select></div>
            <div class="campo"><label for="ag-cta">Chamada no final</label><select id="ag-cta">${Object.keys(CTA_AG).map((t) => `<option ${u.cta === t ? "selected" : ""}>${t}</option>`).join("")}</select></div>
            ${u.tom === "Publi" ? `<div class="campo inteiro"><label for="ag-marca">Marca</label><input id="ag-marca" value="${esc(u.marca)}" list="ag-marcas"><datalist id="ag-marcas">${real(E.marcas).map((m) => `<option value="${esc(m.nome)}">`).join("")}</datalist></div>` : ""}
            <div class="campo inteiro"><button type="button" class="botao" id="ag-gerar">${u.legenda ? "Gerar outra legenda" : "Gerar legenda"}</button></div>
            <div class="campo inteiro"><label for="ag-legenda">Legenda</label><textarea id="ag-legenda" rows="8" placeholder="A legenda aparece aqui. Pode editar.">${esc(u.legenda)}</textarea></div>
          </form></section>
        <section class="cartao"><div class="cartao-topo"><h2>Onde e quando</h2></div>
          <div class="chips" id="ag-plats" style="margin-bottom:12px">${Object.keys(PLATAF).map((p) => `<button type="button" class="chip ${u.plats.includes(p) ? "ativo" : ""}" data-p="${esc(p)}">${esc(p)}</button>`).join("")}</div>
          <div class="grade-form">
            <div class="campo"><label for="ag-quando">Data e hora</label><input type="datetime-local" id="ag-quando" value="${esc(u.quando)}"></div>
            <div class="campo"><label for="ag-video">Vídeo (link ou nome)</label><input id="ag-video" value="${esc(u.video)}" placeholder="link do Drive"></div>
          </div>
          <button type="button" class="botao principal" id="ag-agendar" style="width:100%;margin-top:12px">Agendar em ${plural(u.plats.length, "plataforma", "plataformas")}</button>
        </section>
      </div>
      <section class="cartao"><div class="cartao-topo"><h2>Posts agendados <span class="pilula cinza">${lista.length}</span></h2></div>
        ${lista.length ? `<ul class="limpa lista-ganchos">${lista.map((a) => `<li data-ag="${esc(a.id)}">
          <p><b>${esc(a.tema)}</b> <small class="apagada">${esc(quandoBR(a.quando))}</small></p>
          <div class="meta"><span class="pilula ${a.situacao === "publicado" ? "verde" : a.situacao === "agendado" ? "amarelo" : "cinza"}">${esc(a.situacao)}</span>
            ${(a.plataformas || []).map((p) => `<a class="botao mini" target="_blank" rel="noopener" href="${esc(PLATAF[p] || "#")}">${esc(p)}</a>`).join("")}
            <span style="flex:1"></span>
            <button type="button" class="botao mini" data-copiar-ag>Copiar legenda</button>
            ${a.situacao !== "publicado" ? `<button type="button" class="botao mini" data-publicado-ag>Publicado</button>` : ""}
            <button type="button" class="icone-btn" data-apagar-ag aria-label="Apagar">${IC.apagar}</button></div></li>`).join("")}</ul>`
          : `<p class="vazio">Nenhum post agendado ainda.</p>`}
      </section>`;
    const ler_ = () => { u.tema = $("#ag-tema", el).value; u.legenda = $("#ag-legenda", el).value; u.quando = $("#ag-quando", el).value; u.video = $("#ag-video", el).value; const m = $("#ag-marca", el); if (m) u.marca = m.value; };
    $("#ag-tom", el).addEventListener("change", (e) => { ler_(); u.tom = e.target.value; desenhar(); });
    $("#ag-cta", el).addEventListener("change", (e) => { u.cta = e.target.value; });
    $("#ag-gerar", el).addEventListener("click", () => { ler_(); if (!u.tema.trim()) { recado("Escreva sobre o que é o post.", true); return; } u.legenda = gerarLegendaAg(u.tema, u.tom, u.cta, u.marca); desenhar(); });
    $("#ag-plats", el).addEventListener("click", (e) => { const b = e.target.closest("[data-p]"); if (!b) return; ler_(); const p = b.dataset.p; u.plats = u.plats.includes(p) ? u.plats.filter((x) => x !== p) : u.plats.concat(p); desenhar(); });
    $("#ag-agendar", el).addEventListener("click", async () => {
      ler_();
      if (!u.tema.trim() || !u.plats.length) { recado("Falta o tema ou escolher uma plataforma.", true); return; }
      const s = await gravar("agendados", { tema: u.tema.trim(), legenda: u.legenda, plataformas: u.plats, quando: u.quando ? new Date(u.quando).toISOString() : null, video: u.video, situacao: "agendado" });
      if (!s) return;
      E.agendados.push(s); Object.assign(u, { tema: "", legenda: "", video: "", marca: "" }); recado("Agendado"); desenhar();
    });
    el.addEventListener("click", async (e) => {
      const li = e.target.closest("[data-ag]"); if (!li) return;
      const a = E.agendados.find((x) => x.id === li.dataset.ag); if (!a) return;
      if (e.target.closest("[data-copiar-ag]")) copiar(a.legenda);
      else if (e.target.closest("[data-publicado-ag]")) { const s = await gravar("agendados", { situacao: "publicado" }, a.id); if (s) { Object.assign(a, s); desenhar(); } }
      else if (e.target.closest("[data-apagar-ag]")) { if (confirm("Apagar este agendamento?") && await apagar("agendados", a.id)) { E.agendados = E.agendados.filter((x) => x !== a); desenhar(); } }
    });
  }

  /* ---------- TENDÊNCIAS DE IA ---------- */
  const NOTA = ["", "Fraco", "Baixo", "Médio", "Alto", "Muito alto"];
  const ganchoNoticia = (t) => { const s = String(t).replace(/\s+/g, " ").trim(); const op = [`Meu povo, vocês viram isso? ${s}. E quase ninguém tá falando do que isso muda pra quem cria conteúdo.`, `Para tudo: ${s}. Te explico em 30 segundos.`, `Uai, sô… ${s}. Bora entender?`]; return op[s.length % op.length]; };
  async function buscarTendencias() {
    const u = E.tendUI; u.carregando = true; u.falhou = false; desenhar();
    try {
      const { data, error } = await sb.functions.invoke("tendencias");
      if (error) throw error;
      u.dados = data;
    } catch (e) { u.falhou = true; recado("Não consegui buscar as notícias agora. Tente de novo em instantes.", true); }
    u.carregando = false; if (E.aba === "tendencias") desenhar();
  }
  function telaTendencias(el) {
    const u = E.tendUI;
    if (!u.dados && !u.carregando && !u.falhou) { buscarTendencias(); return; }
    const d = u.dados || { noticias: [], fontes: [] };
    const lista = d.noticias.filter((n) => n.potencial >= u.minimo);
    el.innerHTML = `
      <div class="faixa-numeros">
        <div><span>Notícias encontradas</span><strong>${u.carregando && !u.dados ? "..." : d.noticias.length}</strong></div>
        <div><span>Potencial alto ou mais</span><strong>${d.noticias.filter((n) => n.potencial >= 4).length}</strong></div>
        <div><span>Fontes que responderam</span><strong>${d.fontes.filter((f) => f.ok).length} de ${d.fontes.length || 12}</strong></div>
      </div>
      <div class="ferramentas">
        <div class="chips" id="tend-min">${[1, 2, 3, 4].map((n) => `<button type="button" class="chip ${u.minimo === n ? "ativo" : ""}" data-m="${n}">${n === 1 ? "Todas" : NOTA[n] + " ou mais"}</button>`).join("")}</div>
        <span style="flex:1"></span><button type="button" class="botao" id="tend-atualizar" ${u.carregando ? "disabled" : ""}>${u.carregando ? "Buscando..." : "Atualizar"}</button>
      </div>
      ${u.carregando && !u.dados ? `<p class="vazio">Buscando notícias nas 12 fontes...</p>` : lista.length ? `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:12px">${lista.map((n, i) => { const g = ganchoNoticia(n.titulo); return `<section class="cartao" style="margin:0" data-tend="${i}">
          <p class="apagada" style="margin:0 0 6px;font-size:12px">${esc(n.fonte)} · ${esc(new Date(n.data).toLocaleDateString("pt-BR"))} · <b style="color:${n.potencial >= 4 ? "var(--caramelo, #b8763e)" : "inherit"}">${"🔥".repeat(n.potencial)} ${esc(NOTA[n.potencial])}</b></p>
          <p style="margin:0 0 6px"><a href="${esc(linkSeguro(n.link))}" target="_blank" rel="noopener" class="link-texto"><b>${esc(n.titulo)}</b></a></p>
          ${n.resumo ? `<p class="apagada" style="margin:0 0 8px;font-size:13px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(n.resumo)}</p>` : ""}
          <p style="margin:0 0 8px">${n.motivos.map((m) => `<span class="pilula cinza">${esc(m)}</span>`).join(" ")}</p>
          <p style="margin:0 0 10px;font-size:13px"><span class="pilula caramelo">ideia de gancho</span> ${esc(g)}</p>
          <div class="meta" style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="botao mini" data-tend-gancho ${u.salvos.has("g" + n.link) ? "disabled" : ""}>${u.salvos.has("g" + n.link) ? "No banco de ganchos" : "Salvar como gancho"}</button>
            <button type="button" class="botao mini" data-tend-prop ${u.salvos.has("p" + n.link) ? "disabled" : ""}>${u.salvos.has("p" + n.link) ? "Nas ideias" : "Virar ideia de conteúdo"}</button></div>
        </section>`; }).join("")}</div>` : `<p class="vazio">Nenhuma notícia com esse filtro.</p>`}`;
    $("#tend-min", el).addEventListener("click", (e) => { const b = e.target.closest("[data-m]"); if (b) { u.minimo = Number(b.dataset.m); desenhar(); } });
    $("#tend-atualizar", el).addEventListener("click", buscarTendencias);
    el.addEventListener("click", async (e) => {
      const c = e.target.closest("[data-tend]"); if (!c) return;
      const n = lista[Number(c.dataset.tend)], g = ganchoNoticia(n.titulo);
      if (e.target.closest("[data-tend-gancho]")) {
        const s = await gravar("ganchos", { tipo: "gancho", texto: g, nicho: "IA", origem: "notícia: " + n.fonte }); if (s) { E.ganchos.push(s); u.salvos.add("g" + n.link); recado("Guardado no banco de ganchos"); desenhar(); }
      } else if (e.target.closest("[data-tend-prop]")) {
        const s = await gravar("proprio", { ideia: n.titulo, categoria: "IA", formato: "reels", situacao: "ideia", notas: g + "\n\nFonte: " + n.link }); if (s) { E.proprio.push(s); u.salvos.add("p" + n.link); recado("Guardado em Conteúdo próprio"); desenhar(); }
      }
    });
  }

  /* =====================================================================
     NEGOCIAÇÃO: funil das marcas, calculadora de preço, mensagens prontas,
     permutas e direitos de uso
     ===================================================================== */
  const ajuste = (chave, padrao) => { const a = E.ajustes.find((x) => x.chave === chave); return a && a.valor != null ? a.valor : padrao; };
  async function salvarAjuste(chave, valor) {
    try {
      const { data, error } = await sb.from("ajustes").upsert({ chave, valor, atualizado_em: new Date().toISOString() }).select();
      if (error) throw error;
      E.ajustes = E.ajustes.filter((a) => a.chave !== chave).concat(data || []);
      return true;
    } catch (e) { recado(explicarErro(e, "ajustes").texto, true); return false; }
  }
  const PRECOS_PADRAO = {
    itens: { ugc: 200, reels: 250, tiktok: 250, feed: 150, stories: 100 },
    uso: { d30: 20, d90: 40, d180: 60, d365: 100 }, exclusivo: { d30: 25, d90: 50 }, urgente: 25, revisao: 10
  };
  const ITENS_PRECO = [["ugc", "Vídeo UGC"], ["reels", "Reels no meu perfil"], ["tiktok", "TikTok no meu perfil"], ["feed", "Post no feed"], ["stories", "Combo de stories"]];
  const USOS = [["", "Sem uso em anúncio", 0], ["d30", "30 dias", 30], ["d90", "90 dias", 90], ["d180", "6 meses", 180], ["d365", "12 meses", 365]];
  function precos() { const p = ajuste("tabela_precos", {}); return { itens: Object.assign({}, PRECOS_PADRAO.itens, p.itens), uso: Object.assign({}, PRECOS_PADRAO.uso, p.uso), exclusivo: Object.assign({}, PRECOS_PADRAO.exclusivo, p.exclusivo), urgente: p.urgente != null ? p.urgente : PRECOS_PADRAO.urgente, revisao: p.revisao != null ? p.revisao : PRECOS_PADRAO.revisao }; }
  const marcasPorNome = () => real(E.marcas).sort((a, b) => compara(a.nome, b.nome));
  /* dias que faltam pro direito de uso acabar (negativo = já acabou) */
  const direitosVencendo = (limite) => real(E.campanhas).filter((p) => dataValida(p.direitos_ate) && diasEntre(hoje(), p.direitos_ate) <= limite && diasEntre(hoje(), p.direitos_ate) >= -30).sort((a, b) => compara(a.direitos_ate, b.direitos_ate));
  const prazoDireito = (p) => { const d = diasEntre(hoje(), p.direitos_ate); return d < 0 ? ["vermelho", `acabou há ${plural(-d, "dia", "dias")}`] : d === 0 ? ["vermelho", "acaba hoje"] : d <= 15 ? ["amarelo", `acaba em ${plural(d, "dia", "dias")}`] : ["verde", `faltam ${d} dias`]; };

  function telaNegociacao(el) {
    const u = E.negUI = E.negUI || { sub: "funil", calc: { qtd: { ugc: 1 }, uso: "", exclusivo: "", urgente: false, revisoes: 0, marca: "" }, msg: { tipo: "cobranca", tom: "leve", alvo: "" } };
    el.innerHTML = `<div class="sub-abas" role="tablist">${[["funil", "Funil"], ["calculadora", "Calculadora"], ["mensagens", "Mensagens"], ["permutas", "Permutas"], ["direitos", "Direitos de uso"]].map(([v, t]) => `<button type="button" role="tab" aria-selected="${u.sub === v}" class="${u.sub === v ? "ativo" : ""}" data-neg="${v}">${t}</button>`).join("")}</div><div></div>`;
    $(".sub-abas", el).addEventListener("click", (e) => { const b = e.target.closest("[data-neg]"); if (b) { u.sub = b.dataset.neg; desenhar(); } });
    ({ funil: negFunil, calculadora: negCalculadora, mensagens: negMensagens, permutas: negPermutas, direitos: negDireitos })[u.sub](el.lastElementChild, u);
  }

  /* ---------- funil: arrasta no computador, troca pelo menu no celular ---------- */
  function negFunil(el) {
    el.innerHTML = `<p class="ajuda-p" style="margin-top:0">Arraste a marca pra outra coluna, ou troque a etapa no menu do cartão. Quando ela vira Cliente, entra no portfólio e soma no número de marcas.</p>
      <div class="funil">${SITUACOES.map(([v, t, cor]) => {
        const ms = marcasPorNome().filter((m) => (m.situacao || "lead") === v);
        return `<section class="funil-col" data-col="${v}"><h3><span class="pilula ${cor}">${t}</span> <small class="apagada">${ms.length}</small></h3>
          ${ms.map((m) => { const cs = campanhasDaMarca(m), total = cs.reduce((x, p) => x + num(p.valor), 0);
            return `<article class="funil-card" draggable="true" data-m="${esc(m.id)}"><button type="button" class="link-texto nome-marca" data-ficha>${logoHTML(m)} ${esc(m.nome)}</button>
              ${cs.length ? `<small class="apagada">${plural(cs.length, "campanha", "campanhas")}${total ? " · " + reais(total) : ""}</small>` : ""}
              <select data-etapa aria-label="Etapa de ${esc(m.nome)}">${SITUACOES.map(([a, b]) => `<option value="${a}" ${a === v ? "selected" : ""}>${b}</option>`).join("")}</select></article>`; }).join("") || `<p class="vazio">Nenhuma</p>`}</section>`;
      }).join("")}</div>`;
    pintarLogos(el);
    const mover = async (id, situacao) => {
      const m = E.marcas.find((x) => x.id === id); if (!m || m.situacao === situacao) return;
      const s = await gravar("marcas", { situacao, ultimo_contato: hoje() }, id);
      if (s) { Object.assign(m, s); recado(`${m.nome} agora está em ${SITUACOES.find((x) => x[0] === situacao)[1]}`); }
      desenhar();
    };
    el.addEventListener("click", (e) => { const c = e.target.closest("[data-ficha]"); if (c) fichaMarca(E.marcas.find((x) => x.id === c.closest("[data-m]").dataset.m)); });
    el.addEventListener("change", (e) => { if (e.target.matches("[data-etapa]")) mover(e.target.closest("[data-m]").dataset.m, e.target.value); });
    let puxando = "";
    el.addEventListener("dragstart", (e) => { const c = e.target.closest("[data-m]"); if (c) { puxando = c.dataset.m; e.dataTransfer.setData("text/plain", puxando); } });
    el.addEventListener("dragover", (e) => { const c = e.target.closest("[data-col]"); if (!c) return; e.preventDefault(); $$(".funil-col", el).forEach((x) => x.classList.toggle("alvo", x === c)); });
    el.addEventListener("drop", (e) => { const c = e.target.closest("[data-col]"); if (!c || !puxando) return; e.preventDefault(); mover(puxando, c.dataset.col); });
    el.addEventListener("dragend", () => $$(".funil-col", el).forEach((x) => x.classList.remove("alvo")));
  }

  /* ---------- calculadora ---------- */
  function contaPreco(c) {
    const p = precos(), linhas = [];
    let base = 0;
    ITENS_PRECO.forEach(([k, t]) => { const n = num(c.qtd[k]); if (n) { const v = n * num(p.itens[k]); base += v; linhas.push([`${n}x ${t}`, v]); } });
    const mais = (rot, pct) => { if (pct && base) linhas.push([`${rot} (+${pct}%)`, base * pct / 100]); };
    if (c.uso) mais(`Uso em anúncio por ${USOS.find((x) => x[0] === c.uso)[1]}`, num(p.uso[c.uso]));
    if (c.exclusivo) mais(`Exclusividade por ${c.exclusivo === "d30" ? "30" : "90"} dias`, num(p.exclusivo[c.exclusivo]));
    if (c.urgente) mais("Prazo urgente", num(p.urgente));
    if (num(c.revisoes)) mais(`${plural(num(c.revisoes), "revisão extra", "revisões extras")}`, num(p.revisao) * num(c.revisoes));
    return { base, linhas, total: Math.round(linhas.reduce((t, l) => t + l[1], 0)) };
  }
  function negCalculadora(el, u) {
    const c = u.calc, p = precos();
    const campoPct = (chave, rot, v) => `<label class="campo"><span>${rot}</span><input type="text" inputmode="decimal" data-preco="${chave}" value="${String(v).replace(".", ",")}"></label>`;
    el.innerHTML = `<div class="duas-colunas iguais">
      <section class="cartao"><h2>O que a marca pediu</h2>
        ${ITENS_PRECO.map(([k, t]) => `<div class="linha-calc"><span>${t} <small class="apagada">${reais(p.itens[k])} cada</small></span><input type="number" min="0" max="50" class="qtd-plano" data-qtd="${k}" value="${num(c.qtd[k]) || ""}" placeholder="0" aria-label="Quantidade de ${t}"></div>`).join("")}
        <div class="grade-form" style="margin-top:12px">
          <div class="campo"><label for="calc-uso">Uso em anúncio</label><select id="calc-uso">${USOS.map(([v, t]) => `<option value="${v}" ${c.uso === v ? "selected" : ""}>${t}</option>`).join("")}</select></div>
          <div class="campo"><label for="calc-exc">Exclusividade</label><select id="calc-exc">${[["", "Não"], ["d30", "30 dias"], ["d90", "90 dias"]].map(([v, t]) => `<option value="${v}" ${c.exclusivo === v ? "selected" : ""}>${t}</option>`).join("")}</select></div>
          <div class="campo"><label for="calc-rev">Revisões extras (além de 2)</label><input type="number" min="0" max="10" id="calc-rev" value="${num(c.revisoes)}"></div>
          <div class="campo"><label class="check" style="margin-top:26px"><input type="checkbox" id="calc-urg" ${c.urgente ? "checked" : ""}> Prazo urgente</label></div>
        </div>
        <details class="colar-resposta"><summary>Meus preços e porcentagens</summary>
          <p class="ajuda-p">Os valores iniciais vieram do que você me contou que cobra. As porcentagens são só um ponto de partida: ajuste do seu jeito.</p>
          <div class="grade-metricas">${ITENS_PRECO.map(([k, t]) => campoPct("itens." + k, t + " (R$)", p.itens[k])).join("")}
            ${campoPct("uso.d30", "Uso 30 dias (%)", p.uso.d30)}${campoPct("uso.d90", "Uso 90 dias (%)", p.uso.d90)}${campoPct("uso.d180", "Uso 6 meses (%)", p.uso.d180)}${campoPct("uso.d365", "Uso 12 meses (%)", p.uso.d365)}
            ${campoPct("exclusivo.d30", "Exclusivo 30 dias (%)", p.exclusivo.d30)}${campoPct("exclusivo.d90", "Exclusivo 90 dias (%)", p.exclusivo.d90)}${campoPct("urgente", "Urgência (%)", p.urgente)}${campoPct("revisao", "Cada revisão (%)", p.revisao)}</div>
          <button type="button" class="botao mini" id="calc-salvar">Salvar meus preços</button></details>
      </section>
      <section class="cartao"><h2>Valor sugerido</h2><div id="calc-res"></div>
        <div class="campo" style="margin-top:12px"><label for="calc-marca">Marca</label><select id="calc-marca"><option value="">Escolha a marca</option>${marcasPorNome().map((m) => `<option value="${esc(m.id)}" ${c.marca === m.id ? "selected" : ""}>${esc(m.nome)}</option>`).join("")}</select></div>
        <div class="ficha-botoes"><button type="button" class="botao" id="calc-copiar">Copiar proposta</button><button type="button" class="botao principal" id="calc-criar">Criar campanha com esse valor</button></div></section></div>`;
    const mostrar = () => { const r = contaPreco(c); $("#calc-res", el).innerHTML = r.linhas.length ? `<p class="preco-total">${reais(r.total)}</p><ul class="limpa">${r.linhas.map(([t, v]) => `<li class="linha-calc"><span>${esc(t)}</span><b>${reais(v)}</b></li>`).join("")}</ul>` : `<p class="vazio">Coloque a quantidade de pelo menos um item.</p>`; };
    mostrar();
    el.addEventListener("input", (e) => {
      const t = e.target;
      if (t.dataset.qtd) c.qtd[t.dataset.qtd] = Math.max(0, num(t.value));
      else if (t.id === "calc-uso") c.uso = t.value; else if (t.id === "calc-exc") c.exclusivo = t.value;
      else if (t.id === "calc-rev") c.revisoes = Math.max(0, num(t.value)); else if (t.id === "calc-urg") c.urgente = t.checked;
      else if (t.id === "calc-marca") c.marca = t.value; else return;
      mostrar();
    });
    $("#calc-salvar", el).addEventListener("click", async () => {
      const novo = copia(precos());
      $$("[data-preco]", el).forEach((i) => { const [a, b] = i.dataset.preco.split("."), v = Math.max(0, numeroBR(i.value)); if (b) novo[a][b] = v; else novo[a] = v; });
      if (await salvarAjuste("tabela_precos", novo)) { recado("Preços salvos"); desenhar(); }
    });
    $("#calc-copiar", el).addEventListener("click", () => {
      const r = contaPreco(c); if (!r.total) { recado("Coloque a quantidade primeiro.", true); return; }
      const m = E.marcas.find((x) => x.id === c.marca);
      copiar([`Oi${m ? ", " + m.nome : ""}! Segue a proposta:`, "", ...ITENS_PRECO.filter(([k]) => num(c.qtd[k])).map(([k, t]) => `• ${num(c.qtd[k])}x ${t}`),
        c.uso ? `• Uso em anúncio por ${USOS.find((x) => x[0] === c.uso)[1]}` : "• Sem uso em anúncio pago", c.exclusivo ? `• Exclusividade por ${c.exclusivo === "d30" ? 30 : 90} dias` : "", `• ${2 + num(c.revisoes)} revisões incluídas`, c.urgente ? "• Entrega com prazo urgente" : "", "", `Investimento: ${reais(r.total)}`, "", "Qualquer dúvida é só me chamar!"].filter((x, i, a) => x !== "" || a[i - 1] !== "").join("\n"), "Proposta copiada");
    });
    $("#calc-criar", el).addEventListener("click", async () => {
      const r = contaPreco(c), m = E.marcas.find((x) => x.id === c.marca);
      if (!r.total || !m) { recado(!m ? "Escolha a marca primeiro." : "Coloque a quantidade primeiro.", true); return; }
      const uso = USOS.find((x) => x[0] === c.uso), perfil = num(c.qtd.reels) + num(c.qtd.tiktok) + num(c.qtd.feed) + num(c.qtd.stories);
      const s = await gravar("campanhas", { marca_id: m.id, cliente: m.nome, campanha: ITENS_PRECO.filter(([k]) => num(c.qtd[k])).map(([k, t]) => `${num(c.qtd[k])}x ${t}`).join(" + "), tipo: perfil ? "Publicidade" : "Conteúdo", status: "Briefing", qtd: ITENS_PRECO.reduce((t, [k]) => t + num(c.qtd[k]), 0), valor: r.total, pagamento: "pendente", ativa: true, fechamento: hoje(), direitos: c.uso ? `Uso em anúncio por ${uso[1]}` : "", direitos_ate: c.uso ? somaDias(hoje(), uso[2]) : null });
      if (s) { E.campanhas.push(s); recado("Campanha criada. Confira os dados."); formCampanha(s); }
    });
  }

  /* ---------- mensagens prontas ---------- */
  function textoMensagem(u) {
    const d = ajuste("meus_dados", {}), eu = d.nome || "Jordana Lopes", site = "https://jordanalopes94-gif.github.io/jordanalopes2026/";
    if (u.tipo === "cobranca") {
      const p = E.campanhas.find((x) => x.id === u.alvo); if (!p) return "";
      const venc = dataValida(p.data_pagamento) ? dataBR(p.data_pagamento) : "", v = reais(p.valor), pix = d.pix ? `\n\nMinha chave Pix: ${d.pix}` : "", q = p.cliente || "tudo bem";
      return { leve: `Oi, ${q}! Tudo bem por aí?\n\nPassando pra lembrar do pagamento da campanha "${p.campanha}", no valor de ${v}${venc ? `, combinado pra ${venc}` : ""}. Se já foi feito, pode desconsiderar!${pix}\n\nObrigada pela parceria!\n${eu}`,
        direta: `Oi, ${q}! O pagamento da campanha "${p.campanha}" (${v}) ${venc ? `estava combinado pra ${venc} e ` : ""}ainda não caiu aqui.\n\nVocê consegue me passar a previsão, por favor?${pix}\n\n${eu}`,
        firme: `Oi, ${q}. O pagamento da campanha "${p.campanha}", de ${v}, ${venc ? `venceu em ${venc} e ` : ""}continua em aberto.\n\nPreciso que ele seja regularizado ou que me passem uma data certa até amanhã. Os conteúdos já combinados ficam pausados até lá.${pix}\n\n${eu}` }[u.tom];
    }
    const m = E.marcas.find((x) => x.id === u.alvo), q = m ? m.nome : "[nome da marca]";
    return { leve: `Oi, ${q}! Tudo bem?\n\nEu sou a ${eu}, criadora de conteúdo do universo country e lifestyle aqui do interior de Minas. Acompanho vocês e queria muito criar um conteúdo com [produto].\n\nAqui tem os meus trabalhos: ${site}\n\nPosso mandar umas ideias?`,
      direta: `Oi, ${q}! Sou a ${eu}, creator UGC. Faço vídeos de review, unboxing, vlog e humor pra marcas usarem no perfil e em anúncios.\n\nPortfólio: ${site}\n\nCom quem eu falo sobre parcerias?`,
      firme: `Oi, ${q}! Tive uma ideia de vídeo pra vocês: [ideia em uma frase].\n\nSou a ${eu}, creator, e gravo tudo aqui, do roteiro à edição. Os trabalhos que já fiz estão aqui: ${site}\n\nTopam que eu mande o roteiro completo?` }[u.tom];
  }
  function negMensagens(el, ui) {
    const u = ui.msg, cobr = u.tipo === "cobranca", d = ajuste("meus_dados", {});
    const abertas = real(E.campanhas).filter(pendente).sort((a, b) => compara(a.data_pagamento || "9999", b.data_pagamento || "9999"));
    const opcoes = cobr ? abertas.map((p) => [p.id, `${p.cliente || "Sem marca"}: ${p.campanha} (${reais(p.valor)}${dataValida(p.data_pagamento) ? ", " + dataBR(p.data_pagamento) : ""})`]) : marcasPorNome().filter((m) => m.situacao !== "cliente").concat(marcasPorNome().filter((m) => m.situacao === "cliente")).map((m) => [m.id, m.nome]);
    if (!opcoes.some(([v]) => v === u.alvo)) u.alvo = cobr && opcoes[0] ? opcoes[0][0] : "";
    el.innerHTML = `<div class="duas-colunas iguais"><section class="cartao"><h2>Mensagem</h2>
      <div class="chips" style="margin-bottom:12px">${[["cobranca", "Cobrar pagamento"], ["prospeccao", "Chamar uma marca"]].map(([v, t]) => `<button type="button" class="chip ${u.tipo === v ? "ativo" : ""}" data-tipo="${v}">${t}</button>`).join("")}</div>
      <div class="campo"><label for="msg-alvo">${cobr ? "Campanha com pagamento pendente" : "Marca"}</label><select id="msg-alvo">${cobr ? "" : `<option value="">Outra marca</option>`}${opcoes.map(([v, t]) => `<option value="${esc(v)}" ${u.alvo === v ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></div>
      <div class="chips" style="margin-bottom:12px">${(cobr ? [["leve", "Leve"], ["direta", "Direta"], ["firme", "Firme"]] : [["leve", "Próxima"], ["direta", "Direta"], ["firme", "Com ideia"]]).map(([v, t]) => `<button type="button" class="chip ${u.tom === v ? "ativo" : ""}" data-tom="${v}">${t}</button>`).join("")}</div>
      ${cobr && !opcoes.length ? `<p class="vazio">Nenhuma campanha com valor pendente. Nada pra cobrar!</p>` : `<textarea id="msg-texto" rows="11" aria-label="Mensagem">${esc(textoMensagem(u))}</textarea>
        <div class="ficha-botoes" style="margin-top:10px"><button type="button" class="botao principal" id="msg-copiar">Copiar</button><button type="button" class="botao" id="msg-whats">${IC.whats} Abrir no WhatsApp</button></div><p class="ajuda-p">O botão só abre a conversa com o texto pronto. Quem envia é você.</p>`}</section>
      <section class="cartao"><h2>Meus dados</h2><p class="ajuda-p" style="margin-top:0">Entram sozinhos nas mensagens. Só você vê.</p>
        <div class="campo"><label for="md-nome">Como assino</label><input type="text" id="md-nome" value="${esc(d.nome || "Jordana Lopes")}"></div>
        <div class="campo"><label for="md-pix">Chave Pix (opcional)</label><input type="text" id="md-pix" value="${esc(d.pix || "")}"></div>
        <button type="button" class="botao" id="md-salvar">Salvar meus dados</button></section></div>`;
    el.addEventListener("click", async (e) => {
      const t = e.target.closest("[data-tipo]"), o = e.target.closest("[data-tom]");
      if (t) { u.tipo = t.dataset.tipo; u.alvo = ""; desenhar(); } else if (o) { u.tom = o.dataset.tom; desenhar(); }
      else if (e.target.closest("#msg-copiar")) copiar($("#msg-texto", el).value, "Mensagem copiada");
      else if (e.target.closest("#msg-whats")) {
        const m = cobr ? marcaDaCampanha(E.campanhas.find((x) => x.id === u.alvo) || {}) : E.marcas.find((x) => x.id === u.alvo);
        window.open((linkWhats(m && m.telefone) || "https://wa.me/") + "?text=" + encodeURIComponent($("#msg-texto", el).value), "_blank", "noopener");
      } else if (e.target.closest("#md-salvar")) { if (await salvarAjuste("meus_dados", { nome: $("#md-nome", el).value.trim(), pix: $("#md-pix", el).value.trim() })) { recado("Salvo"); desenhar(); } }
    });
    $("#msg-alvo", el).addEventListener("change", (e) => { u.alvo = e.target.value; desenhar(); });
  }

  /* ---------- permutas e direitos de uso (vêm das campanhas) ---------- */
  function listaCampanhasNeg(el, itens, vazio, lado) {
    el.innerHTML += itens.length ? `<section class="cartao"><ul class="limpa lista-ent">${itens.map((p) => `<li data-camp-neg="${esc(p.id)}"><span class="titulo"><b>${esc(p.cliente || "Sem marca")}</b> <span class="apagada">· ${esc(p.campanha)}</span><br><small class="apagada">${esc(lado(p)[0])}</small></span>${lado(p)[1]}</li>`).join("")}</ul></section>` : `<p class="vazio">${vazio}</p>`;
    el.addEventListener("click", (e) => { const li = e.target.closest("[data-camp-neg]"); if (li) formCampanha(E.campanhas.find((x) => x.id === li.dataset.campNeg)); });
  }
  function negPermutas(el) {
    const ps = real(E.campanhas).filter((p) => p.permuta).sort((a, b) => compara(b.fechamento || b.criado_em, a.fechamento || a.criado_em)), ano = hoje().slice(0, 4);
    const doAno = ps.filter((p) => String(p.fechamento || p.criado_em).slice(0, 4) === ano);
    el.innerHTML = `<div class="faixa-numeros"><div><span>Permutas</span><strong>${ps.length}</strong></div><div><span>Em produtos em ${ano}</span><strong>${reais(doAno.reduce((t, p) => t + num(p.valor), 0))}</strong></div><div><span>Sem valor estimado</span><strong>${ps.filter((p) => !num(p.valor)).length}</strong></div></div>
      <div class="ferramentas"><span class="ajuda-p" style="margin:0">Coloque o preço de loja do produto no valor. Assim dá pra saber se a troca compensou o trabalho.</span><span class="espaco"></span><button type="button" class="botao principal" id="neg-permuta">${IC.mais} Nova permuta</button></div>`;
    listaCampanhasNeg(el, ps, "Nenhuma permuta ainda.", (p) => [[p.produto || "produto não informado", dataBR(p.fechamento)].filter(Boolean).join(" · "), `<b class="valor-lista">${num(p.valor) ? reais(p.valor) : "sem valor"}</b>`]);
    $("#neg-permuta", el).addEventListener("click", () => formCampanha(null, null, null, { permuta: true }));
  }
  function negDireitos(el) {
    const ps = real(E.campanhas).filter((p) => dataValida(p.direitos_ate)).sort((a, b) => compara(a.direitos_ate, b.direitos_ate));
    el.innerHTML = `<p class="ajuda-p" style="margin-top:0">Até quando cada marca pode usar o seu vídeo em anúncio. Quando estiver acabando, avisa aqui e no Início: é a hora de oferecer a renovação.</p>`;
    listaCampanhasNeg(el, ps, "Nenhum direito de uso com data. Coloque a data na campanha, em \"Uso do vídeo até\".", (p) => { const [cor, t] = prazoDireito(p); return [`${p.direitos || "Uso do vídeo"} · até ${dataBR(p.direitos_ate)}`, `<span class="pilula ${cor}">${t}</span>`]; });
  }

  /* ---------- relatório financeiro (abre pronto pra salvar em PDF) ---------- */
  function resumoDoMes(mes) {
    const ent = E.lancamentos.filter((l) => l.tipo === "entrada" && l.situacao === "recebido" && lancNoMes(l, mes)).map((l) => [dataBR(l.data), l.descricao || l.categoria, nomeMarca(l.marca_id), num(l.valor)])
      .concat(real(E.campanhas).filter((p) => p.pagamento === "pago" && !p.permuta && dataValida(p.data_pagamento) && p.data_pagamento.slice(0, 7) === mes).map((p) => [dataBR(p.data_pagamento), p.campanha, p.cliente, num(p.valor)]))
      .concat(E.vendas.filter((v) => String(v.mes || "").slice(0, 7) === mes && num(v.comissao)).map((v) => [dataBR(v.mes), "Comissão do mês", nomeMarca(v.marca_id), num(v.comissao)]));
    const gas = E.lancamentos.filter((l) => l.tipo === "gasto" && lancNoMes(l, mes)).map((l) => [l.recorrente ? "todo mês" : dataBR(l.data), l.descricao || l.categoria, l.categoria, num(l.valor)]);
    const soma = (x) => x.reduce((t, l) => t + l[3], 0);
    return { ent, gas, te: soma(ent), tg: soma(gas) };
  }
  function relatorioPDF(mes) {
    abrirJanela("Relatório em PDF", `<div class="campo"><label for="rel-per">Período</label><select id="rel-per"><option value="mes">${esc(nomeDoMes(mes))}</option><option value="ano">Ano de ${mes.slice(0, 4)}</option></select></div><p class="ajuda-p">Abre a janela de impressão. Em "Impressora" ou "Destino", escolha "Salvar como PDF".</p>`,
      `<button type="button" class="botao" data-fechar2>Cancelar</button><button type="button" class="botao principal" id="rel-ok">Gerar</button>`);
    $("[data-fechar2]", janela).addEventListener("click", () => janela.close());
    $("#rel-ok", janela).addEventListener("click", () => {
      const anual = $("#rel-per", janela).value === "ano";
      const meses = anual ? Array.from({ length: 12 }, (_, i) => `${mes.slice(0, 4)}-${pad(i + 1)}`).filter((m) => m <= mesAtual()) : [mes];
      const rs = meses.map((m) => [m, resumoDoMes(m)]), te = rs.reduce((t, r) => t + r[1].te, 0), tg = rs.reduce((t, r) => t + r[1].tg, 0);
      const tab = (cab, ls) => ls.length ? `<table><tr>${cab.map((c) => `<th>${c}</th>`).join("")}</tr>${ls.map((l) => `<tr>${l.map((c) => `<td>${typeof c === "number" ? reais(c) : esc(c || "")}</td>`).join("")}</tr>`).join("")}</table>` : "<p>Nada neste período.</p>";
      const w = window.open("", "_blank"); if (!w) { recado("O navegador bloqueou a janela. Libere os pop-ups deste site.", true); return; }
      w.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Relatório ${esc(anual ? mes.slice(0, 4) : nomeDoMes(mes))}</title><style>body{font:14px Arial,sans-serif;color:#211b17;margin:32px}h1{font-size:22px;margin:0}h2{font-size:16px;margin:24px 0 8px;color:#b8612b}table{width:100%;border-collapse:collapse}td,th{text-align:left;padding:6px 8px;border-bottom:1px solid #e2d7ca}td:last-child,th:last-child{text-align:right}.t{display:flex;gap:32px;margin:16px 0}.t b{display:block;font-size:18px}</style></head><body>
        <h1>Relatório financeiro</h1><p>${esc(ajuste("meus_dados", {}).nome || "Jordana Lopes")} · ${esc(anual ? "ano de " + mes.slice(0, 4) : nomeDoMes(mes))}</p><div class="t"><div>Recebido<b>${reais(te)}</b></div><div>Gastos<b>${reais(tg)}</b></div><div>Sobrou<b>${reais(te - tg)}</b></div></div>
        ${anual ? "<h2>Mês a mês</h2>" + tab(["Mês", "Recebido", "Gastos", "Sobrou"], rs.map(([m, r]) => [nomeDoMes(m), r.te, r.tg, r.te - r.tg])) : "<h2>Entradas</h2>" + tab(["Data", "Descrição", "Marca", "Valor"], rs[0][1].ent) + "<h2>Gastos</h2>" + tab(["Data", "Descrição", "Categoria", "Valor"], rs[0][1].gas)}</body></html>`);
      w.document.close(); janela.close(); setTimeout(() => w.print(), 300);
    });
  }

  /* =====================================================================
     MEU 2027: metas, contagens regressivas e o que já foi feito
     ===================================================================== */
  const ANO_META = 2027;
  const AREAS_META = ["Instagram", "Dinheiro", "Trabalho", "Barretos", "Família e casa", "Roça", "Saúde e treino", "Fé", "Pra mim"];
  const FONTES_META = [["manual", "Eu mesma atualizo"], ["seguidores", "Seguidores do Instagram"], ["renda", "Dinheiro recebido em 2027 (aba Valores)"], ["postados", "Conteúdos postados em 2027 (Entregas)"], ["marcas", "Marcas novas fechadas em 2027"]];
  const inteiro = (n) => Math.round(num(n)).toLocaleString("pt-BR");
  const seguidoresHoje = () => E.seguidores.slice().sort((a, b) => compara(b.data, a.data))[0] || null;
  /* de onde vem o número de cada meta */
  function valorMeta(m) {
    if (m.fonte === "seguidores") { const s = seguidoresHoje(); return s ? num(s.total) : num(m.inicial); }
    if (m.fonte === "renda") return Array.from({ length: 12 }, (_, i) => resumoDoMes(`${ANO_META}-${pad(i + 1)}`)).reduce((t, r, i) => `${ANO_META}-${pad(i + 1)}` <= mesAtual() ? t + r.te : t, 0);
    if (m.fonte === "postados") return E.entregas.filter((e) => e.situacao === "postado" && String(e.data).slice(0, 4) === String(ANO_META)).length;
    if (m.fonte === "marcas") return real(E.marcas).filter((x) => x.situacao === "cliente" && String(x.criado_em).slice(0, 4) === String(ANO_META)).length;
    return num(m.atual);
  }
  const mostraValor = (m, v) => m.fonte === "renda" || m.unidade === "R$" ? reais(v) : inteiro(v);
  function progresso(m) { /* projeto conta por passos, igual à lista */
    if (m.tipo === "passos" || m.tipo === "projeto") { const p = Array.isArray(m.passos) ? m.passos : [], f = p.filter((x) => x.ok).length; return { v: f, pct: p.length ? Math.round(f / p.length * 100) : 0, falta: p.length - f }; }
    const v = valorMeta(m), alvo = num(m.alvo), bruto = alvo > 0 ? v / alvo * 100 : 0;
    return { v, pct: Math.max(0, Math.min(100, bruto >= 100 ? 100 : Math.floor(bruto))), falta: Math.max(0, num(m.alvo) - v) };
  }

  function telaVida(el) {
    const h = hoje(), ini = `${ANO_META}-01-01`, fim = `${ANO_META}-12-31`;
    const antes = h < ini, diaAno = antes ? 0 : Math.min(365, diasEntre(ini, h) + 1);
    const ms = E.metas.filter((m) => num(m.ano) === ANO_META);
    const DIA = ["tarefa", "habito", "livro", "compromisso", "projeto", "plano"];
    const feitas = ms.filter((m) => m.feita_em && !["tarefa", "plano", "compromisso"].includes(m.tipo)).sort((a, b) => compara(b.feita_em, a.feita_em));
    const abertas = ms.filter((m) => !m.feita_em && m.tipo !== "data" && !DIA.includes(m.tipo)).sort((a, b) => Number(b.destaque) - Number(a.destaque) || compara(a.criado_em, b.criado_em));
    const datas = ms.filter((m) => !m.feita_em && m.tipo === "data" && dataValida(m.data)).sort((a, b) => compara(a.data, b.data));
    const seg = abertas.find((m) => m.fonte === "seguidores"), outras = abertas.filter((m) => m !== seg);
    const dGrande = datas.find((m) => m.destaque) || datas[0], dOutras = datas.filter((m) => m !== dGrande);
    const mesAgora = antes ? 0 : Number(h.slice(5, 7));
    const foco = ajuste("foco_2027", {}), chaveFoco = antes ? "01" : h.slice(5, 7);
    const faltaDia = (d) => { const n = diasEntre(h, d); return n > 0 ? [inteiro(n), n === 1 ? "dia" : "dias"] : n === 0 ? ["É hoje!", ""] : ["Já foi", ""]; };
    const barraM = (p, rot) => `<div class="v-barra" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(rot)}"><i style="width:${p}%"></i></div>`;

    let cartSeg = "";
    if (seg) {
      const p = progresso(seg), s = seguidoresHoje(), rest = Math.max(1, diasEntre(h, fim)), hist = E.seguidores.slice().sort((a, b) => compara(a.data, b.data)).slice(-30);
      const ant = hist.length > 1 ? hist[Math.max(0, hist.length - 8)] : null, dif = ant && s ? num(s.total) - num(ant.total) : null;
      const mn = Math.min(...hist.map((x) => num(x.total))), mx = Math.max(...hist.map((x) => num(x.total)));
      const pts = hist.map((x, i) => `${(i / Math.max(1, hist.length - 1) * 100).toFixed(1)},${(mx === mn ? 15 : 28 - (num(x.total) - mn) / (mx - mn) * 26).toFixed(1)}`).join(" ");
      cartSeg = `<section class="v-seg" data-meta="${esc(seg.id)}">
        <div class="v-rot">Meta principal<button type="button" class="icone-btn" data-editar-meta aria-label="Editar a meta de seguidores">${IC.editar}</button></div>
        <h2>${p.falta ? `Faltam <b>${inteiro(p.falta)}</b> pra ${esc(seg.titulo)}` : `<b>${esc(seg.titulo)}</b> conquistados!`}</h2>
        ${barraM(p.pct, seg.titulo)}
        <div class="v-pontas"><span><b>${inteiro(p.v)}</b> agora</span><span>${p.pct}% do caminho</span><span><b>${inteiro(seg.alvo)}</b> meta</span></div>
        ${hist.length > 2 ? `<svg class="v-linha" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}"/></svg>` : ""}
        <p>${p.falta ? `Dá <b>${inteiro(Math.ceil(p.falta / rest))} por dia</b> até 31 de dezembro de ${ANO_META}.` : "Bora colocar uma meta maior?"}${dif != null ? ` Nos últimos dias: <b>${dif >= 0 ? "+" : ""}${inteiro(dif)}</b>.` : ""}</p>
        <small>${s ? `Lido do Instagram em ${dataBR(s.data)}.` : "Ainda sem leitura do Instagram."} <button type="button" class="link-texto" id="v-seg-manual">Colocar o número de hoje</button></small></section>`;
    }

    /* ----- meu dia: tarefas, agenda, hábitos, leitura e dinheiro ----- */
    const doTipo = (t) => ms.filter((m) => m.tipo === t).sort((a, b) => compara(a.criado_em, b.criado_em));
    const tarefas = doTipo("tarefa").filter((m) => m.feita_em ? m.feita_em === h : true).sort((a, b) => Number(!!a.feita_em) - Number(!!b.feita_em));
    const limite = somaDias(h, 7), mesDin = antes ? `${ANO_META}-01` : mesAtual(); /* o Meu 2027 começa zerado: nada de 2026 entra aqui */
    const agenda = E.entregas.filter((e) => e.situacao !== "postado" && e.data >= h && e.data >= ini && e.data <= limite && !(e.formato === "stories" && e.origem === "plano")).map((e) => ({ data: e.data, hora: String(e.hora || "").slice(0, 5), titulo: e.titulo, ir: "#entregas" }))
      .concat(E.calendario.filter((c) => c.status !== "feito" && !c.exemplo && c.data >= h && c.data >= ini && c.data <= limite).map((c) => ({ data: c.data, hora: "", titulo: c.titulo, ir: "#calendario" })))
      .concat(ms.filter((m) => m.tipo === "compromisso" && m.data >= h && m.data <= limite).map((m) => ({ data: m.data, hora: m.unidade, titulo: m.titulo, id: m.id })))
      .sort((a, b) => compara(a.data + (a.hora || "99"), b.data + (b.hora || "99"))).slice(0, 6);
    const quando = (d) => d === h ? "hoje" : d === somaDias(h, 1) ? "amanhã" : paraData(d).toLocaleDateString("pt-BR", { weekday: "short", day: "numeric" }).replace(".", "");
    const segunda = segundaDe(h), semana = Array.from({ length: 7 }, (_, i) => somaDias(segunda, i));
    const habitos = doTipo("habito").filter((m) => !m.feita_em), livro = doTipo("livro").find((m) => !m.feita_em);
    const fez = (m, d) => (m.passos || []).includes(d);
    const din = resumoDoMes(mesDin);
    const meuDia = `<div class="v-cab" id="v-meudia"><h2>Meu dia</h2><small class="apagada">${esc(paraData(h).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }))}</small></div>
      <div class="v-dia">
        <section class="v-meta"><h3>O que não pode faltar</h3>
          ${tarefas.length ? `<ul class="limpa v-passos">${tarefas.map((m) => `<li data-meta="${esc(m.id)}"><label class="${m.feita_em ? "ok" : ""}"><input type="checkbox" data-tarefa ${m.feita_em ? "checked" : ""}> <span>${esc(m.titulo)}</span></label><button type="button" class="icone-btn" data-tirar aria-label="Tirar ${esc(m.titulo)}">${IC.fechar}</button></li>`).join("")}</ul>` : ""}
          <form id="v-tarefa"><input type="text" name="t" maxlength="160" placeholder="Escreva e aperte Enter" aria-label="Nova tarefa do dia"><button type="submit" class="botao" aria-label="Adicionar tarefa">${IC.mais}</button></form>
          <h3 class="v-h3b">Vem aí</h3>${agenda.length ? `<ul class="limpa v-agenda">${agenda.map((a) => `<li><time>${esc(quando(a.data))}${a.hora ? " " + a.hora : ""}</time>${a.id ? `<button type="button" class="link-texto" data-meta="${esc(a.id)}" data-editar-meta>${esc(a.titulo)}</button>` : `<a href="${a.ir}">${esc(a.titulo)}</a>`}</li>`).join("")}</ul>` : `<p class="apagada" style="font-size:13px">${antes ? "Os compromissos de 2027 aparecem aqui." : "Nada marcado nos próximos 7 dias."}</p>`}</section>
        <section class="v-meta"><div class="v-rot"><h3>Hábitos da semana</h3><button type="button" class="botao mini" data-nova="habito">${IC.mais} Hábito</button></div>
          ${habitos.length ? `<div class="v-hab"><span></span>${semana.map((d, i) => `<b class="${d === h ? "hj" : ""}">${"STQQSSD"[i]}</b>`).join("")}
            ${habitos.map((m) => `<button type="button" class="link-texto v-hn" data-meta="${esc(m.id)}" data-editar-meta>${esc(m.titulo)}<small>${semana.filter((d) => fez(m, d)).length} de ${inteiro(m.alvo)}</small></button>${semana.map((d) => `<button type="button" class="v-hc ${fez(m, d) ? "on" : ""}" data-meta="${esc(m.id)}" data-hab="${d}" ${d > h ? "disabled" : ""} aria-pressed="${fez(m, d)}" aria-label="${esc(m.titulo)}, ${dataBR(d)}"></button>`).join("")}`).join("")}</div>`
            : `<p class="apagada" style="font-size:13px">Escolha o que você quer repetir toda semana:</p><div class="v-sug">${[["Treinar", 4], ["Ler", 5], ["Oração", 7], ["Beber água", 7]].map(([t, n]) => `<button type="button" class="chip" data-sug-hab="${t}|${n}">+ ${t}, ${n}x</button>`).join("")}</div>`}</section>
        <div class="v-lado"><section class="v-meta" ${livro ? `data-meta="${esc(livro.id)}"` : ""}><div class="v-rot"><h3>Minha leitura</h3>${livro ? `<button type="button" class="icone-btn" data-editar-meta aria-label="Editar o livro">${IC.editar}</button>` : `<button type="button" class="botao mini" data-nova="livro">${IC.mais} Livro</button>`}</div>
          ${livro ? `<p><b>${esc(livro.titulo)}</b></p>${barraM(progresso(livro).pct, livro.titulo)}<div class="v-pe"><small>página ${inteiro(livro.atual)} de ${inteiro(livro.alvo)}</small><span><button type="button" class="botao mini" data-pagina>Atualizar página</button>${progresso(livro).pct >= 100 ? `<button type="button" class="botao mini principal" data-feita>Terminei</button>` : ""}</span></div>` : `<p class="apagada" style="font-size:13px">Qual livro você está lendo?</p>`}</section>
          <a class="v-meta v-din" href="#valores"><h3>Dinheiro de ${esc(nomeDoMes(mesDin).split(" ")[0].toLowerCase())}</h3><p class="v-conta"><b>${reais(din.te - din.tg)}</b> sobrou</p><small>entrou ${reais(din.te)}, saiu ${reais(din.tg)}</small></a></div></div>`;

    /* ----- agenda do mês, projetos, plano do ano e evolução ----- */
    const u = E.vidaUI = E.vidaUI || { mes: antes ? `${ANO_META}-01` : h > fim ? `${ANO_META}-12` : mesAtual() };
    const pri = `${u.mes}-01`, nDias = new Date(ANO_META, Number(u.mes.slice(5)), 0).getDate(), vazias = diasEntre(segundaDe(pri), pri);
    const marcos = ms.filter((m) => (m.tipo === "compromisso" || (m.tipo === "data" && !m.feita_em)) && String(m.data || "").slice(0, 7) === u.mes).sort((a, b) => compara(a.data + (a.unidade || ""), b.data + (b.unidade || "")));
    const agendaMes = `<section class="v-bloco" id="v-agenda"><div class="v-cab"><h2>Minha agenda</h2><div class="v-add"><button type="button" class="icone-btn" data-mes="-1" aria-label="Mês anterior" ${u.mes.endsWith("-01") ? "disabled" : ""}>‹</button><b class="v-mes">${esc(nomeDoMes(u.mes))}</b><button type="button" class="icone-btn" data-mes="1" aria-label="Próximo mês" ${u.mes.endsWith("-12") ? "disabled" : ""}>›</button><button type="button" class="botao principal" data-dia="${u.mes === h.slice(0, 7) ? h : pri}">${IC.mais} Compromisso</button></div></div>
      <div class="v-cal">${"STQQSSD".split("").map((l) => `<b>${l}</b>`).join("")}${"<span></span>".repeat(vazias)}${Array.from({ length: nDias }, (_, i) => { const d = `${u.mes}-${pad(i + 1)}`, c = marcos.filter((m) => String(m.data).slice(0, 10) === d), t = E.entregas.filter((e) => e.data === d && e.formato !== "stories").length + E.calendario.filter((x) => x.data === d && !x.exemplo).length;
        return `<button type="button" data-dia="${d}" class="${d === h ? "hj" : ""} ${c.length ? "tem" : ""}" aria-label="Dia ${i + 1}, ${plural(c.length, "compromisso", "compromissos")}. Adicionar"><i>${i + 1}</i>${c.slice(0, 2).map((m) => `<span>${esc(m.titulo)}</span>`).join("")}${c.length > 2 ? `<small>+${c.length - 2}</small>` : ""}${t ? `<small>${t} de trabalho</small>` : ""}</button>`; }).join("")}</div>
      ${marcos.length ? `<ul class="limpa v-agenda">${marcos.map((m) => `<li><time>${dataBR(m.data).slice(0, 5)}${m.unidade && m.tipo === "compromisso" ? " " + esc(m.unidade) : ""}</time><button type="button" class="link-texto" data-meta="${esc(m.id)}" data-editar-meta>${esc(m.titulo)}</button></li>`).join("")}</ul>` : `<p class="apagada">Nenhum compromisso neste mês. Toque num dia pra marcar.</p>`}</section>`;

    const projetos = doTipo("projeto").filter((m) => !m.feita_em);
    const blocoProj = `<div class="v-cab" id="v-projetos"><h2>Projetos pessoais</h2><button type="button" class="botao principal" data-nova="projeto">${IC.mais} Projeto</button></div>
      ${projetos.length ? `<div class="v-metas">${projetos.map((m) => { const p = progresso(m); return `<article class="v-meta" data-meta="${esc(m.id)}"><div class="v-rot">${esc(m.area || "Projeto")}<button type="button" class="icone-btn" data-editar-meta aria-label="Editar ${esc(m.titulo)}">${IC.editar}</button></div><h3>${esc(m.titulo)}</h3>
        <ul class="limpa v-passos">${(m.passos || []).map((x, i) => `<li><label class="${x.ok ? "ok" : ""}"><input type="checkbox" data-passo="${i}" ${x.ok ? "checked" : ""}> ${esc(x.t)}</label></li>`).join("")}</ul>${barraM(p.pct, m.titulo)}
        <div class="v-pe"><small>${p.falta ? (p.falta === 1 ? "falta 1 passo" : `faltam ${p.falta} passos`) : "tudo feito!"}${p.falta && dataValida(m.data) ? `, até ${dataBR(m.data)}` : ""}</small><button type="button" class="botao mini ${p.pct >= 100 ? "principal" : ""}" data-feita>Terminei</button></div></article>`; }).join("")}</div>` : `<p class="vazio">Nenhum projeto ainda. Crie um e divida em passos pequenos.</p>`}`;

    const planos = doTipo("plano"), triAgora = antes ? 1 : Math.ceil(Number(h.slice(5, 7)) / 3);
    const blocoPlano = `<div class="v-cab" id="v-plano"><h2>Meu plano do ano</h2><small class="apagada">${planos.length ? `${planos.filter((m) => m.feita_em).length} de ${planos.length} feitos` : "O que você quer fazer em cada parte do ano"}</small></div>
      <div class="v-plano">${["Janeiro a março", "Abril a junho", "Julho a setembro", "Outubro a dezembro"].map((t, i) => { const q = String(i + 1), l = planos.filter((m) => m.area === q); return `<section class="v-meta ${i + 1 === triAgora ? "agora" : ""}"><h3>${t}</h3>
        ${l.length ? `<ul class="limpa v-passos">${l.map((m) => `<li data-meta="${esc(m.id)}"><label class="${m.feita_em ? "ok" : ""}"><input type="checkbox" data-tarefa ${m.feita_em ? "checked" : ""}> <span>${esc(m.titulo)}</span></label><button type="button" class="icone-btn" data-tirar aria-label="Tirar ${esc(m.titulo)}">${IC.fechar}</button></li>`).join("")}</ul>` : ""}
        <form class="v-linha-nova" data-plano="${q}"><input type="text" name="t" maxlength="160" placeholder="Novo passo" aria-label="Novo passo de ${t.toLowerCase()}"><button type="submit" class="botao" aria-label="Adicionar em ${t.toLowerCase()}">${IC.mais}</button></form></section>`; }).join("")}</div>`;

    const meses = Array.from({ length: 12 }, (_, i) => `${ANO_META}-${pad(i + 1)}`), passou = (m) => m <= h.slice(0, 7);
    const evo = [
      ["Dinheiro recebido", meses.map((m) => passou(m) ? resumoDoMes(m).te : 0), (v) => reais(v), "soma"],
      ["Conteúdos postados", meses.map((m) => E.entregas.filter((e) => e.situacao === "postado" && String(e.data).slice(0, 7) === m).length), inteiro, "soma"],
      ["Seguidores ganhos", meses.map((m) => { const l = E.seguidores.filter((x) => String(x.data).slice(0, 7) === m).sort((a, b) => compara(a.data, b.data)); const a = E.seguidores.filter((x) => String(x.data).slice(0, 7) < m).sort((a, b) => compara(b.data, a.data))[0] || l[0]; return l.length ? num(l[l.length - 1].total) - num(a.total) : 0; }), inteiro, "soma"]
    ];
    const blocoEvo = `<div class="v-cab" id="v-evolucao"><h2>Minha evolução</h2><small class="apagada">Conta sozinha, mês a mês</small></div>
      <div class="v-metas">${evo.map(([t, v, f]) => { const mx = Math.max(1, ...v); return `<section class="v-meta"><h3>${t}</h3><p class="v-conta"><b>${f(v.reduce((a, b) => a + b, 0))}</b> em ${ANO_META}</p><div class="v-evo" role="img" aria-label="${esc(t + ": " + v.map((x, i) => "JFMAMJJASOND"[i] + " " + f(x)).join(", "))}">${v.map((x, i) => `<span title="${esc(nomeDoMes(meses[i]) + ": " + f(x))}"><i style="height:${Math.max(0, x) / mx * 100}%"></i><b>${"JFMAMJJASOND"[i]}</b></span>`).join("")}</div></section>`; }).join("")}</div>`;

    const sugestoes = [
      { tipo: "numero", titulo: "Receber R$ 30.972 no ano", area: "Dinheiro", fonte: "renda", alvo: num(ajuste("meta_mes", 2581)) * 12, unidade: "R$" },
      { tipo: "numero", titulo: "Postar 150 conteúdos", area: "Instagram", fonte: "postados", alvo: 150 },
      { tipo: "numero", titulo: "Fechar 20 marcas novas", area: "Trabalho", fonte: "marcas", alvo: 20 },
      { tipo: "passos", titulo: "Preparar Barretos 2027", area: "Barretos", passos: ["Hospedagem", "Looks", "Parcerias pra festa", "Roteiros da série"].map((t) => ({ t, ok: false })) },
      { tipo: "passos", titulo: "Reforma da casa da roça", area: "Roça", passos: ["Orçamento", "Obra", "Pintura", "Mudança dos móveis"].map((t) => ({ t, ok: false })) }
    ];
    sugestoes[0].titulo = `Receber ${reais(sugestoes[0].alvo).replace(/,00$/, "")} no ano`;
    const sug = sugestoes.filter((x) => !ms.some((m) => (x.fonte && m.fonte === x.fonte) || norm(m.titulo) === norm(x.titulo)));

    el.innerHTML = `<div class="vida">
      <header class="v-capa"><img src="../fotos/sobre-3.webp" alt="" width="533" height="799">
        <div class="v-capa-txt"><p class="v-ano">${ANO_META}</p>
          <p class="v-frase">${foco.frase ? esc(foco.frase) : "E aí, meu povo? Bora fazer esse ano valer."} <button type="button" class="link-texto" id="v-frase">trocar a frase</button></p>
          <div class="v-meses" aria-label="Meses do ano">${"JFMAMJJASOND".split("").map((l, i) => `<span class="${i + 1 < mesAgora ? "foi" : i + 1 === mesAgora ? "agora" : ""}">${l}</span>`).join("")}</div>
          <p class="v-dias">${antes ? `Começa em <b>${plural(diasEntre(h, ini), "dia", "dias")}</b>` : `Dia <b>${diaAno}</b> de 365, faltam ${365 - diaAno}`}</p></div></header>

      <nav class="v-ir" aria-label="Partes do Meu 2027">${[["v-meudia", "Meu dia"], ["v-agenda", "Agenda"], ["v-metas", "Metas"], ["v-projetos", "Projetos"], ["v-plano", "Plano do ano"], ["v-evolucao", "Evolução"], ["v-feitos", "Já fiz"]].map(([i, t]) => `<button type="button" class="chip" data-ir="${i}">${t}</button>`).join("")}</nav>

      <div class="v-topo">${cartSeg}
        ${dGrande ? `<section class="v-data" data-meta="${esc(dGrande.id)}"><div class="v-rot">Contagem regressiva<button type="button" class="icone-btn" data-editar-meta aria-label="Editar ${esc(dGrande.titulo)}">${IC.editar}</button></div>
          <p class="v-num">${faltaDia(dGrande.data)[0]}</p><p class="v-un">${faltaDia(dGrande.data)[1]}</p><h2>${esc(dGrande.titulo)}</h2><p>${esc(dGrande.obs || dataBR(dGrande.data))}</p></section>` : ""}</div>

      ${dOutras.length ? `<div class="v-datas">${dOutras.map((m) => `<button type="button" data-meta="${esc(m.id)}" data-editar-meta><b>${faltaDia(m.data)[0]}</b> <span>${faltaDia(m.data)[1]}</span><strong>${esc(m.titulo)}</strong><small>${dataBR(m.data)}</small></button>`).join("")}</div>` : ""}

      ${meuDia}

      ${agendaMes}

      <div class="v-cab" id="v-metas"><h2>Minhas metas</h2><div class="v-add"><button type="button" class="botao" data-nova="data">${IC.mais} Data especial</button><button type="button" class="botao" data-nova="passos">${IC.mais} Lista de passos</button><button type="button" class="botao principal" data-nova="numero">${IC.mais} Meta com número</button></div></div>
      ${outras.length ? `<div class="v-metas">${outras.map((m) => { const p = progresso(m); return `<article class="v-meta" data-meta="${esc(m.id)}">
          <div class="v-rot">${esc(m.area || "Meta")}<button type="button" class="icone-btn" data-editar-meta aria-label="Editar ${esc(m.titulo)}">${IC.editar}</button></div><h3>${esc(m.titulo)}</h3>
          ${m.tipo === "passos" ? `<ul class="limpa v-passos">${(m.passos || []).map((x, i) => `<li><label class="${x.ok ? "ok" : ""}"><input type="checkbox" data-passo="${i}" ${x.ok ? "checked" : ""}> ${esc(x.t)}</label></li>`).join("")}</ul>` : `<p class="v-conta"><b>${mostraValor(m, p.v)}</b> de ${mostraValor(m, m.alvo)}${m.unidade && m.unidade !== "R$" ? " " + esc(m.unidade) : ""}</p>`}
          ${barraM(p.pct, m.titulo)}
          <div class="v-pe"><small>${m.tipo === "passos" ? (p.falta ? `${p.falta === 1 ? "falta 1 passo" : `faltam ${p.falta} passos`}` : "tudo feito!") : p.falta ? `faltam ${mostraValor(m, p.falta)}` : "meta batida!"}${m.fonte !== "manual" && m.tipo === "numero" ? " · conta sozinha" : ""}</small>
            <span>${m.tipo === "numero" && m.fonte === "manual" ? `<button type="button" class="botao mini" data-mais1 aria-label="Somar em ${esc(m.titulo)}">+ somar</button>` : ""}<button type="button" class="botao mini ${p.pct >= 100 ? "principal" : ""}" data-feita>Já fiz</button></span></div></article>`; }).join("")}</div>` : `<p class="vazio">Sua primeira meta está ali em cima. Coloque as outras ou toque numa ideia aqui embaixo.</p>`}
      ${sug.length ? `<div class="v-sug"><span>Ideias pra começar:</span>${sug.map((x) => `<button type="button" class="chip" data-sug="${sugestoes.indexOf(x)}">+ ${esc(x.titulo)}</button>`).join("")}</div>` : ""}

      ${blocoProj}
      ${blocoPlano}
      ${blocoEvo}

      <div class="v-base" id="v-feitos"><section class="v-foco"><h2>Foco de ${esc(nomeDoMes(`${ANO_META}-${chaveFoco}`).split(" ")[0].toLowerCase())}</h2><textarea id="v-foco" rows="4" placeholder="O que não pode faltar neste mês?" aria-label="Foco do mês">${esc(foco[chaveFoco] || "")}</textarea><small>Salva sozinho quando você sai do campo.</small></section>
        <section class="v-feitos"><div class="v-cab"><h2>O que eu já fiz</h2><button type="button" class="botao mini" data-nova="feito">${IC.mais} Conquista</button></div>
          ${feitas.length ? `<ol class="limpa">${feitas.map((m) => `<li data-meta="${esc(m.id)}"><time>${esc(paraData(m.feita_em).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(".", ""))}</time><span><b>${esc(m.titulo)}</b>${m.obs ? `<br><small>${esc(m.obs)}</small>` : ""}</span><button type="button" class="link-texto" data-voltar>${m.tipo === "feito" ? "editar" : "voltar"}</button></li>`).join("")}</ol>` : `<p class="vazio">Aqui vão aparecer as suas vitórias do ano, uma por uma.</p>`}</section></div>
      <p class="v-copia"><button type="button" class="botao" id="v-copia">${IC.baixar} Baixar uma cópia de tudo</button> <small>Guarda num arquivo tudo o que está no painel.</small></p></div>`;

    const achar = (e) => { const c = e.target.closest("[data-meta]"); return c && E.metas.find((m) => m.id === c.dataset.meta); };
    const mudar = async (m, v, aviso) => { const s = await gravar("metas", v, m.id); if (s) { Object.assign(m, s); if (aviso) recado(aviso); } desenhar(); };
    el.addEventListener("click", async (e) => {
      const b = e.target.closest("button"); if (!b) return;
      const m = achar(e), d = b.dataset;
      if (d.nova) formMeta(null, d.nova);
      else if (d.ir) $("#" + d.ir, el).scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth", block: "start" });
      else if (d.mes) { const y = scrollY; u.mes = `${ANO_META}-${pad(Number(u.mes.slice(5)) + Number(d.mes))}`; desenhar(); scrollTo(0, y); }
      else if (d.dia) formMeta(null, "compromisso", { data: d.dia });
      else if (b.id === "v-copia") baixarTudo(b);
      else if (d.hab) mudar(m, { passos: fez(m, d.hab) ? m.passos.filter((x) => x !== d.hab) : (m.passos || []).concat(d.hab) });
      else if (d.sugHab) { const [t, n] = d.sugHab.split("|"), s = await gravar("metas", { ano: ANO_META, tipo: "habito", titulo: t, alvo: Number(n) }); if (s) { E.metas.push(s); desenhar(); } }
      else if ("tirar" in d) { if (await apagar("metas", m.id)) { E.metas = E.metas.filter((x) => x !== m); desenhar(); } }
      else if ("pagina" in d) { const v = prompt("Em que página você está?", String(num(m.atual) || "")); if (v != null && numeroBR(v) >= 0) mudar(m, { atual: Math.min(num(m.alvo), numeroBR(v)) }); }
      else if (d.sug) { const s = await gravar("metas", Object.assign({ ano: ANO_META }, sugestoes[Number(d.sug)])); if (s) { E.metas.push(s); recado("Meta criada. Dá pra mudar no lápis."); desenhar(); } }
      else if ("editarMeta" in d) formMeta(m, m.tipo);
      else if ("feita" in d) mudar(m, { feita_em: hoje() }, "Mais uma vitória! Foi pra lista do que você já fez.");
      else if ("voltar" in d) { if (m.tipo === "feito") formMeta(m, "feito"); else mudar(m, { feita_em: null }, "Voltou pras metas"); }
      else if ("mais1" in d) { const v = prompt(`Quanto somar em "${m.titulo}"?`, "1"); if (v != null && numeroBR(v)) mudar(m, { atual: num(m.atual) + numeroBR(v) }, "Somado!"); }
      else if (b.id === "v-frase") { const v = prompt("Sua frase pra 2027:", foco.frase || ""); if (v != null && await salvarAjuste("foco_2027", Object.assign({}, foco, { frase: v.trim() }))) desenhar(); }
      else if (b.id === "v-seg-manual") {
        const n = Math.round(numeroBR(String(prompt("Quantos seguidores o @jordanalopes2 tem agora?") || "").replace(/\./g, ""))); if (!n) return;
        const { data, error } = await sb.from("seguidores_dia").upsert({ data: hoje(), total: n, atualizado_em: new Date().toISOString() }).select();
        if (error) { recado(explicarErro(error, "seguidores_dia").texto, true); return; }
        E.seguidores = E.seguidores.filter((s) => s.data !== hoje()).concat(data || []); recado("Atualizado"); desenhar();
      }
    });
    $("#v-tarefa", el).addEventListener("submit", async (e) => {
      e.preventDefault(); const t = e.target.t.value.trim(); if (!t) return;
      const s = await gravar("metas", { ano: ANO_META, tipo: "tarefa", titulo: t }); if (s) { E.metas.push(s); desenhar(); $("#v-tarefa input").focus(); }
    });
    $$("[data-plano]", el).forEach((f) => f.addEventListener("submit", async (e) => {
      e.preventDefault(); const t = f.t.value.trim(), q = f.dataset.plano; if (!t) return;
      const s = await gravar("metas", { ano: ANO_META, tipo: "plano", area: q, titulo: t }); if (s) { E.metas.push(s); desenhar(); $(`[data-plano="${q}"] input`).focus({ preventScroll: true }); }
    }));
    el.addEventListener("change", async (e) => {
      if ("tarefa" in e.target.dataset) mudar(achar(e), { feita_em: e.target.checked ? hoje() : null });
      if (e.target.dataset.passo != null) { const m = achar(e), ps = copia(m.passos); ps[Number(e.target.dataset.passo)].ok = e.target.checked; mudar(m, { passos: ps }, ps.every((x) => x.ok) ? "Todos os passos feitos! Toque em Já fiz." : ""); }
      if (e.target.id === "v-foco" && await salvarAjuste("foco_2027", Object.assign({}, ajuste("foco_2027", {}), { [chaveFoco]: e.target.value.trim() }))) recado("Foco salvo");
    });
  }

  /* cópia de segurança: lê tudo de novo e só entrega o arquivo se nada falhou */
  async function baixarTudo(b) {
    b.disabled = true; recado("Juntando tudo, só um instante");
    const tudo = {}, falhou = [];
    for (const t of Object.keys(CAMPOS)) { tudo[t] = await ler(t); if (!tabelaOk[t]) falhou.push(t); }
    b.disabled = false;
    if (falhou.length) { recado(`Não consegui ler: ${falhou.join(", ")}. A cópia não foi feita, tente de novo.`, true); return; }
    const url = URL.createObjectURL(new Blob([JSON.stringify({ feita_em: new Date().toISOString(), dados: tudo }, null, 1)], { type: "application/json" }));
    const a = document.createElement("a"); a.href = url; a.download = `copia-do-painel-${hoje()}.json`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    recado("Cópia baixada");
  }
  function formMeta(m, tipo, base) {
    const campos = [{ nome: "titulo", rotulo: tipo === "habito" ? "Hábito" : tipo === "livro" ? "Nome do livro" : tipo === "feito" ? "O que você conquistou" : tipo === "data" ? "O que vai acontecer" : tipo === "compromisso" ? "Compromisso" : tipo === "projeto" ? "Nome do projeto" : "Sua meta", obrigatorio: true, inteiro: true }];
    if (tipo === "habito") campos.push({ nome: "alvo", rotulo: "Vezes por semana", tipo: "number" });
    if (tipo === "livro") campos.push({ nome: "alvo", rotulo: "Total de páginas", tipo: "number" }, { nome: "atual", rotulo: "Página de agora", tipo: "number" });
    if (!["feito", "habito", "livro", "compromisso"].includes(tipo)) campos.push({ nome: "area", rotulo: "Área da vida", sugestoes: AREAS_META.concat(E.metas.map((x) => x.area)) });
    if (tipo === "numero") campos.push({ nome: "fonte", rotulo: "Quem atualiza o número", tipo: "select", opcoes: FONTES_META }, { nome: "alvo", rotulo: "Quero chegar em", tipo: "number", passo: "0.01" }, { nome: "atual", rotulo: "Já tenho (se você mesma atualiza)", tipo: "number", passo: "0.01" }, { nome: "unidade", rotulo: "Unidade", placeholder: "km, livros, R$...", sugestoes: ["R$", "vídeos", "livros", "kg", "treinos"] });
    if (tipo === "compromisso") campos.push({ nome: "data", rotulo: "Dia", tipo: "date", obrigatorio: true }, { nome: "unidade", rotulo: "Hora (se tiver)", tipo: "time" });
    if (tipo === "projeto") campos.push({ nome: "data", rotulo: "Quero terminar até (se quiser)", tipo: "date" });
    if (tipo === "passos" || tipo === "projeto") campos.push({ nome: "lista", rotulo: "Passos (um por linha)", tipo: "textarea" });
    if (tipo === "data") campos.push({ nome: "data", rotulo: "Data", tipo: "date", obrigatorio: true }, { nome: "destaque", rotulo: "Mostrar em destaque no topo", tipo: "checkbox", inteiro: true });
    if (tipo === "feito") campos.push({ nome: "feita_em", rotulo: "Quando", tipo: "date", obrigatorio: true });
    campos.push({ nome: "obs", rotulo: "Observação", tipo: "textarea" });
    abrirFormulario({
      titulo: m ? "Editar" : { numero: "Nova meta com número", passos: "Nova lista de passos", data: "Nova data especial", habito: "Novo hábito", compromisso: "Novo compromisso", projeto: "Novo projeto", livro: "Novo livro", feito: "Nova conquista" }[tipo],
      valores: m ? Object.assign({}, m, { lista: (m.passos || []).map((x) => x.t).join("\n") }) : Object.assign({ fonte: "manual", atual: 0, alvo: tipo === "habito" ? 3 : 0, feita_em: hoje() }, base), campos,
      aoSalvar: async (o) => {
        if (["numero", "habito", "livro"].includes(tipo) && !(o.alvo > 0)) { recado(tipo === "habito" ? "Diga quantas vezes por semana." : tipo === "livro" ? "Diga quantas páginas o livro tem." : "Diga em que número quer chegar.", true); return false; }
        if (tipo === "habito") o.alvo = Math.min(7, Math.round(o.alvo));
        if (tipo === "passos" || tipo === "projeto") { const velhos = (m && m.passos) || []; o.passos = o.lista.split("\n").map((t) => t.trim()).filter(Boolean).map((t) => ({ t, ok: velhos.some((x) => x.t === t && x.ok) })); delete o.lista; if (!o.passos.length) { recado("Coloque pelo menos um passo.", true); return false; } }
        if (tipo === "compromisso") { if (String(o.data).slice(0, 4) !== String(ANO_META)) { recado(`Escolha um dia de ${ANO_META}.`, true); return false; } o.unidade = o.unidade || ""; }
        if (!m) { o.tipo = tipo; o.ano = ANO_META; if (o.fonte === "seguidores") { const s = seguidoresHoje(); o.inicial = s ? s.total : 0; } }
        /* só um destaque por vez */
        if (tipo === "data" && o.destaque) for (const x of E.metas.filter((y) => y.tipo === "data" && y.destaque && y !== m)) { const s = await gravar("metas", { destaque: false }, x.id); if (s) Object.assign(x, s); }
        const s = await gravar("metas", o, m && m.id); if (!s) return false;
        if (m) Object.assign(m, s); else E.metas.push(s);
        desenhar(); return true;
      },
      aoApagar: m ? async () => { const ok = await apagar("metas", m.id); if (ok) { E.metas = E.metas.filter((x) => x !== m); desenhar(); } return ok; } : null
    });
  }

  /* =====================================================================
     3. MENU, ABAS E SAIR
     ===================================================================== */
  const ABAS = {
    inicio: ["Início", telaInicio],
    vida: ["Meu 2027", telaVida],
    portfolio: ["Portfólio", telaPortfolio],
    links: ["Página de links", telaLinks],
    textos: ["Textos do site", telaTextos],
    marcas: ["Marcas", telaMarcas],
    campanhas: ["Campanhas", telaCampanhas],
    negociacao: ["Negociação", telaNegociacao],
    mes: ["Entregas do mês", telaMes],
    valores: ["Valores", telaValores],
    entregas: ["Entregas da semana", telaEntregas],
    calendario: ["Calendário", telaCalendario],
    referencias: ["Referências", telaReferencias],
    checklist: ["Checklist do portfólio", telaChecklist],
    metricas: ["Métricas", telaMetricas],
    concorrentes: ["Concorrentes", telaConcorrentes],
    refazer: ["Reels pra refazer", telaRefazer],
    proprio: ["Conteúdo próprio", telaProprio],
    agendador: ["Agendador", telaAgendador],
    tendencias: ["Tendências de IA", telaTendencias]
  };
  function desenhar() {
    /* cada desenho começa numa caixa nova, pra não acumular cliques repetidos */
    const tela = $("#tela");
    const rolagem = window.scrollY;
    tela.innerHTML = "";
    const caixa = document.createElement("div");
    tela.appendChild(caixa);
    try { ABAS[E.aba][1](caixa); if (window.scrollY !== rolagem) window.scrollTo(0, rolagem); }
    catch (e) {
      console.error(e);
      tela.innerHTML = `<div class="faixa-aviso erro">Esta aba teve um problema pra abrir. As outras abas continuam funcionando.</div>`;
    }
  }
  function irPara() {
    let pedida = location.hash.replace("#", "");
    if (pedida === "ganchos") { E.refUI.sub = "ganchos"; pedida = "referencias"; history.replaceState(null, "", "#referencias"); }
    E.aba = ABAS[pedida] ? pedida : "inicio";
    $$(".menu-lateral nav a").forEach((a) => { const on = a.dataset.aba === E.aba; a.classList.toggle("ativo", on); if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    $("#app").dataset.aba = E.aba;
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
