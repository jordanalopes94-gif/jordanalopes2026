// Tendências de IA: lê 12 fontes de notícias (RSS) e dá uma nota de 1 a 5
// pelo potencial de virar gancho de Reels. Chamada pela aba "Tendências" do painel.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const FONTES = [
  { nome: "The Verge", url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml" },
  { nome: "TechCrunch", url: "https://techcrunch.com/category/artificial-intelligence/feed/" },
  { nome: "VentureBeat", url: "https://venturebeat.com/category/ai/feed/" },
  { nome: "MIT Tech Review", url: "https://www.technologyreview.com/topic/artificial-intelligence/feed" },
  { nome: "Wired", url: "https://www.wired.com/feed/tag/ai/latest/rss" },
  { nome: "Ars Technica", url: "https://arstechnica.com/ai/feed/" },
  { nome: "OpenAI", url: "https://openai.com/news/rss.xml" },
  { nome: "Google AI", url: "https://blog.google/technology/ai/rss/" },
  { nome: "Hugging Face", url: "https://huggingface.co/blog/feed.xml" },
  { nome: "Tecnoblog", url: "https://tecnoblog.net/feed/", soIA: true },
  { nome: "Canaltech", url: "https://canaltech.com.br/rss/", soIA: true },
  { nome: "Olhar Digital", url: "https://olhardigital.com.br/feed/", soIA: true },
];

const IA = /\b(ia|intelig[eê]ncia artificial|ai|chatgpt|openai|gemini|claude|anthropic|llm|copilot|midjourney|sora|deepseek|grok|veo|agente)\b/i;
const REGRAS = [
  { nome: "Nome famoso", re: /\b(chatgpt|openai|google|gemini|claude|anthropic|meta|instagram|tiktok|whatsapp|apple|iphone|microsoft|nvidia|musk|midjourney|sora|veo|youtube|grok|deepseek)\b/i },
  { nome: "Lançamento", re: /\b(lança|lançou|lançamento|launch(es|ed)?|new|novo|nova|novidade|release[sd]?|unveil(s|ed)?|apresenta|chega|introduc(es|ing)|announces?|anuncia)\b/i },
  { nome: "Útil pra criador", re: /\b(v[ií]deo|video|imagem|image|foto|photo|creator|criador|influenc\w*|edi[cç][aã]o|edit|reels|shorts|voz|voice|música|music|gr[aá]tis|free|celular|phone|app)\b/i },
  { nome: "Polêmica ou número", re: /\b(proíbe|ban(s|ned)?|processo|lawsuit|sued?|demite|layoffs?|vaza|leak(ed)?|polêmica|recorde|record|bilh\w*|billion|milh\w*|million|\d+%)/i },
];

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json",
};

function limpar(s: string) {
  return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;|&#8217;/g, "'").replace(/&#8220;|&#8221;/g, '"').replace(/&#8211;|&#8212;/g, "-")
    .replace(/&#\d+;/g, " ").replace(/\s+/g, " ").trim();
}
function tag(b: string, nome: string) {
  const m = b.match(new RegExp(`<${nome}[^>]*>([\\s\\S]*?)</${nome}>`, "i"));
  return m ? limpar(m[1]) : "";
}

async function lerFonte(f: (typeof FONTES)[number]) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetch(f.url, { signal: ctrl.signal, headers: { "User-Agent": "Mozilla/5.0 (leitor RSS do painel)" } });
    if (!r.ok) throw new Error(String(r.status));
    const xml = await r.text();
    const blocos = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) ?? [];
    return blocos.slice(0, 15).flatMap((b) => {
      const titulo = tag(b, "title");
      const link = tag(b, "link") || (b.match(/<link[^>]*href="([^"]+)"/i)?.[1] ?? "");
      const dt = tag(b, "pubDate") || tag(b, "published") || tag(b, "updated") || tag(b, "dc:date");
      const data = dt && !isNaN(Date.parse(dt)) ? new Date(dt).toISOString() : new Date().toISOString();
      const resumo = (tag(b, "description") || tag(b, "summary") || tag(b, "content")).slice(0, 280);
      if (!titulo || !link) return [];
      if (f.soIA && !IA.test(`${titulo} ${resumo}`)) return [];
      const motivos = REGRAS.filter((x) => x.re.test(`${titulo} ${resumo}`)).map((x) => x.nome);
      let potencial = 1 + motivos.length;
      if ((Date.now() - Date.parse(data)) / 864e5 > 3) potencial -= 1;
      return [{ titulo, link, fonte: f.nome, data, resumo, motivos, potencial: Math.max(1, Math.min(5, potencial)) }];
    });
  } finally {
    clearTimeout(t);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const res = await Promise.allSettled(FONTES.map(lerFonte));
  const fontes = FONTES.map((f, i) => ({ nome: f.nome, ok: res[i].status === "fulfilled" }));
  const vistos = new Set<string>();
  const noticias = res.flatMap((r) => (r.status === "fulfilled" ? r.value : []))
    .filter((n) => (vistos.has(n.titulo) ? false : (vistos.add(n.titulo), true)))
    .sort((a, b) => b.potencial - a.potencial || b.data.localeCompare(a.data));
  return new Response(JSON.stringify({ noticias, fontes }), { headers: CORS });
});
