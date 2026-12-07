-- ============================================================================
-- NEXORA AI — Real-Time Desktop Companion Persistence Migration
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.companion_tasks (
  task_id TEXT PRIMARY KEY,
  owner_id UUID REFERENCES public.owners(owner_id) ON DELETE CASCADE,
  user_input TEXT NOT NULL,
  assistant_reply TEXT,
  tool_used TEXT,
  model_used TEXT,
  status TEXT NOT NULL DEFAULT 'completed',
  steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  citations JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.companion_memory_entries (
  memory_id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_id UUID REFERENCES public.owners(owner_id) ON DELETE CASCADE,
  memory_type TEXT NOT NULL DEFAULT 'fact',
  memory_key TEXT NOT NULL,
  memory_value TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.companion_policies (
  policy_id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_id UUID UNIQUE REFERENCES public.owners(owner_id) ON DELETE CASCADE,
  desktop_control_enabled BOOLEAN NOT NULL DEFAULT true,
  screen_sharing_consented BOOLEAN NOT NULL DEFAULT false,
  browser_automation_enabled BOOLEAN NOT NULL DEFAULT true,
  require_approval_for_sensitive BOOLEAN NOT NULL DEFAULT true,
  allowed_apps JSONB NOT NULL DEFAULT '[]'::jsonb,
  blocked_apps JSONB NOT NULL DEFAULT '[]'::jsonb,
  allowed_domains JSONB NOT NULL DEFAULT '[]'::jsonb,
  blocked_domains JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.companion_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companion_memory_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companion_policies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner manages own companion tasks"
  ON public.companion_tasks FOR ALL
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Owner manages own companion memory"
  ON public.companion_memory_entries FOR ALL
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Owner manages own companion policy"
  ON public.companion_policies FOR ALL
  USING (auth.uid() IS NOT NULL);
