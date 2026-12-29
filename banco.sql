-- =====================================================================
--  BANCO DO PAINEL DA JORDANA
--  Onde colar: no site do Supabase, abra o seu projeto, clique em
--  "SQL Editor" no menu da esquerda, depois em "New query".
--  Cole este arquivo inteiro e clique em "Run".
--  Pode rodar mais de uma vez: ele não apaga nada e não duplica nada.
-- =====================================================================


-- ---------------------------------------------------------------------
-- BLOCO 1. Quem é a dona dos dados
-- Esta função responde "sim" só quando quem está logado é você.
-- Todas as trancas lá embaixo usam ela. Se um dia trocar o e-mail do
-- login, troque aqui também e rode o arquivo de novo.
-- ---------------------------------------------------------------------
create or replace function public.sou_eu()
returns boolean
language sql
stable
as $$
  select coalesce(auth.jwt() ->> 'email', '') = 'jordanalopes94@gmail.com'
$$;


-- ---------------------------------------------------------------------
-- BLOCO 2. Tabela "videos": os vídeos do portfólio
-- titulo, link (endereço do vídeo), nicho, formato, marca,
-- destaque (ex: "2,4M views"), ordem (posição no site) e
-- visivel (se aparece no site). "exemplo" marca a linha de exemplo.
-- ---------------------------------------------------------------------
create table if not exists public.videos (
  id         uuid primary key default gen_random_uuid(),
  titulo     text not null default '',
  link       text not null default '',
  nicho      text not null default '',
  formato    text not null default '',
  marca      text not null default '',
  destaque   text not null default '',
  ordem      integer not null default 0,
  visivel    boolean not null default true,
  exemplo    boolean not null default false,
  criado_em  timestamptz not null default now()
);


-- ---------------------------------------------------------------------
-- BLOCO 3. Tabela "marcas": a sua base de contatos de empresa
-- situacao só aceita: lead, conversando, cliente ou parada.
-- ---------------------------------------------------------------------
create table if not exists public.marcas (
  id              uuid primary key default gen_random_uuid(),
  nome            text not null default '',
  instagram       text not null default '',
  email           text not null default '',
  telefone        text not null default '',
  situacao        text not null default 'lead'
                  check (situacao in ('lead', 'conversando', 'cliente', 'parada')),
  obs             text not null default '',
  ultimo_contato  date,
  exemplo         boolean not null default false,
  criado_em       timestamptz not null default now()
);


-- ---------------------------------------------------------------------
-- BLOCO 4. Tabela "calendario": o que gravar, editar e postar
-- tipo: gravar, editar ou postar. status: a fazer ou feito.
-- ---------------------------------------------------------------------
create table if not exists public.calendario (
  id         uuid primary key default gen_random_uuid(),
  titulo     text not null default '',
  marca      text not null default '',
  tipo       text not null default 'gravar'
             check (tipo in ('gravar', 'editar', 'postar')),
  data       date not null default current_date,
  status     text not null default 'a fazer'
             check (status in ('a fazer', 'feito')),
  exemplo    boolean not null default false,
  criado_em  timestamptz not null default now()
);


-- ---------------------------------------------------------------------
-- BLOCO 5. Tabela "campanhas": os trabalhos fechados com as marcas
-- tipo: Conteúdo ou Publicidade. status segue o funil, nesta ordem:
-- Briefing, Roteiro, Aprovação Roteiro, Gravação, Edição, Aprovado, Entregue.
-- pagamento: pendente ou pago.
-- ---------------------------------------------------------------------
create table if not exists public.campanhas (
  id         uuid primary key default gen_random_uuid(),
  campanha   text not null default '',
  cliente    text not null default '',
  tipo       text not null default 'Conteúdo'
             check (tipo in ('Conteúdo', 'Publicidade')),
  status     text not null default 'Briefing'
             check (status in ('Briefing', 'Roteiro', 'Aprovação Roteiro',
                               'Gravação', 'Edição', 'Aprovado', 'Entregue')),
  qtd        integer not null default 1 check (qtd >= 0),
  valor      numeric(12, 2) not null default 0 check (valor >= 0),
  prazo      date,
  pagamento  text not null default 'pendente'
             check (pagamento in ('pendente', 'pago')),
  ativa      boolean not null default true,
  favorita   boolean not null default false,
  exemplo    boolean not null default false,
  criado_em  timestamptz not null default now()
);


-- ---------------------------------------------------------------------
-- BLOCO 6. Tabela "marcados": o que você já marcou no checklist
-- Cada item marcado vira uma linha com uma chave de texto.
-- ---------------------------------------------------------------------
create table if not exists public.marcados (
  chave          text primary key,
  marcado        boolean not null default true,
  atualizado_em  timestamptz not null default now()
);


-- ---------------------------------------------------------------------
-- BLOCO 7. Tabela "visitas": as métricas do portfólio
-- Uma linha por visita: o dia (no horário de Brasília), a página e de
-- onde a pessoa veio. Não guarda nome, e-mail nem endereço de ninguém.
-- ---------------------------------------------------------------------
create table if not exists public.visitas (
  id         uuid primary key default gen_random_uuid(),
  data       date not null default ((now() at time zone 'America/Sao_Paulo')::date),
  pagina     text not null default '/',
  origem     text not null default 'Direto',
  criado_em  timestamptz not null default now()
);


-- ---------------------------------------------------------------------
-- BLOCO 7B. Tabela "conteudo": os textos e números do site
-- Cada parte do site (números da capa, alcance, depoimentos...) fica
-- numa linha, guardada com uma chave e o conteúdo dela.
-- ---------------------------------------------------------------------
create table if not exists public.conteudo (
  chave          text primary key,
  valor          jsonb not null,
  atualizado_em  timestamptz not null default now()
);


-- ---------------------------------------------------------------------
-- BLOCO 8. A TRANCA (RLS, Row Level Security)
-- Liga a tranca em TODAS as tabelas. Com ela ligada, o banco recusa
-- tudo que não tiver uma regra liberando.
-- ---------------------------------------------------------------------
alter table public.videos     enable row level security;
alter table public.marcas     enable row level security;
alter table public.calendario enable row level security;
alter table public.campanhas  enable row level security;
alter table public.marcados   enable row level security;
alter table public.visitas    enable row level security;
alter table public.conteudo   enable row level security;

-- Tira tudo de quem não está logado ("anon") e devolve só o necessário.
revoke all on public.videos, public.marcas, public.calendario,
              public.campanhas, public.marcados, public.visitas, public.conteudo from anon;
grant insert on public.marcas, public.visitas to anon;
grant all on public.videos, public.marcas, public.calendario,
              public.campanhas, public.marcados, public.visitas, public.conteudo
              to authenticated;

-- As regras só são criadas se ainda não existirem. Assim dá pra rodar o
-- arquivo de novo sem erro e sem apagar nada.
do $$
declare
  t text;
