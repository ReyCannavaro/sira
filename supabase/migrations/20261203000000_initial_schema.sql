CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL,
  display_name text NOT NULL,
  avatar_url text,
  hero_class text CHECK (hero_class IN ('logic_warrior', 'web_mage', 'data_ranger')),
  bio text,
  is_public boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_stats (
  user_id uuid PRIMARY KEY REFERENCES public.profiles (id) ON DELETE CASCADE,
  total_exp integer NOT NULL DEFAULT 0,
  current_level integer NOT NULL DEFAULT 1,
  weekly_exp integer NOT NULL DEFAULT 0,
  quests_completed integer NOT NULL DEFAULT 0,
  str_score integer NOT NULL DEFAULT 0,
  int_score integer NOT NULL DEFAULT 0,
  agi_score integer NOT NULL DEFAULT 0,
  current_streak integer NOT NULL DEFAULT 0,
  longest_streak integer NOT NULL DEFAULT 0,
  last_active_date date,
  hints_used_total integer NOT NULL DEFAULT 0,
  clean_code_avg numeric(5, 2) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  description text NOT NULL,
  category text NOT NULL CHECK (category IN ('technical', 'behavioral', 'community')),
  rarity text NOT NULL CHECK (rarity IN ('common', 'rare', 'epic', 'legendary')),
  icon_url text,
  trigger_type text NOT NULL DEFAULT 'stat_check',
  trigger_config jsonb
);

CREATE TABLE IF NOT EXISTS public.regions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  description text,
  learning_path text NOT NULL CHECK (learning_path IN ('web_dev', 'machine_learning', 'computer_science')),
  accent_color text NOT NULL DEFAULT '#2DD4BF',
  order_index integer NOT NULL,
  exp_reward integer NOT NULL DEFAULT 500,
  badge_id uuid REFERENCES public.badges (id) ON DELETE SET NULL,
  is_active boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS public.quests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  region_id uuid NOT NULL REFERENCES public.regions (id) ON DELETE CASCADE,
  slug text NOT NULL,
  title text NOT NULL,
  story_intro text,
  instructions text NOT NULL,
  language text NOT NULL CHECK (language IN ('javascript', 'python')),
  starter_code text,
  expected_output text NOT NULL,
  test_cases jsonb NOT NULL DEFAULT '[]'::jsonb,
  hints jsonb NOT NULL DEFAULT '[]'::jsonb,
  difficulty text NOT NULL CHECK (difficulty IN ('easy', 'normal', 'hard', 'expert')),
  exp_reward integer NOT NULL DEFAULT 100,
  order_index integer NOT NULL,
  prerequisite_quest_id uuid REFERENCES public.quests (id) ON DELETE SET NULL,
  validator_code text,
  is_active boolean NOT NULL DEFAULT true,
  UNIQUE (region_id, slug)
);

CREATE TABLE IF NOT EXISTS public.quest_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  quest_id uuid NOT NULL REFERENCES public.quests (id) ON DELETE CASCADE,
  submitted_code text NOT NULL,
  status text NOT NULL CHECK (status IN ('syntax_error', 'logic_error', 'passed_dirty', 'passed_clean')),
  correctness_score integer,
  efficiency_score integer,
  speed_score integer,
  final_score integer,
  exp_earned integer NOT NULL DEFAULT 0,
  hints_used_count integer NOT NULL DEFAULT 0,
  is_first_pass boolean NOT NULL DEFAULT false,
  execution_output text,
  socratic_feedback text,
  attempt_duration_sec integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  badge_id uuid NOT NULL REFERENCES public.badges (id) ON DELETE CASCADE,
  earned_at timestamptz NOT NULL DEFAULT now(),
  is_featured boolean NOT NULL DEFAULT false,
  UNIQUE (user_id, badge_id)
);

CREATE TABLE IF NOT EXISTS public.communities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  type text NOT NULL CHECK (type IN ('squad', 'school')),
  invite_code text UNIQUE NOT NULL DEFAULT UPPER(SUBSTRING(REPLACE(gen_random_uuid()::text, '-', ''), 1, 8)),
  is_public boolean NOT NULL DEFAULT true,
  focus_topic text,
  member_count integer NOT NULL DEFAULT 0,
  weekly_exp_total integer NOT NULL DEFAULT 0,
  squad_war_rank integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.community_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id uuid NOT NULL REFERENCES public.communities (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('leader', 'member')) DEFAULT 'member',
  joined_at timestamptz NOT NULL DEFAULT now(),
  weekly_exp_contribution integer NOT NULL DEFAULT 0,
  UNIQUE (community_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.streaks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  activity_date date NOT NULL,
  quests_done integer NOT NULL DEFAULT 1,
  exp_earned integer NOT NULL DEFAULT 0,
  UNIQUE (user_id, activity_date)
);

CREATE TABLE IF NOT EXISTS public.workshop_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  html_code text NOT NULL DEFAULT '',
  css_code text NOT NULL DEFAULT '',
  js_code text NOT NULL DEFAULT '',
  is_public boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_username text;
  v_display text;
BEGIN
  v_username := LOWER(REGEXP_REPLACE(
    COALESCE(NEW.raw_user_meta_data ->> 'username', SPLIT_PART(COALESCE(NEW.email, 'hero'), '@', 1)),
    '[^a-z0-9_]',
    '_',
    'g'
  ));
  IF LENGTH(v_username) < 3 THEN
    v_username := 'hero_' || SUBSTRING(REPLACE(NEW.id::text, '-', ''), 1, 6);
  END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE username = v_username) THEN
    v_username := SUBSTRING(v_username, 1, 22) || '_' || SUBSTRING(REPLACE(NEW.id::text, '-', ''), 1, 6);
  END IF;

  v_display := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'display_name'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'full_name'), ''),
    v_username
  );

  INSERT INTO public.profiles (id, username, display_name, avatar_url)
  VALUES (
    NEW.id,
    v_username,
    v_display,
    NEW.raw_user_meta_data ->> 'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_stats (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.regions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quest_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.communities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workshop_projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Profiles readable if public or owner" ON public.profiles
  FOR SELECT USING (is_public = true OR auth.uid() = id);
CREATE POLICY "Profiles updatable by owner" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "User stats readable by authenticated" ON public.user_stats
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Badges readable by all" ON public.badges
  FOR SELECT USING (true);
CREATE POLICY "Regions readable by all" ON public.regions
  FOR SELECT USING (is_active = true);
CREATE POLICY "Quests readable by authenticated" ON public.quests
  FOR SELECT TO authenticated USING (is_active = true);

CREATE POLICY "Attempts managed by owner" ON public.quest_attempts
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "User badges readable by authenticated" ON public.user_badges
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "User badges featured updatable by owner" ON public.user_badges
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Communities readable by authenticated" ON public.communities
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Communities insertable by owner" ON public.communities
  FOR INSERT WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Communities updatable by owner" ON public.communities
  FOR UPDATE USING (auth.uid() = owner_id);

CREATE POLICY "Community members readable by authenticated" ON public.community_members
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Community members joinable by user" ON public.community_members
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Streaks readable by authenticated" ON public.streaks
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Workshop projects readable if public or owner" ON public.workshop_projects
  FOR SELECT USING (is_public = true OR auth.uid() = user_id);
CREATE POLICY "Workshop projects managed by owner" ON public.workshop_projects
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
