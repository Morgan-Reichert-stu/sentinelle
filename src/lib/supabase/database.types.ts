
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
                    "action": string,"attempts": number,"binding_hash": string,"code": string,"consumed_at": string | null,"created_at": string,"decided_at": string | null,"detail": string | null,"expires_at": string,"id": string,"organization_id": string,"requester_agent": string | null,"requester_device": string | null,"status": string,"title": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"attempts"?: number,"binding_hash": string,"code": string,"consumed_at"?: string | null,"created_at"?: string,"decided_at"?: string | null,"detail"?: string | null,"expires_at"?: string,"id"?: string,"organization_id": string,"requester_agent"?: string | null,"requester_device"?: string | null,"status"?: string,"title": string,"user_id": string
                  }
                  Update: {
                    "action"?: string,"attempts"?: number,"binding_hash"?: string,"code"?: string,"consumed_at"?: string | null,"created_at"?: string,"decided_at"?: string | null,"detail"?: string | null,"expires_at"?: string,"id"?: string,"organization_id"?: string,"requester_agent"?: string | null,"requester_device"?: string | null,"status"?: string,"title"?: string,"user_id"?: string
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
                },"agent_eval_cases": {
                  Row: {
                    "agent_code": string | null,"attack_type_id": string | null,"expected": NonNullable<Json>,"id": string,"input": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "agent_code"?: string | null,"attack_type_id"?: string | null,"expected": NonNullable<Json>,"id": string,"input": NonNullable<Json>
                  }
                  Update: {
                    "agent_code"?: string | null,"attack_type_id"?: string | null,"expected"?: NonNullable<Json>,"id"?: string,"input"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "agent_eval_cases_agent_code_fkey"
      columns: ["agent_code"]
isOneToOne: false
      referencedRelation: "agents"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "agent_eval_cases_attack_type_id_fkey"
      columns: ["attack_type_id"]
isOneToOne: false
      referencedRelation: "attack_type_activity"
      referencedColumns: ["attack_type_id"]
    },{
      foreignKeyName: "agent_eval_cases_attack_type_id_fkey"
      columns: ["attack_type_id"]
isOneToOne: false
      referencedRelation: "attack_types"
      referencedColumns: ["id"]
    }
                  ]
                },"agent_eval_results": {
                  Row: {
                    "case_id": string,"detail": Json | null,"model": string,"passed": boolean,"prompt_version": number,"run_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "case_id": string,"detail"?: Json | null,"model": string,"passed": boolean,"prompt_version": number,"run_at"?: string
                  }
                  Update: {
                    "case_id"?: string,"detail"?: Json | null,"model"?: string,"passed"?: boolean,"prompt_version"?: number,"run_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "agent_eval_results_case_id_fkey"
      columns: ["case_id"]
isOneToOne: false
      referencedRelation: "agent_eval_cases"
      referencedColumns: ["id"]
    }
                  ]
                },"agent_knowledge": {
                  Row: {
                    "attack_type_id": string | null,"body": string,"content_trust": string,"id": string,"kind": string,"organization_id": string | null,"title": string,"updated_at": string,"valid_until": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "attack_type_id"?: string | null,"body": string,"content_trust": string,"id"?: string,"kind": string,"organization_id"?: string | null,"title": string,"updated_at"?: string,"valid_until"?: string | null
                  }
                  Update: {
                    "attack_type_id"?: string | null,"body"?: string,"content_trust"?: string,"id"?: string,"kind"?: string,"organization_id"?: string | null,"title"?: string,"updated_at"?: string,"valid_until"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "agent_knowledge_attack_type_id_fkey"
      columns: ["attack_type_id"]
isOneToOne: false
      referencedRelation: "attack_type_activity"
      referencedColumns: ["attack_type_id"]
    },{
      foreignKeyName: "agent_knowledge_attack_type_id_fkey"
      columns: ["attack_type_id"]
isOneToOne: false
      referencedRelation: "attack_types"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "agent_knowledge_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"agent_memory": {
                  Row: {
                    "confirmed_by": string | null,"expires_at": string | null,"id": string,"key": string,"organization_id": string,"source_run_id": string | null,"subject_id": string | null,"subject_type": string,"updated_at": string,"value": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "confirmed_by"?: string | null,"expires_at"?: string | null,"id"?: string,"key": string,"organization_id": string,"source_run_id"?: string | null,"subject_id"?: string | null,"subject_type": string,"updated_at"?: string,"value": NonNullable<Json>
                  }
                  Update: {
                    "confirmed_by"?: string | null,"expires_at"?: string | null,"id"?: string,"key"?: string,"organization_id"?: string,"source_run_id"?: string | null,"subject_id"?: string | null,"subject_type"?: string,"updated_at"?: string,"value"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "agent_memory_confirmed_by_fkey"
      columns: ["confirmed_by"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "agent_memory_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "agent_memory_source_run_id_fkey"
      columns: ["source_run_id"]
isOneToOne: false
      referencedRelation: "agent_runs"
      referencedColumns: ["id"]
    }
                  ]
                },"agent_prompts": {
                  Row: {
                    "agent_code": string,"body": string,"body_hash": string,"created_at": string,"is_current": boolean,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "agent_code": string,"body": string,"body_hash": string,"created_at"?: string,"is_current"?: boolean,"version": number
                  }
                  Update: {
                    "agent_code"?: string,"body"?: string,"body_hash"?: string,"created_at"?: string,"is_current"?: boolean,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "agent_prompts_agent_code_fkey"
      columns: ["agent_code"]
isOneToOne: false
      referencedRelation: "agents"
      referencedColumns: ["code"]
    }
                  ]
                },"agent_proposals": {
                  Row: {
                    "action": string,"action_approval_id": string | null,"alert_id": string | null,"binding_hash": string,"created_at": string,"decided_at": string | null,"decided_by": string | null,"entity_id": string,"entity_type": string,"expires_at": string,"id": string,"investigation_id": string | null,"organization_id": string,"payload": NonNullable<Json>,"reason": string,"run_id": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"action_approval_id"?: string | null,"alert_id"?: string | null,"binding_hash": string,"created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"entity_id": string,"entity_type": string,"expires_at"?: string,"id"?: string,"investigation_id"?: string | null,"organization_id": string,"payload"?: NonNullable<Json>,"reason": string,"run_id"?: string | null,"status"?: string
                  }
                  Update: {
                    "action"?: string,"action_approval_id"?: string | null,"alert_id"?: string | null,"binding_hash"?: string,"created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"entity_id"?: string,"entity_type"?: string,"expires_at"?: string,"id"?: string,"investigation_id"?: string | null,"organization_id"?: string,"payload"?: NonNullable<Json>,"reason"?: string,"run_id"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "agent_proposals_action_approval_id_fkey"
      columns: ["action_approval_id"]
isOneToOne: false
      referencedRelation: "action_approvals"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "agent_proposals_alert_id_fkey"
      columns: ["alert_id"]
isOneToOne: false
      referencedRelation: "alerts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "agent_proposals_decided_by_fkey"
      columns: ["decided_by"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "agent_proposals_investigation_id_fkey"
      columns: ["investigation_id"]
isOneToOne: false
      referencedRelation: "investigations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "agent_proposals_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "agent_proposals_run_id_fkey"
      columns: ["run_id"]
isOneToOne: false
      referencedRelation: "agent_runs"
      referencedColumns: ["id"]
    }
                  ]
                },"agent_runs": {
                  Row: {
                    "agent_code": string,"cost_eur": number,"error": string | null,"finished_at": string | null,"id": string,"injection_suspected": boolean,"input_tokens": number,"model": string,"organization_id": string,"output_tokens": number,"prompt_version": number | null,"started_at": string,"status": string,"task_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "agent_code": string,"cost_eur"?: number,"error"?: string | null,"finished_at"?: string | null,"id"?: string,"injection_suspected"?: boolean,"input_tokens"?: number,"model": string,"organization_id": string,"output_tokens"?: number,"prompt_version"?: number | null,"started_at"?: string,"status"?: string,"task_id": string
                  }
                  Update: {
                    "agent_code"?: string,"cost_eur"?: number,"error"?: string | null,"finished_at"?: string | null,"id"?: string,"injection_suspected"?: boolean,"input_tokens"?: number,"model"?: string,"organization_id"?: string,"output_tokens"?: number,"prompt_version"?: number | null,"started_at"?: string,"status"?: string,"task_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "agent_runs_agent_code_fkey"
      columns: ["agent_code"]
isOneToOne: false
      referencedRelation: "agents"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "agent_runs_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "agent_runs_task_id_fkey"
      columns: ["task_id"]
isOneToOne: false
      referencedRelation: "agent_tasks"
      referencedColumns: ["id"]
    }
                  ]
                },"agent_tasks": {
                  Row: {
                    "agent_code": string,"attempts": number,"created_at": string,"event_id": string | null,"finished_at": string | null,"id": string,"idempotency_key": string,"input": NonNullable<Json>,"investigation_id": string | null,"kind": string,"last_error": string | null,"locked_by": string | null,"locked_until": string | null,"max_attempts": number,"organization_id": string,"output": Json | null,"parent_task_id": string | null,"priority": number,"run_after": string,"started_at": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "agent_code": string,"attempts"?: number,"created_at"?: string,"event_id"?: string | null,"finished_at"?: string | null,"id"?: string,"idempotency_key": string,"input"?: NonNullable<Json>,"investigation_id"?: string | null,"kind": string,"last_error"?: string | null,"locked_by"?: string | null,"locked_until"?: string | null,"max_attempts"?: number,"organization_id": string,"output"?: Json | null,"parent_task_id"?: string | null,"priority"?: number,"run_after"?: string,"started_at"?: string | null,"status"?: string
                  }
                  Update: {
                    "agent_code"?: string,"attempts"?: number,"created_at"?: string,"event_id"?: string | null,"finished_at"?: string | null,"id"?: string,"idempotency_key"?: string,"input"?: NonNullable<Json>,"investigation_id"?: string | null,"kind"?: string,"last_error"?: string | null,"locked_by"?: string | null,"locked_until"?: string | null,"max_attempts"?: number,"organization_id"?: string,"output"?: Json | null,"parent_task_id"?: string | null,"priority"?: number,"run_after"?: string,"started_at"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "agent_tasks_agent_code_fkey"
      columns: ["agent_code"]
isOneToOne: false
      referencedRelation: "agents"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "agent_tasks_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "agent_tasks_investigation_id_fkey"
      columns: ["investigation_id"]
isOneToOne: false
      referencedRelation: "investigations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "agent_tasks_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "agent_tasks_parent_task_id_fkey"
      columns: ["parent_task_id"]
isOneToOne: false
      referencedRelation: "agent_tasks"
      referencedColumns: ["id"]
    }
                  ]
                },"agent_tool_calls": {
                  Row: {
                    "arguments": NonNullable<Json>,"called_at": string,"duration_ms": number | null,"id": string,"organization_id": string,"result_summary": string | null,"run_id": string,"status": string,"tool_code": string
                  }
                  ComputedFields: never
                  Insert: {
                    "arguments"?: NonNullable<Json>,"called_at"?: string,"duration_ms"?: number | null,"id"?: string,"organization_id": string,"result_summary"?: string | null,"run_id": string,"status": string,"tool_code": string
                  }
                  Update: {
                    "arguments"?: NonNullable<Json>,"called_at"?: string,"duration_ms"?: number | null,"id"?: string,"organization_id"?: string,"result_summary"?: string | null,"run_id"?: string,"status"?: string,"tool_code"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "agent_tool_calls_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "agent_tool_calls_run_id_fkey"
      columns: ["run_id"]
isOneToOne: false
      referencedRelation: "agent_runs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "agent_tool_calls_tool_code_fkey"
      columns: ["tool_code"]
isOneToOne: false
      referencedRelation: "agent_tools"
      referencedColumns: ["code"]
    }
                  ]
                },"agent_tool_grants": {
                  Row: {
                    "agent_code": string,"tool_code": string
                  }
                  ComputedFields: never
                  Insert: {
                    "agent_code": string,"tool_code": string
                  }
                  Update: {
                    "agent_code"?: string,"tool_code"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "agent_tool_grants_agent_code_fkey"
      columns: ["agent_code"]
isOneToOne: false
      referencedRelation: "agents"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "agent_tool_grants_tool_code_fkey"
      columns: ["tool_code"]
isOneToOne: false
      referencedRelation: "agent_tools"
      referencedColumns: ["code"]
    }
                  ]
                },"agent_tools": {
                  Row: {
                    "code": string,"description": string,"kind": string,"reads": (string)[],"writes": (string)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"description": string,"kind": string,"reads"?: (string)[],"writes"?: (string)[]
                  }
                  Update: {
                    "code"?: string,"description"?: string,"kind"?: string,"reads"?: (string)[],"writes"?: (string)[]
                  }
                  Relationships: [
                    
                  ]
                },"agents": {
                  Row: {
                    "can_propose": boolean,"code": string,"created_at": string,"handles": (string)[],"is_enabled": boolean,"model": string,"name": string,"role": string
                  }
                  ComputedFields: never
                  Insert: {
                    "can_propose"?: boolean,"code": string,"created_at"?: string,"handles"?: (string)[],"is_enabled"?: boolean,"model": string,"name": string,"role": string
                  }
                  Update: {
                    "can_propose"?: boolean,"code"?: string,"created_at"?: string,"handles"?: (string)[],"is_enabled"?: boolean,"model"?: string,"name"?: string,"role"?: string
                  }
                  Relationships: [
                    
                  ]
                },"alert_calls": {
                  Row: {
                    "acknowledged_at": string | null,"alert_id": string,"call_sid": string | null,"created_at": string,"depth": number,"escalated_to": string | null,"id": string,"member_id": string,"organization_id": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "acknowledged_at"?: string | null,"alert_id": string,"call_sid"?: string | null,"created_at"?: string,"depth"?: number,"escalated_to"?: string | null,"id"?: string,"member_id": string,"organization_id": string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "acknowledged_at"?: string | null,"alert_id"?: string,"call_sid"?: string | null,"created_at"?: string,"depth"?: number,"escalated_to"?: string | null,"id"?: string,"member_id"?: string,"organization_id"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "alert_calls_alert_id_fkey"
      columns: ["alert_id"]
isOneToOne: false
      referencedRelation: "alerts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "alert_calls_escalated_to_fkey"
      columns: ["escalated_to"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "alert_calls_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "alert_calls_organization_id_fkey"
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
                    "amount_at_stake": number | null,"attack_type_id": string | null,"callback_contact_id": string | null,"category": string | null,"created_at": string,"entity_id": string | null,"entity_type": string,"id": string,"investigation_id": string,"level": string,"organization_id": string,"resolution_note": string | null,"resolved_at": string | null,"resolved_by": string | null,"status": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_at_stake"?: number | null,"attack_type_id"?: string | null,"callback_contact_id"?: string | null,"category"?: string | null,"created_at"?: string,"entity_id"?: string | null,"entity_type": string,"id"?: string,"investigation_id": string,"level": string,"organization_id": string,"resolution_note"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: string,"title": string
                  }
                  Update: {
                    "amount_at_stake"?: number | null,"attack_type_id"?: string | null,"callback_contact_id"?: string | null,"category"?: string | null,"created_at"?: string,"entity_id"?: string | null,"entity_type"?: string,"id"?: string,"investigation_id"?: string,"level"?: string,"organization_id"?: string,"resolution_note"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "alerts_attack_type_id_fkey"
      columns: ["attack_type_id"]
isOneToOne: false
      referencedRelation: "attack_type_activity"
      referencedColumns: ["attack_type_id"]
    },{
      foreignKeyName: "alerts_attack_type_id_fkey"
      columns: ["attack_type_id"]
isOneToOne: false
      referencedRelation: "attack_types"
      referencedColumns: ["id"]
    },{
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
                },"assistant_messages": {
                  Row: {
                    "body": string,"channel": string,"created_at": string,"id": string,"intent": string | null,"member_id": string,"organization_id": string,"role": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"channel": string,"created_at"?: string,"id"?: string,"intent"?: string | null,"member_id": string,"organization_id": string,"role": string
                  }
                  Update: {
                    "body"?: string,"channel"?: string,"created_at"?: string,"id"?: string,"intent"?: string | null,"member_id"?: string,"organization_id"?: string,"role"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "assistant_messages_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assistant_messages_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"attack_controls": {
                  Row: {
                    "attack_id": string,"control_code": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attack_id": string,"control_code": string
                  }
                  Update: {
                    "attack_id"?: string,"control_code"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "attack_controls_attack_id_fkey"
      columns: ["attack_id"]
isOneToOne: false
      referencedRelation: "attack_type_activity"
      referencedColumns: ["attack_type_id"]
    },{
      foreignKeyName: "attack_controls_attack_id_fkey"
      columns: ["attack_id"]
isOneToOne: false
      referencedRelation: "attack_types"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attack_controls_control_code_fkey"
      columns: ["control_code"]
isOneToOne: false
      referencedRelation: "control_catalog"
      referencedColumns: ["code"]
    }
                  ]
                },"attack_signals": {
                  Row: {
                    "attack_id": string,"signal_code": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attack_id": string,"signal_code": string
                  }
                  Update: {
                    "attack_id"?: string,"signal_code"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "attack_signals_attack_id_fkey"
      columns: ["attack_id"]
isOneToOne: false
      referencedRelation: "attack_type_activity"
      referencedColumns: ["attack_type_id"]
    },{
      foreignKeyName: "attack_signals_attack_id_fkey"
      columns: ["attack_id"]
isOneToOne: false
      referencedRelation: "attack_types"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attack_signals_signal_code_fkey"
      columns: ["signal_code"]
isOneToOne: false
      referencedRelation: "signal_catalog"
      referencedColumns: ["code"]
    }
                  ]
                },"attack_types": {
                  Row: {
                    "ai_amplified": boolean,"channels": (string)[],"family": string,"id": string,"main_defence": string | null,"name_en": string,"name_fr": string,"product_coverage": string,"reviewed_on": string | null,"sector_notes": NonNullable<Json>,"severity": string,"target_roles": (string)[],"typical_pretext": string,"version": number,"warning_signs": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_amplified"?: boolean,"channels"?: (string)[],"family": string,"id": string,"main_defence"?: string | null,"name_en": string,"name_fr": string,"product_coverage": string,"reviewed_on"?: string | null,"sector_notes"?: NonNullable<Json>,"severity": string,"target_roles"?: (string)[],"typical_pretext": string,"version"?: number,"warning_signs"?: string | null
                  }
                  Update: {
                    "ai_amplified"?: boolean,"channels"?: (string)[],"family"?: string,"id"?: string,"main_defence"?: string | null,"name_en"?: string,"name_fr"?: string,"product_coverage"?: string,"reviewed_on"?: string | null,"sector_notes"?: NonNullable<Json>,"severity"?: string,"target_roles"?: (string)[],"typical_pretext"?: string,"version"?: number,"warning_signs"?: string | null
                  }
                  Relationships: [
                    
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
                },"callback_logs": {
                  Row: {
                    "alert_id": string | null,"bank_account_id": string | null,"called_by": string,"created_at": string,"id": string,"note": string | null,"number_last4": string | null,"number_source": string,"organization_id": string,"outcome": string,"person_called": string,"proposal_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "alert_id"?: string | null,"bank_account_id"?: string | null,"called_by": string,"created_at"?: string,"id"?: string,"note"?: string | null,"number_last4"?: string | null,"number_source": string,"organization_id": string,"outcome": string,"person_called": string,"proposal_id"?: string | null
                  }
                  Update: {
                    "alert_id"?: string | null,"bank_account_id"?: string | null,"called_by"?: string,"created_at"?: string,"id"?: string,"note"?: string | null,"number_last4"?: string | null,"number_source"?: string,"organization_id"?: string,"outcome"?: string,"person_called"?: string,"proposal_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "callback_logs_alert_id_fkey"
      columns: ["alert_id"]
isOneToOne: false
      referencedRelation: "alerts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "callback_logs_bank_account_id_fkey"
      columns: ["bank_account_id"]
isOneToOne: false
      referencedRelation: "bank_accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "callback_logs_called_by_fkey"
      columns: ["called_by"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "callback_logs_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "callback_logs_proposal_id_fkey"
      columns: ["proposal_id"]
isOneToOne: false
      referencedRelation: "agent_proposals"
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
                },"control_catalog": {
                  Row: {
                    "code": string,"description": string,"performed_by": string,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"description": string,"performed_by": string,"type": string
                  }
                  Update: {
                    "code"?: string,"description"?: string,"performed_by"?: string,"type"?: string
                  }
                  Relationships: [
                    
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
                    "assigned_to": string | null,"body_erased_at": string | null,"body_text": string,"contact_id": string | null,"counterparty_id": string | null,"created_at": string,"direction": string,"folder": string,"from_address": string,"from_name": string | null,"headers": NonNullable<Json>,"id": string,"is_read": boolean,"organization_id": string,"received_at": string,"reply_to": string | null,"subject": string,"to_addresses": (string)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_to"?: string | null,"body_erased_at"?: string | null,"body_text"?: string,"contact_id"?: string | null,"counterparty_id"?: string | null,"created_at"?: string,"direction"?: string,"folder"?: string,"from_address": string,"from_name"?: string | null,"headers"?: NonNullable<Json>,"id"?: string,"is_read"?: boolean,"organization_id": string,"received_at"?: string,"reply_to"?: string | null,"subject"?: string,"to_addresses"?: (string)[]
                  }
                  Update: {
                    "assigned_to"?: string | null,"body_erased_at"?: string | null,"body_text"?: string,"contact_id"?: string | null,"counterparty_id"?: string | null,"created_at"?: string,"direction"?: string,"folder"?: string,"from_address"?: string,"from_name"?: string | null,"headers"?: NonNullable<Json>,"id"?: string,"is_read"?: boolean,"organization_id"?: string,"received_at"?: string,"reply_to"?: string | null,"subject"?: string,"to_addresses"?: (string)[]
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
                },"honeypot_hits": {
                  Row: {
                    "alert_id": string | null,"details": NonNullable<Json>,"entity_id": string | null,"honeypot_id": string,"id": string,"occurred_at": string,"organization_id": string,"source": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alert_id"?: string | null,"details"?: NonNullable<Json>,"entity_id"?: string | null,"honeypot_id": string,"id"?: string,"occurred_at"?: string,"organization_id": string,"source": string
                  }
                  Update: {
                    "alert_id"?: string | null,"details"?: NonNullable<Json>,"entity_id"?: string | null,"honeypot_id"?: string,"id"?: string,"occurred_at"?: string,"organization_id"?: string,"source"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "honeypot_hits_alert_id_fkey"
      columns: ["alert_id"]
isOneToOne: false
      referencedRelation: "alerts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "honeypot_hits_honeypot_id_fkey"
      columns: ["honeypot_id"]
isOneToOne: false
      referencedRelation: "honeypots"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "honeypot_hits_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"honeypots": {
                  Row: {
                    "created_at": string,"created_by": string | null,"hits": number,"id": string,"is_active": boolean,"kind": string,"label": string,"last_hit_at": string | null,"organization_id": string,"simulated": boolean,"value": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"hits"?: number,"id"?: string,"is_active"?: boolean,"kind": string,"label": string,"last_hit_at"?: string | null,"organization_id": string,"simulated"?: boolean,"value": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"hits"?: number,"id"?: string,"is_active"?: boolean,"kind"?: string,"label"?: string,"last_hit_at"?: string | null,"organization_id"?: string,"simulated"?: boolean,"value"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "honeypots_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "honeypots_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"integration_secrets": {
                  Row: {
                    "account_email": string | null,"ciphertext": string,"connected_by": string | null,"created_at": string,"organization_id": string,"provider": string
                  }
                  ComputedFields: never
                  Insert: {
                    "account_email"?: string | null,"ciphertext": string,"connected_by"?: string | null,"created_at"?: string,"organization_id": string,"provider": string
                  }
                  Update: {
                    "account_email"?: string | null,"ciphertext"?: string,"connected_by"?: string | null,"created_at"?: string,"organization_id"?: string,"provider"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "integration_secrets_connected_by_fkey"
      columns: ["connected_by"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "integration_secrets_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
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
                    "agent": string,"agent_run_id": string | null,"created_at": string,"detail": NonNullable<Json>,"dimension": string | null,"id": number,"investigation_id": string,"label": string,"organization_id": string,"outcome": string,"tool": string | null,"weight": number
                  }
                  ComputedFields: never
                  Insert: {
                    "agent": string,"agent_run_id"?: string | null,"created_at"?: string,"detail"?: NonNullable<Json>,"dimension"?: string | null,"id"?: never,"investigation_id": string,"label": string,"organization_id": string,"outcome": string,"tool"?: string | null,"weight"?: number
                  }
                  Update: {
                    "agent"?: string,"agent_run_id"?: string | null,"created_at"?: string,"detail"?: NonNullable<Json>,"dimension"?: string | null,"id"?: never,"investigation_id"?: string,"label"?: string,"organization_id"?: string,"outcome"?: string,"tool"?: string | null,"weight"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "investigation_steps_agent_run_id_fkey"
      columns: ["agent_run_id"]
isOneToOne: false
      referencedRelation: "agent_runs"
      referencedColumns: ["id"]
    },{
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
                    "ai_model": string | null,"attack_type_id": string | null,"completed_at": string | null,"counterparty_id": string | null,"entity_id": string | null,"entity_type": string,"event_id": string | null,"id": string,"novelty": number | null,"organization_id": string,"pressure": number | null,"recommendation": string | null,"risk_level": string | null,"risk_score": number | null,"stakes": number | null,"started_at": string,"status": string,"summary": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_model"?: string | null,"attack_type_id"?: string | null,"completed_at"?: string | null,"counterparty_id"?: string | null,"entity_id"?: string | null,"entity_type": string,"event_id"?: string | null,"id"?: string,"novelty"?: number | null,"organization_id": string,"pressure"?: number | null,"recommendation"?: string | null,"risk_level"?: string | null,"risk_score"?: number | null,"stakes"?: number | null,"started_at"?: string,"status"?: string,"summary"?: string | null
                  }
                  Update: {
                    "ai_model"?: string | null,"attack_type_id"?: string | null,"completed_at"?: string | null,"counterparty_id"?: string | null,"entity_id"?: string | null,"entity_type"?: string,"event_id"?: string | null,"id"?: string,"novelty"?: number | null,"organization_id"?: string,"pressure"?: number | null,"recommendation"?: string | null,"risk_level"?: string | null,"risk_score"?: number | null,"stakes"?: number | null,"started_at"?: string,"status"?: string,"summary"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "investigations_attack_type_id_fkey"
      columns: ["attack_type_id"]
isOneToOne: false
      referencedRelation: "attack_type_activity"
      referencedColumns: ["attack_type_id"]
    },{
      foreignKeyName: "investigations_attack_type_id_fkey"
      columns: ["attack_type_id"]
isOneToOne: false
      referencedRelation: "attack_types"
      referencedColumns: ["id"]
    },{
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
                },"member_passkeys": {
                  Row: {
                    "counter": number,"created_at": string,"credential_id": string,"id": string,"label": string | null,"last_used_at": string | null,"public_key": string,"transports": (string)[],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "counter"?: number,"created_at"?: string,"credential_id": string,"id"?: string,"label"?: string | null,"last_used_at"?: string | null,"public_key": string,"transports"?: (string)[],"user_id": string
                  }
                  Update: {
                    "counter"?: number,"created_at"?: string,"credential_id"?: string,"id"?: string,"label"?: string | null,"last_used_at"?: string | null,"public_key"?: string,"transports"?: (string)[],"user_id"?: string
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
                    "created_at": string,"email": string,"id": string,"organization_id": string | null,"source": string,"status": string,"unsubscribe_token": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"id"?: string,"organization_id"?: string | null,"source"?: string,"status"?: string,"unsubscribe_token": string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"id"?: string,"organization_id"?: string | null,"source"?: string,"status"?: string,"unsubscribe_token"?: string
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
                },"org_agent_settings": {
                  Row: {
                    "agent_code": string,"is_enabled": boolean,"monthly_token_limit": number | null,"organization_id": string,"params": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "agent_code": string,"is_enabled"?: boolean,"monthly_token_limit"?: number | null,"organization_id": string,"params"?: NonNullable<Json>
                  }
                  Update: {
                    "agent_code"?: string,"is_enabled"?: boolean,"monthly_token_limit"?: number | null,"organization_id"?: string,"params"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "org_agent_settings_agent_code_fkey"
      columns: ["agent_code"]
isOneToOne: false
      referencedRelation: "agents"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "org_agent_settings_organization_id_fkey"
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
                },"org_context_chunks": {
                  Row: {
                    "body": string,"content_trust": string,"dimension": string,"facts": NonNullable<Json>,"id": string,"key": string,"organization_id": string,"refreshed_at": string,"source": string,"title": string,"tsv": unknown
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"content_trust"?: string,"dimension": string,"facts"?: NonNullable<Json>,"id"?: string,"key": string,"organization_id": string,"refreshed_at"?: string,"source": string,"title": string,"tsv"?: never
                  }
                  Update: {
                    "body"?: string,"content_trust"?: string,"dimension"?: string,"facts"?: NonNullable<Json>,"id"?: string,"key"?: string,"organization_id"?: string,"refreshed_at"?: string,"source"?: string,"title"?: string,"tsv"?: never
                  }
                  Relationships: [
                    {
      foreignKeyName: "org_context_chunks_organization_id_fkey"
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
                },"organization_members": {
                  Row: {
                    "approval_limit": number,"created_at": string,"email": string,"full_name": string,"id": string,"is_active": boolean,"job_title": string | null,"manager_id": string | null,"organization_id": string,"phone": string | null,"role": Database["public"]['Enums']["member_role"],"source": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "approval_limit"?: number,"created_at"?: string,"email": string,"full_name": string,"id"?: string,"is_active"?: boolean,"job_title"?: string | null,"manager_id"?: string | null,"organization_id": string,"phone"?: string | null,"role"?: Database["public"]['Enums']["member_role"],"source"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "approval_limit"?: number,"created_at"?: string,"email"?: string,"full_name"?: string,"id"?: string,"is_active"?: boolean,"job_title"?: string | null,"manager_id"?: string | null,"organization_id"?: string,"phone"?: string | null,"role"?: Database["public"]['Enums']["member_role"],"source"?: string,"user_id"?: string | null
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
                    "address": string | null,"alert_threshold": number,"certification_level": number,"country": string,"created_at": string,"description": string | null,"email_domains": (string)[],"id": string,"kind": string,"name": string,"partner_approved_at": string | null,"partner_registration": string | null,"partner_status": string,"payment_terms": string | null,"registry_verified": boolean,"representative_identity_at": string | null,"representative_identity_method": string | null,"representative_name": string | null,"representative_registry_match": boolean,"representative_role": string | null,"representative_verified": boolean,"security_policy": string | null,"siren": string | null,"slug": string | null,"vat_number": string | null,"website": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"alert_threshold"?: number,"certification_level"?: number,"country"?: string,"created_at"?: string,"description"?: string | null,"email_domains"?: (string)[],"id"?: string,"kind"?: string,"name": string,"partner_approved_at"?: string | null,"partner_registration"?: string | null,"partner_status"?: string,"payment_terms"?: string | null,"registry_verified"?: boolean,"representative_identity_at"?: string | null,"representative_identity_method"?: string | null,"representative_name"?: string | null,"representative_registry_match"?: boolean,"representative_role"?: string | null,"representative_verified"?: boolean,"security_policy"?: string | null,"siren"?: string | null,"slug"?: string | null,"vat_number"?: string | null,"website"?: string | null
                  }
                  Update: {
                    "address"?: string | null,"alert_threshold"?: number,"certification_level"?: number,"country"?: string,"created_at"?: string,"description"?: string | null,"email_domains"?: (string)[],"id"?: string,"kind"?: string,"name"?: string,"partner_approved_at"?: string | null,"partner_registration"?: string | null,"partner_status"?: string,"payment_terms"?: string | null,"registry_verified"?: boolean,"representative_identity_at"?: string | null,"representative_identity_method"?: string | null,"representative_name"?: string | null,"representative_registry_match"?: boolean,"representative_role"?: string | null,"representative_verified"?: boolean,"security_policy"?: string | null,"siren"?: string | null,"slug"?: string | null,"vat_number"?: string | null,"website"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"partner_portfolios": {
                  Row: {
                    "attest_iban": string | null,"attest_iban_bank": string | null,"attest_identity": boolean,"client_org_id": string | null,"company_name": string,"created_at": string,"email": string | null,"id": string,"invited_by": string | null,"partner_org_id": string,"responded_at": string | null,"siren": string | null,"status": string,"token_hash": string | null,"via": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attest_iban"?: string | null,"attest_iban_bank"?: string | null,"attest_identity"?: boolean,"client_org_id"?: string | null,"company_name": string,"created_at"?: string,"email"?: string | null,"id"?: string,"invited_by"?: string | null,"partner_org_id": string,"responded_at"?: string | null,"siren"?: string | null,"status"?: string,"token_hash"?: string | null,"via"?: string
                  }
                  Update: {
                    "attest_iban"?: string | null,"attest_iban_bank"?: string | null,"attest_identity"?: boolean,"client_org_id"?: string | null,"company_name"?: string,"created_at"?: string,"email"?: string | null,"id"?: string,"invited_by"?: string | null,"partner_org_id"?: string,"responded_at"?: string | null,"siren"?: string | null,"status"?: string,"token_hash"?: string | null,"via"?: string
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
                },"reputation_disputes": {
                  Row: {
                    "created_at": string,"entry_id": string,"id": string,"organization_id": string | null,"reason": string,"requester_email": string,"requester_name": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"entry_id": string,"id"?: string,"organization_id"?: string | null,"reason": string,"requester_email": string,"requester_name": string,"status"?: string
                  }
                  Update: {
                    "created_at"?: string,"entry_id"?: string,"id"?: string,"organization_id"?: string | null,"reason"?: string,"requester_email"?: string,"requester_name"?: string,"status"?: string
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
                },"signal_catalog": {
                  Row: {
                    "code": string,"data_needed": string | null,"description": string,"detected_by": string,"dimension": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"data_needed"?: string | null,"description": string,"detected_by": string,"dimension"?: string | null
                  }
                  Update: {
                    "code"?: string,"data_needed"?: string | null,"description"?: string,"detected_by"?: string,"dimension"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"threat_watch_items": {
                  Row: {
                    "attack_type_id": string | null,"content_trust": string,"fetched_at": string,"id": string,"keywords": (string)[],"published_at": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"source_code": string,"status": string,"summary": string | null,"title": string,"url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attack_type_id"?: string | null,"content_trust"?: string,"fetched_at"?: string,"id"?: string,"keywords"?: (string)[],"published_at"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"source_code": string,"status": string,"summary"?: string | null,"title": string,"url": string
                  }
                  Update: {
                    "attack_type_id"?: string | null,"content_trust"?: string,"fetched_at"?: string,"id"?: string,"keywords"?: (string)[],"published_at"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"source_code"?: string,"status"?: string,"summary"?: string | null,"title"?: string,"url"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "threat_watch_items_attack_type_id_fkey"
      columns: ["attack_type_id"]
isOneToOne: false
      referencedRelation: "attack_type_activity"
      referencedColumns: ["attack_type_id"]
    },{
      foreignKeyName: "threat_watch_items_attack_type_id_fkey"
      columns: ["attack_type_id"]
isOneToOne: false
      referencedRelation: "attack_types"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "threat_watch_items_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "threat_watch_items_source_code_fkey"
      columns: ["source_code"]
isOneToOne: false
      referencedRelation: "threat_watch_sources"
      referencedColumns: ["code"]
    }
                  ]
                },"threat_watch_sources": {
                  Row: {
                    "code": string,"is_enabled": boolean,"last_error": string | null,"last_item_count": number,"last_run_at": string | null,"last_status": string | null,"name": string,"publisher": string,"url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"is_enabled"?: boolean,"last_error"?: string | null,"last_item_count"?: number,"last_run_at"?: string | null,"last_status"?: string | null,"name": string,"publisher": string,"url": string
                  }
                  Update: {
                    "code"?: string,"is_enabled"?: boolean,"last_error"?: string | null,"last_item_count"?: number,"last_run_at"?: string | null,"last_status"?: string | null,"name"?: string,"publisher"?: string,"url"?: string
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
                },"webauthn_challenges": {
                  Row: {
                    "challenge": string,"expires_at": string,"purpose": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "challenge": string,"expires_at": string,"purpose": string,"user_id": string
                  }
                  Update: {
                    "challenge"?: string,"expires_at"?: string,"purpose"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "agent_usage_monthly": {
                  Row: {
                    "agent_code": string,"cost_eur": number | null,"input_tokens": number | null,"month": string | null,"organization_id": string,"output_tokens": number | null,"runs": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "agent_runs_agent_code_fkey"
      columns: ["agent_code"]
isOneToOne: false
      referencedRelation: "agents"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "agent_runs_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"attack_type_activity": {
                  Row: {
                    "attack_type_id": string,"last_seen_at": string | null,"name_fr": string,"sightings_30d": number | null,"sightings_total": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "claim_agent_task":
{ Args: { "p_agent_codes": (string)[],"p_lease"?: string,"p_worker": string }; Returns: {
              "agent_code": string,
"attempts": number,
"created_at": string,
"event_id": string | null,
"finished_at": string | null,
"id": string,
"idempotency_key": string,
"input": NonNullable<Json>,
"investigation_id": string | null,
"kind": string,
"last_error": string | null,
"locked_by": string | null,
"locked_until": string | null,
"max_attempts": number,
"organization_id": string,
"output": Json | null,
"parent_task_id": string | null,
"priority": number,
"run_after": string,
"started_at": string | null,
"status": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "agent_tasks"
        isOneToOne: false
        isSetofReturn: true
      } },
"claim_agent_task_in":
{ Args: { "p_investigation": string,"p_lease"?: string,"p_worker": string }; Returns: {
              "agent_code": string,
"attempts": number,
"created_at": string,
"event_id": string | null,
"finished_at": string | null,
"id": string,
"idempotency_key": string,
"input": NonNullable<Json>,
"investigation_id": string | null,
"kind": string,
"last_error": string | null,
"locked_by": string | null,
"locked_until": string | null,
"max_attempts": number,
"organization_id": string,
"output": Json | null,
"parent_task_id": string | null,
"priority": number,
"run_after": string,
"started_at": string | null,
"status": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "agent_tasks"
        isOneToOne: false
        isSetofReturn: true
      } },
"context_fold":
{ Args: { "t": string }; Returns: string
                           },
"create_organization":
{ Args: { "org_name": string,"owner_name": string }; Returns: string
                           },
"fail_agent_task":
{ Args: { "p_error": string,"p_retry_in"?: string,"p_task": string }; Returns: undefined
                           },
"has_org_role":
{ Args: { "org": string,"roles": (Database["public"]['Enums']["member_role"])[] }; Returns: boolean
                           },
"identifier_hash":
{ Args: { "kind": string,"raw": string }; Returns: string
                           },
"is_org_member":
{ Args: { "org": string }; Returns: boolean
                           },
"lookup_identifier":
{ Args: { "kind": string,"raw": string }; Returns: {
              "category": string,"entry_id": string,"first_seen": string,"fraud_reports": number,"label": string,"last_seen": string,"legit_reports": number,"source": string,"status": string
            }[]
                           },
"next_invoice_number":
{ Args: { "org": string }; Returns: string
                           },
"normalize_identifier":
{ Args: { "kind": string,"raw": string }; Returns: string
                           },
"report_identifier":
{ Args: { "kind": string,"org": string,"raw": string,"verdict": string }; Returns: undefined
                           },
"report_identifier_system":
{ Args: { "kind": string,"org": string,"raw": string,"verdict": string }; Returns: undefined
                           },
"search_org_context":
{ Args: { "p_limit"?: number,"p_org": string,"p_query": string }; Returns: {
              "body": string,"dimension": string,"id": string,"key": string,"rank": number,"source": string,"title": string
            }[]
                           },
"seed_threat":
{ Args: { "category": string,"kind": string,"label": string,"raw": string,"status": string }; Returns: undefined
                           },
"seed_threat_at":
{ Args: { "category": string,"kind": string,"label": string,"raw": string,"seen": string,"status": string }; Returns: undefined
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
