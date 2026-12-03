/* =====================================================================
   LIGAÇÃO COM O SUPABASE (usada pelo site, pelo login e pelo painel)
   Aqui ficam só o endereço do projeto e a chave PÚBLICA. Ela pode ficar
   à vista: quem protege os dados é a tranca (RLS) do banco.sql.
   Nunca coloque a chave secreta (service_role / secret) aqui.
   ===================================================================== */
window.BANCO = {
  url: "https://dmioeavghvugurtnqfoo.supabase.co",
  chave: "sb_publishable_dOnsJXky-C0JTItECCT-Kg_k5u99A3U",
  emailDona: "jordanalopes94@gmail.com"
};

/* Cria a conexão uma vez só. Devolve null se a biblioteca do Supabase
   não carregou (sem internet, por exemplo), pra página não quebrar. */
window.banco = function () {
  if (window.__banco) return window.__banco;
  if (!window.supabase || !window.supabase.createClient) return null;
  window.__banco = window.supabase.createClient(window.BANCO.url, window.BANCO.chave, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  return window.__banco;
};