begin
  -- Regra principal: só você, logada, lê, cria, edita e apaga.
  -- Mesmo que outra pessoa consiga criar uma conta, ela não vê nada,
  -- porque a regra confere o seu e-mail.
  foreach t in array array['videos', 'marcas', 'calendario', 'campanhas', 'marcados', 'visitas', 'conteudo'] loop
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'so eu') then
      execute format('create policy "so eu" on public.%I for all to authenticated using (public.sou_eu()) with check (public.sou_eu())', t);
    end if;
  end loop;

  -- Exceção 1: o formulário do site pode CRIAR uma marca, sempre como
  -- "lead". Não pode ler, editar nem apagar nada. Os limites de tamanho
  -- evitam que alguém mande um texto gigante.
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'marcas' and policyname = 'formulario do site') then
    create policy "formulario do site" on public.marcas
      for insert to anon
      with check (
        situacao = 'lead' and exemplo = false
        and length(nome) <= 120 and length(email) <= 160
        and length(telefone) <= 40 and length(instagram) <= 80
        and length(obs) <= 2000
      );
  end if;

  -- Exceção 2: qualquer visitante pode CRIAR um registro de visita.
  -- Também não pode ler nada.
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'visitas' and policyname = 'registro de visita') then
    create policy "registro de visita" on public.visitas
      for insert to anon
      with check (length(pagina) <= 200 and length(origem) <= 60);
  end if;
end
$$;


-- ---------------------------------------------------------------------
-- BLOCO 9. A vitrine do site
-- O portfólio precisa mostrar os vídeos pra quem visita, mas a tabela
-- "videos" continua trancada. Em vez de abrir a tabela, esta função
-- entrega SÓ os vídeos marcados como visíveis (nunca a linha de
-- exemplo), e só as colunas que já aparecem no site.
-- ---------------------------------------------------------------------
create or replace function public.videos_do_site()
returns table (titulo text, link text, nicho text, formato text,
               marca text, destaque text, ordem integer)
language sql
stable
security definer
set search_path = public
as $$
  select v.titulo, v.link, v.nicho, v.formato, v.marca, v.destaque, v.ordem
  from public.videos v
  where v.visivel and not v.exemplo
  order by v.ordem, v.criado_em
$$;
revoke all on function public.videos_do_site() from public;
grant execute on function public.videos_do_site() to anon, authenticated;


-- ---------------------------------------------------------------------
-- BLOCO 10. Uma linha de EXEMPLO em cada lista
-- Só pra você ver o formato. Elas aparecem com a etiqueta "exemplo" no
-- painel e podem ser apagadas. Só entram se a tabela estiver vazia.
-- O vídeo de exemplo fica escondido, então nunca aparece no site.
-- ---------------------------------------------------------------------
insert into public.videos (titulo, link, nicho, formato, marca, destaque, ordem, visivel, exemplo)
select 'Exemplo: título do vídeo', 'videos/nome-do-arquivo.mp4', 'Moda', 'Arrume-se comigo', 'Nome da marca', '10 mil views', 0, false, true
where not exists (select 1 from public.videos);

insert into public.marcas (nome, instagram, email, telefone, situacao, obs, ultimo_contato, exemplo)
select 'Exemplo: nome da marca', '@perfildamarca', 'contato@marca.com.br', '(35) 90000-0000', 'lead', 'Linha de exemplo, pode apagar.', current_date, true
where not exists (select 1 from public.marcas);

insert into public.calendario (titulo, marca, tipo, data, status, exemplo)
select 'Exemplo: gravar o vídeo do produto', 'Nome da marca', 'gravar', current_date, 'a fazer', true
where not exists (select 1 from public.calendario);

insert into public.campanhas (campanha, cliente, tipo, status, qtd, valor, prazo, pagamento, ativa, favorita, exemplo)
select 'Exemplo: campanha de lançamento', 'Nome da marca', 'Conteúdo', 'Briefing', 1, 0, current_date + 7, 'pendente', true, false, true
where not exists (select 1 from public.campanhas);


