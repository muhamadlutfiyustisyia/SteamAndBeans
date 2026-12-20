import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const supabaseEnabled = Boolean(url && key)

export const supabase: SupabaseClient | null = supabaseEnabled
  ? createClient(url as string, key as string)
  : null
