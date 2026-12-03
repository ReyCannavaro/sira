'use client'

import { useState, useId } from 'react'
import { useRouter } from 'next/navigation'
import {
  User, Mail, Lock, Eye, EyeOff,
  ArrowRight, ArrowLeft, Loader2, AlertCircle, CheckCircle2, Terminal,
} from 'lucide-react'
import { createSupabaseBrowserClient } from '@/lib/supabase/browser'

type Mode = 'login' | 'register' | 'reset'

interface FormState {
  username: string
  email: string
  password: string
  confirm: string
}

interface InputFieldProps {
  label: string
  type: string
  value: string
  onChange: (value: string) => void
  placeholder: string
  Icon: React.ElementType
  autoComplete?: string
  hasError?: boolean
  rightSlot?: React.ReactNode
}

function InputField({
  label,
  type,
  value,
  onChange,
  placeholder,
  Icon,
  autoComplete,
  hasError,
  rightSlot,
}: InputFieldProps) {
  const inputId = useId()

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={inputId}
        className={`font-mono text-xs font-semibold tracking-wider ${
          hasError ? 'text-[#F87171]' : 'text-[#C4CCD6]'
        }`}
      >
        {label}
      </label>
      <div
        className={`flex min-h-[44px] items-center rounded-lg border bg-[#080A0C] transition-colors focus-within:border-[#2DD4BF] ${
          hasError ? 'border-[#F87171]' : 'border-[#5E6B7D]'
        }`}
      >
        <div className="flex h-11 w-11 shrink-0 items-center justify-center border-r border-[#262D37] text-[#8E99A8]">
          <Icon size={15} aria-hidden="true" />
        </div>
        <input
          id={inputId}
          type={type}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={hasError || undefined}
          className="min-w-0 flex-1 bg-transparent px-3.5 py-2.5 text-sm text-[#F3F4F6] placeholder:text-[#8E99A8] focus:outline-none"
        />
        {rightSlot && <div className="pr-1">{rightSlot}</div>}
      </div>
    </div>
  )
}