-- ---------------------------------------------------------------------
-- BLOCO 11. Os vídeos que JÁ estão no seu site
-- Copia pra tabela os vídeos que hoje estão no portfólio, com o mesmo
-- título, nicho e formato. Assim o site continua igual e você passa a
-- controlar tudo pelo painel. Só roda se ainda não houver nenhum vídeo
-- seu (fora o de exemplo) na tabela, então nunca duplica.
-- Nicho "Destaques" quer dizer: aparece só na faixa de destaques do site.
-- ---------------------------------------------------------------------
insert into public.videos (titulo, link, nicho, formato, marca, destaque, ordem)
select * from (values
  ('UBY, app de mobilidade', 'videos/destaques-trafego-01.mp4', 'Destaques', '', '', '151 mil views', 10),
  ('Conteúdo informativo espontâneo', 'videos/destaques-organico-01.mp4', 'Destaques', '', '', '46 compartilhamentos', 20),
  ('Suplemento na rotina', 'videos/fitness-suplementos-01.mp4', 'Fitness', 'Suplementos', '', '', 30),
  ('Pré-treino em contexto real', 'videos/fitness-suplementos-02.mp4', 'Fitness', 'Suplementos', '', '', 40),
  ('Vlog, rotina e review', 'videos/fitness-suplementos-03.mp4', 'Fitness', 'Suplementos', '', '', 50),
  ('Unboxing e review', 'videos/fitness-suplementos-04.mp4', 'Fitness', 'Suplementos', '', '', 60),
  ('Primeira impressão da peça', 'videos/fitness-moda-fitness-01.mp4', 'Fitness', 'Moda fitness', '', '', 70),
  ('Estilo aesthetic', 'videos/fitness-moda-fitness-02.mp4', 'Fitness', 'Moda fitness', '', '', 80),
  ('Vlog', 'videos/fitness-estabelecimentos-01.mp4', 'Fitness', 'Estabelecimentos', '', '', 90),
  ('Vlog', 'videos/fitness-estabelecimentos-02.mp4', 'Fitness', 'Estabelecimentos', '', '', 100),
  ('Informativo', 'videos/fitness-estabelecimentos-03.mp4', 'Fitness', 'Estabelecimentos', '', '', 110),
  ('Informativo', 'videos/fitness-estabelecimentos-04.mp4', 'Fitness', 'Estabelecimentos', '', '', 120),
  ('Humor', 'videos/fitness-estabelecimentos-05.mp4', 'Fitness', 'Estabelecimentos', '', '', 130),
  ('Humor', 'videos/fitness-estabelecimentos-06.mp4', 'Fitness', 'Estabelecimentos', '', '27 salvamentos', 140),
  ('Humor', 'videos/fitness-estabelecimentos-07.mp4', 'Fitness', 'Estabelecimentos', '', '', 150),
  ('Rotina na academia', 'videos/fitness-estabelecimentos-08.mp4', 'Fitness', 'Estabelecimentos', '', '', 160),
  ('Rotina na academia', 'videos/fitness-estabelecimentos-09.mp4', 'Fitness', 'Estabelecimentos', '', '', 170),
  ('Bebida proteica no dia a dia', 'videos/fitness-bebida-proteica-01.mp4', 'Fitness', 'Bebida proteica', '', '', 180),
  ('Parceria com profissional', 'videos/fitness-profissionais-01.mp4', 'Fitness', 'Profissionais da área fitness', '', '', 190),
  ('Parceria com profissional', 'videos/fitness-profissionais-02.mp4', 'Fitness', 'Profissionais da área fitness', '', '', 200),
  ('Episódio: o chapéu', 'videos/moda-country-01.mp4', 'Moda', 'Country', '', '', 210),
  ('Arrume-se comigo', 'videos/moda-country-02.mp4', 'Moda', 'Country', '', '', 220),
  ('Bora se preparar pro Barretão', 'videos/moda-country-03.mp4', 'Moda', 'Country', '', '', 230),
  ('Arrume-se comigo pra Barretos', 'videos/moda-country-04.mp4', 'Moda', 'Country', '', '', 240),
  ('Arrume-se comigo', 'videos/moda-grwm-01.mp4', 'Moda', 'Arrume-se comigo', '', '', 250),
  ('Arrume-se comigo', 'videos/moda-grwm-02.mp4', 'Moda', 'Arrume-se comigo', '', '', 260),
  ('Arrume-se comigo', 'videos/moda-grwm-03.mp4', 'Moda', 'Arrume-se comigo', '', '', 270),
  ('Arrume-se comigo', 'videos/moda-grwm-04.mp4', 'Moda', 'Arrume-se comigo', '', '', 280),
  ('Arrume-se comigo', 'videos/moda-grwm-05.mp4', 'Moda', 'Arrume-se comigo', '', '', 290),
  ('Transição', 'videos/moda-transicao-01.mp4', 'Moda', 'Transição', '', '', 300),
  ('Transição', 'videos/moda-transicao-02.mp4', 'Moda', 'Transição', '', '', 310),
  ('Transição', 'videos/moda-transicao-03.mp4', 'Moda', 'Transição', '', '', 320),
  ('Transição', 'videos/moda-transicao-04.mp4', 'Moda', 'Transição', '', '', 330),
  ('Transição', 'videos/moda-transicao-05.mp4', 'Moda', 'Transição', '', '', 340),
  ('Transição', 'videos/moda-transicao-06.mp4', 'Moda', 'Transição', '', '', 350),
  ('Recebidos', 'videos/moda-recebidos-01.mp4', 'Moda', 'Recebidos', '', '', 360),
  ('Recebidos', 'videos/moda-recebidos-02.mp4', 'Moda', 'Recebidos', '', '', 370),
  ('Recebidos', 'videos/moda-recebidos-03.mp4', 'Moda', 'Recebidos', '', '', 380),
  ('Recebidos', 'videos/moda-recebidos-04.mp4', 'Moda', 'Recebidos', '', '', 390),
  ('Cabelo', 'videos/cuidados-cabelo-01.mp4', 'Cuidados pessoais', 'Cabelo', '', '', 400),
  ('Cabelo', 'videos/cuidados-cabelo-02.mp4', 'Cuidados pessoais', 'Cabelo', '', '', 410),
  ('Cabelo', 'videos/cuidados-cabelo-03.mp4', 'Cuidados pessoais', 'Cabelo', '', '', 420),
  ('Cabelo', 'videos/cuidados-cabelo-04.mp4', 'Cuidados pessoais', 'Cabelo', '', '', 430),
  ('Cabelo', 'videos/cuidados-cabelo-05.mp4', 'Cuidados pessoais', 'Cabelo', '', '', 440),
  ('Cabelo', 'videos/cuidados-cabelo-06.mp4', 'Cuidados pessoais', 'Cabelo', '', '', 450),
  ('Cabelo', 'videos/cuidados-cabelo-07.mp4', 'Cuidados pessoais', 'Cabelo', '', '', 460),
  ('Skincare', 'videos/cuidados-skincare-01.mp4', 'Cuidados pessoais', 'Skincare e rosto', '', '', 470),
  ('Skincare', 'videos/cuidados-skincare-02.mp4', 'Cuidados pessoais', 'Skincare e rosto', '', '', 480),
  ('Vlog', 'videos/estetica-vlog-01.mp4', 'Estética', 'Vlog e rotina', '', '', 490),
  ('Vlog', 'videos/estetica-vlog-02.mp4', 'Estética', 'Vlog e rotina', '', '', 500),
  ('Vlog', 'videos/estetica-vlog-03.mp4', 'Estética', 'Vlog e rotina', '', '', 510),
  ('Vlog', 'videos/estetica-vlog-04.mp4', 'Estética', 'Vlog e rotina', '', '', 520),
  ('Storytelling', 'videos/estetica-storytelling-01.mp4', 'Estética', 'Storytelling com gancho', '', '', 530),
  ('Humor', 'videos/estetica-humor-01.mp4', 'Estética', 'Humor e datas', '', '', 540),
  ('Datas especiais', 'videos/estetica-humor-02.mp4', 'Estética', 'Humor e datas', '', '', 550),
  ('Apelo sensorial', 'videos/gastronomia-sensorial-01.mp4', 'Gastronomia', 'Apelo sensorial', '', '', 560),
  ('Apelo sensorial', 'videos/gastronomia-sensorial-02.mp4', 'Gastronomia', 'Apelo sensorial', '', '', 570),
  ('Produção visual', 'videos/gastronomia-producao-01.mp4', 'Gastronomia', 'Produção visual', '', '', 580),
  ('Produção visual', 'videos/gastronomia-producao-02.mp4', 'Gastronomia', 'Produção visual', '', '', 590),
  ('Vlog e review', 'videos/gastronomia-experiencia-01.mp4', 'Gastronomia', 'Experiência e receita', '', '', 600),
  ('Receita', 'videos/gastronomia-experiencia-02.mp4', 'Gastronomia', 'Experiência e receita', '', '', 610),
  ('Experiência', 'videos/gastronomia-experiencia-03.mp4', 'Gastronomia', 'Experiência e receita', '', '', 620),
  ('Experiência', 'videos/gastronomia-experiencia-04.mp4', 'Gastronomia', 'Experiência e receita', '', '', 630),
  ('Tecnologia na rotina', 'videos/tecnologia-dia-a-dia-01.mp4', 'Tecnologia', 'Uso no dia a dia', '', '', 640),
  ('Tecnologia na rotina', 'videos/tecnologia-dia-a-dia-02.mp4', 'Tecnologia', 'Uso no dia a dia', '', '', 650),
  ('Tecnologia na rotina', 'videos/tecnologia-dia-a-dia-03.mp4', 'Tecnologia', 'Uso no dia a dia', '', '', 660),
  ('Pet, infantil, mercado, apps e mais', 'videos/outros-variados-01.mp4', 'Outros', 'Pet, infantil, mercado, apps e mais', '', '', 670),
  ('Pet, infantil, mercado, apps e mais', 'videos/outros-variados-02.mp4', 'Outros', 'Pet, infantil, mercado, apps e mais', '', '', 680),
  ('Pet, infantil, mercado, apps e mais', 'videos/outros-variados-03.mp4', 'Outros', 'Pet, infantil, mercado, apps e mais', '', '', 690),
  ('Pet, infantil, mercado, apps e mais', 'videos/outros-variados-04.mp4', 'Outros', 'Pet, infantil, mercado, apps e mais', '', '', 700),
  ('Pet, infantil, mercado, apps e mais', 'videos/outros-variados-05.mp4', 'Outros', 'Pet, infantil, mercado, apps e mais', '', '', 710),
  ('Pet, infantil, mercado, apps e mais', 'videos/outros-variados-06.mp4', 'Outros', 'Pet, infantil, mercado, apps e mais', '', '', 720),
  ('Pet, infantil, mercado, apps e mais', 'videos/outros-variados-07.mp4', 'Outros', 'Pet, infantil, mercado, apps e mais', '', '', 730),
  ('Pet, infantil, mercado, apps e mais', 'videos/outros-variados-08.mp4', 'Outros', 'Pet, infantil, mercado, apps e mais', '', '', 740),
  ('Pet, infantil, mercado, apps e mais', 'videos/outros-variados-09.mp4', 'Outros', 'Pet, infantil, mercado, apps e mais', '', '', 750),
  ('Pet, infantil, mercado, apps e mais', 'videos/outros-variados-10.mp4', 'Outros', 'Pet, infantil, mercado, apps e mais', '', '', 760),
  ('Pet, infantil, mercado, apps e mais', 'videos/outros-variados-11.mp4', 'Outros', 'Pet, infantil, mercado, apps e mais', '', '', 770),
  ('Pet, infantil, mercado, apps e mais', 'videos/outros-variados-12.mp4', 'Outros', 'Pet, infantil, mercado, apps e mais', '', '', 780),
  ('Pet, infantil, mercado, apps e mais', 'videos/outros-variados-13.mp4', 'Outros', 'Pet, infantil, mercado, apps e mais', '', '', 790)
) as v(titulo, link, nicho, formato, marca, destaque, ordem)
where not exists (select 1 from public.videos where not exemplo);


