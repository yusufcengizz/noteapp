"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { Loader2, Trash2, UserPlus, Users } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"

const inviteSchema = z.object({
  email: z.string().email("Geçerli bir e-posta girin"),
  role: z.enum(["viewer", "editor"]),
})
type InviteInput = z.infer<typeof inviteSchema>

interface Collaborator {
  id: string; user_id: string; role: "viewer" | "editor"
  profiles: { email: string; full_name: string | null } | null
}
interface Invitation {
  id: string; invited_email: string; role: "viewer" | "editor"; status: "pending" | "accepted" | "declined"
}

export function ShareDialog({ noteId, open, onOpenChange }: { noteId: string; open: boolean; onOpenChange: (v: boolean) => void }) {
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
      supabase.from("note_collaborators").select("id, user_id, role, profiles(email, full_name)").eq("note_id", noteId),
      supabase.from("note_invitations").select("id, invited_email, role, status").eq("note_id", noteId).eq("status", "pending"),
    ])
    setCollabs((cs ?? []) as unknown as Collaborator[])
    setInvitations((invs ?? []) as unknown as Invitation[])
    setIsLoading(false)
  }

  useEffect(() => { if (open) load() }, [open])

  async function onInvite(data: InviteInput) {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { error } = await supabase.from("note_invitations").insert({
      note_id: noteId, invited_email: data.email.toLowerCase(), invited_by: user.id, role: data.role,
    })
    if (error) {
      toast.error(error.code === "23505" ? "Bu e-posta zaten davet edilmiş." : "Davet gönderilemedi.")
      return
    }
    toast.success("Davet gönderildi!")
    reset()
    load()
  }

  async function removeCollab(collabId: string) {
    const supabase = createClient()
    await supabase.from("note_collaborators").delete().eq("id", collabId)
    toast.success("Erişim kaldırıldı.")
    load()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-4 w-4 text-violet-600" /> Notu Paylaş
          </DialogTitle>
          <DialogDescription>E-posta ile davet edin. Davet uygulama içinde görünür.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onInvite)} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="invite-email">E-posta</Label>
            <Input id="invite-email" type="email" placeholder="ornek@email.com" {...register("email")} />
            {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="invite-role">Rol</Label>
            <select
              id="invite-role"
              className="flex h-9 w-full rounded-lg border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              {...register("role")}
            >
              <option value="viewer">Okuyucu — sadece görüntüler</option>
              <option value="editor">Editör — düzenleyebilir</option>
            </select>
          </div>
          <Button type="submit" className="w-full bg-violet-600 hover:bg-violet-700 gap-2" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="animate-spin h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            Davet Gönder
          </Button>
        </form>

        <Separator />

        {isLoading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="animate-spin h-5 w-5 text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-4">
            {collabs.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Erişimi olanlar</p>
                {collabs.map((c) => (
                  <div key={c.id} className="flex items-center justify-between gap-2 bg-muted/40 rounded-lg px-3 py-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{c.profiles?.full_name ?? c.profiles?.email}</p>
                      <p className="text-xs text-muted-foreground truncate">{c.profiles?.email}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${c.role === "editor" ? "bg-violet-100 text-violet-700" : "bg-muted text-muted-foreground"}`}>
                        {c.role === "editor" ? "Editör" : "Okuyucu"}
                      </span>
                      <button onClick={() => removeCollab(c.id)} className="text-muted-foreground hover:text-red-600 transition-colors p-1">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {invitations.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Bekleyen davetler</p>
                {invitations.map((inv) => (
                  <div key={inv.id} className="flex items-center justify-between gap-2 bg-muted/40 rounded-lg px-3 py-2">
                    <p className="text-sm truncate">{inv.invited_email}</p>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 shrink-0">
                      Bekliyor
                    </span>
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
