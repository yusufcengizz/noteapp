"use client"

import { useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { ArrowLeft, Trash2, Share2, Loader2, Eye } from "lucide-react"
import Link from "next/link"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { ShareDialog } from "@/components/share-dialog"

const noteSchema = z.object({
  title: z.string().min(1).max(200),
  content: z.string(),
})
type NoteInput = z.infer<typeof noteSchema>

interface NoteEditorProps {
  note: { id: string; title: string; content: string; owner_id: string; updated_at: string }
  isOwner: boolean
  canEdit: boolean
}

export function NoteEditor({ note, isOwner, canEdit }: NoteEditorProps) {
  const router = useRouter()
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)

  const { register, handleSubmit, formState: { isDirty } } = useForm<NoteInput>({
    resolver: zodResolver(noteSchema),
    defaultValues: { title: note.title, content: note.content },
  })

  const onSubmit = useCallback(async (data: NoteInput) => {
    setIsSaving(true)
    const supabase = createClient()
    const { error } = await supabase
      .from("notes")
      .update({ title: data.title, content: data.content, updated_at: new Date().toISOString() })
      .eq("id", note.id)

    if (error) toast.error("Kaydedilemedi.")
    else { toast.success("Kaydedildi."); router.refresh() }
    setIsSaving(false)
  }, [note.id, router])

  async function handleDelete() {
    if (!confirm("Bu notu silmek istediğine emin misin?")) return
    setIsDeleting(true)
    const supabase = createClient()
    const { error } = await supabase.from("notes").delete().eq("id", note.id)
    if (error) { toast.error("Silinemedi."); setIsDeleting(false) }
    else { toast.success("Not silindi."); router.push("/dashboard") }
  }

  return (
    <div className="max-w-2xl mx-auto">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-2 mb-6 flex-wrap">
        <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground hover:text-foreground -ml-2" asChild>
          <Link href="/dashboard">
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Geri</span>
          </Link>
        </Button>

        <div className="flex items-center gap-2">
          {!canEdit && (
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted px-2.5 py-1.5 rounded-full">
              <Eye className="h-3.5 w-3.5" /> Salt Okunur
            </span>
          )}
          {isOwner && (
            <Button
              variant="outline"
              size="sm"
              className="gap-2 border-violet-200 text-violet-700 hover:bg-violet-50"
              onClick={() => setShareOpen(true)}
            >
              <Share2 className="h-3.5 w-3.5" />
              Paylaş
            </Button>
          )}
          {isOwner && (
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-red-600 hover:bg-red-50"
              onClick={handleDelete}
              disabled={isDeleting}
            >
              {isDeleting ? <Loader2 className="animate-spin h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
            </Button>
          )}
          {canEdit && (
            <Button
              size="sm"
              className="bg-violet-600 hover:bg-violet-700"
              onClick={handleSubmit(onSubmit)}
              disabled={isSaving || !isDirty}
            >
              {isSaving && <Loader2 className="animate-spin h-4 w-4" />}
              Kaydet
            </Button>
          )}
        </div>
      </div>

      {/* Editor */}
      <div className="bg-card rounded-xl border shadow-sm overflow-hidden">
        <input
          type="text"
          disabled={!canEdit}
          className="w-full px-6 pt-6 pb-2 text-2xl font-bold bg-transparent border-none outline-none placeholder:text-muted-foreground/50 disabled:cursor-default disabled:opacity-100"
          placeholder="Başlıksız not"
          {...register("title")}
        />
        <textarea
          disabled={!canEdit}
          rows={20}
          className="w-full px-6 py-4 text-sm leading-relaxed bg-transparent border-none outline-none resize-none placeholder:text-muted-foreground/50 disabled:cursor-default disabled:opacity-100"
          placeholder={canEdit ? "Yazmaya başla..." : ""}
          {...register("content")}
        />
      </div>

      {isOwner && (
        <ShareDialog noteId={note.id} open={shareOpen} onOpenChange={setShareOpen} />
      )}
    </div>
  )
}