-- ---------------------------------------------------------------------
-- BLOCO 12. A vitrine dos textos do site
-- O site lê os textos por esta função. A tabela continua trancada.
-- ---------------------------------------------------------------------
create or replace function public.conteudo_do_site()
returns table (chave text, valor jsonb)
language sql
stable
security definer
set search_path = public
as $$
  select c.chave, c.valor from public.conteudo c
$$;
revoke all on function public.conteudo_do_site() from public;
grant execute on function public.conteudo_do_site() to anon, authenticated;


-- ---------------------------------------------------------------------
-- BLOCO 13. Os textos e números que JÁ estão no seu site
-- Só entram as partes que ainda não estão salvas, então o que você
-- editar no painel nunca é trocado se rodar este arquivo de novo.
-- ---------------------------------------------------------------------
insert into public.conteudo (chave, valor) values
  ('numerosCapa', $json$[{"valor": "+105", "rotulo": "marcas e eventos atendidos em 2026"}, {"valor": "+300", "rotulo": "vídeos entregues em 2026"}, {"valor": "+1,2M", "rotulo": "views em um só vídeo em 2026"}]$json$::jsonb),
  ('alcance', $json$[{"valor": "60 mil", "rotulo": "seguidores no Instagram"}, {"valor": "+9 mi", "rotulo": "no TikTok"}, {"valor": "50 mil", "rotulo": "média de visualizações por vídeo"}, {"valor": "16,6 mi", "rotulo": "de alcance mensal"}, {"valor": "78%", "rotulo": "do público é feminino"}, {"valor": "MG, SP e GO", "rotulo": "principais regiões"}]$json$::jsonb),
  ('publico', $json${"Faixa etária": [["25 a 34", 42.5], ["18 a 24", 21.6], ["35 a 44", 21.5], ["45 a 54", 7]], "Gênero": [["Mulheres", 78], ["Homens", 22]], "Cidades": [["São Paulo", 2.5], ["Nepomuceno", 1.7], ["Belo Horizonte", 1.1], ["Goiânia", 1]], "Países": [["Brasil", 98.7], ["Estados Unidos", 0.4], ["Paraguai", 0.2], ["Portugal", 0.2]]}$json$::jsonb),
  ('interesses', $json$["Lifestyle", "Eventos e experiências", "Moda e identidade", "Marcas com posicionamento claro", "Produtos integrados à rotina"]$json$::jsonb),
  ('conversoes', $json$[{"valor": "38", "rotulo": "vídeos que geraram venda"}, {"valor": "184,3 mil", "rotulo": "visualizações"}, {"valor": "26,7 mil", "rotulo": "cliques no link"}, {"valor": "293", "rotulo": "pedidos"}, {"valor": "323", "rotulo": "itens vendidos"}, {"valor": "289", "rotulo": "compradores"}]$json$::jsonb),
  ('impulsionadoPor', $json$["Confiança do público", "Linguagem natural", "Leitura de comportamento", "Chamada pra ação estratégica"]$json$::jsonb),
  ('metricas', $json$[{"valor": 105, "prefixo": "+", "sufixo": "", "rotulo": "marcas e eventos atendidos em 2026"}, {"valor": 300, "prefixo": "+", "sufixo": "", "rotulo": "vídeos entregues em 2026"}, {"valor": 26700, "prefixo": "", "sufixo": "", "rotulo": "cliques no link em parcerias"}, {"valor": 323, "prefixo": "", "sufixo": "", "rotulo": "itens vendidos pelo meu link"}]$json$::jsonb),
  ('resultados', $json$[{"destaque": "+3,4 milhões de views", "titulo": "Missão Barretos 2026", "texto": "Série gravada na Festa do Peão de Barretos, 100% no orgânico. Só esses 5 vídeos somam mais de 3,4 milhões de views, e a série tem outros episódios, então o total é ainda maior. A estratégia: acompanhar um assunto que o público inteiro está vivendo, com gancho forte e bastidor real.", "chips": [["fotos/barretos-1.webp", "437 mil"], ["fotos/barretos-2.webp", "1,2 mi"], ["fotos/barretos-3.webp", "599 mil"], ["fotos/barretos-4.webp", "529 mil"], ["fotos/barretos-5.webp", "636 mil"]], "capa": "fotos/barretos-print.webp"}, {"destaque": "323 itens", "titulo": "Vendas no orgânico", "texto": "26,7 mil cliques, 293 pedidos e 323 itens vendidos em parcerias com link, sem anúncio pago."}, {"destaque": "190 pedidos", "titulo": "Cupom Gocase", "texto": "190 pedidos feitos com o meu cupom em um mês de parceria com a Gocase."}]$json$::jsonb),
  ('depoimentos', $json$[{"texto": "Acabei de ver, aprovadíssima! Você é incrível, amamos. Arrasou!", "nome": "Equipe BN", "empresa": "BN, suplementos (creatina)"}, {"texto": "Essa calça é de onde?", "nome": "Comentário do público", "empresa": "Reels de look pra Barretos"}, {"texto": "Amei demais esse look.", "nome": "Comentário do público", "empresa": "Reels de look pra Barretos"}, {"texto": "Amo vídeos assim de looks.", "nome": "Comentário do público", "empresa": "Reels de look pra Barretos"}, {"texto": "Ficou lindo esse look!", "nome": "Comentário do público", "empresa": "Reels de look country"}, {"texto": "Esse look está um arraso!", "nome": "Comentário do público", "empresa": "Reels de look country"}, {"texto": "Eu amei o look.", "nome": "Comentário do público", "empresa": "Reels de look country"}, {"texto": "Arrasou, amei seu look!", "nome": "Comentário do público", "empresa": "Reels de look pra Barretos"}]$json$::jsonb),
  ('servicos', $json$[{"titulo": "Vídeo UGC", "descricao": "Vídeo vertical gravado por mim, com roteiro aprovado, pra você usar nas redes da sua marca."}, {"titulo": "Corte para anúncio", "descricao": "Versões curtas do mesmo vídeo, com ganchos diferentes, prontas pro tráfego pago."}, {"titulo": "Fotos do produto", "descricao": "Fotos de identidade visual com luz natural e contexto real, pro feed, site e anúncios."}, {"titulo": "Unboxing", "descricao": "Primeira impressão de verdade: abrir, mostrar detalhes e contar o que achei."}, {"titulo": "Publicação no meu perfil", "descricao": "Reels, Stories ou carrossel postado em collab com a sua marca, no orgânico."}, {"titulo": "Pacote mensal", "descricao": "Presença constante: conteúdos todo mês, com exclusividade no segmento durante o contrato."}]$json$::jsonb),
  ('formatos', $json$[{"icone": "🎤", "titulo": "Comunicação", "texto": "Entrevistas com artistas, apresentações de palco e conteúdos ao vivo com comunicação clara e estratégica."}, {"icone": "📷", "titulo": "UGC", "texto": "Conteúdos autênticos em vídeo e imagem, focados em performance e conexão."}, {"icone": "🎬", "titulo": "Reels", "texto": "Vídeos criativos pra alcance e engajamento nas redes sociais."}, {"icone": "📱", "titulo": "Stories", "texto": "Conteúdos espontâneos pra interação e ação do público."}, {"icone": "📣", "titulo": "Conteúdo pra campanhas", "texto": "Materiais estratégicos pra lançamentos e ativações."}, {"icone": "🤠", "titulo": "Presença em eventos", "texto": "Cobertura e quadros especiais em eventos ao vivo, de rodeios a lançamentos."}]$json$::jsonb),
  ('processo', $json$[{"titulo": "Briefing", "texto": "Entender os objetivos da marca, a mensagem principal, o público e o formato ideal do conteúdo."}, {"titulo": "Ideia e roteiro", "texto": "Criar um conceito com uma narrativa que conecta o produto a quem assiste. Você aprova antes de gravar."}, {"titulo": "Produção", "texto": "Gravação com atenção à estética, enquadramento, luz, áudio e fala natural, em 4K e modo cinema."}, {"titulo": "Edição", "texto": "Edição profissional e estratégica, com ritmo, cortes, trilha, efeitos sonoros e ajustes finais."}, {"titulo": "Entrega", "texto": "Envio do material final pelo Google Drive, com orientação de uso pra anúncios, redes sociais ou campanhas."}]$json$::jsonb),
  ('usoConteudo', $json$[["💬", "Redes sociais da marca"], ["📣", "Campanhas digitais"], ["🎯", "Anúncios pagos"], ["🚩", "Fortalecimento de branding"], ["🗂️", "Materiais institucionais"]]$json$::jsonb),
  ('equipamentos', $json$[["📱", "iPhone"], ["🎙️", "Microfone sem fio"], ["💡", "Luz de LED"], ["📷", "Câmera Canon"], ["⭕", "Ring light com tripé"], ["🤳", "Suporte que segue o rosto"], ["📲", "iPad"], ["🎚️", "Estabilizador"], ["🎨", "Canva"], ["✂️", "CapCut"], ["🖼️", "Lightroom"]]$json$::jsonb),
  ('estrategia', $json$[{"titulo": "Objetivo da campanha", "itens": ["Posicionamento", "Reconhecimento", "Conversão"]}, {"titulo": "Período de ativação", "itens": ["Mensal", "Sazonal", "Eventos específicos", "Recebidos", "Campanhas"]}, {"titulo": "Formato de entrega", "itens": ["Reels", "Stories", "Cobertura", "Ativações"]}, {"titulo": "Exclusividade", "itens": ["Categoria", "Segmento"]}, {"titulo": "Presença estratégica", "itens": ["Barretos", "Festivais sertanejos", "Encontros off-road", "Rodeios", "Cavalgadas", "Inaugurações", "Lançamentos", "Shows", "Restaurantes"]}]$json$::jsonb)
