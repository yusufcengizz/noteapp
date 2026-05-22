import { redirect } from "next/navigation"
import Link from "next/link"
import { Plus, StickyNote } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { NoteCard } from "@/components/note-card"

type Note = { id: string; title: string; content: string; updated_at: string; owner_id: string }
type SharedNote = Note & { role: "viewer" | "editor" }

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const { data: ownNotesRaw } = await supabase
    .from("notes")
    .select("id, title, content, updated_at, owner_id")
    .eq("owner_id", user.id)
    .order("updated_at", { ascending: false })

  const ownNotes = (ownNotesRaw ?? []) as Note[]

  const { data: sharedCollabsRaw } = await supabase
    .from("note_collaborators")
    .select("role, notes(id, title, content, updated_at, owner_id)")
    .eq("user_id", user.id)

  const sharedNotes: SharedNote[] = (
    (sharedCollabsRaw ?? []) as unknown as Array<{ role: "viewer" | "editor"; notes: Note | null }>
  ).flatMap((c) => c.notes ? [{ ...c.notes, role: c.role }] : [])

  const hasNotes = ownNotes.length > 0 || sharedNotes.length > 0

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Notlarım</h2>
          <p className="text-muted-foreground text-sm mt-0.5">
            {ownNotes.length + sharedNotes.length} not
          </p>
        </div>
        <Button asChild className="bg-violet-600 hover:bg-violet-700 shadow-sm">
          <Link href="/notes/new">
            <Plus className="h-4 w-4" />
            Yeni Not
          </Link>
        </Button>
      </div>

      {!hasNotes && (
        <div className="flex flex-col items-center justify-center py-32 text-center">
          <div className="h-16 w-16 rounded-2xl bg-violet-100 flex items-center justify-center mb-5">
            <StickyNote className="h-8 w-8 text-violet-500" />
          </div>
          <h3 className="text-lg font-semibold">Henüz bir not yok</h3>
          <p className="text-muted-foreground text-sm mt-1 mb-6 max-w-xs">
            İlk notunu oluştur veya birinin seni bir nota davet etmesini bekle.
          </p>
          <Button asChild className="bg-violet-600 hover:bg-violet-700">
            <Link href="/notes/new">
              <Plus className="h-4 w-4" />
              İlk Notu Oluştur
            </Link>
          </Button>
        </div>
      )}

      {ownNotes.length > 0 && (
        <section>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-4">
            Benim notlarım
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {ownNotes.map((note) => (
              <NoteCard key={note.id} {...note} isOwner={true} />
            ))}
          </div>
        </section>
      )}

      {sharedNotes.length > 0 && (
        <section>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-4">
            Benimle paylaşılanlar
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {sharedNotes.map((note) => (
              <NoteCard key={note.id} {...note} isOwner={false} role={note.role} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
