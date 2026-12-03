-- Seed data for SIRA Academy: 3 regions, 14 badges, and starter quests.

INSERT INTO public.badges (slug, name, description, category, rarity, trigger_type)
VALUES
  ('first_stone', 'The First Stone', 'Selesaikan quest pertamamu.', 'technical', 'common', 'quests_completed'),
  ('pathfinder', 'Pathfinder', 'Selesaikan 5 quest.', 'technical', 'common', 'quests_completed'),
  ('adventurer', 'Adventurer', 'Selesaikan 10 quest.', 'technical', 'rare', 'quests_completed'),
  ('veteran', 'Veteran', 'Selesaikan 25 quest.', 'technical', 'rare', 'quests_completed'),
  ('quest_master', 'Quest Master', 'Selesaikan 50 quest.', 'technical', 'epic', 'quests_completed'),
  ('spark', 'Spark', 'Pertahankan streak 3 hari.', 'behavioral', 'common', 'longest_streak'),
  ('ignition', 'Ignition', 'Pertahankan streak 7 hari.', 'behavioral', 'rare', 'longest_streak'),
  ('inferno', 'Inferno', 'Pertahankan streak 30 hari.', 'behavioral', 'legendary', 'longest_streak'),
  ('clean_hands', 'Clean Hands', 'Dapatkan passed_clean 3 kali berturut-turut.', 'technical', 'rare', 'clean_code_streak'),
  ('perfectionist', 'Perfectionist', 'Dapatkan passed_clean 10 kali berturut-turut.', 'technical', 'epic', 'clean_code_streak'),
  ('apprentice', 'Apprentice', 'Capai Level 5.', 'behavioral', 'common', 'current_level'),
  ('journeyman', 'Journeyman', 'Capai Level 10.', 'behavioral', 'rare', 'current_level'),
  ('expert', 'Expert', 'Capai Level 25.', 'behavioral', 'epic', 'current_level'),
  ('grandmaster', 'Grandmaster', 'Capai Level 50.', 'behavioral', 'legendary', 'current_level'),
  ('coastal_hero', 'Coastal Hero', 'Selesaikan semua quest Coastal Republic.', 'community', 'epic', 'region_complete'),
  ('data_ranger', 'Data Ranger', 'Selesaikan semua quest Data Highlands.', 'community', 'epic', 'region_complete'),
  ('logic_lord', 'Logic Lord', 'Selesaikan semua quest Logic Citadel.', 'community', 'epic', 'region_complete'),
  ('realm_conqueror', 'Realm Conqueror', 'Selesaikan semua quest di ketiga region.', 'community', 'legendary', 'realm_complete')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.regions (slug, name, description, learning_path, accent_color, order_index, exp_reward)
VALUES
  ('coastal-republic', 'Coastal Republic', 'Jalur Web Development: HTML, CSS, JavaScript, dan DOM.', 'web_dev', '#2DD4BF', 1, 500),
  ('data-highlands', 'Data Highlands', 'Jalur Python, analisis data, dan logika Machine Learning.', 'machine_learning', '#A78BFA', 2, 500),
  ('logic-citadel', 'Logic Citadel', 'Jalur algoritma, struktur data, dan Computer Science.', 'computer_science', '#F59E0B', 3, 500)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.quests (
  region_id, slug, title, story_intro, instructions, language, starter_code, expected_output, test_cases, hints, difficulty, exp_reward, order_index, validator_code
)
SELECT
  r.id,
  'salam-pantai-digital',
  'Salam Pantai Digital',
  'Menara suar Coastal Republic kehilangan sinyal penyambutnya. Bantu nyalakan kembali fungsi penyapa pelaut.',
  'Buat fungsi `sapa(nama)` yang mengembalikan string `"Halo, <nama>!"`.',
  'javascript',
  'function sapa(nama) {\n  // Tulis kodemu di sini\n}',
  'Halo, SIRA!',
  '[{"input":"sapa(\"SIRA\")","expected_output":"Halo, SIRA!"},{"input":"sapa(\"Budi\")","expected_output":"Halo, Budi!"}]'::jsonb,
  '[{"level":1,"text":"Gunakan operator + atau template literal untuk menggabungkan string."},{"level":2,"text":"Pastikan fungsi memakai return, bukan hanya console.log."}]'::jsonb,
  'easy',
  100,
  1,
  $$function validate(code) {
    eval(code);
    if (typeof sapa !== 'function') {
      return { passed: false, results: [{ passed: false, input: 'sapa("SIRA")', actual: 'fungsi sapa tidak ditemukan', expected: 'Halo, SIRA!', error: 'ReferenceError: sapa is not defined' }], score: 0 };
    }
    const cases = [['SIRA', 'Halo, SIRA!'], ['Budi', 'Halo, Budi!']];
    const results = cases.map(([arg, exp]) => {
      const actual = String(sapa(arg) ?? '');
      return { passed: actual === exp, input: 'sapa("' + arg + '")', actual, expected: exp };
    });
    const passed = results.every(r => r.passed);
    return { passed, results, score: passed ? 100 : 0 };
  }$$
