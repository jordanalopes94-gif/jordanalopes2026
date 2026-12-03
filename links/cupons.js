/* =====================================================================
   O JEITO MAIS FÁCIL: cadastre os cupons no painel, na aba
   "Página de links". Eles aparecem na página sozinhos, sem mexer aqui.
   Este arquivo continua funcionando se preferir editar por aqui.

   CUPONS E ACHADINHOS
   Cada achadinho é um bloco entre { }. Pra colocar um novo:
   1. copie o bloco de MODELO lá embaixo;
   2. cole logo depois da linha "window.CUPONS = [";
   3. tire as duas barras (//) do começo de cada linha;
   4. troque os textos pelos dados reais (deixe as aspas).

   produto  = nome do produto (obrigatório)
   marca    = nome da marca (pode deixar "")
   cupom    = o código do cupom (se não tiver cupom, deixe "")
   desconto = o que o cupom dá, do jeito que a marca falou (pode deixar "")
   link     = link de compra (obrigatório, começando com https://)
   foto     = foto do produto: salve em portfolio/links/fotos e escreva
              "fotos/nome-da-foto.webp" (pode deixar "")

   Pra tirar um achadinho, apague o bloco dele inteiro, com a vírgula.
   Enquanto a lista estiver vazia, a página mostra "em breve".
   ===================================================================== */

window.CUPONS = [

  // MODELO (não aparece na página enquanto tiver as barras):
  // {
  //   produto: "Nome do produto",
  //   marca: "Nome da marca",
  //   cupom: "CODIGO",
  //   desconto: "o desconto que a marca deu",
  //   link: "https://link-de-compra",
  //   foto: ""
  // },

];
