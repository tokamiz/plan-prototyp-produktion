
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "categories": {
                  Row: {
                    "id": string,"name": string,"slug": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"name": string,"slug": string,"sort_order"?: number
                  }
                  Update: {
                    "id"?: string,"name"?: string,"slug"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"contact_messages": {
                  Row: {
                    "created_at": string,"email": string,"id": string,"message": string,"name": string,"product_id": string | null,"status": Database["public"]['Enums']["message_status"],"subject": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"id"?: string,"message": string,"name": string,"product_id"?: string | null,"status"?: Database["public"]['Enums']["message_status"],"subject": string,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"id"?: string,"message"?: string,"name"?: string,"product_id"?: string | null,"status"?: Database["public"]['Enums']["message_status"],"subject"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "contact_messages_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contact_messages_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"donation_recipients": {
                  Row: {
                    "active": boolean,"description": string,"donation_url": string | null,"id": string,"is_direct": boolean,"logo_path": string | null,"name": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"description"?: string,"donation_url"?: string | null,"id"?: string,"is_direct"?: boolean,"logo_path"?: string | null,"name": string,"sort_order"?: number
                  }
                  Update: {
                    "active"?: boolean,"description"?: string,"donation_url"?: string | null,"id"?: string,"is_direct"?: boolean,"logo_path"?: string | null,"name"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"email_outbox": {
                  Row: {
                    "attempts": number,"claimed_at": string | null,"created_at": string,"id": string,"kind": Database["public"]['Enums']["email_kind"],"last_error": string | null,"payload": NonNullable<Json>,"recipient": string,"sent_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"claimed_at"?: string | null,"created_at"?: string,"id"?: string,"kind": Database["public"]['Enums']["email_kind"],"last_error"?: string | null,"payload"?: NonNullable<Json>,"recipient": string,"sent_at"?: string | null
                  }
                  Update: {
                    "attempts"?: number,"claimed_at"?: string | null,"created_at"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["email_kind"],"last_error"?: string | null,"payload"?: NonNullable<Json>,"recipient"?: string,"sent_at"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"newsletters": {
                  Row: {
                    "content": string,"created_by": string | null,"id": string,"recipient_count": number,"sent_at": string,"subject": string
                  }
                  ComputedFields: never
                  Insert: {
                    "content": string,"created_by"?: string | null,"id"?: string,"recipient_count"?: number,"sent_at"?: string,"subject": string
                  }
                  Update: {
                    "content"?: string,"created_by"?: string | null,"id"?: string,"recipient_count"?: number,"sent_at"?: string,"subject"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "newsletters_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"order_items": {
                  Row: {
                    "amount_cents": number,"id": string,"offer_type": Database["public"]['Enums']["offer_type"],"order_id": string,"product_id": string | null,"product_title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"id"?: string,"offer_type": Database["public"]['Enums']["offer_type"],"order_id": string,"product_id"?: string | null,"product_title": string
                  }
                  Update: {
                    "amount_cents"?: number,"id"?: string,"offer_type"?: Database["public"]['Enums']["offer_type"],"order_id"?: string,"product_id"?: string | null,"product_title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_items_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "cancel_reason": string | null,"contact_phone": string | null,"created_at": string,"donation_recipient_id": string | null,"id": string,"message": string | null,"owner_id": string,"pickup_until": string,"status": Database["public"]['Enums']["order_status"],"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cancel_reason"?: string | null,"contact_phone"?: string | null,"created_at"?: string,"donation_recipient_id"?: string | null,"id"?: string,"message"?: string | null,"owner_id": string,"pickup_until"?: string,"status"?: Database["public"]['Enums']["order_status"],"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "cancel_reason"?: string | null,"contact_phone"?: string | null,"created_at"?: string,"donation_recipient_id"?: string | null,"id"?: string,"message"?: string | null,"owner_id"?: string,"pickup_until"?: string,"status"?: Database["public"]['Enums']["order_status"],"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_donation_recipient_id_fkey"
      columns: ["donation_recipient_id"]
isOneToOne: false
      referencedRelation: "donation_recipients"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"posts": {
                  Row: {
                    "author_id": string | null,"content": string,"cover_path": string | null,"created_at": string,"excerpt": string,"id": string,"published": boolean,"published_at": string | null,"slug": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"content"?: string,"cover_path"?: string | null,"created_at"?: string,"excerpt"?: string,"id"?: string,"published"?: boolean,"published_at"?: string | null,"slug": string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "author_id"?: string | null,"content"?: string,"cover_path"?: string | null,"created_at"?: string,"excerpt"?: string,"id"?: string,"published"?: boolean,"published_at"?: string | null,"slug"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "posts_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"product_images": {
                  Row: {
                    "alt": string,"id": string,"path": string,"product_id": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "alt"?: string,"id"?: string,"path": string,"product_id": string,"sort_order"?: number
                  }
                  Update: {
                    "alt"?: string,"id"?: string,"path"?: string,"product_id"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_images_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "category_id": string | null,"condition": Database["public"]['Enums']["product_condition"],"created_at": string,"description": string,"era": string | null,"id": string,"offer_type": Database["public"]['Enums']["offer_type"],"owner_id": string,"price_cents": number | null,"slug": string,"sort_price_cents": number,"status": Database["public"]['Enums']["product_status"],"story": string | null,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id"?: string | null,"condition"?: Database["public"]['Enums']["product_condition"],"created_at"?: string,"description"?: string,"era"?: string | null,"id"?: string,"offer_type": Database["public"]['Enums']["offer_type"],"owner_id"?: string,"price_cents"?: number | null,"slug": string,"sort_price_cents"?: never,"status"?: Database["public"]['Enums']["product_status"],"story"?: string | null,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "category_id"?: string | null,"condition"?: Database["public"]['Enums']["product_condition"],"created_at"?: string,"description"?: string,"era"?: string | null,"id"?: string,"offer_type"?: Database["public"]['Enums']["offer_type"],"owner_id"?: string,"price_cents"?: number | null,"slug"?: string,"sort_price_cents"?: never,"status"?: Database["public"]['Enums']["product_status"],"story"?: string | null,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "products_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"display_name": string,"id": string,"role": Database["public"]['Enums']["user_role"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"display_name"?: string,"id": string,"role"?: Database["public"]['Enums']["user_role"]
                  }
                  Update: {
                    "created_at"?: string,"display_name"?: string,"id"?: string,"role"?: Database["public"]['Enums']["user_role"]
                  }
                  Relationships: [
                    
                  ]
                },"subscribers": {
                  Row: {
                    "confirm_sent_at": string | null,"confirm_token": string,"confirmed_at": string | null,"created_at": string,"email": string,"id": string,"status": Database["public"]['Enums']["subscriber_status"],"unsubscribe_token": string,"unsubscribed_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "confirm_sent_at"?: string | null,"confirm_token"?: string,"confirmed_at"?: string | null,"created_at"?: string,"email": string,"id"?: string,"status"?: Database["public"]['Enums']["subscriber_status"],"unsubscribe_token"?: string,"unsubscribed_at"?: string | null
                  }
                  Update: {
                    "confirm_sent_at"?: string | null,"confirm_token"?: string,"confirmed_at"?: string | null,"created_at"?: string,"email"?: string,"id"?: string,"status"?: Database["public"]['Enums']["subscriber_status"],"unsubscribe_token"?: string,"unsubscribed_at"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"waitlist_entries": {
                  Row: {
                    "created_at": string,"id": string,"product_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"product_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"product_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "waitlist_entries_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "waitlist_entries_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "admin_user_emails":
{ Args: { "p_ids": (string)[] }; Returns: {
              "email": string,"id": string
            }[]
                           },
"claim_outbox":
{ Args: { "p_daily_limit": number,"p_ids"?: (string)[],"p_limit": number }; Returns: {
              "attempts": number,
"claimed_at": string | null,
"created_at": string,
"id": string,
"kind": Database["public"]['Enums']["email_kind"],
"last_error": string | null,
"payload": NonNullable<Json>,
"recipient": string,
"sent_at": string | null
            }[]
                          SetofOptions: {
        from: "*"
        to: "email_outbox"
        isOneToOne: false
        isSetofReturn: true
      } },
"contact_recipient":
{ Args: { "p_product_id"?: string }; Returns: string
                           },
"expire_reservations":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"gift_limit":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"join_waitlist":
{ Args: { "p_product_id": string }; Returns: undefined
                           },
"my_newsletter_status":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"order_mail_data":
{ Args: { "p_order_id": string }; Returns: Json
                           },
"pickup_days":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"request_order":
{ Args: { "p_contact_phone"?: string,"p_donation_recipient_id"?: string,"p_items": Json,"p_message"?: string }; Returns: string[]
                           },
"set_my_newsletter":
{ Args: { "p_subscribe": boolean }; Returns: string
                           },
"trigger_outbox_send":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"waitlist_level":
{ Args: { "p_product_id": string }; Returns: string
                           },
"waitlist_many_threshold":
{ Args: Record<PropertyKey, never>; Returns: number
                           }
          }
          Enums: {
            "email_kind": "waitlist_available"|"waitlist_given"|"reservation_expired"|"order_requested_owner"|"order_received_customer"|"order_confirmed_customer"|"order_cancelled_customer"|"newsletter_confirm"|"newsletter"|"contact_message","message_status": "new"|"answered"|"archived","offer_type": "sale"|"donation"|"gift","order_status": "requested"|"confirmed"|"cancelled"|"completed","product_condition": "wie_neu"|"gut"|"gebraucht"|"mit_maengeln","product_status": "available"|"reserved"|"given","subscriber_status": "pending"|"confirmed"|"unsubscribed","user_role": "customer"|"owner"|"admin"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "email_kind": ["waitlist_available", "waitlist_given", "reservation_expired", "order_requested_owner", "order_received_customer", "order_confirmed_customer", "order_cancelled_customer", "newsletter_confirm", "newsletter", "contact_message"],"message_status": ["new", "answered", "archived"],"offer_type": ["sale", "donation", "gift"],"order_status": ["requested", "confirmed", "cancelled", "completed"],"product_condition": ["wie_neu", "gut", "gebraucht", "mit_maengeln"],"product_status": ["available", "reserved", "given"],"subscriber_status": ["pending", "confirmed", "unsubscribed"],"user_role": ["customer", "owner", "admin"]
          }
        }
} as const
