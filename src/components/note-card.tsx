import Link from "next/link"
import { formatDistanceToNow } from "date-fns"
import { tr } from "date-fns/locale"
import { FileText, Users } from "lucide-react"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

interface NoteCardProps {
  id: string
  title: string
  content: string
  updated_at: string
  isOwner: boolean
  role?: "viewer" | "editor"
}

export function NoteCard({ id, title, content, updated_at, isOwner, role }: NoteCardProps) {
  const preview = content.slice(0, 120) || "İçerik yok..."
  const timeAgo = formatDistanceToNow(new Date(updated_at), { addSuffix: true, locale: tr })

  return (
    <Link href={`/notes/${id}`}>
      <Card className="h-full hover:shadow-md transition-shadow cursor-pointer">
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="text-base line-clamp-1">{title}</CardTitle>
            {!isOwner && (
              <Badge variant="secondary" className="shrink-0 text-xs">
                <Users className="h-3 w-3 mr-1" />
                {role === "editor" ? "Editör" : "Okuyucu"}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="pb-2">
          <p className="text-sm text-muted-foreground line-clamp-3">{preview}</p>
        </CardContent>
        <CardFooter>
          <p className="text-xs text-muted-foreground">{timeAgo}</p>
        </CardFooter>
      </Card>
    </Link>
  )
}
