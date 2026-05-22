import { redirect, notFound } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { NoteEditor } from "@/components/note-editor"

interface Props {
  params: Promise<{ id: string }>
}

type NoteRow = { id: string; title: string; content: string; owner_id: string; updated_at: string }
type CollabRow = { role: "viewer" | "editor" }

export default async function NotePage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const noteResult = await supabase
    .from("notes")
    .select("id, title, content, owner_id, updated_at")
    .eq("id", id)
    .single()

  const note = noteResult.data as NoteRow | null
  if (!note) notFound()

  const isOwner = note.owner_id === user.id

  let canEdit = isOwner
  if (!isOwner) {
    const collabResult = await supabase
      .from("note_collaborators")
      .select("role")
      .eq("note_id", id)
      .eq("user_id", user.id)
      .single()

    const collab = collabResult.data as CollabRow | null
    if (!collab) redirect("/dashboard")
    canEdit = collab.role === "editor"
  }

  return <NoteEditor note={note} isOwner={isOwner} canEdit={canEdit} />
}
