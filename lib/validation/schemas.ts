import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email wajib diisi').email('Format email tidak valid'),
  password: z.string().min(1, 'Password wajib diisi'),
})

export const registerSchema = z.object({
  email: z.string().trim().min(1, 'Email wajib diisi').email('Format email tidak valid'),
  password: z.string().min(8, 'Password minimal 8 karakter').max(128, 'Password terlalu panjang'),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9_]{3,30}$/,
      'Username hanya boleh huruf kecil, angka, dan underscore (3-30 karakter)'
    ),
  display_name: z.string().trim().min(1, 'Nama tampilan wajib diisi').max(60, 'Nama tampilan maksimal 60 karakter'),
})

export const questExecuteSchema = z.object({
  code: z.string().min(1, 'code wajib diisi').max(50_000, 'Kode melebihi batas maksimal 50.000 karakter'),
  language: z.enum(['javascript', 'python']).default('javascript'),
  input: z.string().max(10_000).optional().default(''),
  test_cases: z
    .array(
      z.object({
        input: z.string().max(5_000).default(''),
        expected_output: z.string().max(5_000).default(''),
      })
    )
    .max(20)
    .optional()
    .default([]),
})

export const questSubmitSchema = z.object({
  quest_id: z.string().trim().min(1, 'quest_id wajib diisi'),
  submitted_code: z.string().min(1, 'submitted_code wajib diisi').max(50_000, 'Kode melebihi batas maksimal 50.000 karakter'),
  hints_used_count: z.number().int().min(0).max(20).optional().default(0),
  duration_sec: z.number().int().min(0).max(86_400).optional().default(0),
})

export const createCommunitySchema = z.object({
  name: z.string().trim().min(1, 'Nama komunitas wajib diisi').max(60, 'Nama komunitas maksimal 60 karakter'),
  type: z.enum(['squad', 'school'], { message: 'Tipe komunitas tidak valid' }),
  description: z.string().trim().max(200, 'Deskripsi maksimal 200 karakter').optional(),
  is_public: z.boolean().optional(),
  focus_topic: z.string().trim().max(50, 'Topik fokus maksimal 50 karakter').optional(),
})

export const joinCommunitySchema = z.object({
  invite_code: z.string().trim().min(1, 'Kode undangan wajib diisi').max(32, 'Kode undangan terlalu panjang'),
})

export const createWorkshopProjectSchema = z.object({
  title: z.string().trim().min(1, 'Judul project wajib diisi').max(80, 'Judul maksimal 80 karakter'),
  description: z.string().trim().max(160, 'Deskripsi maksimal 160 karakter').optional(),
  html: z.string().max(100_000, 'HTML terlalu besar'),
  css: z.string().max(100_000, 'CSS terlalu besar'),
  js: z.string().max(100_000, 'JS terlalu besar'),
  is_public: z.boolean().optional().default(false),
})

export const updateWorkshopProjectSchema = z.object({
  title: z.string().trim().min(1, 'Judul project tidak boleh kosong').max(80, 'Judul maksimal 80 karakter').optional(),
  description: z.string().trim().max(160, 'Deskripsi maksimal 160 karakter').nullable().optional(),
  html: z.string().max(100_000, 'HTML terlalu besar').optional(),
  css: z.string().max(100_000, 'CSS terlalu besar').optional(),
  js: z.string().max(100_000, 'JS terlalu besar').optional(),
  is_public: z.boolean().optional(),
})

export const updateProfileSchema = z.object({
  display_name: z.string().trim().min(1, 'Display name tidak boleh kosong').max(60, 'Display name maksimal 60 karakter').optional(),
  bio: z.string().trim().max(280, 'Bio maksimal 280 karakter').nullable().optional(),
  avatar_url: z.string().url('URL avatar tidak valid').nullable().optional(),
  is_public: z.boolean().optional(),
})

export const heroClassSchema = z.object({
  hero_class: z.enum(['logic_warrior', 'web_mage', 'data_ranger'], {
    message: 'Hero class tidak valid',
  }),
})

export const featuredBadgeSchema = z.object({
  user_badge_id: z.string().trim().min(1, 'user_badge_id wajib diisi'),
  is_featured: z.boolean(),
})