on conflict (chave) do nothing;

-- ---------------------------------------------------------------------
-- BLOCO 14. Tabelas novas do painel
-- pastas: as pastas das referências. Pasta sem "pai" é um nicho;
--   pasta com "pai" é um formato dentro daquele nicho.
-- referencias: os vídeos de referência, com transcrição, roteiro e análise.
--   Métricas vazias querem dizer "não informado" (nunca inventadas).
-- ganchos: o banco de ganchos e CTAs.
-- entregas: Stories, Reels e TikTok da semana.
-- vendas: vendas e comissão de cada marca, por mês.
-- anexos: briefing, roteiro, contrato, vídeo e outros arquivos.
-- ajustes: o seu jeito de falar e outras preferências do painel.
-- ---------------------------------------------------------------------
create table if not exists public.pastas (
  id         uuid primary key default gen_random_uuid(),
  nome       text not null default '',
  pai        uuid,
  ordem      integer not null default 0,
  criado_em  timestamptz not null default now()
);

create table if not exists public.referencias (
  id                 uuid primary key default gen_random_uuid(),
  link               text not null default '',
  plataforma         text not null default '',
  titulo             text not null default '',
  autor              text not null default '',
  pasta_id           uuid,
  assunto            text not null default '',
  transcricao        text not null default '',
  gancho             text not null default '',
  desenvolvimento    text not null default '',
  cta                text not null default '',
  expressoes         text not null default '',
  observacoes        text not null default '',
  o_que_prende       text not null default '',
  por_que_viralizou  text not null default '',
  por_que_funciona   text not null default '',
  diferencial        text not null default '',
  views              bigint check (views >= 0),
  curtidas           bigint check (curtidas >= 0),
  comentarios        bigint check (comentarios >= 0),
  compartilhamentos  bigint check (compartilhamentos >= 0),
  salvamentos        bigint check (salvamentos >= 0),
  minha_versao       text not null default '',
  criado_em          timestamptz not null default now()
);

create table if not exists public.ganchos (
  id         uuid primary key default gen_random_uuid(),
  tipo       text not null default 'gancho' check (tipo in ('gancho', 'cta')),
  texto      text not null default '',
  nicho      text not null default '',
  origem     text not null default '',
  criado_em  timestamptz not null default now()
);

create table if not exists public.entregas (
  id           uuid primary key default gen_random_uuid(),
  titulo       text not null default '',
  formato      text not null default 'reels' check (formato in ('stories', 'reels', 'tiktok')),
  data         date not null default current_date,
  hora         time,
  marca_id     uuid,
  campanha_id  uuid,
  situacao     text not null default 'planejado'
               check (situacao in ('planejado', 'roteiro pronto', 'gravado', 'editado', 'aprovado', 'postado')),
  obs          text not null default '',
  criado_em    timestamptz not null default now()
);

create table if not exists public.vendas (
  id             uuid primary key default gen_random_uuid(),
  marca_id       uuid,
  mes            date not null default (date_trunc('month', current_date))::date,
  qtd_vendas     integer not null default 0 check (qtd_vendas >= 0),
  valor_vendido  numeric(12, 2) not null default 0 check (valor_vendido >= 0),
  comissao       numeric(12, 2) not null default 0 check (comissao >= 0),
  obs            text not null default '',
  criado_em      timestamptz not null default now()
);

