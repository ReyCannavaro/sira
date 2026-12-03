'use client'

import React, { useEffect, useState } from 'react'
import { AlertCircle, Loader2, Save } from 'lucide-react'

interface SaveProjectModalProps {
  html: string
  css: string
  js: string
  currentProject: { id: string; title: string } | null
  onClose: () => void
  onSaved: (project: { id: string; title: string }) => void
}

export function SaveProjectModal({
  html,
  css,
  js,
  currentProject,
  onClose,
  onSaved,
}: SaveProjectModalProps) {
  const [title, setTitle] = useState(currentProject?.title ?? '')
  const [desc, setDesc] = useState('')
  const [isPublic, setIsPublic] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const isUpdate = Boolean(currentProject)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const handleSave = async () => {
    if (!title.trim()) {
      setError('Judul project wajib diisi')
      return
    }
    setLoading(true)
    setError('')
    try {
      const res = isUpdate && currentProject
        ? await fetch(`/api/workshop/projects/${currentProject.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title: title.trim(), html, css, js }),
          })
        : await fetch('/api/workshop/projects', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: title.trim(),
              description: desc.trim() || undefined,
              html,
              css,
              js,
              is_public: isPublic,
            }),
          })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setError(data.error ?? 'Gagal menyimpan')
        return
      }
      onSaved({ id: isUpdate && currentProject ? currentProject.id : data.data?.id, title: title.trim() })
    } catch {
      setError('Koneksi gagal')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-project-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-6 backdrop-blur-sm"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-[440px] rounded-xl border border-[#262D37] bg-[#12161B] p-6">
        <div className="mb-5 flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2DD4BF55] bg-[#191F26]">
            <Save size={14} className="text-[#2DD4BF]" aria-hidden="true" />
          </div>
          <h2 id="save-project-title" className="font-mono text-base font-bold text-[#F3F4F6]">
            {isUpdate ? 'Update Project' : 'Simpan Project'}
          </h2>
        </div>

        <div className="mb-3.5">
          <label htmlFor="project-title-input" className="mb-1.5 block text-xs font-semibold text-[#C4CCD6]">
            Judul *
          </label>
          <input
            id="project-title-input"
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="Nama projectmu..."
            maxLength={80}
            autoFocus
            onKeyDown={e => e.key === 'Enter' && handleSave()}
            className="w-full rounded-lg border border-[#5E6B7D] bg-[#080A0C] px-3 py-2.5 text-sm text-[#F3F4F6] placeholder-[#8E99A8]"
          />
        </div>

        {!isUpdate && (
          <>
            <div className="mb-3.5">
              <label htmlFor="project-desc-input" className="mb-1.5 block text-xs font-semibold text-[#C4CCD6]">
                Deskripsi
              </label>
              <input
                id="project-desc-input"
                value={desc}
                onChange={e => setDesc(e.target.value)}
                placeholder="Opsional..."
                maxLength={160}
                className="w-full rounded-lg border border-[#5E6B7D] bg-[#080A0C] px-3 py-2.5 text-sm text-[#F3F4F6] placeholder-[#8E99A8]"
              />
            </div>

            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-sm text-[#F3F4F6]">Project Publik</p>
                <p className="text-xs text-[#8E99A8]">Bisa dilihat pengguna lain</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isPublic}
                aria-label="Jadikan project publik"
                onClick={() => setIsPublic(v => !v)}
                className="relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors"
                style={{ background: isPublic ? '#2DD4BF' : '#262D37' }}
              >
                <span
                  className="absolute top-0.5 h-5 w-5 rounded-full bg-[#F3F4F6] transition-all"
                  style={{ left: isPublic ? 22 : 2 }}
                />
              </button>
            </div>
          </>
        )}

        {error && (
          <div className="mb-3.5 flex items-center gap-2 rounded-lg border border-[#4C2126] bg-[#1B1113] px-3 py-2 text-xs text-[#F87171]">
            <AlertCircle size={13} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 cursor-pointer rounded-lg border border-[#5E6B7D] py-2.5 text-sm text-[#C4CCD6] hover:bg-[#191F26]"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={loading}
            className="flex flex-[2] cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#2DD4BF] py-2.5 font-mono text-sm font-bold text-[#080A0C] disabled:cursor-not-allowed disabled:bg-[#262D37] disabled:text-[#8E99A8]"
          >
            {loading ? (
              <>
                <Loader2 size={13} className="animate-spin" aria-hidden="true" /> Menyimpan...
              </>
            ) : (
              <>
                <Save size={13} aria-hidden="true" /> {isUpdate ? 'Update' : 'Simpan'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
