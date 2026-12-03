-- Atomic RPCs, indexes, and weekly reset logic for SIRA Academy.
-- Apply via Supabase SQL Editor or `supabase db push`.

CREATE INDEX IF NOT EXISTS idx_quest_attempts_user_quest_status
  ON public.quest_attempts (user_id, quest_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_streaks_user_date
  ON public.streaks (user_id, activity_date DESC);

CREATE INDEX IF NOT EXISTS idx_user_stats_total_exp
  ON public.user_stats (total_exp DESC);

CREATE OR REPLACE FUNCTION public.record_quest_completion(
  p_user_id uuid,
  p_exp_earned integer,
  p_is_first_pass boolean,
  p_clean_code_score integer,
  p_speed_score integer,
  p_hints_used integer,
  p_learning_path text DEFAULT 'web_dev'
)
RETURNS TABLE (
  new_total_exp integer,
  new_level integer,
  old_level integer,
  leveled_up boolean,
  current_streak integer,
  longest_streak integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_today date := (now() AT TIME ZONE 'UTC')::date;
  v_old_total integer := 0;
  v_old_level integer := 1;
  v_old_weekly integer := 0;
  v_old_quests integer := 0;
  v_old_avg numeric := 0;
  v_old_hints integer := 0;
  v_old_longest integer := 0;
  v_old_str integer := 0;
  v_old_int integer := 0;
  v_old_agi integer := 0;
  v_new_total integer;
  v_new_level integer;
  v_new_quests integer;
  v_new_avg numeric;
  v_streak integer := 0;
  v_check_date date := v_today;
  v_has_day boolean;
  v_new_longest integer;
  v_str_gain integer := 0;
  v_int_gain integer := 0;
  v_agi_gain integer := 0;
BEGIN
  INSERT INTO public.user_stats (user_id)
  VALUES (p_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT
    COALESCE(total_exp, 0),
    COALESCE(current_level, 1),
    COALESCE(weekly_exp, 0),
    COALESCE(quests_completed, 0),
    COALESCE(clean_code_avg, 0),
    COALESCE(hints_used_total, 0),
    COALESCE(longest_streak, 0),
    COALESCE(str_score, 0),
    COALESCE(int_score, 0),
    COALESCE(agi_score, 0)
  INTO
    v_old_total, v_old_level, v_old_weekly, v_old_quests,
    v_old_avg, v_old_hints, v_old_longest, v_old_str, v_old_int, v_old_agi
  FROM public.user_stats
  WHERE user_id = p_user_id
  FOR UPDATE;

  v_new_total := v_old_total + GREATEST(p_exp_earned, 0);
  v_new_level := FLOOR(1 + SQRT(GREATEST(v_new_total, 0)::numeric / 500.0))::integer;
  v_new_quests := CASE WHEN p_is_first_pass THEN v_old_quests + 1 ELSE v_old_quests END;

  IF p_is_first_pass THEN
    v_new_avg := ROUND(
      (((v_old_avg * GREATEST(v_new_quests - 1, 0)) + p_clean_code_score)::numeric / GREATEST(v_new_quests, 1)),
      2
    );
  ELSE
    v_new_avg := v_old_avg;
  END IF;

  IF p_is_first_pass THEN
    IF p_learning_path = 'computer_science' THEN
      v_str_gain := 10;
    ELSIF p_learning_path = 'machine_learning' THEN
      v_int_gain := 10;
    ELSE
      v_agi_gain := 10;
    END IF;

    IF p_clean_code_score >= 80 THEN
      v_int_gain := v_int_gain + 3;
    END IF;
    IF p_speed_score >= 80 THEN
      v_agi_gain := v_agi_gain + 3;
    END IF;
  END IF;

  INSERT INTO public.streaks (user_id, activity_date, quests_done, exp_earned)
  VALUES (p_user_id, v_today, 1, GREATEST(p_exp_earned, 0))
  ON CONFLICT (user_id, activity_date) DO UPDATE
    SET quests_done = public.streaks.quests_done + (CASE WHEN p_is_first_pass THEN 1 ELSE 0 END),
        exp_earned = public.streaks.exp_earned + GREATEST(p_exp_earned, 0);

  LOOP
    SELECT EXISTS (
      SELECT 1 FROM public.streaks
      WHERE user_id = p_user_id AND activity_date = v_check_date
    ) INTO v_has_day;

    EXIT WHEN NOT v_has_day OR v_streak >= 365;
    v_streak := v_streak + 1;
    v_check_date := v_check_date - 1;
  END LOOP;

  v_new_longest := GREATEST(v_old_longest, v_streak);

  UPDATE public.user_stats
  SET
    total_exp = v_new_total,
    current_level = v_new_level,
    weekly_exp = v_old_weekly + GREATEST(p_exp_earned, 0),
    quests_completed = v_new_quests,
    clean_code_avg = v_new_avg,
    hints_used_total = v_old_hints + GREATEST(p_hints_used, 0),
    last_active_date = v_today,
    current_streak = v_streak,
    longest_streak = v_new_longest,
    str_score = v_old_str + v_str_gain,
    int_score = v_old_int + v_int_gain,
    agi_score = v_old_agi + v_agi_gain
  WHERE user_id = p_user_id;

  IF p_exp_earned > 0 THEN
    UPDATE public.community_members
    SET weekly_exp_contribution = COALESCE(weekly_exp_contribution, 0) + p_exp_earned
    WHERE user_id = p_user_id;

    UPDATE public.communities c
    SET weekly_exp_total = COALESCE(c.weekly_exp_total, 0) + p_exp_earned
    FROM public.community_members cm
    WHERE cm.community_id = c.id AND cm.user_id = p_user_id;
  END IF;

  RETURN QUERY
  SELECT
    v_new_total,
    v_new_level,
    v_old_level,
    (v_new_level > v_old_level),
    v_streak,
    v_new_longest;
END;
$$;

CREATE OR REPLACE FUNCTION public.join_community_atomic(
  p_user_id uuid,
  p_invite_code text
)
RETURNS TABLE (
  status text,
  community_id uuid,
  community_name text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_comm_id uuid;
  v_comm_name text;
  v_exists boolean;
BEGIN
  SELECT id, name
  INTO v_comm_id, v_comm_name
  FROM public.communities
  WHERE invite_code = UPPER(TRIM(p_invite_code))
  FOR UPDATE;

  IF v_comm_id IS NULL THEN
    RETURN QUERY SELECT 'invalid_code'::text, NULL::uuid, NULL::text;
    RETURN;
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.community_members cm
    WHERE cm.community_id = v_comm_id AND cm.user_id = p_user_id
  ) INTO v_exists;

  IF v_exists THEN
    RETURN QUERY SELECT 'already_member'::text, v_comm_id, v_comm_name;
    RETURN;
  END IF;

  INSERT INTO public.community_members (community_id, user_id, role)
  VALUES (v_comm_id, p_user_id, 'member');

  UPDATE public.communities
  SET member_count = COALESCE(member_count, 0) + 1
  WHERE id = v_comm_id;

  RETURN QUERY SELECT 'joined'::text, v_comm_id, v_comm_name;
END;
$$;

CREATE OR REPLACE FUNCTION public.reset_weekly_exp_and_rank()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  WITH ranked AS (
    SELECT
      id,
      DENSE_RANK() OVER (ORDER BY COALESCE(weekly_exp_total, 0) DESC) AS new_rank
    FROM public.communities
    WHERE type = 'squad'
  )
  UPDATE public.communities c
  SET
    squad_war_rank = CASE WHEN COALESCE(c.weekly_exp_total, 0) > 0 THEN r.new_rank ELSE NULL END,
    weekly_exp_total = 0
  FROM ranked r
  WHERE c.id = r.id;

  UPDATE public.communities
  SET weekly_exp_total = 0
  WHERE type <> 'squad';

  UPDATE public.community_members
  SET weekly_exp_contribution = 0;

  UPDATE public.user_stats
  SET weekly_exp = 0;
END;
$$;
