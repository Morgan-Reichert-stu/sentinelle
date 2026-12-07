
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
            "action_approvals": {
                  Row: {
                    "action": string,"attempts": number,"binding_hash": string,"code": string,"consumed_at": string | null,"created_at": string,"decided_at": string | null,"detail": string | null,"expires_at": string,"id": string,"organization_id": string,"requester_agent": string | null,"requester_device": string | null,"requester_device_hash": string | null,"status": string,"title": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"attempts"?: number,"binding_hash": string,"code": string,"consumed_at"?: string | null,"created_at"?: string,"decided_at"?: string | null,"detail"?: string | null,"expires_at"?: string,"id"?: string,"organization_id": string,"requester_agent"?: string | null,"requester_device"?: string | null,"requester_device_hash"?: string | null,"status"?: string,"title": string,"user_id": string
                  }
                  Update: {
                    "action"?: string,"attempts"?: number,"binding_hash"?: string,"code"?: string,"consumed_at"?: string | null,"created_at"?: string,"decided_at"?: string | null,"detail"?: string | null,"expires_at"?: string,"id"?: string,"organization_id"?: string,"requester_agent"?: string | null,"requester_device"?: string | null,"requester_device_hash"?: string | null,"status"?: string,"title"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "action_approvals_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"agent_trainings": {
                  Row: {
                    "analysed": number,"created_at": string,"engine": string,"id": string,"metrics": NonNullable<Json>,"negatives": number,"organization_id": string,"positives": number,"started_by": string | null,"summary": string
                  }
                  ComputedFields: never
                  Insert: {
                    "analysed"?: number,"created_at"?: string,"engine"?: string,"id"?: string,"metrics"?: NonNullable<Json>,"negatives"?: number,"organization_id": string,"positives"?: number,"started_by"?: string | null,"summary"?: string
                  }
                  Update: {
                    "analysed"?: number,"created_at"?: string,"engine"?: string,"id"?: string,"metrics"?: NonNullable<Json>,"negatives"?: number,"organization_id"?: string,"positives"?: number,"started_by"?: string | null,"summary"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "agent_trainings_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"alert_recipients": {
                  Row: {
                    "alert_id": string,"created_at": string,"id": string,"member_id": string,"organization_id": string,"read_at": string | null,"reason": string,"replaces_member_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "alert_id": string,"created_at"?: string,"id"?: string,"member_id": string,"organization_id": string,"read_at"?: string | null,"reason": string,"replaces_member_id"?: string | null
                  }
                  Update: {
                    "alert_id"?: string,"created_at"?: string,"id"?: string,"member_id"?: string,"organization_id"?: string,"read_at"?: string | null,"reason"?: string,"replaces_member_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "alert_recipients_alert_id_fkey"
      columns: ["alert_id"]
isOneToOne: false
      referencedRelation: "alerts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "alert_recipients_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "alert_recipients_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "alert_recipients_replaces_member_id_fkey"
      columns: ["replaces_member_id"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["id"]
    }
                  ]
                },"alert_routes": {
                  Row: {
                    "category": string,"id": string,"member_id": string | null,"organization_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category": string,"id"?: string,"member_id"?: string | null,"organization_id": string
                  }
                  Update: {
                    "category"?: string,"id"?: string,"member_id"?: string | null,"organization_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "alert_routes_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "alert_routes_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"alerts": {
                  Row: {
                    "amount_at_stake": number | null,"callback_contact_id": string | null,"category": string | null,"created_at": string,"entity_id": string | null,"entity_type": string,"id": string,"investigation_id": string,"level": string,"organization_id": string,"resolution_note": string | null,"resolved_at": string | null,"resolved_by": string | null,"status": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_at_stake"?: number | null,"callback_contact_id"?: string | null,"category"?: string | null,"created_at"?: string,"entity_id"?: string | null,"entity_type": string,"id"?: string,"investigation_id": string,"level": string,"organization_id": string,"resolution_note"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: string,"title": string
                  }
                  Update: {
                    "amount_at_stake"?: number | null,"callback_contact_id"?: string | null,"category"?: string | null,"created_at"?: string,"entity_id"?: string | null,"entity_type"?: string,"id"?: string,"investigation_id"?: string,"level"?: string,"organization_id"?: string,"resolution_note"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "alerts_callback_contact_id_fkey"
      columns: ["callback_contact_id"]
isOneToOne: false
      referencedRelation: "contacts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "alerts_investigation_id_fkey"
      columns: ["investigation_id"]
isOneToOne: false
      referencedRelation: "investigations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "alerts_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "alerts_resolved_by_fkey"
      columns: ["resolved_by"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["id"]
    }
                  ]
                },"announcements": {
                  Row: {
                    "audience": string,"body": string | null,"created_at": string,"created_by": string | null,"ends_at": string | null,"id": string,"starts_at": string,"template_key": string | null,"title": string,"tone": string
                  }
                  ComputedFields: never
                  Insert: {
                    "audience": string,"body"?: string | null,"created_at"?: string,"created_by"?: string | null,"ends_at"?: string | null,"id"?: string,"starts_at"?: string,"template_key"?: string | null,"title": string,"tone"?: string
                  }
                  Update: {
                    "audience"?: string,"body"?: string | null,"created_at"?: string,"created_by"?: string | null,"ends_at"?: string | null,"id"?: string,"starts_at"?: string,"template_key"?: string | null,"title"?: string,"tone"?: string
                  }
                  Relationships: [
                    
                  ]
                },"api_keys": {
                  Row: {
                    "created_at": string,"created_by": string | null,"id": string,"key_hash": string,"last_used_at": string | null,"name": string,"organization_id": string,"prefix": string,"revoked_at": string | null,"scopes": (string)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"key_hash": string,"last_used_at"?: string | null,"name": string,"organization_id": string,"prefix": string,"revoked_at"?: string | null,"scopes"?: (string)[]
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"key_hash"?: string,"last_used_at"?: string | null,"name"?: string,"organization_id"?: string,"prefix"?: string,"revoked_at"?: string | null,"scopes"?: (string)[]
                  }
                  Relationships: [
                    {
      foreignKeyName: "api_keys_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "api_keys_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"audit_logs": {
                  Row: {
                    "action": string,"actor_kind": string,"actor_user_id": string | null,"created_at": string,"entity_id": string | null,"entity_type": string | null,"id": number,"metadata": NonNullable<Json>,"organization_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_kind"?: string,"actor_user_id"?: string | null,"created_at"?: string,"entity_id"?: string | null,"entity_type"?: string | null,"id"?: never,"metadata"?: NonNullable<Json>,"organization_id": string
                  }
                  Update: {
                    "action"?: string,"actor_kind"?: string,"actor_user_id"?: string | null,"created_at"?: string,"entity_id"?: string | null,"entity_type"?: string | null,"id"?: never,"metadata"?: NonNullable<Json>,"organization_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "audit_logs_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"bank_accounts": {
                  Row: {
                    "bank_name": string | null,"bic": string | null,"counterparty_id": string,"created_at": string,"holder_name": string | null,"iban": string,"id": string,"is_active": boolean,"organization_id": string,"source": string,"verification": string,"verified_at": string | null,"verified_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "bank_name"?: string | null,"bic"?: string | null,"counterparty_id": string,"created_at"?: string,"holder_name"?: string | null,"iban": string,"id"?: string,"is_active"?: boolean,"organization_id": string,"source"?: string,"verification"?: string,"verified_at"?: string | null,"verified_by"?: string | null
                  }
                  Update: {
                    "bank_name"?: string | null,"bic"?: string | null,"counterparty_id"?: string,"created_at"?: string,"holder_name"?: string | null,"iban"?: string,"id"?: string,"is_active"?: boolean,"organization_id"?: string,"source"?: string,"verification"?: string,"verified_at"?: string | null,"verified_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "bank_accounts_counterparty_id_fkey"
      columns: ["counterparty_id"]
isOneToOne: false
      referencedRelation: "counterparties"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bank_accounts_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bank_accounts_verified_by_fkey"
      columns: ["verified_by"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["id"]
    }
                  ]
                },"bank_transactions": {
                  Row: {
                    "amount": number,"booking_date": string,"counterparty_id": string | null,"created_at": string,"iban": string | null,"id": string,"label": string,"organization_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"booking_date": string,"counterparty_id"?: string | null,"created_at"?: string,"iban"?: string | null,"id"?: string,"label": string,"organization_id": string
                  }
                  Update: {
                    "amount"?: number,"booking_date"?: string,"counterparty_id"?: string | null,"created_at"?: string,"iban"?: string | null,"id"?: string,"label"?: string,"organization_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "bank_transactions_counterparty_id_fkey"
      columns: ["counterparty_id"]
isOneToOne: false
      referencedRelation: "counterparties"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bank_transactions_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"behavior_profiles": {
                  Row: {
                    "id": string,"organization_id": string,"sample_size": number,"stats": NonNullable<Json>,"subject_id": string,"subject_type": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"organization_id": string,"sample_size"?: number,"stats"?: NonNullable<Json>,"subject_id": string,"subject_type": string,"updated_at"?: string
                  }
                  Update: {
                    "id"?: string,"organization_id"?: string,"sample_size"?: number,"stats"?: NonNullable<Json>,"subject_id"?: string,"subject_type"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "behavior_profiles_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"bug_reports": {
                  Row: {
                    "breadcrumbs": NonNullable<Json>,"context": NonNullable<Json>,"created_at": string,"error": Json | null,"id": string,"message": string | null,"organization_id": string | null,"route": string | null,"staff_note": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "breadcrumbs"?: NonNullable<Json>,"context"?: NonNullable<Json>,"created_at"?: string,"error"?: Json | null,"id"?: string,"message"?: string | null,"organization_id"?: string | null,"route"?: string | null,"staff_note"?: string | null,"status"?: string
                  }
                  Update: {
                    "breadcrumbs"?: NonNullable<Json>,"context"?: NonNullable<Json>,"created_at"?: string,"error"?: Json | null,"id"?: string,"message"?: string | null,"organization_id"?: string | null,"route"?: string | null,"staff_note"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "bug_reports_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"calendar_events": {
                  Row: {
                    "country": string | null,"created_at": string,"ends_at": string,"id": string,"kind": string,"location": string | null,"member_id": string | null,"organization_id": string,"source": string,"starts_at": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "country"?: string | null,"created_at"?: string,"ends_at": string,"id"?: string,"kind"?: string,"location"?: string | null,"member_id"?: string | null,"organization_id": string,"source"?: string,"starts_at": string,"title": string
                  }
                  Update: {
                    "country"?: string | null,"created_at"?: string,"ends_at"?: string,"id"?: string,"kind"?: string,"location"?: string | null,"member_id"?: string | null,"organization_id"?: string,"source"?: string,"starts_at"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "calendar_events_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "calendar_events_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"certified_change_receipts": {
                  Row: {
                    "applied_at": string | null,"applied_by": string | null,"change_id": string,"created_at": string,"customer_counterparty_id": string | null,"customer_org_id": string,"id": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "applied_at"?: string | null,"applied_by"?: string | null,"change_id": string,"created_at"?: string,"customer_counterparty_id"?: string | null,"customer_org_id": string,"id"?: string,"status"?: string
                  }
                  Update: {
                    "applied_at"?: string | null,"applied_by"?: string | null,"change_id"?: string,"created_at"?: string,"customer_counterparty_id"?: string | null,"customer_org_id"?: string,"id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "certified_change_receipts_change_id_fkey"
      columns: ["change_id"]
isOneToOne: false
      referencedRelation: "certified_changes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "certified_change_receipts_customer_counterparty_id_fkey"
      columns: ["customer_counterparty_id"]
isOneToOne: false
      referencedRelation: "counterparties"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "certified_change_receipts_customer_org_id_fkey"
      columns: ["customer_org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"certified_changes": {
                  Row: {
                    "created_at": string,"created_by": string | null,"id": string,"kind": string,"new_bank": string | null,"new_iban": string,"old_iban": string | null,"organization_id": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"kind"?: string,"new_bank"?: string | null,"new_iban": string,"old_iban"?: string | null,"organization_id": string,"status"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"kind"?: string,"new_bank"?: string | null,"new_iban"?: string,"old_iban"?: string | null,"organization_id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "certified_changes_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"consent_records": {
                  Row: {
                    "account_closed_at": string | null,"created_at": string,"document_version": string,"granted": boolean,"id": string,"organization_id": string | null,"partner_portfolio_id": string | null,"subject": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "account_closed_at"?: string | null,"created_at"?: string,"document_version": string,"granted"?: boolean,"id"?: string,"organization_id"?: string | null,"partner_portfolio_id"?: string | null,"subject": string,"user_id"?: string | null
                  }
                  Update: {
                    "account_closed_at"?: string | null,"created_at"?: string,"document_version"?: string,"granted"?: boolean,"id"?: string,"organization_id"?: string | null,"partner_portfolio_id"?: string | null,"subject"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "consent_records_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "consent_records_partner_portfolio_id_fkey"
      columns: ["partner_portfolio_id"]
isOneToOne: false
      referencedRelation: "partner_portfolios"
      referencedColumns: ["id"]
    }
                  ]
                },"contacts": {
                  Row: {
                    "counterparty_id": string | null,"created_at": string,"email": string | null,"full_name": string,"id": string,"is_verified": boolean,"job_title": string | null,"organization_id": string,"phone": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "counterparty_id"?: string | null,"created_at"?: string,"email"?: string | null,"full_name": string,"id"?: string,"is_verified"?: boolean,"job_title"?: string | null,"organization_id": string,"phone"?: string | null
                  }
                  Update: {
                    "counterparty_id"?: string | null,"created_at"?: string,"email"?: string | null,"full_name"?: string,"id"?: string,"is_verified"?: boolean,"job_title"?: string | null,"organization_id"?: string,"phone"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "contacts_counterparty_id_fkey"
      columns: ["counterparty_id"]
isOneToOne: false
      referencedRelation: "counterparties"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contacts_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"counterparties": {
                  Row: {
                    "address": string | null,"country": string,"created_at": string,"email_domains": (string)[],"id": string,"kind": Database["public"]['Enums']["counterparty_kind"],"legal_name": string | null,"name": string,"notes": string | null,"organization_id": string,"siren": string | null,"trust_status": string,"updated_at": string,"urssaf_checked_at": string | null,"urssaf_status": string | null,"urssaf_valid_until": string | null,"vat_number": string | null,"website": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"country"?: string,"created_at"?: string,"email_domains"?: (string)[],"id"?: string,"kind"?: Database["public"]['Enums']["counterparty_kind"],"legal_name"?: string | null,"name": string,"notes"?: string | null,"organization_id": string,"siren"?: string | null,"trust_status"?: string,"updated_at"?: string,"urssaf_checked_at"?: string | null,"urssaf_status"?: string | null,"urssaf_valid_until"?: string | null,"vat_number"?: string | null,"website"?: string | null
                  }
                  Update: {
                    "address"?: string | null,"country"?: string,"created_at"?: string,"email_domains"?: (string)[],"id"?: string,"kind"?: Database["public"]['Enums']["counterparty_kind"],"legal_name"?: string | null,"name"?: string,"notes"?: string | null,"organization_id"?: string,"siren"?: string | null,"trust_status"?: string,"updated_at"?: string,"urssaf_checked_at"?: string | null,"urssaf_status"?: string | null,"urssaf_valid_until"?: string | null,"vat_number"?: string | null,"website"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "counterparties_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"device_links": {
                  Row: {
                    "created_at": string,"device_id": string | null,"expires_at": string,"id": string,"member_id": string,"token_hash": string,"used_at": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"device_id"?: string | null,"expires_at": string,"id"?: string,"member_id": string,"token_hash": string,"used_at"?: string | null,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"device_id"?: string | null,"expires_at"?: string,"id"?: string,"member_id"?: string,"token_hash"?: string,"used_at"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "device_links_device_id_fkey"
      columns: ["device_id"]
isOneToOne: false
      referencedRelation: "user_devices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "device_links_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["id"]
    }
                  ]
                },"directory_companies": {
                  Row: {
                    "address": string | null,"city": string | null,"created_on": string | null,"department": string | null,"employees_band": string | null,"imported_at": string,"legal_form_code": string | null,"naf_code": string | null,"naf_section": string | null,"name": string,"postal_code": string | null,"siren": string,"size_category": string | null,"source": string,"source_updated_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"city"?: string | null,"created_on"?: string | null,"department"?: string | null,"employees_band"?: string | null,"imported_at"?: string,"legal_form_code"?: string | null,"naf_code"?: string | null,"naf_section"?: string | null,"name": string,"postal_code"?: string | null,"siren": string,"size_category"?: string | null,"source"?: string,"source_updated_at"?: string | null
                  }
                  Update: {
                    "address"?: string | null,"city"?: string | null,"created_on"?: string | null,"department"?: string | null,"employees_band"?: string | null,"imported_at"?: string,"legal_form_code"?: string | null,"naf_code"?: string | null,"naf_section"?: string | null,"name"?: string,"postal_code"?: string | null,"siren"?: string,"size_category"?: string | null,"source"?: string,"source_updated_at"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"domain_watch": {
                  Row: {
                    "clients_warned": boolean,"first_seen": string,"id": string,"lookalike_domain": string,"organization_id": string,"resolved_at": string | null,"resolved_by": string | null,"source": string,"status": string,"technique": string,"watched_domain": string
                  }
                  ComputedFields: never
                  Insert: {
                    "clients_warned"?: boolean,"first_seen"?: string,"id"?: string,"lookalike_domain": string,"organization_id": string,"resolved_at"?: string | null,"resolved_by"?: string | null,"source": string,"status"?: string,"technique": string,"watched_domain": string
                  }
                  Update: {
                    "clients_warned"?: boolean,"first_seen"?: string,"id"?: string,"lookalike_domain"?: string,"organization_id"?: string,"resolved_at"?: string | null,"resolved_by"?: string | null,"source"?: string,"status"?: string,"technique"?: string,"watched_domain"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "domain_watch_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"emails": {
                  Row: {
                    "assigned_to": string | null,"body_text": string,"contact_id": string | null,"counterparty_id": string | null,"created_at": string,"direction": string,"folder": string,"from_address": string,"from_name": string | null,"headers": NonNullable<Json>,"id": string,"is_read": boolean,"organization_id": string,"received_at": string,"reply_to": string | null,"subject": string,"to_addresses": (string)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_to"?: string | null,"body_text"?: string,"contact_id"?: string | null,"counterparty_id"?: string | null,"created_at"?: string,"direction"?: string,"folder"?: string,"from_address": string,"from_name"?: string | null,"headers"?: NonNullable<Json>,"id"?: string,"is_read"?: boolean,"organization_id": string,"received_at"?: string,"reply_to"?: string | null,"subject"?: string,"to_addresses"?: (string)[]
                  }
                  Update: {
                    "assigned_to"?: string | null,"body_text"?: string,"contact_id"?: string | null,"counterparty_id"?: string | null,"created_at"?: string,"direction"?: string,"folder"?: string,"from_address"?: string,"from_name"?: string | null,"headers"?: NonNullable<Json>,"id"?: string,"is_read"?: boolean,"organization_id"?: string,"received_at"?: string,"reply_to"?: string | null,"subject"?: string,"to_addresses"?: (string)[]
                  }
                  Relationships: [
                    {
      foreignKeyName: "emails_assigned_to_fkey"
      columns: ["assigned_to"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "emails_contact_id_fkey"
      columns: ["contact_id"]
isOneToOne: false
      referencedRelation: "contacts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "emails_counterparty_id_fkey"
      columns: ["counterparty_id"]
isOneToOne: false
      referencedRelation: "counterparties"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "emails_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"events": {
                  Row: {
                    "actor_member_id": string | null,"created_at": string,"entity_id": string | null,"entity_type": string | null,"id": string,"organization_id": string,"payload": NonNullable<Json>,"processed_at": string | null,"source_module": string,"status": string,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_member_id"?: string | null,"created_at"?: string,"entity_id"?: string | null,"entity_type"?: string | null,"id"?: string,"organization_id": string,"payload"?: NonNullable<Json>,"processed_at"?: string | null,"source_module": string,"status"?: string,"type": string
                  }
                  Update: {
                    "actor_member_id"?: string | null,"created_at"?: string,"entity_id"?: string | null,"entity_type"?: string | null,"id"?: string,"organization_id"?: string,"payload"?: NonNullable<Json>,"processed_at"?: string | null,"source_module"?: string,"status"?: string,"type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "events_actor_member_id_fkey"
      columns: ["actor_member_id"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "events_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"external_refs": {
                  Row: {
                    "created_at": string,"entity_id": string,"entity_type": string,"external_id": string,"id": string,"organization_id": string,"provider": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"entity_id": string,"entity_type": string,"external_id": string,"id"?: string,"organization_id": string,"provider": string
                  }
                  Update: {
                    "created_at"?: string,"entity_id"?: string,"entity_type"?: string,"external_id"?: string,"id"?: string,"organization_id"?: string,"provider"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "external_refs_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"feature_flags": {
                  Row: {
                    "enabled": boolean,"key": string,"message": string | null,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "enabled"?: boolean,"key": string,"message"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "enabled"?: boolean,"key"?: string,"message"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"integrations": {
                  Row: {
                    "created_at": string,"id": string,"last_error": string | null,"last_sync_at": string | null,"organization_id": string,"provider": string,"settings": NonNullable<Json>,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"last_error"?: string | null,"last_sync_at"?: string | null,"organization_id": string,"provider": string,"settings"?: NonNullable<Json>,"status"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"last_error"?: string | null,"last_sync_at"?: string | null,"organization_id"?: string,"provider"?: string,"settings"?: NonNullable<Json>,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "integrations_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"investigation_steps": {
                  Row: {
                    "agent": string,"created_at": string,"detail": NonNullable<Json>,"dimension": string | null,"id": number,"investigation_id": string,"label": string,"organization_id": string,"outcome": string,"tool": string | null,"weight": number
                  }
                  ComputedFields: never
                  Insert: {
                    "agent": string,"created_at"?: string,"detail"?: NonNullable<Json>,"dimension"?: string | null,"id"?: never,"investigation_id": string,"label": string,"organization_id": string,"outcome": string,"tool"?: string | null,"weight"?: number
                  }
                  Update: {
                    "agent"?: string,"created_at"?: string,"detail"?: NonNullable<Json>,"dimension"?: string | null,"id"?: never,"investigation_id"?: string,"label"?: string,"organization_id"?: string,"outcome"?: string,"tool"?: string | null,"weight"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "investigation_steps_investigation_id_fkey"
      columns: ["investigation_id"]
isOneToOne: false
      referencedRelation: "investigations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "investigation_steps_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"investigations": {
                  Row: {
                    "ai_model": string | null,"completed_at": string | null,"counterparty_id": string | null,"entity_id": string | null,"entity_type": string,"event_id": string | null,"id": string,"novelty": number | null,"organization_id": string,"pressure": number | null,"recommendation": string | null,"risk_level": string | null,"risk_score": number | null,"stakes": number | null,"started_at": string,"status": string,"summary": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_model"?: string | null,"completed_at"?: string | null,"counterparty_id"?: string | null,"entity_id"?: string | null,"entity_type": string,"event_id"?: string | null,"id"?: string,"novelty"?: number | null,"organization_id": string,"pressure"?: number | null,"recommendation"?: string | null,"risk_level"?: string | null,"risk_score"?: number | null,"stakes"?: number | null,"started_at"?: string,"status"?: string,"summary"?: string | null
                  }
                  Update: {
                    "ai_model"?: string | null,"completed_at"?: string | null,"counterparty_id"?: string | null,"entity_id"?: string | null,"entity_type"?: string,"event_id"?: string | null,"id"?: string,"novelty"?: number | null,"organization_id"?: string,"pressure"?: number | null,"recommendation"?: string | null,"risk_level"?: string | null,"risk_score"?: number | null,"stakes"?: number | null,"started_at"?: string,"status"?: string,"summary"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "investigations_counterparty_id_fkey"
      columns: ["counterparty_id"]
isOneToOne: false
      referencedRelation: "counterparties"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "investigations_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "investigations_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"invoice_lines": {
                  Row: {
                    "id": string,"invoice_id": string,"label": string,"position": number,"quantity": number,"unit_price": number,"vat_rate": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"invoice_id": string,"label": string,"position"?: number,"quantity"?: number,"unit_price"?: number,"vat_rate"?: number
                  }
                  Update: {
                    "id"?: string,"invoice_id"?: string,"label"?: string,"position"?: number,"quantity"?: number,"unit_price"?: number,"vat_rate"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "invoice_lines_invoice_id_fkey"
      columns: ["invoice_id"]
isOneToOne: false
      referencedRelation: "invoices"
      referencedColumns: ["id"]
    }
                  ]
                },"invoice_sequences": {
                  Row: {
                    "last_number": number,"organization_id": string,"year": number
                  }
                  ComputedFields: never
                  Insert: {
                    "last_number"?: number,"organization_id": string,"year": number
                  }
                  Update: {
                    "last_number"?: number,"organization_id"?: string,"year"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "invoice_sequences_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"invoices": {
                  Row: {
                    "bank_account_id": string | null,"counterparty_id": string,"created_at": string,"created_by": string | null,"credit_note_of": string | null,"currency": string,"direction": string,"due_date": string | null,"einvoice_format": string | null,"external_number": string | null,"id": string,"issue_date": string | null,"late_penalty": string,"number": string | null,"organization_id": string,"payment_iban": string | null,"payment_terms": string,"platform": string | null,"recovery_fee": string,"source": string,"status": string,"total_ht": number,"total_ttc": number,"total_tva": number
                  }
                  ComputedFields: never
                  Insert: {
                    "bank_account_id"?: string | null,"counterparty_id": string,"created_at"?: string,"created_by"?: string | null,"credit_note_of"?: string | null,"currency"?: string,"direction": string,"due_date"?: string | null,"einvoice_format"?: string | null,"external_number"?: string | null,"id"?: string,"issue_date"?: string | null,"late_penalty"?: string,"number"?: string | null,"organization_id": string,"payment_iban"?: string | null,"payment_terms"?: string,"platform"?: string | null,"recovery_fee"?: string,"source"?: string,"status"?: string,"total_ht"?: number,"total_ttc"?: number,"total_tva"?: number
                  }
                  Update: {
                    "bank_account_id"?: string | null,"counterparty_id"?: string,"created_at"?: string,"created_by"?: string | null,"credit_note_of"?: string | null,"currency"?: string,"direction"?: string,"due_date"?: string | null,"einvoice_format"?: string | null,"external_number"?: string | null,"id"?: string,"issue_date"?: string | null,"late_penalty"?: string,"number"?: string | null,"organization_id"?: string,"payment_iban"?: string | null,"payment_terms"?: string,"platform"?: string | null,"recovery_fee"?: string,"source"?: string,"status"?: string,"total_ht"?: number,"total_ttc"?: number,"total_tva"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "invoices_bank_account_id_fkey"
      columns: ["bank_account_id"]
isOneToOne: false
      referencedRelation: "bank_accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invoices_counterparty_id_fkey"
      columns: ["counterparty_id"]
isOneToOne: false
      referencedRelation: "counterparties"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invoices_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invoices_credit_note_of_fkey"
      columns: ["credit_note_of"]
isOneToOne: false
      referencedRelation: "invoices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invoices_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"moderation_flags": {
                  Row: {
                    "created_at": string,"detail": NonNullable<Json>,"id": string,"organization_id": string | null,"resolution": string | null,"resolved_at": string | null,"resolved_by": string | null,"rule": string,"severity": string,"source": string,"status": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"detail"?: NonNullable<Json>,"id"?: string,"organization_id"?: string | null,"resolution"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"rule": string,"severity": string,"source": string,"status"?: string,"title": string
                  }
                  Update: {
                    "created_at"?: string,"detail"?: NonNullable<Json>,"id"?: string,"organization_id"?: string | null,"resolution"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"rule"?: string,"severity"?: string,"source"?: string,"status"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "moderation_flags_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"network_blocklist": {
                  Row: {
                    "cidr": unknown,"created_at": string,"expires_at": string | null,"reason": string,"source": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cidr": unknown,"created_at"?: string,"expires_at"?: string | null,"reason"?: string,"source": string
                  }
                  Update: {
                    "cidr"?: unknown,"created_at"?: string,"expires_at"?: string | null,"reason"?: string,"source"?: string
                  }
                  Relationships: [
                    
                  ]
                },"network_broadcasts": {
                  Row: {
                    "body": string,"category": string,"counterparty_id": string | null,"created_at": string,"dismissed_at": string | null,"dismissed_by": string | null,"holds_fraud_iban": boolean,"id": string,"identifier_hashes": (string)[],"identifiers_masked": NonNullable<Json>,"organization_id": string,"status": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"category": string,"counterparty_id"?: string | null,"created_at"?: string,"dismissed_at"?: string | null,"dismissed_by"?: string | null,"holds_fraud_iban"?: boolean,"id"?: string,"identifier_hashes"?: (string)[],"identifiers_masked"?: NonNullable<Json>,"organization_id": string,"status"?: string,"title": string
                  }
                  Update: {
                    "body"?: string,"category"?: string,"counterparty_id"?: string | null,"created_at"?: string,"dismissed_at"?: string | null,"dismissed_by"?: string | null,"holds_fraud_iban"?: boolean,"id"?: string,"identifier_hashes"?: (string)[],"identifiers_masked"?: NonNullable<Json>,"organization_id"?: string,"status"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "network_broadcasts_counterparty_id_fkey"
      columns: ["counterparty_id"]
isOneToOne: false
      referencedRelation: "counterparties"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "network_broadcasts_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"network_invitations": {
                  Row: {
                    "company_name": string,"counterparty_id": string | null,"created_at": string,"email": string,"expires_at": string,"id": string,"invited_by": string | null,"inviter_org_id": string,"joined_org_id": string | null,"message": string | null,"siren": string | null,"status": string,"token_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_name": string,"counterparty_id"?: string | null,"created_at"?: string,"email": string,"expires_at"?: string,"id"?: string,"invited_by"?: string | null,"inviter_org_id": string,"joined_org_id"?: string | null,"message"?: string | null,"siren"?: string | null,"status"?: string,"token_hash": string
                  }
                  Update: {
                    "company_name"?: string,"counterparty_id"?: string | null,"created_at"?: string,"email"?: string,"expires_at"?: string,"id"?: string,"invited_by"?: string | null,"inviter_org_id"?: string,"joined_org_id"?: string | null,"message"?: string | null,"siren"?: string | null,"status"?: string,"token_hash"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "network_invitations_counterparty_id_fkey"
      columns: ["counterparty_id"]
isOneToOne: false
      referencedRelation: "counterparties"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "network_invitations_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "network_invitations_inviter_org_id_fkey"
      columns: ["inviter_org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "network_invitations_joined_org_id_fkey"
      columns: ["joined_org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"newsletter_subscribers": {
                  Row: {
                    "confirm_expires_at": string | null,"confirm_sent_at": string | null,"confirm_token_hash": string | null,"confirmed_at": string | null,"consent_requested_at": string | null,"consent_text_version": string | null,"created_at": string,"email": string,"id": string,"organization_id": string | null,"source": string,"status": string,"unsubscribe_token": string,"unsubscribed_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "confirm_expires_at"?: string | null,"confirm_sent_at"?: string | null,"confirm_token_hash"?: string | null,"confirmed_at"?: string | null,"consent_requested_at"?: string | null,"consent_text_version"?: string | null,"created_at"?: string,"email": string,"id"?: string,"organization_id"?: string | null,"source"?: string,"status"?: string,"unsubscribe_token": string,"unsubscribed_at"?: string | null
                  }
                  Update: {
                    "confirm_expires_at"?: string | null,"confirm_sent_at"?: string | null,"confirm_token_hash"?: string | null,"confirmed_at"?: string | null,"consent_requested_at"?: string | null,"consent_text_version"?: string | null,"created_at"?: string,"email"?: string,"id"?: string,"organization_id"?: string | null,"source"?: string,"status"?: string,"unsubscribe_token"?: string,"unsubscribed_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "newsletter_subscribers_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"org_channels": {
                  Row: {
                    "challenge": string | null,"contact_name": string | null,"created_at": string,"id": string,"kind": string,"label": string | null,"organization_id": string,"proof": string | null,"status": string,"value": string,"value_hash": string,"verified_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "challenge"?: string | null,"contact_name"?: string | null,"created_at"?: string,"id"?: string,"kind": string,"label"?: string | null,"organization_id": string,"proof"?: string | null,"status"?: string,"value": string,"value_hash": string,"verified_at"?: string | null
                  }
                  Update: {
                    "challenge"?: string | null,"contact_name"?: string | null,"created_at"?: string,"id"?: string,"kind"?: string,"label"?: string | null,"organization_id"?: string,"proof"?: string | null,"status"?: string,"value"?: string,"value_hash"?: string,"verified_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "org_channels_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"org_notifications": {
                  Row: {
                    "body": string | null,"created_at": string,"id": string,"is_read": boolean,"kind": string,"link": string | null,"organization_id": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string | null,"created_at"?: string,"id"?: string,"is_read"?: boolean,"kind": string,"link"?: string | null,"organization_id": string,"title": string
                  }
                  Update: {
                    "body"?: string | null,"created_at"?: string,"id"?: string,"is_read"?: boolean,"kind"?: string,"link"?: string | null,"organization_id"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "org_notifications_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"org_relationships": {
                  Row: {
                    "created_at": string,"customer_counterparty_id": string | null,"customer_org_id": string,"id": string,"status": string,"supplier_org_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"customer_counterparty_id"?: string | null,"customer_org_id": string,"id"?: string,"status"?: string,"supplier_org_id": string
                  }
                  Update: {
                    "created_at"?: string,"customer_counterparty_id"?: string | null,"customer_org_id"?: string,"id"?: string,"status"?: string,"supplier_org_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "org_relationships_customer_counterparty_id_fkey"
      columns: ["customer_counterparty_id"]
isOneToOne: false
      referencedRelation: "counterparties"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "org_relationships_customer_org_id_fkey"
      columns: ["customer_org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "org_relationships_supplier_org_id_fkey"
      columns: ["supplier_org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"org_sanctions": {
                  Row: {
                    "created_at": string,"created_by": string | null,"expires_at": string | null,"id": string,"kind": string,"lifted_at": string | null,"lifted_by": string | null,"organization_id": string,"reason": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"expires_at"?: string | null,"id"?: string,"kind": string,"lifted_at"?: string | null,"lifted_by"?: string | null,"organization_id": string,"reason": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"expires_at"?: string | null,"id"?: string,"kind"?: string,"lifted_at"?: string | null,"lifted_by"?: string | null,"organization_id"?: string,"reason"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "org_sanctions_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"organization_members": {
                  Row: {
                    "approval_limit": number,"created_at": string,"email": string,"full_name": string,"honor_statement_at": string | null,"id": string,"identity_method": string | null,"identity_verified_at": string | null,"is_active": boolean,"job_title": string | null,"manager_id": string | null,"mandate_email": string | null,"mandate_name": string | null,"org_link_method": string | null,"org_link_verified_at": string | null,"organization_id": string,"phone": string | null,"phone_method": string | null,"phone_verified_at": string | null,"role": Database["public"]['Enums']["member_role"],"signup_claim": string | null,"signup_signals": NonNullable<Json>,"source": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "approval_limit"?: number,"created_at"?: string,"email": string,"full_name": string,"honor_statement_at"?: string | null,"id"?: string,"identity_method"?: string | null,"identity_verified_at"?: string | null,"is_active"?: boolean,"job_title"?: string | null,"manager_id"?: string | null,"mandate_email"?: string | null,"mandate_name"?: string | null,"org_link_method"?: string | null,"org_link_verified_at"?: string | null,"organization_id": string,"phone"?: string | null,"phone_method"?: string | null,"phone_verified_at"?: string | null,"role"?: Database["public"]['Enums']["member_role"],"signup_claim"?: string | null,"signup_signals"?: NonNullable<Json>,"source"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "approval_limit"?: number,"created_at"?: string,"email"?: string,"full_name"?: string,"honor_statement_at"?: string | null,"id"?: string,"identity_method"?: string | null,"identity_verified_at"?: string | null,"is_active"?: boolean,"job_title"?: string | null,"manager_id"?: string | null,"mandate_email"?: string | null,"mandate_name"?: string | null,"org_link_method"?: string | null,"org_link_verified_at"?: string | null,"organization_id"?: string,"phone"?: string | null,"phone_method"?: string | null,"phone_verified_at"?: string | null,"role"?: Database["public"]['Enums']["member_role"],"signup_claim"?: string | null,"signup_signals"?: NonNullable<Json>,"source"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "organization_members_manager_id_fkey"
      columns: ["manager_id"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "organization_members_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"organizations": {
                  Row: {
                    "address": string | null,"alert_threshold": number,"certification_level": number,"country": string,"created_at": string,"description": string | null,"email_domains": (string)[],"id": string,"kind": string,"name": string,"partner_applied_at": string | null,"partner_approved_at": string | null,"partner_contact_role": string | null,"partner_registration": string | null,"partner_review_note": string | null,"partner_reviewed_at": string | null,"partner_reviewed_by": string | null,"partner_status": string,"payment_terms": string | null,"registry_verified": boolean,"representative_identity_at": string | null,"representative_identity_method": string | null,"representative_name": string | null,"representative_registry_match": boolean,"representative_role": string | null,"representative_verified": boolean,"security_policy": string | null,"siren": string | null,"slug": string | null,"vat_number": string | null,"website": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"alert_threshold"?: number,"certification_level"?: number,"country"?: string,"created_at"?: string,"description"?: string | null,"email_domains"?: (string)[],"id"?: string,"kind"?: string,"name": string,"partner_applied_at"?: string | null,"partner_approved_at"?: string | null,"partner_contact_role"?: string | null,"partner_registration"?: string | null,"partner_review_note"?: string | null,"partner_reviewed_at"?: string | null,"partner_reviewed_by"?: string | null,"partner_status"?: string,"payment_terms"?: string | null,"registry_verified"?: boolean,"representative_identity_at"?: string | null,"representative_identity_method"?: string | null,"representative_name"?: string | null,"representative_registry_match"?: boolean,"representative_role"?: string | null,"representative_verified"?: boolean,"security_policy"?: string | null,"siren"?: string | null,"slug"?: string | null,"vat_number"?: string | null,"website"?: string | null
                  }
                  Update: {
                    "address"?: string | null,"alert_threshold"?: number,"certification_level"?: number,"country"?: string,"created_at"?: string,"description"?: string | null,"email_domains"?: (string)[],"id"?: string,"kind"?: string,"name"?: string,"partner_applied_at"?: string | null,"partner_approved_at"?: string | null,"partner_contact_role"?: string | null,"partner_registration"?: string | null,"partner_review_note"?: string | null,"partner_reviewed_at"?: string | null,"partner_reviewed_by"?: string | null,"partner_status"?: string,"payment_terms"?: string | null,"registry_verified"?: boolean,"representative_identity_at"?: string | null,"representative_identity_method"?: string | null,"representative_name"?: string | null,"representative_registry_match"?: boolean,"representative_role"?: string | null,"representative_verified"?: boolean,"security_policy"?: string | null,"siren"?: string | null,"slug"?: string | null,"vat_number"?: string | null,"website"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"partner_portfolios": {
                  Row: {
                    "attest_client": boolean,"attest_director": boolean,"attest_iban": string | null,"attest_iban_bank": string | null,"attest_identity": boolean,"client_org_id": string | null,"company_name": string,"created_at": string,"email": string | null,"id": string,"invited_by": string | null,"partner_org_id": string,"responded_at": string | null,"siren": string | null,"status": string,"token_expires_at": string | null,"token_hash": string | null,"via": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attest_client"?: boolean,"attest_director"?: boolean,"attest_iban"?: string | null,"attest_iban_bank"?: string | null,"attest_identity"?: boolean,"client_org_id"?: string | null,"company_name": string,"created_at"?: string,"email"?: string | null,"id"?: string,"invited_by"?: string | null,"partner_org_id": string,"responded_at"?: string | null,"siren"?: string | null,"status"?: string,"token_expires_at"?: string | null,"token_hash"?: string | null,"via"?: string
                  }
                  Update: {
                    "attest_client"?: boolean,"attest_director"?: boolean,"attest_iban"?: string | null,"attest_iban_bank"?: string | null,"attest_identity"?: boolean,"client_org_id"?: string | null,"company_name"?: string,"created_at"?: string,"email"?: string | null,"id"?: string,"invited_by"?: string | null,"partner_org_id"?: string,"responded_at"?: string | null,"siren"?: string | null,"status"?: string,"token_expires_at"?: string | null,"token_hash"?: string | null,"via"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "partner_portfolios_client_org_id_fkey"
      columns: ["client_org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "partner_portfolios_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "partner_portfolios_partner_org_id_fkey"
      columns: ["partner_org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"payments": {
                  Row: {
                    "amount": number,"approved_by": string | null,"bank_account_id": string | null,"counterparty_id": string,"created_at": string,"currency": string,"execution_date": string | null,"iban": string,"id": string,"invoice_id": string | null,"label": string | null,"organization_id": string,"requested_by": string | null,"risk_score": number | null,"sent_at": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"approved_by"?: string | null,"bank_account_id"?: string | null,"counterparty_id": string,"created_at"?: string,"currency"?: string,"execution_date"?: string | null,"iban": string,"id"?: string,"invoice_id"?: string | null,"label"?: string | null,"organization_id": string,"requested_by"?: string | null,"risk_score"?: number | null,"sent_at"?: string | null,"status"?: string
                  }
                  Update: {
                    "amount"?: number,"approved_by"?: string | null,"bank_account_id"?: string | null,"counterparty_id"?: string,"created_at"?: string,"currency"?: string,"execution_date"?: string | null,"iban"?: string,"id"?: string,"invoice_id"?: string | null,"label"?: string | null,"organization_id"?: string,"requested_by"?: string | null,"risk_score"?: number | null,"sent_at"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_approved_by_fkey"
      columns: ["approved_by"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_bank_account_id_fkey"
      columns: ["bank_account_id"]
isOneToOne: false
      referencedRelation: "bank_accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_counterparty_id_fkey"
      columns: ["counterparty_id"]
isOneToOne: false
      referencedRelation: "counterparties"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_invoice_id_fkey"
      columns: ["invoice_id"]
isOneToOne: false
      referencedRelation: "invoices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_requested_by_fkey"
      columns: ["requested_by"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_url": string | null,"created_at": string,"full_name": string | null,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_url"?: string | null,"created_at"?: string,"full_name"?: string | null,"id": string
                  }
                  Update: {
                    "avatar_url"?: string | null,"created_at"?: string,"full_name"?: string | null,"id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"rate_limits": {
                  Row: {
                    "hits": number,"key": string,"window_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "hits"?: number,"key": string,"window_start"?: string
                  }
                  Update: {
                    "hits"?: number,"key"?: string,"window_start"?: string
                  }
                  Relationships: [
                    
                  ]
                },"reputation_disputes": {
                  Row: {
                    "channel": string,"created_at": string,"decided_at": string | null,"decision_note": string | null,"email_expires_at": string | null,"email_token_hash": string | null,"email_verified_at": string | null,"entry_id": string | null,"id": string,"identifier_kind": string | null,"organization_id": string | null,"reason": string,"requester_email": string,"requester_name": string,"requester_notified_at": string | null,"review_started_at": string | null,"review_token_hash": string | null,"status": string,"team_notified_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "channel"?: string,"created_at"?: string,"decided_at"?: string | null,"decision_note"?: string | null,"email_expires_at"?: string | null,"email_token_hash"?: string | null,"email_verified_at"?: string | null,"entry_id"?: string | null,"id"?: string,"identifier_kind"?: string | null,"organization_id"?: string | null,"reason": string,"requester_email": string,"requester_name": string,"requester_notified_at"?: string | null,"review_started_at"?: string | null,"review_token_hash"?: string | null,"status"?: string,"team_notified_at"?: string | null
                  }
                  Update: {
                    "channel"?: string,"created_at"?: string,"decided_at"?: string | null,"decision_note"?: string | null,"email_expires_at"?: string | null,"email_token_hash"?: string | null,"email_verified_at"?: string | null,"entry_id"?: string | null,"id"?: string,"identifier_kind"?: string | null,"organization_id"?: string | null,"reason"?: string,"requester_email"?: string,"requester_name"?: string,"requester_notified_at"?: string | null,"review_started_at"?: string | null,"review_token_hash"?: string | null,"status"?: string,"team_notified_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "reputation_disputes_entry_id_fkey"
      columns: ["entry_id"]
isOneToOne: false
      referencedRelation: "reputation_entries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reputation_disputes_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"reputation_entries": {
                  Row: {
                    "category": string | null,"first_seen": string,"fraud_reports": number,"id": string,"kind": string,"label": string | null,"last_seen": string,"legit_reports": number,"source": string,"status": string,"value_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: string | null,"first_seen"?: string,"fraud_reports"?: number,"id"?: string,"kind": string,"label"?: string | null,"last_seen"?: string,"legit_reports"?: number,"source"?: string,"status"?: string,"value_hash": string
                  }
                  Update: {
                    "category"?: string | null,"first_seen"?: string,"fraud_reports"?: number,"id"?: string,"kind"?: string,"label"?: string | null,"last_seen"?: string,"legit_reports"?: number,"source"?: string,"status"?: string,"value_hash"?: string
                  }
                  Relationships: [
                    
                  ]
                },"reputation_reports": {
                  Row: {
                    "created_at": string,"entry_id": string,"id": string,"organization_id": string,"verdict": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"entry_id": string,"id"?: string,"organization_id": string,"verdict": string
                  }
                  Update: {
                    "created_at"?: string,"entry_id"?: string,"id"?: string,"organization_id"?: string,"verdict"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reputation_reports_entry_id_fkey"
      columns: ["entry_id"]
isOneToOne: false
      referencedRelation: "reputation_entries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reputation_reports_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"rule_suggestions": {
                  Row: {
                    "created_at": string,"current_value": number | null,"decided_at": string | null,"decided_by": string | null,"evidence": NonNullable<Json>,"id": string,"kind": string,"organization_id": string,"rationale": string,"rule_code": string | null,"status": string,"suggested_value": number | null,"title": string,"training_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"current_value"?: number | null,"decided_at"?: string | null,"decided_by"?: string | null,"evidence"?: NonNullable<Json>,"id"?: string,"kind": string,"organization_id": string,"rationale": string,"rule_code"?: string | null,"status"?: string,"suggested_value"?: number | null,"title": string,"training_id": string
                  }
                  Update: {
                    "created_at"?: string,"current_value"?: number | null,"decided_at"?: string | null,"decided_by"?: string | null,"evidence"?: NonNullable<Json>,"id"?: string,"kind"?: string,"organization_id"?: string,"rationale"?: string,"rule_code"?: string | null,"status"?: string,"suggested_value"?: number | null,"title"?: string,"training_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "rule_suggestions_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "rule_suggestions_training_id_fkey"
      columns: ["training_id"]
isOneToOne: false
      referencedRelation: "agent_trainings"
      referencedColumns: ["id"]
    }
                  ]
                },"rules": {
                  Row: {
                    "code": string,"created_at": string,"description": string | null,"dimension": string,"event_types": (string)[],"id": string,"is_enabled": boolean,"name": string,"organization_id": string | null,"params": NonNullable<Json>,"weight": number
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"description"?: string | null,"dimension": string,"event_types"?: (string)[],"id"?: string,"is_enabled"?: boolean,"name": string,"organization_id"?: string | null,"params"?: NonNullable<Json>,"weight"?: number
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"description"?: string | null,"dimension"?: string,"event_types"?: (string)[],"id"?: string,"is_enabled"?: boolean,"name"?: string,"organization_id"?: string | null,"params"?: NonNullable<Json>,"weight"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "rules_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"security_bans": {
                  Row: {
                    "created_at": string,"hits": number,"ip_hash": string,"reason": string,"until": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"hits"?: number,"ip_hash": string,"reason": string,"until": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"hits"?: number,"ip_hash"?: string,"reason"?: string,"until"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"security_events": {
                  Row: {
                    "at": string,"detail": NonNullable<Json>,"id": number,"ip_hash": string,"kind": string,"path": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "at"?: string,"detail"?: NonNullable<Json>,"id"?: never,"ip_hash": string,"kind": string,"path"?: string | null
                  }
                  Update: {
                    "at"?: string,"detail"?: NonNullable<Json>,"id"?: never,"ip_hash"?: string,"kind"?: string,"path"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"signup_challenges": {
                  Row: {
                    "attempts": number,"code_hash": string,"created_at": string,"expires_at": string,"id": string,"kind": string,"member_id": string,"target": string | null,"used_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"code_hash": string,"created_at"?: string,"expires_at": string,"id"?: string,"kind": string,"member_id": string,"target"?: string | null,"used_at"?: string | null
                  }
                  Update: {
                    "attempts"?: number,"code_hash"?: string,"created_at"?: string,"expires_at"?: string,"id"?: string,"kind"?: string,"member_id"?: string,"target"?: string | null,"used_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "signup_challenges_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["id"]
    }
                  ]
                },"staff_audit": {
                  Row: {
                    "action": string,"at": string,"detail": NonNullable<Json>,"id": number,"staff_user_id": string | null,"target_id": string | null,"target_type": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"at"?: string,"detail"?: NonNullable<Json>,"id"?: never,"staff_user_id"?: string | null,"target_id"?: string | null,"target_type"?: string | null
                  }
                  Update: {
                    "action"?: string,"at"?: string,"detail"?: NonNullable<Json>,"id"?: never,"staff_user_id"?: string | null,"target_id"?: string | null,"target_type"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"staff_members": {
                  Row: {
                    "created_at": string,"created_by": string | null,"last_seen": string | null,"role": string,"step_up_at": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"last_seen"?: string | null,"role": string,"step_up_at"?: string | null,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"last_seen"?: string | null,"role"?: string,"step_up_at"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"staff_pending_actions": {
                  Row: {
                    "action": string,"decided_at": string | null,"decided_by": string | null,"expires_at": string,"id": string,"payload": NonNullable<Json>,"requested_at": string,"requested_by": string | null,"status": string,"summary": string,"target_id": string | null,"target_type": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"decided_at"?: string | null,"decided_by"?: string | null,"expires_at"?: string,"id"?: string,"payload"?: NonNullable<Json>,"requested_at"?: string,"requested_by"?: string | null,"status"?: string,"summary": string,"target_id"?: string | null,"target_type"?: string | null
                  }
                  Update: {
                    "action"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"expires_at"?: string,"id"?: string,"payload"?: NonNullable<Json>,"requested_at"?: string,"requested_by"?: string | null,"status"?: string,"summary"?: string,"target_id"?: string | null,"target_type"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"training_completions": {
                  Row: {
                    "alert_id": string | null,"completed_at": string,"id": string,"member_id": string,"module_id": string,"organization_id": string,"score": number,"total": number
                  }
                  ComputedFields: never
                  Insert: {
                    "alert_id"?: string | null,"completed_at"?: string,"id"?: string,"member_id": string,"module_id": string,"organization_id": string,"score": number,"total": number
                  }
                  Update: {
                    "alert_id"?: string | null,"completed_at"?: string,"id"?: string,"member_id"?: string,"module_id"?: string,"organization_id"?: string,"score"?: number,"total"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "training_completions_alert_id_fkey"
      columns: ["alert_id"]
isOneToOne: false
      referencedRelation: "alerts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "training_completions_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "training_completions_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"user_devices": {
                  Row: {
                    "device_hash": string,"first_seen_at": string,"id": string,"ip_prefix": string | null,"label": string,"last_seen_at": string,"revoked_at": string | null,"session_id": string | null,"trusted_phone": boolean,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "device_hash": string,"first_seen_at"?: string,"id"?: string,"ip_prefix"?: string | null,"label": string,"last_seen_at"?: string,"revoked_at"?: string | null,"session_id"?: string | null,"trusted_phone"?: boolean,"user_id": string
                  }
                  Update: {
                    "device_hash"?: string,"first_seen_at"?: string,"id"?: string,"ip_prefix"?: string | null,"label"?: string,"last_seen_at"?: string,"revoked_at"?: string | null,"session_id"?: string | null,"trusted_phone"?: boolean,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"verification_requests": {
                  Row: {
                    "alert_id": string | null,"context": NonNullable<Json>,"counterparty_id": string | null,"created_at": string,"expires_at": string,"guest_channel": string | null,"guest_contact_id": string | null,"guest_expires_at": string | null,"guest_token_hash": string | null,"id": string,"question": string,"requested_by": string | null,"requester_org_id": string,"responded_at": string | null,"responded_by": string | null,"response_note": string | null,"status": string,"subject_id": string | null,"subject_type": string,"target_org_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "alert_id"?: string | null,"context"?: NonNullable<Json>,"counterparty_id"?: string | null,"created_at"?: string,"expires_at"?: string,"guest_channel"?: string | null,"guest_contact_id"?: string | null,"guest_expires_at"?: string | null,"guest_token_hash"?: string | null,"id"?: string,"question": string,"requested_by"?: string | null,"requester_org_id": string,"responded_at"?: string | null,"responded_by"?: string | null,"response_note"?: string | null,"status"?: string,"subject_id"?: string | null,"subject_type": string,"target_org_id"?: string | null
                  }
                  Update: {
                    "alert_id"?: string | null,"context"?: NonNullable<Json>,"counterparty_id"?: string | null,"created_at"?: string,"expires_at"?: string,"guest_channel"?: string | null,"guest_contact_id"?: string | null,"guest_expires_at"?: string | null,"guest_token_hash"?: string | null,"id"?: string,"question"?: string,"requested_by"?: string | null,"requester_org_id"?: string,"responded_at"?: string | null,"responded_by"?: string | null,"response_note"?: string | null,"status"?: string,"subject_id"?: string | null,"subject_type"?: string,"target_org_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "verification_requests_alert_id_fkey"
      columns: ["alert_id"]
isOneToOne: false
      referencedRelation: "alerts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "verification_requests_counterparty_id_fkey"
      columns: ["counterparty_id"]
isOneToOne: false
      referencedRelation: "counterparties"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "verification_requests_guest_contact_id_fkey"
      columns: ["guest_contact_id"]
isOneToOne: false
      referencedRelation: "contacts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "verification_requests_requested_by_fkey"
      columns: ["requested_by"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "verification_requests_requester_org_id_fkey"
      columns: ["requester_org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "verification_requests_target_org_id_fkey"
      columns: ["target_org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"verification_secrets": {
                  Row: {
                    "created_at": string,"iban": string | null,"iban_last4": string | null,"request_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"iban"?: string | null,"iban_last4"?: string | null,"request_id": string
                  }
                  Update: {
                    "created_at"?: string,"iban"?: string | null,"iban_last4"?: string | null,"request_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "verification_secrets_request_id_fkey"
      columns: ["request_id"]
isOneToOne: true
      referencedRelation: "verification_requests"
      referencedColumns: ["id"]
    }
                  ]
                },"waitlist_requests": {
                  Row: {
                    "company_name": string,"consent_version": string,"contact_name": string,"created_at": string,"email": string,"id": string,"partner_hint": string | null,"siren": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_name": string,"consent_version": string,"contact_name": string,"created_at"?: string,"email": string,"id"?: string,"partner_hint"?: string | null,"siren": string,"status"?: string
                  }
                  Update: {
                    "company_name"?: string,"consent_version"?: string,"contact_name"?: string,"created_at"?: string,"email"?: string,"id"?: string,"partner_hint"?: string | null,"siren"?: string,"status"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "disputes_overdue": {
                  Row: {
                    "channel": string,"created_at": string,"email_verified_at": string | null,"id": string,"identifier_kind": string | null,"review_started_at": string | null,"status": string,"waiting_for": string | null
                  }
                  ComputedFields: never
                  Insert: {
                           "channel"?: string | null,"created_at"?: string | null,"email_verified_at"?: string | null,"id"?: string | null,"identifier_kind"?: string | null,"review_started_at"?: string | null,"status"?: string | null,"waiting_for"?: never
                         }
                        Update: {
                           "channel"?: string | null,"created_at"?: string | null,"email_verified_at"?: string | null,"id"?: string | null,"identifier_kind"?: string | null,"review_started_at"?: string | null,"status"?: string | null,"waiting_for"?: never
                         }
                        Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "export_personal_data":
{ Args: { "p_email": string,"p_user": string }; Returns: Json
                           },
"has_org_role":
{ Args: { "org": string,"roles": (Database["public"]['Enums']["member_role"])[] }; Returns: boolean
                           },
"hit_rate_limit":
{ Args: { "p_key": string,"p_max": number,"p_window_seconds": number }; Returns: boolean
                           },
"identifier_hash":
{ Args: { "kind": string,"raw": string }; Returns: string
                           },
"is_org_member":
{ Args: { "org": string }; Returns: boolean
                           },
"lookup_identifier":
{ Args: { "kind": string,"raw": string }; Returns: {
              "category": string,"entry_id": string,"first_seen": string,"fraud_reports": number,"label": string,"last_seen": string,"legit_reports": number,"source": string,"status": string,"under_review": boolean
            }[]
                           },
"moderation_bot":
{ Args: { "p_rule": string }; Returns: number
                           },
"next_invoice_number":
{ Args: { "org": string }; Returns: string
                           },
"normalize_identifier":
{ Args: { "kind": string,"raw": string }; Returns: string
                           },
"purge_expired_personal_data":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"report_identifier":
{ Args: { "kind": string,"org": string,"raw": string,"verdict": string }; Returns: undefined
                           },
"report_identifier_system":
{ Args: { "kind": string,"org": string,"raw": string,"verdict": string }; Returns: undefined
                           },
"review_dispute":
{ Args: { "dispute": string,"new_status": string,"note": string }; Returns: undefined
                           },
"revoke_auth_session":
{ Args: { "p_session": string,"p_user": string }; Returns: undefined
                           },
"seed_threat":
{ Args: { "category": string,"kind": string,"label": string,"raw": string,"status": string }; Returns: undefined
                           },
"seed_threat_at":
{ Args: { "category": string,"kind": string,"label": string,"raw": string,"seen": string,"status": string }; Returns: undefined
                           },
"shield_is_banned":
{ Args: { "p_ip_hash": string }; Returns: boolean
                           },
"shield_network_blocked":
{ Args: { "p_ip": string }; Returns: boolean
                           },
"shield_rate_limited":
{ Args: { "p_ip_hash": string,"p_path": string }; Returns: undefined
                           },
"shield_trip":
{ Args: { "p_ban_minutes": number,"p_detail": Json,"p_ip_hash": string,"p_kind": string,"p_path": string }; Returns: number
                           },
"staff_alert_stats":
{ Args: Record<PropertyKey, never>; Returns: {
              "level": string,"n": number,"status": string
            }[]
                           },
"staff_cron_runs":
{ Args: Record<PropertyKey, never>; Returns: {
              "end_time": string,"jobname": string,"message": string,"start_time": string,"status": string
            }[]
                           },
"staff_levels":
{ Args: Record<PropertyKey, never>; Returns: {
              "certification_level": number,"n": number
            }[]
                           },
"staff_org_overview":
{ Args: { "p_kind"?: string,"p_level"?: number,"p_limit"?: number,"p_offset"?: number,"p_sanctioned"?: boolean,"p_search"?: string }; Returns: {
              "certification_level": number,"created_at": string,"id": string,"kind": string,"members": number,"name": string,"partner_status": string,"relationships": number,"sanction": string,"siren": string,"sponsor_id": string,"sponsor_name": string,"total": number
            }[]
                           },
"staff_partner_clients":
{ Args: Record<PropertyKey, never>; Returns: {
              "active": number,"kind": string,"partner_name": string,"partner_org_id": string,"pending": number
            }[]
                           },
"staff_security_hourly":
{ Args: Record<PropertyKey, never>; Returns: {
              "hour": string,"kind": string,"n": number
            }[]
                           },
"threat_stats":
{ Args: Record<PropertyKey, never>; Returns: {
              "kind": string,"n": number,"status": string
            }[]
                           }
          }
          Enums: {
            "counterparty_kind": "supplier"|"customer"|"partner"|"other","member_role": "owner"|"admin"|"manager"|"accountant"|"employee"|"viewer"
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
            "counterparty_kind": ["supplier", "customer", "partner", "other"],"member_role": ["owner", "admin", "manager", "accountant", "employee", "viewer"]
          }
        }
} as const
