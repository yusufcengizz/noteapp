import Link from "next/link"
import { formatDistanceToNow } from "date-fns"
import { tr } from "date-fns/locale"
import { Users } from "lucide-react"

const NOTE_COLORS = [
  "border-t-violet-400",
  "border-t-blue-400",
  "border-t-emerald-400",
  "border-t-amber-400",
  "border-t-rose-400",
  "border-t-cyan-400",
  "border-t-fuchsia-400",
]

function noteColor(id: string) {
  const sum = id.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0)
  return NOTE_COLORS[sum % NOTE_COLORS.length]
}

interface NoteCardProps {
  id: string
  title: string
  content: string
  updated_at: string
  isOwner: boolean
  role?: "viewer" | "editor"
}

export function NoteCard({ id, title, content, updated_at, isOwner, role }: NoteCardProps) {
  const preview = content.slice(0, 100) || "İçerik yok..."
  const timeAgo = formatDistanceToNow(new Date(updated_at), { addSuffix: true, locale: tr })
  const color = noteColor(id)

  return (
    <Link href={`/notes/${id}`} className="group block">
      <div className={`bg-card rounded-xl border border-t-4 ${color} shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 h-full flex flex-col p-5`}>
        <h3 className="font-semibold text-sm leading-snug line-clamp-1 mb-2 group-hover:text-violet-700 transition-colors">
          {title}
        </h3>
        <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3 flex-1">
          {preview}
        </p>
        <div className="flex items-center justify-between mt-4 pt-3 border-t">
          <span className="text-[11px] text-muted-foreground">{timeAgo}</span>
          {!isOwner && (
            <span className="flex items-center gap-1 text-[10px] font-medium bg-violet-50 text-violet-600 px-2 py-0.5 rounded-full">
              <Users className="h-3 w-3" />
              {role === "editor" ? "Editör" : "Okuyucu"}
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}
