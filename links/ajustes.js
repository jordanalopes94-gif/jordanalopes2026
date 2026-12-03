/* =====================================================================
   AJUSTES DA PÁGINA DE LINKS
   ===================================================================== */

/* Endereço do formulário "Sou marca" (o link do Google Apps Script que
   termina em /exec). Enquanto estiver vazio, o formulário não envia e
   mostra o botão do WhatsApp no lugar. */
window.ENDERECO_FORMULARIO = "https://script.google.com/macros/s/AKfycbwX45eBLIS0tqhy7ZEcVE6yDcsBCIOGkKl_-qJUhpUeJCPQx89lJKPEquRbPyknEsEP/exec";

/* Músicas do player. Pra trocar: abra a música no Spotify, toque em
   Compartilhar > Copiar link, e cole o pedaço depois de "track/"
   (antes do "?") no campo id. */
window.MUSICAS = [
  { titulo: "Pra Não Pensar em Você",            artista: "Zezé Di Camargo & Luciano", id: "06mJICPD91PUTdS08mH1If" },
  { titulo: "Texana 37",                          artista: "Bruno & Barretto",          id: "72KzypkTLmEyOz3xWuAurD" },
  { titulo: "Eu Me Rendo (Ao Vivo)",              artista: "Felipe e Rodrigo",          id: "2hxXNu9FBZwcGQ6FnECOVH" },
  { titulo: "Irmão da Lua, Amigo das Estrelas",   artista: "Zezé Di Camargo & Luciano", id: "1PW3LjmxJqVoQ9nmdbxF9f" },
  { titulo: "Os Cuiudo",                          artista: "Bruno & Barretto",          id: "6EQUtJyljIVHLwZBlyvDAU" },
  { titulo: "Pós (Ao Vivo)",                      artista: "Felipe e Rodrigo",          id: "1uDn0nbzeGPVw97jp7SvzR" },
  { titulo: "Fala Pra Sua Saudade (Ao Vivo)",     artista: "Felipe e Rodrigo",          id: "3DTAv7UcST4AdKr2U8uYsU" }
];
