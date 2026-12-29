export type RideType = 'FREE' | 'PAID'

export type RideStatus = 'OPEN' | 'CLOSED' | 'FILLING FAST' | 'WAITLIST'

export interface FareBreakdownItem {
  label: string
  amount: number
}

export interface RideRow {
  id: string
  code: string
  title: string
  subtitle: string
  date: string
  flag_off_time: string
  route: string
  meeting_point: string
  distance_km: number
  duration_label: string
  difficulty: string
  terrain: string
  weather_badge: string | null
  weather_temp: string | null
  ride_type: RideType
  price_inr: number
  fare_breakdown: FareBreakdownItem[] | Record<string, unknown> | null
  total_slots: number
  slots_remaining: number
  status: RideStatus
  image: string
  highlights: string[] | null
  created_at?: string
}

export interface RidePrivateLinkRow {
  ride_id: string
  whatsapp_invite_url: string
  updated_at?: string
}

export interface RideWithLink extends RideRow {
  whatsapp_invite_url: string | null
  whatsapp_updated_at: string | null
}

export interface RideRegistrationRow {
  id: string
  pass_id?: string | null
  ride_id: string
  user_id?: string | null
  full_name?: string | null
  name?: string | null
  phone?: string | null
  bike_model?: string | null
  engine_cc?: number | null
  bike_style?: string | null
  blood_group?: string | null
  emergency_contact_name?: string | null
  emergency_contact_phone?: string | null
  rules_accepted?: boolean | null
  payment_method?: string | null
  utr_number?: string | null
  payment_reference?: string | null
  payment_status?: string | null
  details?: string | null
  created_at?: string
}

export interface RideWaitlistRow {
  id: string
  ride_id: string
  full_name?: string | null
  name?: string | null
  phone?: string | null
  bike_model?: string | null
  engine_cc?: number | null
  created_at?: string
}

export interface AnnouncementRow {
  id: string
  message: string
  link_url: string | null
  is_active: boolean
  created_at?: string
}

export interface PastRideRow {
  id: string
  title: string
  date: string
  location: string
  details: string
  images: string[] | null
  created_at?: string
}
