-- EcoLanka: Persistent AI chat conversations

create table if not exists public.chat_conversations (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default 'New Conversation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.chat_messages (
  id bigserial primary key,
  conversation_id bigint not null
    references public.chat_conversations(id) on delete cascade,
  sender text not null
    check (sender in ('user', 'assistant')),
  message text not null,
  created_at timestamptz not null default now()
);

create index if not exists chat_conversations_user_idx
  on public.chat_conversations(user_id, updated_at desc);

create index if not exists chat_messages_conversation_idx
  on public.chat_messages(conversation_id, created_at);

alter table public.chat_conversations enable row level security;
alter table public.chat_messages enable row level security;

drop policy if exists "Users can view own conversations" on public.chat_conversations;
create policy "Users can view own conversations"
  on public.chat_conversations for select
  using (auth.uid() = user_id);

drop policy if exists "Users can create own conversations" on public.chat_conversations;
create policy "Users can create own conversations"
  on public.chat_conversations for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own conversations" on public.chat_conversations;
create policy "Users can update own conversations"
  on public.chat_conversations for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own conversations" on public.chat_conversations;
create policy "Users can delete own conversations"
  on public.chat_conversations for delete
  using (auth.uid() = user_id);

drop policy if exists "Users can view own chat messages" on public.chat_messages;
create policy "Users can view own chat messages"
  on public.chat_messages for select
  using (
    exists (
      select 1 from public.chat_conversations c
      where c.id = conversation_id and c.user_id = auth.uid()
    )
  );

drop policy if exists "Users can create own chat messages" on public.chat_messages;
create policy "Users can create own chat messages"
  on public.chat_messages for insert
  with check (
    exists (
      select 1 from public.chat_conversations c
      where c.id = conversation_id and c.user_id = auth.uid()
    )
  );

drop policy if exists "Users can delete own chat messages" on public.chat_messages;
create policy "Users can delete own chat messages"
  on public.chat_messages for delete
  using (
    exists (
      select 1 from public.chat_conversations c
      where c.id = conversation_id and c.user_id = auth.uid()
    )
  );