export default function LoginPage() {
  const router = useRouter()

  const [mode, setMode] = useState<Mode>('login')
  const [form, setForm] = useState<FormState>({
    username: '',
    email: '',
    password: '',
    confirm: '',
  })
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [resetSent, setResetSent] = useState('')
  const [loading, setLoading] = useState(false)

  const setField = (field: keyof FormState) => (value: string) => {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  const validate = (): string | null => {
    if (!form.email.trim()) return 'Email tidak boleh kosong.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return 'Format email tidak valid.'
    if (mode === 'reset') return null
    if (!form.password) return 'Password tidak boleh kosong.'

    if (mode === 'register') {
      if (!form.username.trim()) return 'Username tidak boleh kosong.'
      if (form.username.length < 3) return 'Username minimal 3 karakter.'
      if (!/^[a-z0-9_]{3,30}$/.test(form.username)) {
        return 'Username hanya boleh huruf kecil, angka, dan underscore.'
      }
      if (form.password.length < 8) return 'Password minimal 8 karakter.'
      if (form.password !== form.confirm) return 'Konfirmasi password tidak cocok.'
    }

    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const validationError = validate()
    if (validationError) {
      setError(validationError)
      return
    }

    setError('')
    setResetSent('')
    setLoading(true)

    try {
      if (mode === 'reset') {
        const sb = createSupabaseBrowserClient()
        const { error: resetError } = await sb.auth.resetPasswordForEmail(form.email.trim(), {
          redirectTo: `${window.location.origin}/api/auth/callback?redirect_to=/reset-password`,
        })
        if (resetError) {
          setError(resetError.message || 'Gagal mengirim email reset password.')
          return
        }
        setResetSent('Tautan reset password telah dikirim ke email kamu. Periksa kotak masuk atau folder spam.')
        return
      }

      const res = await fetch(mode === 'login' ? '/api/auth/login' : '/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          mode === 'login'
            ? { email: form.email, password: form.password }
            : {
                email: form.email,
                password: form.password,
                username: form.username,
                display_name: form.username,
              },
        ),
      })

      const data = await res.json()
      if (!res.ok || !data.success) {
        setError(data.error ?? 'Terjadi kesalahan. Coba lagi.')
        return
      }

      router.push(
        mode === 'register'
          ? '/onboarding'
          : data.data?.user?.hero_class
            ? '/adventure'
            : '/onboarding',
      )
    } catch {
      setError('Koneksi gagal. Periksa internet kamu.')
    } finally {
      setLoading(false)
    }
  }

  const switchMode = (nextMode: Mode) => {
    setMode(nextMode)
    setError('')
    setResetSent('')
    setForm({ username: '', email: '', password: '', confirm: '' })
  }

  const lowerError = error.toLowerCase()

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0B0D10] px-4 py-8 text-[#F3F4F6]">
      <div className="w-full max-w-[420px] rounded-xl border border-[#262D37] bg-[#12161B] p-6 sm:p-8">
        <div className="mb-7 text-center">
          <div className="mx-auto mb-3.5 flex h-11 w-11 items-center justify-center rounded-lg border border-[#2DD4BF]/50 bg-[#191F26] text-[#2DD4BF]">
            <Terminal size={20} strokeWidth={2} aria-hidden="true" />
          </div>
          <h1 className="font-mono text-xl font-bold tracking-[0.16em] text-[#F3F4F6]">SIRA</h1>
          <p className="mt-1 text-xs text-[#8E99A8]">Socratic Interactive RPG Academy</p>
        </div>

        {mode === 'reset' ? (
          <div className="mb-5 flex items-center justify-between border-b border-[#262D37] pb-3">
            <span className="font-mono text-xs font-bold text-[#F3F4F6]">RESET PASSWORD</span>
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="inline-flex min-h-[36px] items-center gap-1 font-mono text-xs font-medium text-[#2DD4BF] hover:underline"
            >
              <ArrowLeft size={13} aria-hidden="true" />
              <span>Kembali</span>
            </button>
          </div>
        ) : (
          <div
            role="tablist"
            aria-label="Mode autentikasi"
            className="mb-6 grid grid-cols-2 gap-1 rounded-lg border border-[#262D37] bg-[#080A0C] p-1"
          >
            {(['login', 'register'] as const).map(m => {
              const active = mode === m
              return (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => switchMode(m)}
                  className={`min-h-[44px] rounded-md font-mono text-xs font-semibold tracking-wider transition-colors ${
                    active
                      ? 'border border-[#2DD4BF]/40 bg-[#191F26] text-[#2DD4BF]'
                      : 'border border-transparent text-[#8E99A8] hover:text-[#F3F4F6]'
                  }`}
                >
                  {m === 'login' ? 'MASUK' : 'DAFTAR'}
                </button>
              )
            })}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          {mode === 'register' && (
            <InputField
              label="USERNAME"
              type="text"
              value={form.username}
              onChange={setField('username')}
              placeholder="username_kamu"
              Icon={User}
              autoComplete="username"
              hasError={lowerError.includes('username')}
            />
          )}

          <InputField
            label="EMAIL"
            type="email"
            value={form.email}
            onChange={setField('email')}
            placeholder="kamu@sira.app"
            Icon={Mail}
            autoComplete="email"
            hasError={lowerError.includes('email')}
          />

          {mode !== 'reset' && (
            <InputField
              label="PASSWORD"
              type={showPass ? 'text' : 'password'}
              value={form.password}
              onChange={setField('password')}
              placeholder={mode === 'register' ? 'Minimal 8 karakter' : 'Password'}
              Icon={Lock}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              hasError={lowerError.includes('password') && !lowerError.includes('konfirmasi')}
              rightSlot={
                <button
                  type="button"
                  onClick={() => setShowPass(prev => !prev)}
                  aria-label={showPass ? 'Sembunyikan password' : 'Tampilkan password'}
                  aria-pressed={showPass}
                  className="flex h-10 w-10 items-center justify-center rounded-md text-[#8E99A8] transition-colors hover:text-[#F3F4F6]"
                >
                  {showPass ? (
                    <EyeOff size={16} aria-hidden="true" />
                  ) : (
                    <Eye size={16} aria-hidden="true" />
                  )}
                </button>
              }
            />
          )}

          {mode === 'login' && (
            <div className="-mt-2 flex justify-end">
              <button
                type="button"
                onClick={() => switchMode('reset')}
                className="inline-flex min-h-[36px] items-center text-xs font-medium text-[#C4CCD6] underline-offset-4 hover:text-[#2DD4BF] hover:underline"
              >
                Lupa password?
              </button>
            </div>
          )}

          {mode === 'register' && (
            <InputField
              label="KONFIRMASI PASSWORD"
              type={showPass ? 'text' : 'password'}
              value={form.confirm}
              onChange={setField('confirm')}
              placeholder="Ulangi password"
              Icon={Lock}
              autoComplete="new-password"
              hasError={
                (!!form.confirm && form.password !== form.confirm) ||
                lowerError.includes('konfirmasi')
              }
            />
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-[#4C2126] bg-[#1B1113] px-3.5 py-2.5 text-xs text-[#F87171]"
            >
              <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}

          {resetSent && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-lg border border-[#1E3D2D] bg-[#0D1C15] px-3.5 py-2.5 text-xs text-[#34D399]"
            >
              <CheckCircle2 size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span className="leading-relaxed">{resetSent}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-1 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#2DD4BF] px-4 py-2.5 font-mono text-sm font-bold text-[#080A0C] transition-colors hover:bg-[#5EEAD4] disabled:cursor-not-allowed disabled:bg-[#191F26] disabled:text-[#8E99A8]"
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                <span>Memproses...</span>
              </>
            ) : (
              <>
                <span>
                  {mode === 'login'
                    ? 'Mulai Petualangan'
                    : mode === 'register'
                      ? 'Buat Akun'
                      : 'Kirim Tautan Reset'}
                </span>
                <ArrowRight size={16} strokeWidth={2.25} aria-hidden="true" />
              </>
            )}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#262D37]" />
          <span className="font-mono text-xs text-[#8E99A8]">ATAU</span>
          <div className="h-px flex-1 bg-[#262D37]" />
        </div>

        <a
          href="/api/auth/oauth/google"
          className="flex min-h-[44px] w-full items-center justify-center gap-2.5 rounded-lg border border-[#5E6B7D] bg-[#080A0C] px-4 py-2.5 text-sm font-medium text-[#C4CCD6] transition-colors hover:border-[#2DD4BF] hover:bg-[#191F26] hover:text-[#F3F4F6]"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          <span>Lanjutkan dengan Google</span>
        </a>

        <p className="mt-6 text-center text-xs text-[#8E99A8]">
          {mode === 'login' ? 'Belum punya akun? ' : 'Sudah punya akun? '}
          <button
            type="button"
            onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
            className="inline-flex min-h-[36px] items-center font-semibold text-[#2DD4BF] underline-offset-4 hover:underline"
          >
            {mode === 'login' ? 'Daftar sekarang' : 'Masuk'}
          </button>
        </p>
      </div>
    </main>
  )
}
