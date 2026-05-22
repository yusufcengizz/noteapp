import { redirect } from "next/navigation"
import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { LogoutButton } from "@/components/logout-button"
import { Bell, LayoutDashboard, StickyNote } from "lucide-react"

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const profileResult = await supabase
    .from("profiles")
    .select("full_name, email")
    .eq("id", user.id)
    .single()

  const profile = profileResult.data as { full_name: string | null; email: string } | null
  const initials = profile?.full_name
    ? profile.full_name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2)
    : profile?.email?.[0].toUpperCase() ?? "?"

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background">

      {/* ── Desktop Sidebar ── */}
      <aside className="hidden md:flex md:w-60 md:min-h-screen flex-col border-r bg-card shrink-0">
        {/* Logo */}
        <div className="px-5 py-5 border-b">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-violet-600 flex items-center justify-center">
              <StickyNote className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="text-lg font-bold tracking-tight">Notup</span>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          <Link href="/dashboard" className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:bg-violet-50 hover:text-violet-700 transition-colors group">
            <LayoutDashboard className="h-4 w-4 group-hover:text-violet-600" />
            Notlarım
          </Link>
          <Link href="/invitations" className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:bg-violet-50 hover:text-violet-700 transition-colors group">
            <Bell className="h-4 w-4 group-hover:text-violet-600" />
            Davetler
          </Link>
        </nav>

        {/* User */}
        <div className="px-3 py-4 border-t">
          <div className="flex items-center gap-3 px-2 mb-3">
            <div className="h-8 w-8 rounded-full bg-violet-100 text-violet-700 flex items-center justify-center text-xs font-bold shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium truncate">{profile?.full_name ?? "Kullanıcı"}</p>
              <p className="text-xs text-muted-foreground truncate">{profile?.email}</p>
            </div>
          </div>
          <LogoutButton />
        </div>
      </aside>

      {/* ── Mobile Top Bar ── */}
      <header className="md:hidden flex items-center justify-between px-4 py-3 bg-card border-b sticky top-0 z-20">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-violet-600 flex items-center justify-center">
            <StickyNote className="h-3.5 w-3.5 text-white" />
          </div>
          <span className="text-base font-bold">Notup</span>
        </div>
        <div className="h-8 w-8 rounded-full bg-violet-100 text-violet-700 flex items-center justify-center text-xs font-bold">
          {initials}
        </div>
      </header>

      {/* ── Main ── */}
      <main className="flex-1 px-4 py-6 md:px-8 md:py-8 pb-24 md:pb-8">
        {children}
      </main>

      {/* ── Mobile Bottom Nav ── */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-card border-t z-20 flex">
        <Link href="/dashboard" className="flex-1 flex flex-col items-center gap-1 py-3 text-muted-foreground hover:text-violet-600 active:bg-violet-50 transition-colors">
          <LayoutDashboard className="h-5 w-5" />
          <span className="text-[10px] font-medium">Notlar</span>
        </Link>
        <Link href="/invitations" className="flex-1 flex flex-col items-center gap-1 py-3 text-muted-foreground hover:text-violet-600 active:bg-violet-50 transition-colors">
          <Bell className="h-5 w-5" />
          <span className="text-[10px] font-medium">Davetler</span>
        </Link>
        <div className="flex-1 flex flex-col items-center justify-center py-3">
          <LogoutButton mobile />
        </div>
      </nav>
    </div>
  )
}
