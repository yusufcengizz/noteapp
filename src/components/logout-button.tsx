"use client"

import { useRouter } from "next/navigation"
import { LogOut } from "lucide-react"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"

export function LogoutButton({ mobile }: { mobile?: boolean }) {
  const router = useRouter()

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.refresh()
    router.push("/login")
  }

  if (mobile) {
    return (
      <button
        onClick={handleLogout}
        className="flex flex-col items-center gap-1 text-muted-foreground hover:text-red-500 transition-colors"
      >
        <LogOut className="h-5 w-5" />
        <span className="text-[10px] font-medium">Çıkış</span>
      </button>
    )
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      className="w-full justify-start gap-2 text-muted-foreground hover:text-red-600 hover:bg-red-50"
      onClick={handleLogout}
    >
      <LogOut className="h-4 w-4" />
      Çıkış Yap
    </Button>
  )
}
