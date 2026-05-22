"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { Loader2, Trash2, UserPlus } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"

const inviteSchema = z.object({
  email: z.string().email("Geçerli bir e-posta girin"),
  role: z.enum(["viewer", "editor"]),
})

type InviteInput = z.infer<typeof inviteSchema>

interface Collaborator {
  id: string
  user_id: string
  role: "viewer" | "editor"
  profiles: { email: string; full_name: string | null } | null
}

interface Invitation {
  id: string
  invited_email: string
  role: "viewer" | "editor"
  status: "pending" | "accepted" | "declined"
}

interface ShareDialogProps {
  noteId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ShareDialog({ noteId, open, onOpenChange }: ShareDialogProps) {
  const [collabs, setCollabs] = useState<Collaborator[]>([])
  const [invitations, setInvitations] = useState<Invitation[]>([])
  const [isLoading, setIsLoading] = useState(false)

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<InviteInput>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { role: "viewer" },
  })

  async function load() {
    setIsLoading(true)
    const supabase = createClient()

    const [{ data: cs }, { data: invs }] = await Promise.all([
      supabase
        .from("note_collaborators")
        .select("id, user_id, role, profiles(email, full_name)")
        .eq("note_id", noteId),
      supabase
        .from("note_invitations")
        .select("id, invited_email, role, status")
        .eq("note_id", noteId)
        .eq("status", "pending"),
    ])

    setCollabs((cs ?? []) as unknown as Collaborator[])
    setInvitations((invs ?? []) as unknown as Invitation[])
    setIsLoading(false)
  }

  useEffect(() => {
    if (open) load()
  }, [open, noteId])

  async function onInvite(data: InviteInput) {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { error } = await supabase.from("note_invitations").insert({
      note_id: noteId,
      invited_email: data.email.toLowerCase(),
      invited_by: user.id,
      role: data.role,
    })

    if (error) {
      if (error.code === "23505") {
        toast.error("Bu e-posta zaten davet edilmiş.")
      } else {
        toast.error("Davet gönderilemedi.")
      }
      return
    }

    toast.success("Davet gönderildi.")
    reset()
    load()
  }

  async function removeCollab(collabId: string) {
    const supabase = createClient()
    await supabase.from("note_collaborators").delete().eq("id", collabId)
    toast.success("Paylaşım kaldırıldı.")
    load()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Notu Paylaş</DialogTitle>
          <DialogDescription>E-posta ile davet edin. Davet, uygulama içinde görünür.</DialogDescription>
        </DialogHeader>

        {/* Davet Formu */}
        <form onSubmit={handleSubmit(onInvite)} className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="invite-email">E-posta</Label>
            <Input id="invite-email" type="email" placeholder="ornek@email.com" {...register("email")} />
            {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
          </div>
          <div className="space-y-1">
            <Label htmlFor="invite-role">Rol</Label>
            <select
              id="invite-role"
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              {...register("role")}
            >
              <option value="viewer">Okuyucu</option>
              <option value="editor">Editör</option>
            </select>
          </div>
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="animate-spin h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            Davet Gönder
          </Button>
        </form>

        <Separator />

        {/* Mevcut Collaborators */}
        {isLoading ? (
          <div className="flex justify-center py-4"><Loader2 className="animate-spin h-5 w-5 text-muted-foreground" /></div>
        ) : (
          <div className="space-y-3">
            {collabs.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Erişimi Olanlar</p>
                {collabs.map((c) => (
                  <div key={c.id} className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm truncate">{c.profiles?.full_name ?? c.profiles?.email}</p>
                      <p className="text-xs text-muted-foreground truncate">{c.profiles?.email}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant="secondary">{c.role === "editor" ? "Editör" : "Okuyucu"}</Badge>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:text-destructive"
                        onClick={() => removeCollab(c.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {invitations.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Bekleyen Davetler</p>
                {invitations.map((inv) => (
                  <div key={inv.id} className="flex items-center justify-between gap-2">
                    <p className="text-sm truncate">{inv.invited_email}</p>
                    <Badge variant="outline">{inv.role === "editor" ? "Editör" : "Okuyucu"}</Badge>
                  </div>
                ))}
              </div>
            )}

            {collabs.length === 0 && invitations.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-2">Henüz kimseyle paylaşılmadı.</p>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
