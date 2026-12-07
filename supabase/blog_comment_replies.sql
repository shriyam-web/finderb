-- Staff replies on blog comments.
-- Safe to re-run.

alter table public.blog_comments
  add column if not exists parent_id uuid references public.blog_comments (id) on delete cascade;

alter table public.blog_comments
  add column if not exists is_staff boolean not null default false;

create index if not exists blog_comments_parent_id_idx
  on public.blog_comments (parent_id);