create table if not exists public.anexos (
  id           uuid primary key default gen_random_uuid(),
  marca_id     uuid,
  campanha_id  uuid,
  tipo         text not null default 'outro' check (tipo in ('briefing', 'roteiro', 'contrato', 'video', 'outro')),
  nome         text not null default '',
  caminho      text not null default '',
  link         text not null default '',
  tamanho      bigint not null default 0,
  criado_em    timestamptz not null default now()
);

create table if not exists public.ajustes (
  chave          text primary key,
  valor          jsonb not null,
  atualizado_em  timestamptz not null default now()
);


-- ---------------------------------------------------------------------
-- BLOCO 15. Campos novos na ficha das marcas e das campanhas
-- Só acrescenta. O que já está salvo continua igual.
-- Na marca: logo, tipo, links de login e de vendas (senha nunca),
--   cupom, comissão e por onde foi fechada (direto, agência, plataforma).
-- Na campanha: de qual marca é, roteiro, contrato, fechamento, permuta,
--   forma e data do pagamento, e as datas de começo e fim.
-- ---------------------------------------------------------------------
alter table public.marcas add column if not exists logo          text not null default '';
alter table public.marcas add column if not exists tipo_marca    text not null default '';
alter table public.marcas add column if not exists link_login    text not null default '';
alter table public.marcas add column if not exists link_vendas   text not null default '';
alter table public.marcas add column if not exists cupom         text not null default '';
alter table public.marcas add column if not exists comissao_pct  numeric(5, 2) not null default 0;
alter table public.marcas add column if not exists canal         text not null default 'direto';
alter table public.marcas add column if not exists canal_nome    text not null default '';

alter table public.campanhas add column if not exists marca_id         uuid;
alter table public.campanhas add column if not exists roteiro          text not null default 'a fazer';
alter table public.campanhas add column if not exists contrato         text not null default 'sem contrato';
alter table public.campanhas add column if not exists contrato_data    date;
alter table public.campanhas add column if not exists fechamento       date;
alter table public.campanhas add column if not exists permuta          boolean not null default false;
alter table public.campanhas add column if not exists forma_pagamento  text not null default '';
alter table public.campanhas add column if not exists data_pagamento   date;
alter table public.campanhas add column if not exists inicio           date;
alter table public.campanhas add column if not exists fim              date;


-- ---------------------------------------------------------------------
-- BLOCO 16. A tranca nas tabelas novas
-- Mesma regra de antes: só você, logada, lê e escreve. Ninguém
-- deslogado pode nada nessas tabelas (nem ler, nem criar).
-- ---------------------------------------------------------------------
alter table public.pastas       enable row level security;
alter table public.referencias  enable row level security;
alter table public.ganchos      enable row level security;
alter table public.entregas     enable row level security;
alter table public.vendas       enable row level security;
alter table public.anexos       enable row level security;
alter table public.ajustes      enable row level security;

revoke all on public.pastas, public.referencias, public.ganchos, public.entregas,
              public.vendas, public.anexos, public.ajustes from anon;
grant all on public.pastas, public.referencias, public.ganchos, public.entregas,
             public.vendas, public.anexos, public.ajustes to authenticated;

do $$
declare
  t text;
begin
  foreach t in array array['pastas', 'referencias', 'ganchos', 'entregas', 'vendas', 'anexos', 'ajustes'] loop
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'so eu') then
      execute format('create policy "so eu" on public.%I for all to authenticated using (public.sou_eu()) with check (public.sou_eu())', t);
    end if;
  end loop;
end
$$;


-- ---------------------------------------------------------------------
-- BLOCO 17. A gaveta dos arquivos (logos e anexos)
-- Uma gaveta trancada chamada "anexos", com arquivos de até 50 MB.
-- Só você, logada, guarda, abre e apaga arquivos nela.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('anexos', 'anexos', false, 52428800)
on conflict (id) do nothing;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'anexos so eu') then
    create policy "anexos so eu" on storage.objects
      for all to authenticated
      using (bucket_id = 'anexos' and public.sou_eu())
      with check (bucket_id = 'anexos' and public.sou_eu());
  end if;
end
$$;


-- ---------------------------------------------------------------------
-- BLOCO 18. Pastas prontas das referências
-- Os 9 nichos e, dentro de cada um, os 5 formatos. Dá pra renomear,
-- criar e apagar pastas pelo painel. Só entra o que ainda não existe.
-- ---------------------------------------------------------------------
insert into public.pastas (nome, pai, ordem)
select n.nome, null, n.ordem
from (values ('Academia', 10), ('Maquiagem', 20), ('Skincare', 30), ('Moda', 40), ('Roupa', 50),
             ('Sapato', 60), ('Beleza', 70), ('Country', 80), ('Barretos', 90)) as n(nome, ordem)
where not exists (select 1 from public.pastas p where p.pai is null and lower(p.nome) = lower(n.nome));

insert into public.pastas (nome, pai, ordem)
select f.nome, p.id, f.ordem
from public.pastas p
cross join (values ('Humor', 10), ('B-roll', 20), ('Vlog', 30), ('Review', 40), ('Unboxing', 50)) as f(nome, ordem)
where p.pai is null
  and p.nome in ('Academia', 'Maquiagem', 'Skincare', 'Moda', 'Roupa', 'Sapato', 'Beleza', 'Country', 'Barretos')
  and not exists (select 1 from public.pastas q where q.pai = p.id and lower(q.nome) = lower(f.nome));

-- Alguns ganchos e CTAs pra começar o banco (só se ele estiver vazio).
insert into public.ganchos (tipo, texto, nicho, origem)
select g.tipo, g.texto, g.nicho, 'para começar'
from (values
  ('gancho', 'E aí, meu povo?! Olha o que eu descobri essa semana...', ''),
  ('gancho', 'Ninguém me contou isso antes e eu tô chocada.', ''),
  ('gancho', 'Se você também sofre com isso, fica até o final.', ''),
  ('gancho', 'Testei por uma semana pra te contar se vale a pena.', ''),
  ('gancho', 'O look que eu usaria pra ir pra Barretos esse ano:', 'Barretos'),
  ('cta', 'Salva esse vídeo pra não esquecer.', ''),
  ('cta', 'Me conta aqui nos comentários se você já conhecia.', ''),
  ('cta', 'Manda pra aquela amiga que precisa ver isso.', ''),
  ('cta', 'O link tá na bio, e com o meu cupom sai mais barato.', '')
) as g(tipo, texto, nicho)
where not exists (select 1 from public.ganchos);

-- ---------------------------------------------------------------------
-- BLOCO 19. Entregas também podem ser Feed (foto ou carrossel)
-- Troca só a regra do formato. Nenhuma entrega salva é perdida.
-- ---------------------------------------------------------------------
alter table public.entregas drop constraint if exists entregas_formato_check;
alter table public.entregas add constraint entregas_formato_check
  check (formato in ('stories', 'reels', 'feed', 'tiktok'));


