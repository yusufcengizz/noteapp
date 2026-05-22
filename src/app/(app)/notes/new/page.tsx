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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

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
    defaultValues: { title: "Başlıksız not", content: "" },
  })

  async function onSubmit(data: NoteInput) {
    setIsLoading(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push("/login"); return }

    const { data: note, error } = await supabase
      .from("notes")
      .insert({ owner_id: user.id, title: data.title, content: data.content })
      .select("id")
      .single()

    if (error) {
      toast.error("Not oluşturulamadı.")
      setIsLoading(false)
      return
    }

    toast.success("Not oluşturuldu!")
    router.push(`/notes/${note.id}`)
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard"><ArrowLeft className="h-4 w-4" /></Link>
        </Button>
        <h2 className="text-xl font-semibold">Yeni Not</h2>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="title">Başlık</Label>
          <Input id="title" type="text" {...register("title")} />
          {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="content">İçerik</Label>
          <Textarea
            id="content"
            rows={16}
            placeholder="Notunuzu buraya yazın..."
            className="resize-none"
            {...register("content")}
          />
        </div>
        <div className="flex gap-3">
          <Button type="submit" disabled={isLoading}>
            {isLoading && <Loader2 className="animate-spin" />}
            Kaydet
          </Button>
          <Button type="button" variant="outline" asChild>
            <Link href="/dashboard">İptal</Link>
          </Button>
        </div>
      </form>
    </div>
  )
}
