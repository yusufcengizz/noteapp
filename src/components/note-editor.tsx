"use client"

import { useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { ArrowLeft, Trash2, Share2, Loader2, Lock } from "lucide-react"
import Link from "next/link"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { ShareDialog } from "@/components/share-dialog"

const noteSchema = z.object({
  title: z.string().min(1, "Başlık gerekli").max(200),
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

  const { register, handleSubmit, formState: { errors, isDirty } } = useForm<NoteInput>({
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

    if (error) {
      toast.error("Kaydedilemedi.")
    } else {
      toast.success("Kaydedildi.")
      router.refresh()
    }
    setIsSaving(false)
  }, [note.id, router])

  async function handleDelete() {
    if (!confirm("Bu notu silmek istediğinize emin misiniz?")) return
    setIsDeleting(true)
    const supabase = createClient()
    const { error } = await supabase.from("notes").delete().eq("id", note.id)

    if (error) {
      toast.error("Silinemedi.")
      setIsDeleting(false)
    } else {
      toast.success("Not silindi.")
      router.push("/dashboard")
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard"><ArrowLeft className="h-4 w-4" /></Link>
        </Button>

        <div className="flex items-center gap-2 ml-auto">
          {!canEdit && (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Lock className="h-3 w-3" /> Salt Okunur
            </span>
          )}
          {isOwner && (
            <Button variant="outline" size="sm" onClick={() => setShareOpen(true)}>
              <Share2 className="h-4 w-4" />
              Paylaş
            </Button>
          )}
          {isOwner && (
            <Button variant="destructive" size="sm" onClick={handleDelete} disabled={isDeleting}>
              {isDeleting ? <Loader2 className="animate-spin h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
            </Button>
          )}
          {canEdit && (
            <Button size="sm" onClick={handleSubmit(onSubmit)} disabled={isSaving || !isDirty}>
              {isSaving && <Loader2 className="animate-spin h-4 w-4" />}
              Kaydet
            </Button>
          )}
        </div>
      </div>

      <form className="space-y-4">
        <div>
          <Input
            type="text"
            className="text-xl font-semibold border-0 border-b rounded-none px-0 h-auto focus-visible:ring-0 focus-visible:ring-offset-0"
            disabled={!canEdit}
            {...register("title")}
          />
          {errors.title && <p className="text-sm text-destructive mt-1">{errors.title.message}</p>}
        </div>
        <Textarea
          rows={20}
          className="resize-none border-0 rounded-none px-0 focus-visible:ring-0 focus-visible:ring-offset-0"
          placeholder={canEdit ? "Notunuzu buraya yazın..." : ""}
          disabled={!canEdit}
          {...register("content")}
        />
      </form>

      {isOwner && (
        <ShareDialog
          noteId={note.id}
          open={shareOpen}
          onOpenChange={setShareOpen}
        />
      )}
    </div>
  )
}
