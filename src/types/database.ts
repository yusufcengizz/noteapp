export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          created_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          created_at?: string
        }
      }
      notes: {
        Row: {
          id: string
          owner_id: string
          title: string
          content: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          title?: string
          content?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          owner_id?: string
          title?: string
          content?: string
          created_at?: string
          updated_at?: string
        }
      }
      note_collaborators: {
        Row: {
          id: string
          note_id: string
          user_id: string
          role: "viewer" | "editor"
          created_at: string
        }
        Insert: {
          id?: string
          note_id: string
          user_id: string
          role?: "viewer" | "editor"
          created_at?: string
        }
        Update: {
          id?: string
          note_id?: string
          user_id?: string
          role?: "viewer" | "editor"
          created_at?: string
        }
      }
      note_invitations: {
        Row: {
          id: string
          note_id: string
          invited_email: string
          invited_by: string
          role: "viewer" | "editor"
          status: "pending" | "accepted" | "declined"
          created_at: string
        }
        Insert: {
          id?: string
          note_id: string
          invited_email: string
          invited_by: string
          role?: "viewer" | "editor"
          status?: "pending" | "accepted" | "declined"
          created_at?: string
        }
        Update: {
          id?: string
          note_id?: string
          invited_email?: string
          invited_by?: string
          role?: "viewer" | "editor"
          status?: "pending" | "accepted" | "declined"
          created_at?: string
        }
      }
    }
    Functions: {
      can_read_note: { Args: { _note_id: string }; Returns: boolean }
      can_edit_note: { Args: { _note_id: string }; Returns: boolean }
      is_note_owner: { Args: { _note_id: string }; Returns: boolean }
      accept_invitation: { Args: { _invitation_id: string }; Returns: void }
    }
  }
}
