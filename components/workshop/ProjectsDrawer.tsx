'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { FolderOpen, Globe, Loader2, Lock, Trash2, X } from 'lucide-react'

interface ProjectSummary {
  id: string
  title: string
  description: string | null
  is_public: boolean
  updated_at: string
}

interface ProjectsDrawerProps {
  onLoad: (p: { id: string; title: string; html: string; css: string; js: string }) => void
  onClose: () => void
  currentId: string | null
}

export function ProjectsDrawer({ onLoad, onClose, currentId }: ProjectsDrawerProps) {
  const [projects, setProjects] = useState<ProjectSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [deleting, setDeleting] = useState<string | null>(null)

  const fetchProjects = useCallback(async () => {
    try {
      const r = await fetch('/api/workshop/projects')
      const d = await r.json()
      if (!d.success) {
        setErrorMsg(d.error ?? 'Gagal memuat daftar project.')
      } else {
        setProjects(d.data ?? [])
      }
    } catch {
      setErrorMsg('Koneksi gagal saat memuat project.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchProjects()
  }, [fetchProjects])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const handleLoad = async (id: string, title: string) => {
    const res = await fetch(`/api/workshop/projects/${id}`)
    const data = await res.json()
    if (data.success) {
      onLoad({
        id,
        title,
        html: data.data.html_code,
        css: data.data.css_code,
        js: data.data.js_code,
      })
    }
  }

  const handleDelete = async (id: string) => {
    setDeleting(id)
    await fetch(`/api/workshop/projects/${id}`, { method: 'DELETE' })
    setProjects(prev => prev.filter(p => p.id !== id))
    setDeleting(null)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="projects-drawer-title"
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className="flex h-full w-full max-w-[340px] flex-col border-l border-[#262D37] bg-[#12161B]">
        <div className="flex items-center justify-between border-b border-[#262D37] px-5 py-4">
          <div className="flex items-center gap-2">
            <FolderOpen size={15} className="text-[#2DD4BF]" aria-hidden="true" />
            <h2 id="projects-drawer-title" className="font-mono text-sm font-bold text-[#F3F4F6]">
              Project Saya
            </h2>
          </div>
          <button
            type="button"
            aria-label="Tutup daftar project"
            onClick={onClose}
            className="cursor-pointer rounded p-1 text-[#8E99A8] hover:text-[#F3F4F6]"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 size={20} className="animate-spin text-[#2DD4BF]" aria-hidden="true" />
            </div>
          ) : errorMsg ? (
            <div className="rounded-lg border border-[#4C2126] bg-[#1B1113] p-4 text-center">
              <p className="mb-2.5 text-xs text-[#F87171]">{errorMsg}</p>
              <button
                type="button"
                onClick={() => {
                  setLoading(true)
                  setErrorMsg('')
                  void fetchProjects()
                }}
                className="cursor-pointer rounded-md border border-[#5E6B7D] px-3 py-1.5 text-xs font-semibold text-[#F3F4F6]"
              >
                Coba Lagi
              </button>
            </div>
          ) : projects.length === 0 ? (
            <div className="px-5 py-10 text-center text-[#8E99A8]">
              <FolderOpen size={30} strokeWidth={1.25} className="mx-auto mb-3 opacity-60" aria-hidden="true" />
              <p className="text-sm">Belum ada project tersimpan.</p>
            </div>
          ) : (
            projects.map(p => (
              <div
                key={p.id}
                className="mb-1.5 flex items-center gap-2.5 rounded-lg border px-3 py-2.5"
                style={{
                  background: currentId === p.id ? '#191F26' : '#0B0D10',
                  borderColor: currentId === p.id ? '#2DD4BF66' : '#262D37',
                }}
              >
                <button
                  type="button"
                  onClick={() => handleLoad(p.id, p.title)}
                  className="min-w-0 flex-1 cursor-pointer text-left"
                >
                  <div className="flex items-center gap-1.5">
                    <span className="truncate font-mono text-xs font-semibold text-[#F3F4F6]">
                      {p.title}
                    </span>
                    {p.is_public ? (
                      <Globe size={11} className="shrink-0 text-[#34D399]" aria-label="Publik" />
                    ) : (
                      <Lock size={11} className="shrink-0 text-[#8E99A8]" aria-label="Privat" />
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#8E99A8]">
                    {new Date(p.updated_at).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(p.id)}
                  disabled={deleting === p.id}
                  aria-label={`Hapus project ${p.title}`}
                  className="shrink-0 cursor-pointer rounded p-1 text-[#8E99A8] hover:text-[#F87171] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {deleting === p.id ? (
                    <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Trash2 size={13} aria-hidden="true" />
                  )}
                </button>
              </div>
            ))
          )}
        </div>

        <div className="border-t border-[#262D37] px-4 py-3 text-center text-[11px] text-[#8E99A8]">
          {projects.length}/20 project tersimpan
        </div>
      </div>
    </div>
  )
}
