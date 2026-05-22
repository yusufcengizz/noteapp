import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { InvitationList } from "@/components/invitation-list"
import type { Invitation } from "@/components/invitation-list"
import { Bell } from "lucide-react"

export default async function InvitationsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const profileResult = await supabase
    .from("profiles")
    .select("email")
    .eq("id", user.id)
    .single()

  const profile = profileResult.data as { email: string } | null

  const { data: invitationsRaw } = await supabase
    .from("note_invitations")
    .select("id, role, status, created_at, notes(id, title), profiles!invited_by(email, full_name)")
    .eq("status", "pending")
    .ilike("invited_email", profile?.email ?? "")
    .order("created_at", { ascending: false })

  const invitations = (invitationsRaw ?? []) as unknown as Invitation[]

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Bell className="h-6 w-6" />
        <h2 className="text-2xl font-semibold tracking-tight">Davetler</h2>
      </div>

      {invitations.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <Bell className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium">Bekleyen davet yok</h3>
          <p className="text-muted-foreground mt-1">Biri sizi bir nota davet ettiğinde burada görünecek.</p>
        </div>
      ) : (
        <InvitationList invitations={invitations} />
      )}
    </div>
  )
}
