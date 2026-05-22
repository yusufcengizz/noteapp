"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { Loader2, ArrowLeft } from "lucide-react"
import Link from "next/link"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"

const noteSchema = z.object({
  title: z.string().min(1, "Başlık gerekli").max(200),
  content: z.string(),
})
type NoteInput = z.infer<typeof noteSchema>

export default function NewNotePage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)

  const { register, handleSubmit, formState: { errors } } = useForm<NoteInput>({
    resolver: zodResolver(noteSchema),
    defaultValues: { title: "", content: "" },
  })

  async function onSubmit(data: NoteInput) {
    setIsLoading(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push("/login"); return }

    await supabase.from("profiles").upsert(
      { id: user.id, email: user.email!, full_name: user.user_metadata?.full_name ?? null },
      { onConflict: "id" }
    )

    const id = crypto.randomUUID()
    const { error } = await supabase
      .from("notes")
      .insert({ id, owner_id: user.id, title: data.title || "Başlıksız not", content: data.content })

    if (error) {
      toast.error(`Hata: ${error.message}`)
      setIsLoading(false)
      return
    }

    toast.success("Not oluşturuldu!")
    router.push(`/notes/${id}`)
  }

  return (
    <div className="max-w-2xl mx-auto">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-2 mb-6">
        <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground -ml-2" asChild>
          <Link href="/dashboard">
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Geri</span>
          </Link>
        </Button>
        <Button
          className="bg-violet-600 hover:bg-violet-700"
          size="sm"
          onClick={handleSubmit(onSubmit)}
          disabled={isLoading}
        >
          {isLoading && <Loader2 className="animate-spin h-4 w-4" />}
          Kaydet
        </Button>
      </div>

      {/* Editor */}
      <div className="bg-card rounded-xl border shadow-sm overflow-hidden">
        <input
          type="text"
          className="w-full px-6 pt-6 pb-2 text-2xl font-bold bg-transparent border-none outline-none placeholder:text-muted-foreground/40"
          placeholder="Başlık..."
          {...register("title")}
        />
        {errors.title && <p className="px-6 text-xs text-destructive">{errors.title.message}</p>}
        <textarea
          rows={20}
          className="w-full px-6 py-4 text-sm leading-relaxed bg-transparent border-none outline-none resize-none placeholder:text-muted-foreground/40"
          placeholder="Yazmaya başla..."
          {...register("content")}
        />
      </div>
    </div>
  )
}