FROM public.regions r
WHERE r.slug = 'coastal-republic'
ON CONFLICT (region_id, slug) DO NOTHING;

INSERT INTO public.quests (
  region_id, slug, title, story_intro, instructions, language, starter_code, expected_output, test_cases, hints, difficulty, exp_reward, order_index, validator_code
)
SELECT
  r.id,
  'rata-rata-sensor',
  'Rata-Rata Sensor Gunung',
  'Pos cuaca Data Highlands mengirim daftar suhu mentah. Hitung rata-ratanya dengan Python.',
  'Buat fungsi `rata_rata(data)` yang menerima list angka dan mengembalikan rata-rata aritmetikanya.',
  'python',
  'def rata_rata(data):\n    # Tulis kodemu di sini\n    pass',
  '20.0',
  '[{"input":"rata_rata([10, 20, 30])","expected_output":"20.0"},{"input":"rata_rata([5, 15])","expected_output":"10.0"}]'::jsonb,
  '[{"level":1,"text":"Manfaatkan fungsi bawaan sum() dan len() di Python."},{"level":2,"text":"Jangan lupa menangani kemungkinan list kosong agar tidak membagi dengan nol."}]'::jsonb,
  'easy',
  100,
  1,
  $$def validate(code):
    ns = {}
    exec(code, ns)
    fn = ns.get('rata_rata')
    if not callable(fn):
        return {"passed": False, "results": [{"passed": False, "input": "rata_rata([10, 20, 30])", "actual": "", "expected": "20.0", "error": "NameError: rata_rata is not defined"}], "score": 0}
    cases = [([10, 20, 30], 20.0), ([5, 15], 10.0)]
    results = []
    for arr, exp in cases:
        actual = fn(arr)
        ok = actual is not None and abs(float(actual) - exp) < 1e-6
        results.append({"passed": ok, "input": f"rata_rata({arr})", "actual": str(actual), "expected": str(exp)})
    passed = all(r["passed"] for r in results)
    return {"passed": passed, "results": results, "score": 100 if passed else 0}$$
FROM public.regions r
WHERE r.slug = 'data-highlands'
ON CONFLICT (region_id, slug) DO NOTHING;

INSERT INTO public.quests (
  region_id, slug, title, story_intro, instructions, language, starter_code, expected_output, test_cases, hints, difficulty, exp_reward, order_index, validator_code
)
SELECT
  r.id,
  'gerbang-bilangan-genap',
  'Gerbang Bilangan Genap',
  'Gerbang Logic Citadel hanya terbuka jika kunci angkanya bernilai genap.',
  'Buat fungsi `adalah_genap(angka)` di Python yang mengembalikan `True` jika angka genap dan `False` jika ganjil.',
  'python',
  'def adalah_genap(angka):\n    # Tulis kodemu di sini\n    pass',
  'True',
  '[{"input":"adalah_genap(4)","expected_output":"True"},{"input":"adalah_genap(7)","expected_output":"False"}]'::jsonb,
  '[{"level":1,"text":"Gunakan operator modulo (%) untuk memeriksa sisa pembagian dengan 2."}]'::jsonb,
  'easy',
  100,
  1,
  $$def validate(code):
    ns = {}
    exec(code, ns)
    fn = ns.get('adalah_genap')
    if not callable(fn):
        return {"passed": False, "results": [{"passed": False, "input": "adalah_genap(4)", "actual": "", "expected": "True", "error": "NameError: adalah_genap is not defined"}], "score": 0}
    cases = [(4, True), (7, False), (0, True)]
    results = []
    for val, exp in cases:
        actual = fn(val)
        results.append({"passed": actual is exp, "input": f"adalah_genap({val})", "actual": str(actual), "expected": str(exp)})
    passed = all(r["passed"] for r in results)
    return {"passed": passed, "results": results, "score": 100 if passed else 0}$$
FROM public.regions r
WHERE r.slug = 'logic-citadel'
ON CONFLICT (region_id, slug) DO NOTHING;