-- ---------------------------------------------------------------------
-- BLOCO 20. Planejar a semana
-- Entregas ganham o formato "Enviar vídeo" (vídeo que vai pra marca e
-- não é postado) e o campo "origem", que marca as entregas que o painel
-- distribuiu sozinho. Nada salvo é perdido.
-- ---------------------------------------------------------------------
alter table public.entregas add column if not exists origem text not null default '';
alter table public.entregas drop constraint if exists entregas_formato_check;
alter table public.entregas add constraint entregas_formato_check
  check (formato in ('stories', 'reels', 'feed', 'tiktok', 'video'));

-- ---------------------------------------------------------------------
-- BLOCO 21. Roteiros e materiais de cada entrega
-- roteiros: os roteiros que você cria (no painel ou no chat do Claude).
-- Na entrega: vídeo de referência, roteiro, narração e o link do vídeo
-- pronto. Os arquivos (áudio da narração, vídeo pronto) ficam em anexos,
-- ligados à entrega. Nada salvo é perdido.
-- ---------------------------------------------------------------------
create table if not exists public.roteiros (
  id               uuid primary key default gen_random_uuid(),
  titulo           text not null default '',
  marca_id         uuid,
  campanha_id      uuid,
  formato          text not null default '',
  gancho           text not null default '',
  desenvolvimento  text not null default '',
  cta              text not null default '',
  texto            text not null default '',
  narracao         text not null default '',
  legenda          text not null default '',
  obs              text not null default '',
  situacao         text not null default 'rascunho',
  origem           text not null default '',
  criado_em        timestamptz not null default now()
);
alter table public.roteiros enable row level security;
revoke all on public.roteiros from anon;
grant all on public.roteiros to authenticated;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'roteiros' and policyname = 'so eu') then
    create policy "so eu" on public.roteiros for all to authenticated using (public.sou_eu()) with check (public.sou_eu());
  end if;
end
$$;

alter table public.entregas add column if not exists referencia_id   uuid;
alter table public.entregas add column if not exists referencia_link text not null default '';
alter table public.entregas add column if not exists roteiro_id      uuid;
alter table public.entregas add column if not exists roteiro         text not null default '';
alter table public.entregas add column if not exists narracao        text not null default '';
alter table public.entregas add column if not exists video_link      text not null default '';

alter table public.anexos add column if not exists entrega_id uuid;
alter table public.anexos drop constraint if exists anexos_tipo_check;
alter table public.anexos add constraint anexos_tipo_check
  check (tipo in ('briefing', 'roteiro', 'contrato', 'video', 'narracao', 'referencia', 'outro'));

-- ---------------------------------------------------------------------
-- BLOCO 22. Logos e número de marcas no portfólio, automáticos
-- no_site: o logo da marca aparece na faixa de marcas do site.
-- soma_contador: a marca soma no "+105 marcas" quando vira cliente.
-- As marcas que já existiam quando isto rodou pela primeira vez NÃO
-- somam (elas já estão dentro do 105). Daqui pra frente, cada marca
-- nova fechada (situação "cliente") soma 1 sozinha.
-- Os logos do site ficam numa gaveta pública "logos-site" (só imagens).
-- ---------------------------------------------------------------------
alter table public.marcas add column if not exists no_site boolean not null default true;
alter table public.marcas add column if not exists soma_contador boolean not null default true;

do $$
begin
  if not exists (select 1 from public.conteudo where chave = 'contador_marcas') then
    update public.marcas set soma_contador = false, no_site = false;
    insert into public.conteudo (chave, valor) values ('contador_marcas', '{"base": 105}'::jsonb);
  end if;
end
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logos-site', 'logos-site', true, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'image/gif'])
on conflict (id) do nothing;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'logos site so eu') then
    create policy "logos site so eu" on storage.objects
      for all to authenticated
      using (bucket_id = 'logos-site' and public.sou_eu())
      with check (bucket_id = 'logos-site' and public.sou_eu());
  end if;
end
$$;

-- A vitrine das marcas: entrega pro site só o nome e o logo público das
-- marcas marcadas pra aparecer, e o total de marcas atendidas.
create or replace function public.marcas_do_site()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'total', coalesce((select (valor ->> 'base')::int from conteudo where chave = 'contador_marcas'), 0)
             + (select count(*) from marcas where situacao = 'cliente' and soma_contador and not exemplo),
    'logos', coalesce((select jsonb_agg(jsonb_build_object('nome', nome, 'logo', logo) order by criado_em)
                       from marcas
                       where no_site and not exemplo and situacao = 'cliente' and logo like 'https://%'), '[]'::jsonb)
  )
$$;
revoke all on function public.marcas_do_site() from public;
grant execute on function public.marcas_do_site() to anon, authenticated;

-- ---------------------------------------------------------------------
-- BLOCO 23. Valores: o que entra e o que sai
-- tipo: entrada (cachê, comissão, bônus, permuta...) ou gasto
-- (assinatura do CapCut, do Instagram, equipamento...).
-- recorrente = se repete todo mês (ex: assinatura), a partir da data.
-- situacao: recebido, a receber (entradas) ou pago, a pagar (gastos).
-- ---------------------------------------------------------------------
create table if not exists public.lancamentos (
  id          uuid primary key default gen_random_uuid(),
  data        date not null default current_date,
  tipo        text not null default 'entrada' check (tipo in ('entrada', 'gasto')),
  categoria   text not null default '',
  descricao   text not null default '',
  marca_id    uuid,
  valor       numeric(12, 2) not null default 0 check (valor >= 0),
  situacao    text not null default 'recebido' check (situacao in ('recebido', 'a receber', 'pago', 'a pagar')),
  recorrente  boolean not null default false,
  ate         date,
  obs         text not null default '',
  criado_em   timestamptz not null default now()
);
alter table public.lancamentos enable row level security;
revoke all on public.lancamentos from anon;
grant all on public.lancamentos to authenticated;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'lancamentos' and policyname = 'so eu') then
    create policy "so eu" on public.lancamentos for all to authenticated using (public.sou_eu()) with check (public.sou_eu());
  end if;
end
$$;

-- ---------------------------------------------------------------------
-- BLOCO CUPONS. Os cupons e achadinhos da página de links
-- produto, marca, cupom (o código), desconto (o que a marca deu),
-- link (de compra), foto (endereço da imagem), ordem e visivel.
-- A página de links só enxerga os visíveis, pela função cupons_do_site.
-- ---------------------------------------------------------------------
create table if not exists public.cupons (
  id         uuid primary key default gen_random_uuid(),
  produto    text not null default '',
  marca      text not null default '',
  cupom      text not null default '',
  desconto   text not null default '',
  link       text not null default '',
  foto       text not null default '',
  ordem      integer not null default 0,
  visivel    boolean not null default true,
  criado_em  timestamptz not null default now()
);
alter table public.cupons enable row level security;
revoke all on public.cupons from anon;
grant all on public.cupons to authenticated;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'cupons' and policyname = 'so eu') then
    create policy "so eu" on public.cupons for all to authenticated using (public.sou_eu()) with check (public.sou_eu());
  end if;
end
$$;

