'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import { LogOut, Map, Menu, Settings, Trophy, Users, Wrench, X } from 'lucide-react'

interface NavbarProps {
  username: string
  displayName?: string
  avatarUrl?: string | null
  currentLevel?: number
}

const NAV_ITEMS = [
  { id: 'adventure', label: 'Adventure', href: '/adventure', Icon: Map },
  { id: 'workshop', label: 'Workshop', href: '/workshop', Icon: Wrench },
  { id: 'community', label: 'Community', href: '/community', Icon: Users },
] as const

function Avatar({
  label,
  avatarUrl,
  size = 28,
}: {
  label: string
  avatarUrl?: string | null
  size?: number
}) {
  if (avatarUrl) {
    return (
      <Image
        src={avatarUrl}
        alt={label}
        width={size}
        height={size}
        unoptimized
        className="block shrink-0 rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    )
  }

  return (
    <div
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-full border border-[#2DD4BF] bg-[#191F26] font-mono font-bold text-[#2DD4BF]"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }}
    >
      {(label || 'H').charAt(0).toUpperCase()}
    </div>
  )
}

export default function Navbar({
  username,
  displayName,
  avatarUrl,
  currentLevel,
}: NavbarProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const [logoutLoading, setLogoutLoading] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  const isActive = (href: string) => pathname.startsWith(href)
  const label = displayName || username || 'Hero'

  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false)
        menuButtonRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  const handleLogout = async () => {
    setLogoutLoading(true)
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
    } finally {
      setMenuOpen(false)
      router.push('/login')
      router.refresh()
    }
  }

  return (
    <>
      <nav
        aria-label="Navigasi utama"
        className="fixed left-0 right-0 top-0 z-50 flex h-[60px] items-center justify-between border-b border-[#262D37] bg-[#12161B] px-4 md:px-8"
      >
        <Link
          href="/adventure"
          className="flex shrink-0 items-center gap-2.5 rounded-md py-1"
        >
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#2DD4BF] bg-[#191F26] font-mono text-sm font-bold text-[#2DD4BF]"
          >
            S
          </span>
          <span className="font-mono text-base font-bold tracking-[0.12em] text-[#F3F4F6]">
            SIRA
          </span>
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map(({ id, label: navLabel, href, Icon }) => {
            const active = isActive(href)
            return (
              <Link
                key={id}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-1.5 rounded-md border-b-2 px-4 py-1.5 text-sm font-medium transition-colors duration-150 ${
                  active
                    ? 'border-[#2DD4BF] bg-[#191F26] text-[#2DD4BF]'
                    : 'border-transparent text-[#8E99A8] hover:bg-[#191F26] hover:text-[#F3F4F6]'
                }`}
              >
                <Icon size={14} strokeWidth={active ? 2 : 1.75} aria-hidden="true" />
                {navLabel}
              </Link>
            )
          })}
        </div>

        <div className="hidden shrink-0 items-center gap-2 md:flex">
          <Link
            href="/leaderboard"
            aria-label="Leaderboard Global"
            aria-current={isActive('/leaderboard') ? 'page' : undefined}
            className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors duration-150 ${
              isActive('/leaderboard')
                ? 'border-[#F59E0B] bg-[#191F26] text-[#F59E0B]'
                : 'border-[#5E6B7D] text-[#C4CCD6] hover:border-[#F59E0B] hover:bg-[#191F26] hover:text-[#F59E0B]'
            }`}
          >
            <Trophy size={15} strokeWidth={1.75} aria-hidden="true" />
          </Link>

          <Link
            href="/profile"
            aria-current={isActive('/profile') ? 'page' : undefined}
            className={`flex items-center gap-2 rounded-lg border py-1 pl-1.5 pr-2.5 transition-colors duration-150 ${
              isActive('/profile')
                ? 'border-[#2DD4BF] bg-[#191F26] text-[#2DD4BF]'
                : 'border-transparent text-[#C4CCD6] hover:border-[#5E6B7D] hover:bg-[#191F26] hover:text-[#F3F4F6]'
            }`}
          >
            <Avatar label={label} avatarUrl={avatarUrl} size={28} />
            <span className="text-[13px] font-medium">{label}</span>
            {currentLevel !== undefined && (
              <span className="rounded border border-[#2DD4BF66] bg-[#0B0D10] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#2DD4BF]">
                LV{currentLevel}
              </span>
            )}
          </Link>

          <Link
            href="/settings"
            aria-label="Pengaturan Akun"
            aria-current={isActive('/settings') ? 'page' : undefined}
            className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors duration-150 ${
              isActive('/settings')
                ? 'border-[#A78BFA] bg-[#191F26] text-[#A78BFA]'
                : 'border-[#5E6B7D] text-[#C4CCD6] hover:border-[#A78BFA] hover:bg-[#191F26] hover:text-[#A78BFA]'
            }`}
          >
            <Settings size={15} strokeWidth={1.75} aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            disabled={logoutLoading}
            className="flex h-9 items-center gap-1.5 rounded-lg border border-[#5E6B7D] px-3 text-[13px] font-medium text-[#C4CCD6] transition-colors duration-150 hover:border-[#F87171] hover:bg-[#191F26] hover:text-[#F87171] disabled:opacity-50"
          >
            <LogOut size={13} strokeWidth={1.75} aria-hidden="true" />
            {logoutLoading ? 'Keluar...' : 'Keluar'}
          </button>
        </div>

        <button
          ref={menuButtonRef}
          type="button"
          onClick={() => setMenuOpen(v => !v)}
          aria-label={menuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav-drawer"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#5E6B7D] text-[#C4CCD6] hover:bg-[#191F26] hover:text-[#F3F4F6] md:hidden"
        >
          {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
        </button>
      </nav>

      {menuOpen && (
        <div
          id="mobile-nav-drawer"
          aria-label="Menu navigasi mobile"
          className="fixed left-0 right-0 top-[60px] z-40 flex flex-col border-b border-[#262D37] bg-[#12161B] md:hidden"
        >
          <Link
            href="/profile"
            onClick={() => setMenuOpen(false)}
            className="flex min-h-[52px] items-center gap-3 border-b border-[#262D37] px-5 py-3 hover:bg-[#191F26]"
          >
            <Avatar label={label} avatarUrl={avatarUrl} size={32} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-mono text-sm font-semibold text-[#F3F4F6]">{label}</p>
              {currentLevel !== undefined && (
                <p className="text-xs text-[#8E99A8]">Level {currentLevel} · Lihat Profil</p>
              )}
            </div>
          </Link>

          <div className="py-1">
            {NAV_ITEMS.map(({ id, label: navLabel, href, Icon }) => {
              const active = isActive(href)
              return (
                <Link
                  key={id}
                  href={href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[44px] w-full items-center gap-3 border-l-2 px-5 py-2.5 text-sm transition-colors duration-150 ${
                    active
                      ? 'border-[#2DD4BF] bg-[#191F26] font-semibold text-[#2DD4BF]'
                      : 'border-transparent text-[#C4CCD6] hover:bg-[#191F26] hover:text-[#F3F4F6]'
                  }`}
                >
                  <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
                  {navLabel}
                </Link>
              )
            })}

            <Link
              href="/leaderboard"
              onClick={() => setMenuOpen(false)}
              aria-current={isActive('/leaderboard') ? 'page' : undefined}
              className={`flex min-h-[44px] w-full items-center gap-3 border-l-2 px-5 py-2.5 text-sm transition-colors duration-150 ${
                isActive('/leaderboard')
                  ? 'border-[#F59E0B] bg-[#191F26] font-semibold text-[#F59E0B]'
                  : 'border-transparent text-[#C4CCD6] hover:bg-[#191F26] hover:text-[#F3F4F6]'
              }`}
            >
              <Trophy size={16} strokeWidth={1.75} aria-hidden="true" />
              Leaderboard
            </Link>
          </div>

          <div className="border-t border-[#262D37] py-1">
            <Link
              href="/settings"
              onClick={() => setMenuOpen(false)}
              aria-current={isActive('/settings') ? 'page' : undefined}
              className={`flex min-h-[44px] w-full items-center gap-3 border-l-2 px-5 py-2.5 text-sm transition-colors duration-150 ${
                isActive('/settings')
                  ? 'border-[#A78BFA] bg-[#191F26] font-semibold text-[#A78BFA]'
                  : 'border-transparent text-[#C4CCD6] hover:bg-[#191F26] hover:text-[#F3F4F6]'
              }`}
            >
              <Settings size={16} strokeWidth={1.75} aria-hidden="true" />
              Settings
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              disabled={logoutLoading}
              className="flex min-h-[44px] w-full items-center gap-3 px-5 py-2.5 text-left text-sm text-[#F87171] hover:bg-[#191F26] disabled:opacity-50"
            >
              <LogOut size={16} strokeWidth={1.75} aria-hidden="true" />
              {logoutLoading ? 'Keluar...' : 'Keluar'}
            </button>
          </div>
        </div>
      )}
    </>
  )
}
