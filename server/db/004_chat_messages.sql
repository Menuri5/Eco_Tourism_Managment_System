-- 004_chat_messages.sql
-- Persistent, user-specific chat history

BEGIN;

CREATE TABLE public.chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES public.profiles(id)
        ON DELETE CASCADE,

    sender TEXT NOT NULL
        CHECK (sender IN ('user', 'bot')),

    message TEXT NOT NULL
        CHECK (length(trim(message)) > 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Improve user-specific chat history retrieval
CREATE INDEX idx_chat_messages_user_created
ON public.chat_messages (user_id, created_at, id);

-- Enable Row Level Security
ALTER TABLE public.chat_messages
ENABLE ROW LEVEL SECURITY;

-- Users can read their own messages
CREATE POLICY chat_messages_select_own
ON public.chat_messages
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Users can insert their own messages
CREATE POLICY chat_messages_insert_own
ON public.chat_messages
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Users can delete their own messages
CREATE POLICY chat_messages_delete_own
ON public.chat_messages
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- Restrict direct table access
REVOKE ALL PRIVILEGES
ON TABLE public.chat_messages
FROM PUBLIC, anon, authenticated, service_role;

-- Allow only required backend operations
GRANT SELECT, INSERT, DELETE
ON TABLE public.chat_messages
TO service_role;

COMMIT;