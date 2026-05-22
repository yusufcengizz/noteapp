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

  const sharedNotes: SharedNote[] = ((sharedCollabsRaw ?? []) as unknown as Array<{ role: "viewer" | "editor"; notes: Note | null }>)
    .flatMap((c) => c.notes ? [{ ...c.notes, role: c.role }] : [])

  const hasNotes = ownNotes.length > 0 || sharedNotes.length > 0

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold tracking-tight">Notlarım</h2>
        <Button asChild>
          <Link href="/notes/new">
            <Plus className="h-4 w-4" />
            Yeni Not
          </Link>
        </Button>
      </div>

      {!hasNotes && (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <StickyNote className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium">Henüz not yok</h3>
          <p className="text-muted-foreground mt-1 mb-6">İlk notunuzu oluşturun veya bir daveti bekleyin.</p>
          <Button asChild>
            <Link href="/notes/new">
              <Plus className="h-4 w-4" />
              Not Oluştur
            </Link>
          </Button>
        </div>
      )}

      {ownNotes.length > 0 && (
        <section>
          <h3 className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-wider">Benim notlarım</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {ownNotes.map((note) => (
              <NoteCard
                key={note.id}
                id={note.id}
                title={note.title}
                content={note.content}
                updated_at={note.updated_at}
                isOwner={true}
              />
            ))}
          </div>
        </section>
      )}

      {sharedNotes.length > 0 && (
        <section>
          <h3 className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-wider">Benimle paylaşılanlar</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {sharedNotes.map((note) => (
              <NoteCard
                key={note.id}
                id={note.id}
                title={note.title}
                content={note.content}
                updated_at={note.updated_at}
                isOwner={false}
                role={note.role}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
