-- ════════════════════════════════════════════════════════════════════════════
-- Cetrus — esquema inicial
-- Dados de saúde de mães e bebês (dados sensíveis pela LGPD).
-- Regra geral: tudo pertence à mãe. Médicos só leem com um acesso aprovado
-- por ela (escopo + validade) e podem enviar documentos ao cofre dela
-- enquanto esse acesso estiver ativo. Todo acesso de médico fica registrado.
-- ════════════════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

-- ─── PERFIS ─────────────────────────────────────────────────────────────────

create type public.user_role as enum ('mother', 'doctor');

create table public.profiles (
  id               uuid primary key references auth.users(id) on delete cascade,
  role             public.user_role not null default 'mother',
  full_name        text,
  avatar_url       text,
  -- Código curto que a mãe mostra ao médico para ele pedir acesso.
  share_code       text unique,
  -- Médicos: CRM e UF. A verificação é manual (marque doctor_verified = true
  -- no painel do Supabase depois de conferir o CRM no portal do CFM).
  crm              text,
  crm_uf           text,
  specialty        text,
  doctor_verified  boolean not null default false,
  -- Consentimento LGPD para dados de saúde (obrigatório para mães).
  health_consent_at timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- Gera um código de 6 caracteres sem letras ambíguas (0/O, 1/I).
create or replace function public.generate_share_code()
returns text
language plpgsql
set search_path = public
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text;
begin
  loop
    code := '';
    for i in 1..6 loop
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.profiles where share_code = code);
  end loop;
  return code;
end;
$$;

