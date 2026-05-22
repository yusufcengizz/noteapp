"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Check, X, FileText, Loader2 } from "lucide-react"
import { formatDistanceToNow } from "date-fns"
import { tr } from "date-fns/locale"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

export interface Invitation {
  id: string
  role: "viewer" | "editor"
  status: "pending" | "accepted" | "declined"
  created_at: string
  notes: { id: string; title: string } | null
  profiles: { email: string; full_name: string | null } | null
}

interface InvitationListProps {
  invitations: Invitation[]
}

export function InvitationList({ invitations: initial }: InvitationListProps) {
  const router = useRouter()
  const [invitations, setInvitations] = useState(initial)
  const [loading, setLoading] = useState<Record<string, "accepting" | "declining">>({})

  async function handleAccept(id: string) {
    setLoading((p) => ({ ...p, [id]: "accepting" }))
    const supabase = createClient()

    // accept_invitation RPC: daveti accepted yapar + note_collaborators ekler
    const { error } = await supabase.rpc("accept_invitation", { _invitation_id: id })

    if (error) {
      toast.error("Davet kabul edilemedi.")
    } else {
      toast.success("Davet kabul edildi! Nota erişebilirsiniz.")
      setInvitations((p) => p.filter((i) => i.id !== id))
      router.refresh()
    }
    setLoading((p) => { const n = { ...p }; delete n[id]; return n })
  }

  async function handleDecline(id: string) {
    setLoading((p) => ({ ...p, [id]: "declining" }))
    const supabase = createClient()

    const { error } = await supabase
      .from("note_invitations")
      .update({ status: "declined" })
      .eq("id", id)

    if (error) {
      toast.error("Davet reddedilemedi.")
    } else {
      toast("Davet reddedildi.")
      setInvitations((p) => p.filter((i) => i.id !== id))
    }
    setLoading((p) => { const n = { ...p }; delete n[id]; return n })
  }

  if (invitations.length === 0) return null

  return (
    <div className="space-y-3">
      {invitations.map((inv) => (
        <Card key={inv.id}>
          <CardContent className="py-4 flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-start gap-3 min-w-0">
              <FileText className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="font-medium truncate">{inv.notes?.title ?? "Untitled"}</p>
                <p className="text-sm text-muted-foreground">
                  {inv.profiles?.full_name ?? inv.profiles?.email ?? "Bilinmeyen"} davet etti ·{" "}
                  {formatDistanceToNow(new Date(inv.created_at), { addSuffix: true, locale: tr })}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Badge variant="outline">{inv.role === "editor" ? "Editör" : "Okuyucu"}</Badge>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleDecline(inv.id)}
                disabled={!!loading[inv.id]}
              >
                {loading[inv.id] === "declining" ? <Loader2 className="animate-spin h-4 w-4" /> : <X className="h-4 w-4" />}
              </Button>
              <Button
                size="sm"
                onClick={() => handleAccept(inv.id)}
                disabled={!!loading[inv.id]}
              >
                {loading[inv.id] === "accepting" ? <Loader2 className="animate-spin h-4 w-4" /> : <Check className="h-4 w-4" />}
                Kabul Et
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
