-- =====================================================================
-- BLOCO 30. Área "Conteúdo" do painel (14/12/2026)
-- posts: os seus posts do Instagram (o Claude puxa pelo conector;
--   views, salvamentos e seguidores você completa, o Instagram não libera).
-- metricas_semana: os números da semana de cada perfil.
-- concorrentes: os criadores que você acompanha.
-- refazer: os Reels que você quer refazer, por nicho.
-- proprio: conteúdo seu, que não é divulgação (lifestyle, séries).
-- agendados: os posts montados no Agendador.
-- Só cria. Nada que já existe é mexido.
-- =====================================================================
create table if not exists public.posts (
  id                uuid primary key default gen_random_uuid(),
  ig_id             text unique,
  perfil            text not null default '@jordanalopes2',
  link              text not null default '',
  tipo              text not null default '',
  legenda           text not null default '',
  data              date,
  comentarios       integer not null default 0,
  views             bigint,
  salvamentos       bigint,
  compartilhamentos bigint,
  seguidores        integer,
  obs               text not null default '',
  criado_em         timestamptz not null default now()
);

create table if not exists public.metricas_semana (
  id                uuid primary key default gen_random_uuid(),
  semana            date not null,
  perfil            text not null default '@jordanalopes2',
  views             bigint not null default 0,
  salvamentos       bigint not null default 0,
  seguidores        integer not null default 0,
  compartilhamentos bigint not null default 0,
  alcance           bigint not null default 0,
  criado_em         timestamptz not null default now()
);

create table if not exists public.concorrentes (
  id         uuid primary key default gen_random_uuid(),
  arroba     text not null default '',
  nicho      text not null default '',
  link       text not null default '',
  porque     text not null default '',
  criado_em  timestamptz not null default now()
);

create table if not exists public.refazer (
  id             uuid primary key default gen_random_uuid(),
  titulo         text not null default '',
  nicho          text not null default '',
  link           text not null default '',
  criador        text not null default '',
  ideia          text not null default '',
  situacao       text not null default 'quero refazer'
                 check (situacao in ('quero refazer', 'roteirizado', 'gravado', 'postado')),
  prioridade     text not null default 'média' check (prioridade in ('alta', 'média', 'baixa')),
  referencia_id  uuid,
  criado_em      timestamptz not null default now()
);

create table if not exists public.proprio (
  id         uuid primary key default gen_random_uuid(),
  ideia      text not null default '',
  categoria  text not null default '',
  formato    text not null default 'reels',
  situacao   text not null default 'ideia'
             check (situacao in ('ideia', 'roteirizado', 'gravado', 'editado', 'postado')),
  data       date,
  notas      text not null default '',
  criado_em  timestamptz not null default now()
);

create table if not exists public.agendados (
  id           uuid primary key default gen_random_uuid(),
  tema         text not null default '',
  legenda      text not null default '',
  plataformas  text[] not null default '{}',
  quando       timestamptz,
  situacao     text not null default 'agendado' check (situacao in ('rascunho', 'agendado', 'publicado')),
  video        text not null default '',
  criado_em    timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['posts', 'metricas_semana', 'concorrentes', 'refazer', 'proprio', 'agendados'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant all on public.%I to authenticated', t);
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'so eu') then
      execute format('create policy "so eu" on public.%I for all to authenticated using (public.sou_eu()) with check (public.sou_eu())', t);
    end if;
  end loop;
end
$$;

-- Concorrentes passam pela aprovação dela: sugestao (o Claude achou),
-- aprovado (ela confirmou) ou recusado (não é concorrente, fica guardado).
alter table public.concorrentes add column if not exists situacao text not null default 'aprovado';
alter table public.concorrentes drop constraint if exists concorrentes_situacao_check;
alter table public.concorrentes add constraint concorrentes_situacao_check check (situacao in ('sugestao', 'aprovado', 'recusado'));

-- Lista "A encaixar" (14/12/2026): entrega sem dia (data vazia) fica na lista
-- do mês (coluna mes) até ela escolher o dia. data_antes guarda a data que o
-- plano automático tinha sorteado, caso precise voltar.
alter table public.entregas alter column data drop not null;
alter table public.entregas add column if not exists mes date;
alter table public.entregas add column if not exists data_antes date;
