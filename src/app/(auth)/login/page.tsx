"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { Loader2, StickyNote } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const loginSchema = z.object({
  email: z.string().email("Geçerli bir e-posta girin"),
  password: z.string().min(6, "Şifre en az 6 karakter olmalı"),
})
type LoginInput = z.infer<typeof loginSchema>

export default function LoginPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  })

  async function onSubmit(data: LoginInput) {
    setIsLoading(true)
    const supabase = createClient()
    const { data: authData, error } = await supabase.auth.signInWithPassword({
      email: data.email,
      password: data.password,
    })
    if (error) {
      toast.error("E-posta veya şifre hatalı.")
      setIsLoading(false)
      return
    }
    if (authData.user) {
      await supabase.from("profiles").upsert(
        { id: authData.user.id, email: authData.user.email!, full_name: authData.user.user_metadata?.full_name ?? null },
        { onConflict: "id" }
      )
    }
    router.refresh()
    router.push("/dashboard")
  }

  return (
    <div className="min-h-screen flex">
      {/* Sol panel — sadece desktop */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-violet-600 to-indigo-700 flex-col justify-between p-12 text-white">
        <div className="flex items-center gap-2">
          <StickyNote className="h-6 w-6" />
          <span className="text-xl font-bold tracking-tight">Notup</span>
        </div>
        <div>
          <h2 className="text-4xl font-bold leading-tight mb-4">
            Notlarını yaz,<br />arkadaşlarınla paylaş.
          </h2>
          <p className="text-violet-200 text-lg">Basit, hızlı, güvenli not alma uygulaması.</p>
        </div>
        <div className="flex gap-3 opacity-60">
          <div className="h-2 w-8 rounded-full bg-white" />
          <div className="h-2 w-2 rounded-full bg-white" />
          <div className="h-2 w-2 rounded-full bg-white" />
        </div>
      </div>

      {/* Sağ panel — form */}
      <div className="flex-1 flex flex-col justify-center items-center px-6 py-12">
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="h-8 w-8 rounded-lg bg-violet-600 flex items-center justify-center">
              <StickyNote className="h-4 w-4 text-white" />
            </div>
            <span className="text-xl font-bold">Notup</span>
          </div>

          <h1 className="text-2xl font-bold mb-1">Tekrar hoş geldin</h1>
          <p className="text-muted-foreground mb-8">Hesabına giriş yap.</p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email">E-posta</Label>
              <Input id="email" type="email" placeholder="ornek@email.com" autoComplete="email" {...register("email")} />
              {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Şifre</Label>
              <Input id="password" type="password" autoComplete="current-password" placeholder="••••••" {...register("password")} />
              {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
            </div>
            <Button type="submit" className="w-full h-11 text-base bg-violet-600 hover:bg-violet-700" disabled={isLoading}>
              {isLoading && <Loader2 className="animate-spin" />}
              Giriş Yap
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground mt-6">
            Hesabın yok mu?{" "}
            <Link href="/register" className="text-violet-600 font-medium hover:underline">
              Kayıt Ol
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
