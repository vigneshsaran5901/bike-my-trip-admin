import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim()
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim()

export const RIDEPICS_BUCKET = 'Ridepics'

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    /^https?:\/\//i.test(supabaseUrl) &&
    !supabaseUrl.includes('your-project')
)

// Export the configured Supabase client (anon key only — never use service_role here).
export const supabase: SupabaseClient = createClient(
  isSupabaseConfigured ? supabaseUrl! : 'https://placeholder.supabase.co',
  isSupabaseConfigured ? supabaseAnonKey! : 'placeholder-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
)

function sanitizeFileName(name: string): string {
  const parts = name.split('.')
  const ext = parts.length > 1 ? parts.pop()!.toLowerCase().replace(/[^a-z0-9]/g, '') : 'jpg'
  const base = parts
    .join('.')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
  return `${base || 'image'}.${ext || 'jpg'}`
}

/**
 * Uploads an image file to the public `Ridepics` Supabase Storage bucket
 * and returns its public URL.
 */
export async function uploadRidePic(
  file: File,
  folder: 'rides' | 'past-rides' = 'rides'
): Promise<string> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.')
  }

  const maxBytes = 10 * 1024 * 1024
  if (file.size > maxBytes) {
    throw new Error(`"${file.name}" exceeds the 10 MB upload limit.`)
  }

  if (!file.type.startsWith('image/')) {
    throw new Error(`"${file.name}" is not a supported image file.`)
  }

  const uniquePrefix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const filePath = `${folder}/${uniquePrefix}-${sanitizeFileName(file.name)}`

  const { error: uploadError } = await supabase.storage
    .from(RIDEPICS_BUCKET)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    })

  if (uploadError) {
    throw new Error(`Upload to "${RIDEPICS_BUCKET}" failed: ${uploadError.message}`)
  }

  const { data } = supabase.storage.from(RIDEPICS_BUCKET).getPublicUrl(filePath)
  if (!data?.publicUrl) {
    throw new Error('Image uploaded, but failed to resolve its public URL.')
  }

  return data.publicUrl
}
