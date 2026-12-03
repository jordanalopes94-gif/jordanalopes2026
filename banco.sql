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

-- Tira tudo de quem não está logado ("anon") e devolve só o necessário.
revoke all on public.videos, public.marcas, public.calendario,
              public.campanhas, public.marcados, public.visitas from anon;
grant insert on public.marcas, public.visitas to anon;
grant select, insert, update, delete on public.videos, public.marcas,
      public.calendario, public.campanhas, public.marcados, public.visitas
      to authenticated;

-- Apaga as regras antigas (se existirem) pra poder rodar de novo sem erro.
drop policy if exists "so eu" on public.videos;
drop policy if exists "so eu" on public.marcas;
drop policy if exists "so eu" on public.calendario;
drop policy if exists "so eu" on public.campanhas;
drop policy if exists "so eu" on public.marcados;
drop policy if exists "so eu" on public.visitas;
drop policy if exists "formulario do site" on public.marcas;
drop policy if exists "registro de visita" on public.visitas;

-- Regra principal: só você, logada, lê, cria, edita e apaga.
-- Mesmo que outra pessoa consiga criar uma conta, ela não vê nada,
-- porque a regra confere o seu e-mail.
create policy "so eu" on public.videos     for all to authenticated using (public.sou_eu()) with check (public.sou_eu());
create policy "so eu" on public.marcas     for all to authenticated using (public.sou_eu()) with check (public.sou_eu());
create policy "so eu" on public.calendario for all to authenticated using (public.sou_eu()) with check (public.sou_eu());
create policy "so eu" on public.campanhas  for all to authenticated using (public.sou_eu()) with check (public.sou_eu());
create policy "so eu" on public.marcados   for all to authenticated using (public.sou_eu()) with check (public.sou_eu());
create policy "so eu" on public.visitas    for all to authenticated using (public.sou_eu()) with check (public.sou_eu());

-- Exceção 1: o formulário do site pode CRIAR uma marca, sempre como
-- "lead". Não pode ler, editar nem apagar nada. Os limites de tamanho
-- evitam que alguém mande um texto gigante.
create policy "formulario do site" on public.marcas
  for insert to anon
  with check (
    situacao = 'lead' and exemplo = false
    and length(nome) <= 120 and length(email) <= 160
    and length(telefone) <= 40 and length(instagram) <= 80
    and length(obs) <= 2000
  );

-- Exceção 2: qualquer visitante pode CRIAR um registro de visita.
-- Também não pode ler nada.
create policy "registro de visita" on public.visitas
  for insert to anon
  with check (length(pagina) <= 200 and length(origem) <= 60);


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

-- Pronto. Se apareceu "Success. No rows returned", deu tudo certo.