create or replace function public.cupons_do_site()
returns table (produto text, marca text, cupom text, desconto text, link text, foto text, ordem integer)
language sql
stable
security definer
set search_path = public
as $$
  select c.produto, c.marca, c.cupom, c.desconto, c.link, c.foto, c.ordem
  from public.cupons c
  where c.visivel and c.produto <> '' and c.link ~* '^https?://'
  order by c.ordem, c.criado_em
$$;
revoke all on function public.cupons_do_site() from public;
grant execute on function public.cupons_do_site() to anon, authenticated;

-- ---------------------------------------------------------------------
-- BLOCO PÁGINA DE LINKS 2. Promoções, marcas parceiras e achadinhos
-- A tabela "cupons" vira a lista de tudo que aparece na página de links:
--   tipo: promocao (cupons e promoções), marca (marcas parceiras) ou
--         achadinho (produtos que você recomenda)
--   produto = título, desconto = descrição curta, categoria (filtro das
--   marcas), validade (some sozinha depois do dia), preco (aproximado,
--   só nos achadinhos) e exemplo (cartão de exemplo pra trocar).
-- A tabela "cliques" conta os toques em cada botão. Quem visita só
-- consegue registrar o clique; ver os números, só você no painel.
-- ---------------------------------------------------------------------
alter table public.cupons add column if not exists tipo      text not null default 'promocao';
alter table public.cupons add column if not exists categoria text not null default '';
alter table public.cupons add column if not exists validade  date;
alter table public.cupons add column if not exists preco     text not null default '';
alter table public.cupons add column if not exists exemplo   boolean not null default false;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'cupons_tipo_ok') then
    alter table public.cupons add constraint cupons_tipo_ok check (tipo in ('promocao', 'marca', 'achadinho'));
  end if;
end
$$;

create table if not exists public.cliques (
  id        bigint generated always as identity primary key,
  item_id   uuid references public.cupons(id) on delete cascade,
  botao     text not null,
  criado_em timestamptz not null default now()
);
create index if not exists cliques_item on public.cliques (item_id);
alter table public.cliques enable row level security;
revoke all on public.cliques from anon;
grant insert on public.cliques to anon, authenticated;
grant select, delete on public.cliques to authenticated;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'cliques' and policyname = 'registro de clique') then
    create policy "registro de clique" on public.cliques for insert to anon, authenticated
      with check (char_length(botao) between 1 and 40);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'cliques' and policyname = 'so eu') then
    create policy "so eu" on public.cliques for select to authenticated using (public.sou_eu());
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'cliques' and policyname = 'so eu apaga') then
    create policy "so eu apaga" on public.cliques for delete to authenticated using (public.sou_eu());
  end if;
end
$$;

-- o que a página de links enxerga: só o que está ativo e dentro da validade
create or replace function public.itens_do_site()
returns table (id uuid, tipo text, marca text, titulo text, descricao text, cupom text, link text,
               foto text, categoria text, validade date, preco text, exemplo boolean, ordem integer)
language sql
stable
security definer
set search_path = public
as $$
  select c.id, c.tipo, c.marca, c.produto, c.desconto, c.cupom, c.link, c.foto, c.categoria,
         c.validade, c.preco, c.exemplo, c.ordem
  from public.cupons c
  where c.visivel
    and c.link ~* '^https?://'
    and (case when c.tipo = 'marca' then c.marca <> '' else c.produto <> '' end)
    and (c.validade is null or c.validade >= (now() at time zone 'America/Sao_Paulo')::date)
  order by c.ordem, c.criado_em
$$;
revoke all on function public.itens_do_site() from public;
grant execute on function public.itens_do_site() to anon, authenticated;

-- a página só de cupons continua vendo só as promoções de verdade
create or replace function public.cupons_do_site()
returns table (produto text, marca text, cupom text, desconto text, link text, foto text, ordem integer)
language sql
stable
security definer
set search_path = public
as $$
  select c.produto, c.marca, c.cupom, c.desconto, c.link, c.foto, c.ordem
  from public.cupons c
  where c.visivel and c.tipo = 'promocao' and not c.exemplo
    and c.produto <> '' and c.link ~* '^https?://'
    and (c.validade is null or c.validade >= (now() at time zone 'America/Sao_Paulo')::date)
  order by c.ordem, c.criado_em
$$;
revoke all on function public.cupons_do_site() from public;
grant execute on function public.cupons_do_site() to anon, authenticated;

-- ---------------------------------------------------------------------
-- BLOCO 24. Logos ligados às marcas
-- A vitrine passa a mandar também os logos que você TIROU do portfólio
-- ("ocultos"), pra o site esconder até os logos que já estavam fixos.
-- ---------------------------------------------------------------------
create or replace function public.marcas_do_site()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'total', coalesce((select (valor ->> 'base')::int from conteudo where chave = 'contador_marcas'), 0)
             + (select count(*) from marcas where situacao = 'cliente' and soma_contador and not exemplo),
    'logos', coalesce((select jsonb_agg(jsonb_build_object('nome', nome, 'logo', logo) order by criado_em)
                       from marcas
                       where no_site and not exemplo and situacao = 'cliente' and logo like 'https://%'), '[]'::jsonb),
    'ocultos', coalesce((select jsonb_agg(logo)
                         from marcas
                         where not no_site and not exemplo and logo like 'https://%'), '[]'::jsonb)
  )
$$;
revoke all on function public.marcas_do_site() from public;
grant execute on function public.marcas_do_site() to anon, authenticated;

-- ---------------------------------------------------------------------
-- BLOCO 25. Negociação: direitos de uso e produto da permuta
-- ---------------------------------------------------------------------
alter table public.campanhas add column if not exists direitos text not null default '';
alter table public.campanhas add column if not exists direitos_ate date;
alter table public.campanhas add column if not exists produto text not null default '';

-- ---------------------------------------------------------------------
-- BLOCO 26. Meu 2027: metas, datas especiais, conquistas e seguidores
-- ---------------------------------------------------------------------
create table if not exists public.metas (
  id uuid primary key default gen_random_uuid(),
  ano integer not null default 2027,
  tipo text not null default 'numero',
  titulo text not null default '',
  area text not null default '',
  fonte text not null default 'manual',
  atual numeric not null default 0,
  inicial numeric not null default 0,
  alvo numeric not null default 0,
  unidade text not null default '',
  passos jsonb not null default '[]'::jsonb,
  data date,
  feita_em date,
  destaque boolean not null default false,
  obs text not null default '',
  criado_em timestamptz not null default now()
);
create table if not exists public.seguidores_dia (
  data date primary key default ((now() at time zone 'America/Sao_Paulo')::date),
  total integer not null check (total >= 0),
  atualizado_em timestamptz not null default now()
);
alter table public.metas enable row level security;
alter table public.seguidores_dia enable row level security;
revoke all on public.metas, public.seguidores_dia from anon;
grant all on public.metas, public.seguidores_dia to authenticated;
do $$
declare t text;
begin
  foreach t in array array['metas', 'seguidores_dia'] loop
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'so eu') then
      execute format('create policy "so eu" on public.%I for all to authenticated using (public.sou_eu()) with check (public.sou_eu())', t);
    end if;
  end loop;
end
$$;

-- Pronto. Se apareceu "Success. No rows returned", deu tudo certo.
