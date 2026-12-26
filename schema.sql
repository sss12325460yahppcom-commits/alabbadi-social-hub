create table posts(id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade,
 body text not null, media_url text, scheduled_at timestamptz not null default now(), created_at timestamptz default now());
create table post_targets(id uuid primary key default gen_random_uuid(), post_id uuid not null references posts on delete cascade,
 platform text not null default 'telegram', destination text not null,
 status text not null default 'pending' check(status in('pending','sending','sent','failed','cancelled')),
 error text, external_id text, due_at timestamptz not null default now(), sent_at timestamptz);
create index on post_targets(status,due_at);
create index on posts(user_id,created_at desc);
alter table posts enable row level security;
alter table post_targets enable row level security;
create policy own_posts on posts for select using(user_id=auth.uid());
create policy own_targets on post_targets for select using(exists(select 1 from posts p where p.id=post_id and p.user_id=auth.uid()));
insert into storage.buckets(id,name,public) values('media','media',true);
create policy own_upload on storage.objects for insert to authenticated
 with check(bucket_id='media' and (storage.foldername(name))[1]=auth.uid()::text);
