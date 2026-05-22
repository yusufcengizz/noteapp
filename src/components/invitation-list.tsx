"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Check, X, FileText, Loader2 } from "lucide-react"
import { formatDistanceToNow } from "date-fns"
import { tr } from "date-fns/locale"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"

export interface Invitation {
  id: string
  role: "viewer" | "editor"
  status: "pending" | "accepted" | "declined"
  created_at: string
  notes: { id: string; title: string } | null
  profiles: { email: string; full_name: string | null } | null
}

export function InvitationList({ invitations: initial }: { invitations: Invitation[] }) {
  const router = useRouter()
  const [invitations, setInvitations] = useState(initial)
  const [loading, setLoading] = useState<Record<string, "accepting" | "declining">>({})

  async function handleAccept(id: string) {
    setLoading((p) => ({ ...p, [id]: "accepting" }))
    const supabase = createClient()
    const { error } = await supabase.rpc("accept_invitation", { _invitation_id: id })
    if (error) toast.error("Kabul edilemedi.")
    else {
      toast.success("Davet kabul edildi!")
      setInvitations((p) => p.filter((i) => i.id !== id))
      router.refresh()
    }
    setLoading((p) => { const n = { ...p }; delete n[id]; return n })
  }

  async function handleDecline(id: string) {
    setLoading((p) => ({ ...p, [id]: "declining" }))
    const supabase = createClient()
    const { error } = await supabase.from("note_invitations").update({ status: "declined" }).eq("id", id)
    if (error) toast.error("Reddedilemedi.")
    else {
      toast("Davet reddedildi.")
      setInvitations((p) => p.filter((i) => i.id !== id))
    }
    setLoading((p) => { const n = { ...p }; delete n[id]; return n })
  }

  return (
    <div className="space-y-3">
      {invitations.map((inv) => (
        <div key={inv.id} className="bg-card border rounded-xl p-4 flex items-center gap-4 flex-wrap shadow-sm">
          <div className="h-10 w-10 rounded-lg bg-violet-100 flex items-center justify-center shrink-0">
            <FileText className="h-5 w-5 text-violet-600" />
          </div>

          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm truncate">{inv.notes?.title ?? "Başlıksız not"}</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              <span className="font-medium">{inv.profiles?.full_name ?? inv.profiles?.email ?? "Biri"}</span>
              {" "}seni davet etti · {formatDistanceToNow(new Date(inv.created_at), { addSuffix: true, locale: tr })}
            </p>
            <span className={`inline-block mt-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
              inv.role === "editor"
                ? "bg-violet-100 text-violet-700"
                : "bg-muted text-muted-foreground"
            }`}>
              {inv.role === "editor" ? "Editör" : "Okuyucu"}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              size="sm"
              variant="ghost"
              className="h-9 w-9 p-0 text-muted-foreground hover:text-red-600 hover:bg-red-50"
              onClick={() => handleDecline(inv.id)}
              disabled={!!loading[inv.id]}
            >
              {loading[inv.id] === "declining"
                ? <Loader2 className="animate-spin h-4 w-4" />
                : <X className="h-4 w-4" />}
            </Button>
            <Button
              size="sm"
              className="bg-violet-600 hover:bg-violet-700 gap-1.5"
              onClick={() => handleAccept(inv.id)}
              disabled={!!loading[inv.id]}
            >
              {loading[inv.id] === "accepting"
                ? <Loader2 className="animate-spin h-4 w-4" />
                : <Check className="h-4 w-4" />}
              Kabul Et
            </Button>
          </div>
        </div>
      ))}
    </div>
  )
}
