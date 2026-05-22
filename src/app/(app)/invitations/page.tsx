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
    .from("profiles").select("email").eq("id", user.id).single()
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
      <div>
        <h2 className="text-2xl font-bold">Davetler</h2>
        <p className="text-muted-foreground text-sm mt-0.5">
          {invitations.length > 0 ? `${invitations.length} bekleyen davet` : "Bekleyen davet yok"}
        </p>
      </div>

      {invitations.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-32 text-center">
          <div className="h-16 w-16 rounded-2xl bg-violet-100 flex items-center justify-center mb-5">
            <Bell className="h-8 w-8 text-violet-500" />
          </div>
          <h3 className="text-lg font-semibold">Bekleyen davet yok</h3>
          <p className="text-muted-foreground text-sm mt-1 max-w-xs">
            Biri seni bir nota davet ettiğinde burada görünecek.
          </p>
        </div>
      ) : (
        <InvitationList invitations={invitations} />
      )}
    </div>
  )
}
