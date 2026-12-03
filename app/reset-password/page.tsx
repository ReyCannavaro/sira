'use client'

import { useEffect, useId, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AlertCircle, ArrowRight, CheckCircle2, Eye, EyeOff, Loader2, Lock } from 'lucide-react'
import { createSupabaseBrowserClient } from '@/lib/supabase/browser'

export default function ResetPasswordPage() {
  const router = useRouter()
  const passId = useId()
  const confirmId = useId()

  const [checking, setChecking] = useState(true)
  const [hasSession, setHasSession] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  useEffect(() => {
    const sb = createSupabaseBrowserClient()
    sb.auth.getSession().then(({ data }) => {
      setHasSession(!!data.session)
      setChecking(false)
    })

    const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || session) {
        setHasSession(true)
        setChecking(false)
      }
    })

    return () => {
      sub.subscription.unsubscribe()
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password.length < 8) {
      setError('Password baru minimal 8 karakter.')
      return
    }
    if (password !== confirm) {
      setError('Konfirmasi password tidak cocok.')
      return
    }

    setError('')
    setLoading(true)
    try {
      const sb = createSupabaseBrowserClient()
      const { error: updateError } = await sb.auth.updateUser({ password })
      if (updateError) {
        setError(updateError.message || 'Gagal memperbarui password.')
        return
      }
      setDone(true)
      setTimeout(() => router.push('/adventure'), 1200)
    } catch {
      setError('Koneksi gagal. Periksa internet kamu.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0B0D10] px-4 py-8 text-[#F3F4F6]">
      <div className="w-full max-w-[420px] rounded-xl border border-[#262D37] bg-[#12161B] p-6 sm:p-8">
        <header className="mb-6 border-b border-[#262D37] pb-4">
          <h1 className="font-mono text-lg font-bold text-[#F3F4F6]">Atur Password Baru</h1>
          <p className="mt-1 text-xs text-[#C4CCD6]">
            Masukkan password baru untuk akun SIRA kamu.
          </p>
        </header>

        {checking ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 size={22} className="animate-spin text-[#2DD4BF]" aria-label="Memeriksa sesi" />
          </div>
        ) : !hasSession ? (
          <div className="flex flex-col gap-4">
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-[#4C2126] bg-[#1B1113] px-3.5 py-3 text-xs text-[#F87171]"
            >
              <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>Tautan reset password tidak valid atau sudah kedaluwarsa.</span>
            </div>
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#2DD4BF] px-4 font-mono text-xs font-bold text-[#080A0C] hover:bg-[#5EEAD4]"
            >
              Kembali ke Halaman Login
            </Link>
          </div>
        ) : done ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-lg border border-[#1E3D2D] bg-[#0D1C15] px-3.5 py-3 text-xs text-[#34D399]"
          >
            <CheckCircle2 size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>Password berhasil diperbarui. Mengalihkan ke Adventure Map...</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor={passId} className="font-mono text-xs font-semibold text-[#C4CCD6]">
                PASSWORD BARU
              </label>
              <div className="flex min-h-[44px] items-center rounded-lg border border-[#5E6B7D] bg-[#080A0C] focus-within:border-[#2DD4BF]">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center border-r border-[#262D37] text-[#8E99A8]">
                  <Lock size={15} aria-hidden="true" />
                </div>
                <input
                  id={passId}
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
                  autoComplete="new-password"
                  className="min-w-0 flex-1 bg-transparent px-3.5 py-2.5 text-sm text-[#F3F4F6] placeholder:text-[#8E99A8] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(prev => !prev)}
                  aria-label={showPass ? 'Sembunyikan password' : 'Tampilkan password'}
                  className="mr-1 flex h-10 w-10 items-center justify-center rounded-md text-[#8E99A8] hover:text-[#F3F4F6]"
                >
                  {showPass ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={confirmId} className="font-mono text-xs font-semibold text-[#C4CCD6]">
                KONFIRMASI PASSWORD
              </label>
              <div className="flex min-h-[44px] items-center rounded-lg border border-[#5E6B7D] bg-[#080A0C] focus-within:border-[#2DD4BF]">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center border-r border-[#262D37] text-[#8E99A8]">
                  <Lock size={15} aria-hidden="true" />
                </div>
                <input
                  id={confirmId}
                  type={showPass ? 'text' : 'password'}
                  value={confirm}
                  onChange={e => setConfirm(e.target.value)}
                  placeholder="Ulangi password baru"
                  autoComplete="new-password"
                  className="min-w-0 flex-1 bg-transparent px-3.5 py-2.5 text-sm text-[#F3F4F6] placeholder:text-[#8E99A8] focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-[#4C2126] bg-[#1B1113] px-3.5 py-2.5 text-xs text-[#F87171]"
              >
                <AlertCircle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-1 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#2DD4BF] px-4 font-mono text-sm font-bold text-[#080A0C] hover:bg-[#5EEAD4] disabled:cursor-not-allowed disabled:bg-[#191F26] disabled:text-[#8E99A8]"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <span>Simpan Password Baru</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </main>
  )
}