-- Cria o perfil automaticamente no cadastro, a partir do user_metadata.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  r public.user_role := case when meta->>'role' = 'doctor' then 'doctor'::public.user_role else 'mother'::public.user_role end;
begin
  insert into public.profiles (id, role, full_name, crm, crm_uf, specialty, share_code, health_consent_at)
  values (
    new.id,
    r,
    coalesce(meta->>'full_name', meta->>'name'),
    case when r = 'doctor' then meta->>'crm' end,
    case when r = 'doctor' then upper(meta->>'crm_uf') end,
    case when r = 'doctor' then meta->>'specialty' end,
    case when r = 'mother' then public.generate_share_code() end,
    case when (meta->>'health_consent')::boolean is true then now() end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at := now(); return new; end; $$;

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- O usuário não pode se promover a médico verificado nem trocar de papel.
create or replace function public.protect_profile_fields()
returns trigger language plpgsql set search_path = public as $$
begin
  if auth.role() = 'authenticated' then
    new.role := old.role;
    new.doctor_verified := old.doctor_verified;
    new.share_code := old.share_code;
  end if;
  return new;
end; $$;

create trigger profiles_protect before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- ─── GESTAÇÃO E BEBÊS ───────────────────────────────────────────────────────

create table public.pregnancies (
  id          uuid primary key default gen_random_uuid(),
  mother_id   uuid not null references public.profiles(id) on delete cascade,
  lmp_date    date,           -- data da última menstruação
  due_date    date not null,  -- data provável do parto
  status      text not null default 'active' check (status in ('active', 'ended')),
  created_at  timestamptz not null default now()
);
create index on public.pregnancies (mother_id);

create table public.babies (
  id          uuid primary key default gen_random_uuid(),
  mother_id   uuid not null references public.profiles(id) on delete cascade,
  name        text not null,
  birth_date  date not null,
  sex         text not null check (sex in ('male', 'female')),
  created_at  timestamptz not null default now()
);
create index on public.babies (mother_id);

-- ─── COFRE DE DOCUMENTOS ────────────────────────────────────────────────────

create table public.documents (
  id           uuid primary key default gen_random_uuid(),
  mother_id    uuid not null references public.profiles(id) on delete cascade,
  subject      text not null check (subject in ('pregnancy', 'baby')),
  baby_id      uuid references public.babies(id) on delete set null,
  category     text not null,  -- exam, ultrasound, prescription, report, vaccination, birth_certificate, id_document, health_plan, other
  title        text not null,
  exam_date    date,
  file_path    text not null unique, -- caminho no bucket "documents": {mother_id}/{uuid}.{ext}
  mime_type    text,
  size_bytes   bigint,
  uploaded_by  uuid references public.profiles(id) on delete set null, -- quem enviou (a mãe ou um médico)
  notes        text,
  created_at   timestamptz not null default now()
);
create index on public.documents (mother_id, created_at desc);

-- Exames do pré-natal marcados como feitos (a lista vem do conteúdo do app).
create table public.exam_checks (
  id            uuid primary key default gen_random_uuid(),
  mother_id     uuid not null references public.profiles(id) on delete cascade,
  pregnancy_id  uuid not null references public.pregnancies(id) on delete cascade,
  exam_key      text not null,
  done_at       date not null default current_date,
  document_id   uuid references public.documents(id) on delete set null,
  unique (pregnancy_id, exam_key)
);

-- Testes do recém-nascido e vacinas do bebê marcados como feitos.
create table public.baby_checks (
  id          uuid primary key default gen_random_uuid(),
  mother_id   uuid not null references public.profiles(id) on delete cascade,
  baby_id     uuid not null references public.babies(id) on delete cascade,
  item_key    text not null,
  done_at     date not null default current_date,
  unique (baby_id, item_key)
);

-- ─── CRESCIMENTO ────────────────────────────────────────────────────────────

create table public.growth_measurements (
  id           uuid primary key default gen_random_uuid(),
  mother_id    uuid not null references public.profiles(id) on delete cascade,
  baby_id      uuid not null references public.babies(id) on delete cascade,
  measured_at  date not null,
  weight_kg    numeric(5,3) check (weight_kg > 0 and weight_kg < 40),
  length_cm    numeric(5,1) check (length_cm > 0 and length_cm < 130),
  head_cm      numeric(4,1) check (head_cm > 0 and head_cm < 70),
  notes        text,
  created_at   timestamptz not null default now(),
  check (weight_kg is not null or length_cm is not null or head_cm is not null)
);
create index on public.growth_measurements (baby_id, measured_at);

-- ─── ACESSO DE MÉDICOS ──────────────────────────────────────────────────────

create table public.access_grants (
  id           uuid primary key default gen_random_uuid(),
  mother_id    uuid not null references public.profiles(id) on delete cascade,
  doctor_id    uuid not null references public.profiles(id) on delete cascade,
  scope        text not null default 'all' check (scope in ('all', 'pregnancy', 'baby')),
  status       text not null default 'pending' check (status in ('pending', 'approved', 'denied', 'revoked')),
  expires_at   timestamptz,
  requested_at timestamptz not null default now(),
  decided_at   timestamptz
);
create index on public.access_grants (mother_id);
create index on public.access_grants (doctor_id);
-- Um pedido aberto/ativo por par mãe-médico.
create unique index access_grants_one_open
  on public.access_grants (mother_id, doctor_id)
  where status in ('pending', 'approved');

create table public.access_logs (
  id          uuid primary key default gen_random_uuid(),
  mother_id   uuid not null references public.profiles(id) on delete cascade,
  actor_id    uuid references public.profiles(id) on delete set null,
  document_id uuid references public.documents(id) on delete set null,
  action      text not null check (action in ('view_document', 'upload_document', 'view_list', 'request_access')),
  created_at  timestamptz not null default now()
);
create index on public.access_logs (mother_id, created_at desc);

-- O médico pode ver documentos desta mãe com este assunto agora?
create or replace function public.doctor_can_view(p_mother uuid, p_subject text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.access_grants g
    join public.profiles d on d.id = g.doctor_id
    where g.mother_id = p_mother
      and g.doctor_id = auth.uid()
      and g.status = 'approved'
      and d.doctor_verified
      and (g.expires_at is null or g.expires_at > now())
      and (g.scope = 'all' or g.scope = p_subject)
  );
$$;

create or replace function public.doctor_has_active_grant(p_mother uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.access_grants g
    join public.profiles d on d.id = g.doctor_id
    where g.mother_id = p_mother
      and g.doctor_id = auth.uid()
      and g.status = 'approved'
      and d.doctor_verified
      and (g.expires_at is null or g.expires_at > now())
  );
$$;

-- Médico pede acesso usando o código que a mãe mostrou.
create or replace function public.request_access(p_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_doctor public.profiles;
  v_mother uuid;
  v_id uuid;
begin
  select * into v_doctor from public.profiles where id = auth.uid();
  if v_doctor.role is distinct from 'doctor' then
    raise exception 'only_doctors';
  end if;
  if not v_doctor.doctor_verified then
    raise exception 'doctor_not_verified';
  end if;

  select id into v_mother from public.profiles
  where share_code = upper(trim(p_code)) and role = 'mother';
  if v_mother is null then
    raise exception 'code_not_found';
  end if;

  select id into v_id from public.access_grants
  where mother_id = v_mother and doctor_id = auth.uid() and status in ('pending', 'approved');
  if v_id is not null then
    return v_id;
  end if;

  insert into public.access_grants (mother_id, doctor_id)
  values (v_mother, auth.uid())
  returning id into v_id;

  insert into public.access_logs (mother_id, actor_id, action)
  values (v_mother, auth.uid(), 'request_access');

  return v_id;
end;
$$;

-- Mãe aprova, nega ou revoga. Só ela muda o status.
create or replace function public.decide_access(p_grant uuid, p_status text, p_scope text default 'all', p_days int default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_status not in ('approved', 'denied', 'revoked') then
    raise exception 'invalid_status';
  end if;
  if p_scope not in ('all', 'pregnancy', 'baby') then
    raise exception 'invalid_scope';
  end if;
  update public.access_grants
     set status = p_status,
         scope = p_scope,
         expires_at = case when p_status = 'approved' and p_days is not null then now() + make_interval(days => p_days) else expires_at end,
         decided_at = now()
   where id = p_grant and mother_id = auth.uid();
  if not found then
    raise exception 'grant_not_found';
  end if;
end;
$$;

-- Registro de visualização (chamado pelo app do médico ao abrir um arquivo).
create or replace function public.log_document_view(p_document uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_doc public.documents;
begin
  select * into v_doc from public.documents where id = p_document;
  if v_doc.id is null then return; end if;
  if v_doc.mother_id = auth.uid() then return; end if;
  if not public.doctor_can_view(v_doc.mother_id, v_doc.subject) then
    raise exception 'forbidden';
  end if;
  insert into public.access_logs (mother_id, actor_id, document_id, action)
  values (v_doc.mother_id, auth.uid(), v_doc.id, 'view_document');
end;
$$;

-- Registra envio de documento feito por médico.
create or replace function public.log_doctor_upload()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.uploaded_by is not null and new.uploaded_by <> new.mother_id then
    insert into public.access_logs (mother_id, actor_id, document_id, action)
    values (new.mother_id, new.uploaded_by, new.id, 'upload_document');
  end if;
  return new;
end; $$;

create trigger documents_log_upload after insert on public.documents
  for each row execute function public.log_doctor_upload();

-- Apaga a conta e todos os dados (LGPD). Os arquivos do Storage são
-- apagados pelo app antes desta chamada.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  delete from auth.users where id = auth.uid();
end;
$$;

-- ─── MÉDICOS RECOMENDADOS ───────────────────────────────────────────────────

create table public.recommended_doctors (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  specialty   text not null, -- obstetrics, pediatrics, lactation, nutrition, physiotherapy, psychology, other
  crm         text,
  city        text not null,
  state       text not null,
  address     text,
  phone       text,
  whatsapp    text,
  instagram   text,
  insurances  text[] not null default '{}',
  bio         text,
  sponsored   boolean not null default false,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

-- ─── ASSINATURAS (RevenueCat via webhook) ───────────────────────────────────

create table public.subscriptions (
  user_id     uuid primary key references public.profiles(id) on delete cascade,
  status      text not null,
  entitlement text,
  product_id  text,
  expires_at  timestamptz,
  will_renew  boolean not null default false,
  updated_at  timestamptz not null default now()
);

-- ─── RLS ────────────────────────────────────────────────────────────────────

alter table public.profiles            enable row level security;
alter table public.pregnancies         enable row level security;
alter table public.babies              enable row level security;
alter table public.documents           enable row level security;
alter table public.exam_checks         enable row level security;
alter table public.baby_checks         enable row level security;
alter table public.growth_measurements enable row level security;
alter table public.access_grants       enable row level security;
alter table public.access_logs         enable row level security;
alter table public.recommended_doctors enable row level security;
alter table public.subscriptions       enable row level security;

-- Perfis: cada um vê e edita o próprio. A mãe vê o perfil dos médicos que
-- pediram acesso a ela; o médico vê o perfil das mães que aprovaram.
create policy profiles_self_select on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy profiles_self_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy profiles_related_select on public.profiles for select to authenticated
  using (exists (
    select 1 from public.access_grants g
    where (g.mother_id = (select auth.uid()) and g.doctor_id = profiles.id)
       or (g.doctor_id = (select auth.uid()) and g.mother_id = profiles.id and g.status = 'approved')
  ));

-- Dados da mãe: só ela escreve. Médico com acesso lê conforme o escopo.
create policy pregnancies_owner on public.pregnancies for all to authenticated
  using (mother_id = (select auth.uid())) with check (mother_id = (select auth.uid()));
create policy pregnancies_doctor_read on public.pregnancies for select to authenticated
  using (public.doctor_can_view(mother_id, 'pregnancy'));

create policy babies_owner on public.babies for all to authenticated
  using (mother_id = (select auth.uid())) with check (mother_id = (select auth.uid()));
create policy babies_doctor_read on public.babies for select to authenticated
  using (public.doctor_can_view(mother_id, 'baby'));

create policy exam_checks_owner on public.exam_checks for all to authenticated
  using (mother_id = (select auth.uid())) with check (mother_id = (select auth.uid()));
create policy exam_checks_doctor_read on public.exam_checks for select to authenticated
  using (public.doctor_can_view(mother_id, 'pregnancy'));

create policy baby_checks_owner on public.baby_checks for all to authenticated
  using (mother_id = (select auth.uid())) with check (mother_id = (select auth.uid()));
create policy baby_checks_doctor_read on public.baby_checks for select to authenticated
  using (public.doctor_can_view(mother_id, 'baby'));

create policy growth_owner on public.growth_measurements for all to authenticated
  using (mother_id = (select auth.uid())) with check (mother_id = (select auth.uid()));
create policy growth_doctor_read on public.growth_measurements for select to authenticated
  using (public.doctor_can_view(mother_id, 'baby'));

create policy documents_owner on public.documents for all to authenticated
  using (mother_id = (select auth.uid())) with check (mother_id = (select auth.uid()) and uploaded_by = (select auth.uid()));
create policy documents_doctor_read on public.documents for select to authenticated
  using (public.doctor_can_view(mother_id, subject));
-- Médico com acesso ativo pode ENVIAR documentos (não editar nem apagar).
create policy documents_doctor_insert on public.documents for insert to authenticated
  with check (uploaded_by = (select auth.uid()) and public.doctor_has_active_grant(mother_id));

-- Pedidos de acesso: leitura pelos dois lados; mudanças só pelas funções.
create policy grants_read on public.access_grants for select to authenticated
  using (mother_id = (select auth.uid()) or doctor_id = (select auth.uid()));

create policy logs_mother_read on public.access_logs for select to authenticated
  using (mother_id = (select auth.uid()));

create policy recommended_read on public.recommended_doctors for select to authenticated
  using (active);

create policy subscriptions_read on public.subscriptions for select to authenticated
  using (user_id = (select auth.uid()));

-- Funções: só usuários logados chamam as RPCs.
revoke execute on function public.request_access(text) from public, anon;
revoke execute on function public.decide_access(uuid, text, text, int) from public, anon;
revoke execute on function public.log_document_view(uuid) from public, anon;
revoke execute on function public.delete_my_account() from public, anon;
revoke execute on function public.doctor_can_view(uuid, text) from public, anon;
revoke execute on function public.doctor_has_active_grant(uuid) from public, anon;
-- Funções de trigger não devem ser chamadas pela API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.log_doctor_upload() from public, anon, authenticated;
revoke execute on function public.generate_share_code() from public, anon, authenticated;
revoke execute on function public.protect_profile_fields() from public, anon, authenticated;
revoke execute on function public.touch_updated_at() from public, anon, authenticated;
grant execute on function public.request_access(text) to authenticated;
grant execute on function public.decide_access(uuid, text, text, int) to authenticated;
grant execute on function public.log_document_view(uuid) to authenticated;
grant execute on function public.delete_my_account() to authenticated;
grant execute on function public.doctor_can_view(uuid, text) to authenticated;
grant execute on function public.doctor_has_active_grant(uuid) to authenticated;

-- ─── STORAGE ────────────────────────────────────────────────────────────────
-- Bucket privado. Arquivos em {mother_id}/{uuid}.{ext}. Acesso só por URL
-- assinada de curta duração.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', false, 20971520,
        array['image/jpeg', 'image/png', 'image/heic', 'application/pdf'])
on conflict (id) do nothing;

create policy documents_storage_owner on storage.objects for all to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy documents_storage_doctor_read on storage.objects for select to authenticated
  using (
    bucket_id = 'documents'
    and exists (
      select 1 from public.documents d
      where d.file_path = storage.objects.name
        and public.doctor_can_view(d.mother_id, d.subject)
    )
  );

create policy documents_storage_doctor_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'documents'
    and public.doctor_has_active_grant(((storage.foldername(name))[1])::uuid)
  );
