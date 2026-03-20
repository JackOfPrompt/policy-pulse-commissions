export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      announcement_reads: {
        Row: {
          announcement_id: string
          employee_id: string
          id: string
          org_id: string
          read_at: string
        }
        Insert: {
          announcement_id: string
          employee_id: string
          id?: string
          org_id: string
          read_at?: string
        }
        Update: {
          announcement_id?: string
          employee_id?: string
          id?: string
          org_id?: string
          read_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcement_reads_announcement_id_fkey"
            columns: ["announcement_id"]
            isOneToOne: false
            referencedRelation: "announcements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcement_reads_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcement_reads_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcement_reads_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcement_reads_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "announcement_reads_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      announcements: {
        Row: {
          attachment_url: string | null
          audience: string | null
          body: string
          created_at: string
          created_by: string | null
          department_id: string | null
          designation_id: string | null
          employee_id: string | null
          expires_at: string | null
          id: string
          is_pinned: boolean | null
          org_id: string
          published_at: string | null
          title: string
          type: string | null
        }
        Insert: {
          attachment_url?: string | null
          audience?: string | null
          body: string
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          designation_id?: string | null
          employee_id?: string | null
          expires_at?: string | null
          id?: string
          is_pinned?: boolean | null
          org_id: string
          published_at?: string | null
          title: string
          type?: string | null
        }
        Update: {
          attachment_url?: string | null
          audience?: string | null
          body?: string
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          designation_id?: string | null
          employee_id?: string | null
          expires_at?: string | null
          id?: string
          is_pinned?: boolean | null
          org_id?: string
          published_at?: string | null
          title?: string
          type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "announcements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcements_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcements_designation_id_fkey"
            columns: ["designation_id"]
            isOneToOne: false
            referencedRelation: "designations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcements_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcements_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcements_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcements_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "announcements_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_assignments: {
        Row: {
          acknowledgement_signed: boolean | null
          asset_id: string
          assigned_by: string | null
          assigned_on: string
          condition_at_assign: string | null
          condition_at_return: string | null
          created_at: string
          employee_id: string
          id: string
          notes: string | null
          org_id: string
          returned_on: string | null
        }
        Insert: {
          acknowledgement_signed?: boolean | null
          asset_id: string
          assigned_by?: string | null
          assigned_on?: string
          condition_at_assign?: string | null
          condition_at_return?: string | null
          created_at?: string
          employee_id: string
          id?: string
          notes?: string | null
          org_id: string
          returned_on?: string | null
        }
        Update: {
          acknowledgement_signed?: boolean | null
          asset_id?: string
          assigned_by?: string | null
          assigned_on?: string
          condition_at_assign?: string | null
          condition_at_return?: string | null
          created_at?: string
          employee_id?: string
          id?: string
          notes?: string | null
          org_id?: string
          returned_on?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "asset_assignments_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_assignments_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_assignments_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_assignments_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_assignments_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_assignments_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_assignments_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_assignments_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "asset_assignments_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_types: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          org_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          org_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          org_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "asset_types_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "asset_types_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      assets: {
        Row: {
          asset_code: string
          asset_type_id: string
          brand: string | null
          condition: string | null
          created_at: string
          id: string
          model: string | null
          notes: string | null
          org_id: string
          purchase_date: string | null
          purchase_price: number | null
          serial_number: string | null
          status: string | null
          updated_at: string
          warranty_expiry: string | null
        }
        Insert: {
          asset_code: string
          asset_type_id: string
          brand?: string | null
          condition?: string | null
          created_at?: string
          id?: string
          model?: string | null
          notes?: string | null
          org_id: string
          purchase_date?: string | null
          purchase_price?: number | null
          serial_number?: string | null
          status?: string | null
          updated_at?: string
          warranty_expiry?: string | null
        }
        Update: {
          asset_code?: string
          asset_type_id?: string
          brand?: string | null
          condition?: string | null
          created_at?: string
          id?: string
          model?: string | null
          notes?: string | null
          org_id?: string
          purchase_date?: string | null
          purchase_price?: number | null
          serial_number?: string | null
          status?: string | null
          updated_at?: string
          warranty_expiry?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assets_asset_type_id_fkey"
            columns: ["asset_type_id"]
            isOneToOne: false
            referencedRelation: "asset_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assets_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "assets_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_locations: {
        Row: {
          created_at: string
          id: string
          is_active: boolean | null
          latitude: number
          longitude: number
          name: string
          org_id: string
          radius_meters: number | null
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean | null
          latitude: number
          longitude: number
          name: string
          org_id: string
          radius_meters?: number | null
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean | null
          latitude?: number
          longitude?: number
          name?: string
          org_id?: string
          radius_meters?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "attendance_locations_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "attendance_locations_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_logs: {
        Row: {
          created_at: string
          date: string
          device_info: string | null
          employee_id: string
          id: string
          is_regularized: boolean | null
          is_wfh: boolean | null
          notes: string | null
          org_id: string
          punch_in_accuracy: number | null
          punch_in_address: string | null
          punch_in_distance_m: number | null
          punch_in_geo_valid: boolean | null
          punch_in_lat: number | null
          punch_in_lng: number | null
          punch_in_location: string | null
          punch_in_location_name: string | null
          punch_in_selfie_url: string | null
          punch_in_time: string | null
          punch_out_accuracy: number | null
          punch_out_address: string | null
          punch_out_distance_m: number | null
          punch_out_geo_valid: boolean | null
          punch_out_lat: number | null
          punch_out_lng: number | null
          punch_out_location: string | null
          punch_out_location_name: string | null
          punch_out_selfie_url: string | null
          punch_out_time: string | null
          regularized_by: string | null
          status: string | null
          total_hours: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          date: string
          device_info?: string | null
          employee_id: string
          id?: string
          is_regularized?: boolean | null
          is_wfh?: boolean | null
          notes?: string | null
          org_id: string
          punch_in_accuracy?: number | null
          punch_in_address?: string | null
          punch_in_distance_m?: number | null
          punch_in_geo_valid?: boolean | null
          punch_in_lat?: number | null
          punch_in_lng?: number | null
          punch_in_location?: string | null
          punch_in_location_name?: string | null
          punch_in_selfie_url?: string | null
          punch_in_time?: string | null
          punch_out_accuracy?: number | null
          punch_out_address?: string | null
          punch_out_distance_m?: number | null
          punch_out_geo_valid?: boolean | null
          punch_out_lat?: number | null
          punch_out_lng?: number | null
          punch_out_location?: string | null
          punch_out_location_name?: string | null
          punch_out_selfie_url?: string | null
          punch_out_time?: string | null
          regularized_by?: string | null
          status?: string | null
          total_hours?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          date?: string
          device_info?: string | null
          employee_id?: string
          id?: string
          is_regularized?: boolean | null
          is_wfh?: boolean | null
          notes?: string | null
          org_id?: string
          punch_in_accuracy?: number | null
          punch_in_address?: string | null
          punch_in_distance_m?: number | null
          punch_in_geo_valid?: boolean | null
          punch_in_lat?: number | null
          punch_in_lng?: number | null
          punch_in_location?: string | null
          punch_in_location_name?: string | null
          punch_in_selfie_url?: string | null
          punch_in_time?: string | null
          punch_out_accuracy?: number | null
          punch_out_address?: string | null
          punch_out_distance_m?: number | null
          punch_out_geo_valid?: boolean | null
          punch_out_lat?: number | null
          punch_out_lng?: number | null
          punch_out_location?: string | null
          punch_out_location_name?: string | null
          punch_out_selfie_url?: string | null
          punch_out_time?: string | null
          regularized_by?: string | null
          status?: string | null
          total_hours?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_logs_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_logs_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_logs_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_logs_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "attendance_logs_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_logs_punch_in_location_fkey"
            columns: ["punch_in_location"]
            isOneToOne: false
            referencedRelation: "attendance_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_logs_punch_out_location_fkey"
            columns: ["punch_out_location"]
            isOneToOne: false
            referencedRelation: "attendance_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_logs_regularized_by_fkey"
            columns: ["regularized_by"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_logs_regularized_by_fkey"
            columns: ["regularized_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_logs_regularized_by_fkey"
            columns: ["regularized_by"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string
          employee_id: string | null
          id: string
          ip_address: string | null
          new_data: Json | null
          old_data: Json | null
          org_id: string
          record_id: string | null
          table_name: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          employee_id?: string | null
          id?: string
          ip_address?: string | null
          new_data?: Json | null
          old_data?: Json | null
          org_id: string
          record_id?: string | null
          table_name?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          employee_id?: string | null
          id?: string
          ip_address?: string | null
          new_data?: Json | null
          old_data?: Json | null
          org_id?: string
          record_id?: string | null
          table_name?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_logs_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_logs_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_logs_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "audit_logs_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_invoices: {
        Row: {
          created_at: string
          days_in_month: number
          due_date: string | null
          employee_count: number
          gst_amount: number | null
          gst_percent: number | null
          id: string
          invoice_number: string
          min_billing_applied: boolean | null
          month: number
          org_id: string
          paid_at: string | null
          pdf_url: string | null
          phonepe_order_id: string | null
          phonepe_payment_id: string | null
          plan_id: string | null
          rate_per_day: number | null
          razorpay_order_id: string | null
          razorpay_payment_id: string | null
          status: string | null
          subtotal: number
          total_amount: number | null
          year: number
        }
        Insert: {
          created_at?: string
          days_in_month: number
          due_date?: string | null
          employee_count: number
          gst_amount?: number | null
          gst_percent?: number | null
          id?: string
          invoice_number: string
          min_billing_applied?: boolean | null
          month: number
          org_id: string
          paid_at?: string | null
          pdf_url?: string | null
          phonepe_order_id?: string | null
          phonepe_payment_id?: string | null
          plan_id?: string | null
          rate_per_day?: number | null
          razorpay_order_id?: string | null
          razorpay_payment_id?: string | null
          status?: string | null
          subtotal: number
          total_amount?: number | null
          year: number
        }
        Update: {
          created_at?: string
          days_in_month?: number
          due_date?: string | null
          employee_count?: number
          gst_amount?: number | null
          gst_percent?: number | null
          id?: string
          invoice_number?: string
          min_billing_applied?: boolean | null
          month?: number
          org_id?: string
          paid_at?: string | null
          pdf_url?: string | null
          phonepe_order_id?: string | null
          phonepe_payment_id?: string | null
          plan_id?: string | null
          rate_per_day?: number | null
          razorpay_order_id?: string | null
          razorpay_payment_id?: string | null
          status?: string | null
          subtotal?: number
          total_amount?: number | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "billing_invoices_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "billing_invoices_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_invoices_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      departments: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          org_id: string
          parent_id: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          org_id: string
          parent_id?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          org_id?: string
          parent_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "departments_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "departments_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "departments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      designations: {
        Row: {
          created_at: string
          id: string
          level: number | null
          org_id: string
          title: string
        }
        Insert: {
          created_at?: string
          id?: string
          level?: number | null
          org_id: string
          title: string
        }
        Update: {
          created_at?: string
          id?: string
          level?: number | null
          org_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "designations_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "designations_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_documents: {
        Row: {
          created_at: string
          document_type: string
          employee_id: string
          file_name: string
          id: string
          org_id: string
          s3_url: string
          uploaded_by: string | null
        }
        Insert: {
          created_at?: string
          document_type: string
          employee_id: string
          file_name: string
          id?: string
          org_id: string
          s3_url: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          document_type?: string
          employee_id?: string
          file_name?: string
          id?: string
          org_id?: string
          s3_url?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_documents_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_documents_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_documents_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_documents_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "employee_documents_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_documents_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_documents_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_documents_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_loans: {
        Row: {
          approved_by: string | null
          created_at: string
          disbursed_amount: number | null
          disbursed_on: string | null
          emi_amount: number | null
          emi_months: number | null
          employee_id: string
          id: string
          loan_type: string | null
          org_id: string
          outstanding_amount: number | null
          reason: string | null
          status: string | null
          total_amount: number
          updated_at: string
        }
        Insert: {
          approved_by?: string | null
          created_at?: string
          disbursed_amount?: number | null
          disbursed_on?: string | null
          emi_amount?: number | null
          emi_months?: number | null
          employee_id: string
          id?: string
          loan_type?: string | null
          org_id: string
          outstanding_amount?: number | null
          reason?: string | null
          status?: string | null
          total_amount: number
          updated_at?: string
        }
        Update: {
          approved_by?: string | null
          created_at?: string
          disbursed_amount?: number | null
          disbursed_on?: string | null
          emi_amount?: number | null
          emi_months?: number | null
          employee_id?: string
          id?: string
          loan_type?: string | null
          org_id?: string
          outstanding_amount?: number | null
          reason?: string | null
          status?: string | null
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_loans_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_loans_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_loans_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_loans_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_loans_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_loans_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_loans_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "employee_loans_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_onboarding_tasks: {
        Row: {
          assigned_to: string | null
          checklist_id: string
          completed_by: string | null
          completed_on: string | null
          created_at: string
          document_url: string | null
          due_date: string | null
          employee_id: string
          id: string
          item_id: string
          notes: string | null
          org_id: string
          status: string | null
          updated_at: string
        }
        Insert: {
          assigned_to?: string | null
          checklist_id: string
          completed_by?: string | null
          completed_on?: string | null
          created_at?: string
          document_url?: string | null
          due_date?: string | null
          employee_id: string
          id?: string
          item_id: string
          notes?: string | null
          org_id: string
          status?: string | null
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          checklist_id?: string
          completed_by?: string | null
          completed_on?: string | null
          created_at?: string
          document_url?: string | null
          due_date?: string | null
          employee_id?: string
          id?: string
          item_id?: string
          notes?: string | null
          org_id?: string
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_onboarding_tasks_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_onboarding_tasks_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_onboarding_tasks_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_onboarding_tasks_checklist_id_fkey"
            columns: ["checklist_id"]
            isOneToOne: false
            referencedRelation: "onboarding_checklists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_onboarding_tasks_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_onboarding_tasks_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_onboarding_tasks_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_onboarding_tasks_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_onboarding_tasks_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_onboarding_tasks_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_onboarding_tasks_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "onboarding_checklist_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_onboarding_tasks_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "employee_onboarding_tasks_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_salaries: {
        Row: {
          created_at: string
          created_by: string | null
          ctc_annual: number
          effective_from: string
          effective_to: string | null
          employee_id: string
          id: string
          org_id: string
          structure_id: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          ctc_annual: number
          effective_from: string
          effective_to?: string | null
          employee_id: string
          id?: string
          org_id: string
          structure_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          ctc_annual?: number
          effective_from?: string
          effective_to?: string | null
          employee_id?: string
          id?: string
          org_id?: string
          structure_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_salaries_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_salaries_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_salaries_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_salaries_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_salaries_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_salaries_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_salaries_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "employee_salaries_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_salaries_structure_id_fkey"
            columns: ["structure_id"]
            isOneToOne: false
            referencedRelation: "salary_structures"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_transfers: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          completed_at: string | null
          created_at: string
          employee_id: string
          from_org_id: string
          group_id: string
          id: string
          initiated_by: string | null
          new_ctc: number | null
          new_department: string | null
          new_designation: string | null
          reason: string | null
          status: string | null
          to_org_id: string
          transfer_date: string
          transfer_type: string | null
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          completed_at?: string | null
          created_at?: string
          employee_id: string
          from_org_id: string
          group_id: string
          id?: string
          initiated_by?: string | null
          new_ctc?: number | null
          new_department?: string | null
          new_designation?: string | null
          reason?: string | null
          status?: string | null
          to_org_id: string
          transfer_date: string
          transfer_type?: string | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          completed_at?: string | null
          created_at?: string
          employee_id?: string
          from_org_id?: string
          group_id?: string
          id?: string
          initiated_by?: string | null
          new_ctc?: number | null
          new_department?: string | null
          new_designation?: string | null
          reason?: string | null
          status?: string | null
          to_org_id?: string
          transfer_date?: string
          transfer_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_transfers_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_transfers_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_transfers_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_transfers_from_org_id_fkey"
            columns: ["from_org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "employee_transfers_from_org_id_fkey"
            columns: ["from_org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_transfers_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "organization_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_transfers_to_org_id_fkey"
            columns: ["to_org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "employee_transfers_to_org_id_fkey"
            columns: ["to_org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      employees: {
        Row: {
          aadhaar_last4: string | null
          address_line1: string | null
          address_line2: string | null
          bank_account_no: string | null
          bank_ifsc: string | null
          bank_name: string | null
          blood_group: string | null
          city: string | null
          created_at: string
          date_of_birth: string | null
          date_of_joining: string
          date_of_leaving: string | null
          department_id: string | null
          designation_id: string | null
          email: string
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          emergency_contact_relation: string | null
          employee_code: string
          employment_status: string | null
          employment_type: string | null
          esic_number: string | null
          exit_reason: string | null
          first_name: string
          gender: string | null
          group_id: string | null
          id: string
          is_group_level: boolean | null
          last_name: string
          manager_id: string | null
          notice_period_days: number | null
          org_id: string
          pan: string | null
          phone: string | null
          pincode: string | null
          probation_end_date: string | null
          probation_status: string | null
          profile_photo_url: string | null
          rehire_eligible: boolean | null
          state: string | null
          uan: string | null
          updated_at: string
          user_id: string | null
          work_location: string | null
        }
        Insert: {
          aadhaar_last4?: string | null
          address_line1?: string | null
          address_line2?: string | null
          bank_account_no?: string | null
          bank_ifsc?: string | null
          bank_name?: string | null
          blood_group?: string | null
          city?: string | null
          created_at?: string
          date_of_birth?: string | null
          date_of_joining: string
          date_of_leaving?: string | null
          department_id?: string | null
          designation_id?: string | null
          email: string
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          emergency_contact_relation?: string | null
          employee_code: string
          employment_status?: string | null
          employment_type?: string | null
          esic_number?: string | null
          exit_reason?: string | null
          first_name: string
          gender?: string | null
          group_id?: string | null
          id?: string
          is_group_level?: boolean | null
          last_name: string
          manager_id?: string | null
          notice_period_days?: number | null
          org_id: string
          pan?: string | null
          phone?: string | null
          pincode?: string | null
          probation_end_date?: string | null
          probation_status?: string | null
          profile_photo_url?: string | null
          rehire_eligible?: boolean | null
          state?: string | null
          uan?: string | null
          updated_at?: string
          user_id?: string | null
          work_location?: string | null
        }
        Update: {
          aadhaar_last4?: string | null
          address_line1?: string | null
          address_line2?: string | null
          bank_account_no?: string | null
          bank_ifsc?: string | null
          bank_name?: string | null
          blood_group?: string | null
          city?: string | null
          created_at?: string
          date_of_birth?: string | null
          date_of_joining?: string
          date_of_leaving?: string | null
          department_id?: string | null
          designation_id?: string | null
          email?: string
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          emergency_contact_relation?: string | null
          employee_code?: string
          employment_status?: string | null
          employment_type?: string | null
          esic_number?: string | null
          exit_reason?: string | null
          first_name?: string
          gender?: string | null
          group_id?: string | null
          id?: string
          is_group_level?: boolean | null
          last_name?: string
          manager_id?: string | null
          notice_period_days?: number | null
          org_id?: string
          pan?: string | null
          phone?: string | null
          pincode?: string | null
          probation_end_date?: string | null
          probation_status?: string | null
          profile_photo_url?: string | null
          rehire_eligible?: boolean | null
          state?: string | null
          uan?: string | null
          updated_at?: string
          user_id?: string | null
          work_location?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employees_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_designation_id_fkey"
            columns: ["designation_id"]
            isOneToOne: false
            referencedRelation: "designations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "organization_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "employees_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      exit_interviews: {
        Row: {
          compensation_rating: number | null
          confidential_notes: string | null
          created_at: string
          detailed_feedback: string | null
          employee_id: string
          growth_rating: number | null
          id: string
          interview_date: string | null
          interviewed_by: string | null
          job_satisfaction: number | null
          manager_rating: number | null
          org_id: string
          reason_for_leaving: string | null
          rehire_recommended: boolean | null
          separation_id: string | null
          work_env_rating: number | null
          would_recommend_org: boolean | null
        }
        Insert: {
          compensation_rating?: number | null
          confidential_notes?: string | null
          created_at?: string
          detailed_feedback?: string | null
          employee_id: string
          growth_rating?: number | null
          id?: string
          interview_date?: string | null
          interviewed_by?: string | null
          job_satisfaction?: number | null
          manager_rating?: number | null
          org_id: string
          reason_for_leaving?: string | null
          rehire_recommended?: boolean | null
          separation_id?: string | null
          work_env_rating?: number | null
          would_recommend_org?: boolean | null
        }
        Update: {
          compensation_rating?: number | null
          confidential_notes?: string | null
          created_at?: string
          detailed_feedback?: string | null
          employee_id?: string
          growth_rating?: number | null
          id?: string
          interview_date?: string | null
          interviewed_by?: string | null
          job_satisfaction?: number | null
          manager_rating?: number | null
          org_id?: string
          reason_for_leaving?: string | null
          rehire_recommended?: boolean | null
          separation_id?: string | null
          work_env_rating?: number | null
          would_recommend_org?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "exit_interviews_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exit_interviews_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exit_interviews_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exit_interviews_interviewed_by_fkey"
            columns: ["interviewed_by"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exit_interviews_interviewed_by_fkey"
            columns: ["interviewed_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exit_interviews_interviewed_by_fkey"
            columns: ["interviewed_by"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exit_interviews_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "exit_interviews_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exit_interviews_separation_id_fkey"
            columns: ["separation_id"]
            isOneToOne: false
            referencedRelation: "separation_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      exit_tasks: {
        Row: {
          assigned_to: string | null
          completed_on: string | null
          created_at: string
          due_date: string | null
          id: string
          notes: string | null
          org_id: string
          separation_id: string
          status: string | null
          title: string
        }
        Insert: {
          assigned_to?: string | null
          completed_on?: string | null
          created_at?: string
          due_date?: string | null
          id?: string
          notes?: string | null
          org_id: string
          separation_id: string
          status?: string | null
          title: string
        }
        Update: {
          assigned_to?: string | null
          completed_on?: string | null
          created_at?: string
          due_date?: string | null
          id?: string
          notes?: string | null
          org_id?: string
          separation_id?: string
          status?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "exit_tasks_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exit_tasks_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exit_tasks_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exit_tasks_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "exit_tasks_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exit_tasks_separation_id_fkey"
            columns: ["separation_id"]
            isOneToOne: false
            referencedRelation: "separation_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      goals: {
        Row: {
          created_at: string
          created_by: string | null
          cycle_id: string | null
          description: string | null
          employee_id: string
          id: string
          org_id: string
          progress: number | null
          status: string | null
          target: string | null
          title: string
          updated_at: string
          weightage: number | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          cycle_id?: string | null
          description?: string | null
          employee_id: string
          id?: string
          org_id: string
          progress?: number | null
          status?: string | null
          target?: string | null
          title: string
          updated_at?: string
          weightage?: number | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          cycle_id?: string | null
          description?: string | null
          employee_id?: string
          id?: string
          org_id?: string
          progress?: number | null
          status?: string | null
          target?: string | null
          title?: string
          updated_at?: string
          weightage?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "goals_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goals_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goals_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goals_cycle_id_fkey"
            columns: ["cycle_id"]
            isOneToOne: false
            referencedRelation: "performance_cycles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goals_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goals_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goals_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goals_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "goals_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      group_announcements: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          expires_at: string | null
          group_id: string
          id: string
          is_pinned: boolean | null
          published_at: string | null
          target_orgs: string[] | null
          title: string
          type: string | null
        }
        Insert: {
          body: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          group_id: string
          id?: string
          is_pinned?: boolean | null
          published_at?: string | null
          target_orgs?: string[] | null
          title: string
          type?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          group_id?: string
          id?: string
          is_pinned?: boolean | null
          published_at?: string | null
          target_orgs?: string[] | null
          title?: string
          type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "group_announcements_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "organization_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      group_billing_invoices: {
        Row: {
          breakdown: Json
          created_at: string
          due_date: string | null
          group_id: string
          gst_amount: number | null
          gst_percent: number
          id: string
          invoice_number: string
          month: number
          paid_at: string | null
          phonepe_order_id: string | null
          phonepe_payment_id: string | null
          status: string | null
          subtotal: number
          total_amount: number | null
          year: number
        }
        Insert: {
          breakdown?: Json
          created_at?: string
          due_date?: string | null
          group_id: string
          gst_amount?: number | null
          gst_percent?: number
          id?: string
          invoice_number: string
          month: number
          paid_at?: string | null
          phonepe_order_id?: string | null
          phonepe_payment_id?: string | null
          status?: string | null
          subtotal?: number
          total_amount?: number | null
          year: number
        }
        Update: {
          breakdown?: Json
          created_at?: string
          due_date?: string | null
          group_id?: string
          gst_amount?: number | null
          gst_percent?: number
          id?: string
          invoice_number?: string
          month?: number
          paid_at?: string | null
          phonepe_order_id?: string | null
          phonepe_payment_id?: string | null
          status?: string | null
          subtotal?: number
          total_amount?: number | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "group_billing_invoices_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "organization_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      group_holidays: {
        Row: {
          applicable_to: string[] | null
          created_at: string
          date: string
          group_id: string
          holiday_type: string | null
          id: string
          name: string
        }
        Insert: {
          applicable_to?: string[] | null
          created_at?: string
          date: string
          group_id: string
          holiday_type?: string | null
          id?: string
          name: string
        }
        Update: {
          applicable_to?: string[] | null
          created_at?: string
          date?: string
          group_id?: string
          holiday_type?: string | null
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_holidays_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "organization_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      group_leave_types: {
        Row: {
          applicable_to: string[] | null
          carry_forward: boolean | null
          code: string
          created_at: string
          days_per_year: number
          group_id: string
          id: string
          is_paid: boolean | null
          max_carry_forward: number | null
          name: string
        }
        Insert: {
          applicable_to?: string[] | null
          carry_forward?: boolean | null
          code: string
          created_at?: string
          days_per_year: number
          group_id: string
          id?: string
          is_paid?: boolean | null
          max_carry_forward?: number | null
          name: string
        }
        Update: {
          applicable_to?: string[] | null
          carry_forward?: boolean | null
          code?: string
          created_at?: string
          days_per_year?: number
          group_id?: string
          id?: string
          is_paid?: boolean | null
          max_carry_forward?: number | null
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_leave_types_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "organization_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      group_salary_structures: {
        Row: {
          applicable_to: string[] | null
          components: Json
          created_at: string
          group_id: string
          id: string
          name: string
        }
        Insert: {
          applicable_to?: string[] | null
          components: Json
          created_at?: string
          group_id: string
          id?: string
          name: string
        }
        Update: {
          applicable_to?: string[] | null
          components?: Json
          created_at?: string
          group_id?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_salary_structures_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "organization_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      group_users: {
        Row: {
          created_at: string
          group_id: string
          home_org_id: string | null
          id: string
          invited_by: string | null
          is_active: boolean | null
          role: string
          user_id: string
        }
        Insert: {
          created_at?: string
          group_id: string
          home_org_id?: string | null
          id?: string
          invited_by?: string | null
          is_active?: boolean | null
          role?: string
          user_id: string
        }
        Update: {
          created_at?: string
          group_id?: string
          home_org_id?: string | null
          id?: string
          invited_by?: string | null
          is_active?: boolean | null
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_users_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "organization_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_users_home_org_id_fkey"
            columns: ["home_org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "group_users_home_org_id_fkey"
            columns: ["home_org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      holidays: {
        Row: {
          created_at: string
          date: string
          id: string
          name: string
          org_id: string
          type: string | null
        }
        Insert: {
          created_at?: string
          date: string
          id?: string
          name: string
          org_id: string
          type?: string | null
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          name?: string
          org_id?: string
          type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "holidays_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "holidays_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_balances: {
        Row: {
          allocated: number
          balance: number | null
          carried_forward: number
          employee_id: string
          id: string
          leave_type_id: string
          org_id: string
          updated_at: string
          used: number
          year: number
        }
        Insert: {
          allocated?: number
          balance?: number | null
          carried_forward?: number
          employee_id: string
          id?: string
          leave_type_id: string
          org_id: string
          updated_at?: string
          used?: number
          year: number
        }
        Update: {
          allocated?: number
          balance?: number | null
          carried_forward?: number
          employee_id?: string
          id?: string
          leave_type_id?: string
          org_id?: string
          updated_at?: string
          used?: number
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "leave_balances_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_balances_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_balances_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_balances_leave_type_id_fkey"
            columns: ["leave_type_id"]
            isOneToOne: false
            referencedRelation: "leave_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_balances_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "leave_balances_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_requests: {
        Row: {
          actioned_by: string | null
          actioned_on: string | null
          applied_on: string | null
          comp_off_attendance_id: string | null
          created_at: string
          days_requested: number
          document_url: string | null
          employee_id: string
          from_date: string
          half_day_session: string | null
          id: string
          leave_type_id: string
          notified_manager: boolean | null
          org_id: string
          reason: string | null
          rejection_note: string | null
          sandwich_days_added: number | null
          sandwich_rule_applied: boolean | null
          status: string | null
          to_date: string
          updated_at: string
        }
        Insert: {
          actioned_by?: string | null
          actioned_on?: string | null
          applied_on?: string | null
          comp_off_attendance_id?: string | null
          created_at?: string
          days_requested: number
          document_url?: string | null
          employee_id: string
          from_date: string
          half_day_session?: string | null
          id?: string
          leave_type_id: string
          notified_manager?: boolean | null
          org_id: string
          reason?: string | null
          rejection_note?: string | null
          sandwich_days_added?: number | null
          sandwich_rule_applied?: boolean | null
          status?: string | null
          to_date: string
          updated_at?: string
        }
        Update: {
          actioned_by?: string | null
          actioned_on?: string | null
          applied_on?: string | null
          comp_off_attendance_id?: string | null
          created_at?: string
          days_requested?: number
          document_url?: string | null
          employee_id?: string
          from_date?: string
          half_day_session?: string | null
          id?: string
          leave_type_id?: string
          notified_manager?: boolean | null
          org_id?: string
          reason?: string | null
          rejection_note?: string | null
          sandwich_days_added?: number | null
          sandwich_rule_applied?: boolean | null
          status?: string | null
          to_date?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "leave_requests_actioned_by_fkey"
            columns: ["actioned_by"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_actioned_by_fkey"
            columns: ["actioned_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_actioned_by_fkey"
            columns: ["actioned_by"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_comp_off_attendance_id_fkey"
            columns: ["comp_off_attendance_id"]
            isOneToOne: false
            referencedRelation: "attendance_logs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_leave_type_id_fkey"
            columns: ["leave_type_id"]
            isOneToOne: false
            referencedRelation: "leave_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "leave_requests_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_types: {
        Row: {
          applicable_gender: string | null
          carry_forward: boolean | null
          code: string
          created_at: string
          days_per_year: number
          id: string
          is_paid: boolean | null
          max_carry_forward: number | null
          max_days: number | null
          min_days: number | null
          name: string
          org_id: string
          requires_document: boolean | null
        }
        Insert: {
          applicable_gender?: string | null
          carry_forward?: boolean | null
          code: string
          created_at?: string
          days_per_year: number
          id?: string
          is_paid?: boolean | null
          max_carry_forward?: number | null
          max_days?: number | null
          min_days?: number | null
          name: string
          org_id: string
          requires_document?: boolean | null
        }
        Update: {
          applicable_gender?: string | null
          carry_forward?: boolean | null
          code?: string
          created_at?: string
          days_per_year?: number
          id?: string
          is_paid?: boolean | null
          max_carry_forward?: number | null
          max_days?: number | null
          min_days?: number | null
          name?: string
          org_id?: string
          requires_document?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "leave_types_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "leave_types_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      loan_repayments: {
        Row: {
          amount: number
          created_at: string
          employee_id: string
          id: string
          loan_id: string
          month: number
          org_id: string
          payment_date: string | null
          payslip_id: string | null
          status: string | null
          year: number
        }
        Insert: {
          amount: number
          created_at?: string
          employee_id: string
          id?: string
          loan_id: string
          month: number
          org_id: string
          payment_date?: string | null
          payslip_id?: string | null
          status?: string | null
          year: number
        }
        Update: {
          amount?: number
          created_at?: string
          employee_id?: string
          id?: string
          loan_id?: string
          month?: number
          org_id?: string
          payment_date?: string | null
          payslip_id?: string | null
          status?: string | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "loan_repayments_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loan_repayments_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loan_repayments_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loan_repayments_loan_id_fkey"
            columns: ["loan_id"]
            isOneToOne: false
            referencedRelation: "employee_loans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loan_repayments_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "loan_repayments_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loan_repayments_payslip_id_fkey"
            columns: ["payslip_id"]
            isOneToOne: false
            referencedRelation: "payslips"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_checklist_items: {
        Row: {
          assigned_to_role: string | null
          checklist_id: string
          created_at: string
          description: string | null
          display_order: number | null
          due_day_offset: number | null
          id: string
          is_mandatory: boolean | null
          org_id: string
          requires_document: boolean | null
          title: string
        }
        Insert: {
          assigned_to_role?: string | null
          checklist_id: string
          created_at?: string
          description?: string | null
          display_order?: number | null
          due_day_offset?: number | null
          id?: string
          is_mandatory?: boolean | null
          org_id: string
          requires_document?: boolean | null
          title: string
        }
        Update: {
          assigned_to_role?: string | null
          checklist_id?: string
          created_at?: string
          description?: string | null
          display_order?: number | null
          due_day_offset?: number | null
          id?: string
          is_mandatory?: boolean | null
          org_id?: string
          requires_document?: boolean | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_checklist_items_checklist_id_fkey"
            columns: ["checklist_id"]
            isOneToOne: false
            referencedRelation: "onboarding_checklists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboarding_checklist_items_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "onboarding_checklist_items_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_checklists: {
        Row: {
          created_at: string
          department_id: string | null
          employment_type: string | null
          id: string
          is_active: boolean | null
          name: string
          org_id: string
        }
        Insert: {
          created_at?: string
          department_id?: string | null
          employment_type?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          org_id: string
        }
        Update: {
          created_at?: string
          department_id?: string | null
          employment_type?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          org_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_checklists_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboarding_checklists_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "onboarding_checklists_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      org_settings: {
        Row: {
          annual_leave_days: number | null
          casual_leave_days: number | null
          comp_off_enabled: boolean | null
          created_at: string
          currency: string | null
          geo_attendance_enabled: boolean | null
          geo_radius_meters: number | null
          geo_strict_mode: boolean | null
          half_day_hours: number | null
          id: string
          late_grace_minutes: number | null
          max_punch_accuracy_m: number | null
          notice_period_days: number | null
          org_id: string
          overtime_enabled: boolean | null
          payroll_run_day: number | null
          probation_period_days: number | null
          sandwich_rule_enabled: boolean | null
          selfie_required: boolean | null
          sick_leave_days: number | null
          timezone: string | null
          updated_at: string
          wfh_punch_allowed: boolean | null
          work_end_time: string | null
          work_start_time: string | null
          working_days: string[] | null
        }
        Insert: {
          annual_leave_days?: number | null
          casual_leave_days?: number | null
          comp_off_enabled?: boolean | null
          created_at?: string
          currency?: string | null
          geo_attendance_enabled?: boolean | null
          geo_radius_meters?: number | null
          geo_strict_mode?: boolean | null
          half_day_hours?: number | null
          id?: string
          late_grace_minutes?: number | null
          max_punch_accuracy_m?: number | null
          notice_period_days?: number | null
          org_id: string
          overtime_enabled?: boolean | null
          payroll_run_day?: number | null
          probation_period_days?: number | null
          sandwich_rule_enabled?: boolean | null
          selfie_required?: boolean | null
          sick_leave_days?: number | null
          timezone?: string | null
          updated_at?: string
          wfh_punch_allowed?: boolean | null
          work_end_time?: string | null
          work_start_time?: string | null
          working_days?: string[] | null
        }
        Update: {
          annual_leave_days?: number | null
          casual_leave_days?: number | null
          comp_off_enabled?: boolean | null
          created_at?: string
          currency?: string | null
          geo_attendance_enabled?: boolean | null
          geo_radius_meters?: number | null
          geo_strict_mode?: boolean | null
          half_day_hours?: number | null
          id?: string
          late_grace_minutes?: number | null
          max_punch_accuracy_m?: number | null
          notice_period_days?: number | null
          org_id?: string
          overtime_enabled?: boolean | null
          payroll_run_day?: number | null
          probation_period_days?: number | null
          sandwich_rule_enabled?: boolean | null
          selfie_required?: boolean | null
          sick_leave_days?: number | null
          timezone?: string | null
          updated_at?: string
          wfh_punch_allowed?: boolean | null
          work_end_time?: string | null
          work_start_time?: string | null
          working_days?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "org_settings_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: true
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "org_settings_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      org_users: {
        Row: {
          created_at: string
          employee_id: string | null
          id: string
          is_active: boolean | null
          org_id: string
          role: string
          user_id: string
        }
        Insert: {
          created_at?: string
          employee_id?: string | null
          id?: string
          is_active?: boolean | null
          org_id: string
          role?: string
          user_id: string
        }
        Update: {
          created_at?: string
          employee_id?: string | null
          id?: string
          is_active?: boolean | null
          org_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_users_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "org_users_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "org_users_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "org_users_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "org_users_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_groups: {
        Row: {
          address: string | null
          billing_mode: string
          city: string | null
          created_at: string
          gstin: string | null
          id: string
          industry: string | null
          logo_url: string | null
          name: string
          pan: string | null
          parent_org_id: string | null
          pincode: string | null
          plan_id: string | null
          slug: string
          state: string | null
          status: string
          trial_ends_at: string | null
          updated_at: string
          website: string | null
        }
        Insert: {
          address?: string | null
          billing_mode?: string
          city?: string | null
          created_at?: string
          gstin?: string | null
          id?: string
          industry?: string | null
          logo_url?: string | null
          name: string
          pan?: string | null
          parent_org_id?: string | null
          pincode?: string | null
          plan_id?: string | null
          slug: string
          state?: string | null
          status?: string
          trial_ends_at?: string | null
          updated_at?: string
          website?: string | null
        }
        Update: {
          address?: string | null
          billing_mode?: string
          city?: string | null
          created_at?: string
          gstin?: string | null
          id?: string
          industry?: string | null
          logo_url?: string | null
          name?: string
          pan?: string | null
          parent_org_id?: string | null
          pincode?: string | null
          plan_id?: string | null
          slug?: string
          state?: string | null
          status?: string
          trial_ends_at?: string | null
          updated_at?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_group_parent_org"
            columns: ["parent_org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "fk_group_parent_org"
            columns: ["parent_org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_groups_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          address: string | null
          city: string | null
          created_at: string
          email: string | null
          group_id: string | null
          gstin: string | null
          id: string
          industry: string | null
          is_group_parent: boolean | null
          logo_url: string | null
          name: string
          pan: string | null
          phone: string | null
          pincode: string | null
          plan_id: string | null
          slug: string
          state: string | null
          status: string
          subsidiary_code: string | null
          trial_ends_at: string | null
          updated_at: string
        }
        Insert: {
          address?: string | null
          city?: string | null
          created_at?: string
          email?: string | null
          group_id?: string | null
          gstin?: string | null
          id?: string
          industry?: string | null
          is_group_parent?: boolean | null
          logo_url?: string | null
          name: string
          pan?: string | null
          phone?: string | null
          pincode?: string | null
          plan_id?: string | null
          slug: string
          state?: string | null
          status?: string
          subsidiary_code?: string | null
          trial_ends_at?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          city?: string | null
          created_at?: string
          email?: string | null
          group_id?: string | null
          gstin?: string | null
          id?: string
          industry?: string | null
          is_group_parent?: boolean | null
          logo_url?: string | null
          name?: string
          pan?: string | null
          phone?: string | null
          pincode?: string | null
          plan_id?: string | null
          slug?: string
          state?: string | null
          status?: string
          subsidiary_code?: string | null
          trial_ends_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organizations_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "organization_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organizations_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      overtime_logs: {
        Row: {
          amount: number | null
          approved_by: string | null
          attendance_id: string | null
          created_at: string
          date: string
          employee_id: string
          id: string
          org_id: string
          overtime_hours: number
          overtime_type: string | null
          rate_multiplier: number | null
          status: string | null
        }
        Insert: {
          amount?: number | null
          approved_by?: string | null
          attendance_id?: string | null
          created_at?: string
          date: string
          employee_id: string
          id?: string
          org_id: string
          overtime_hours: number
          overtime_type?: string | null
          rate_multiplier?: number | null
          status?: string | null
        }
        Update: {
          amount?: number | null
          approved_by?: string | null
          attendance_id?: string | null
          created_at?: string
          date?: string
          employee_id?: string
          id?: string
          org_id?: string
          overtime_hours?: number
          overtime_type?: string | null
          rate_multiplier?: number | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "overtime_logs_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "overtime_logs_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "overtime_logs_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "overtime_logs_attendance_id_fkey"
            columns: ["attendance_id"]
            isOneToOne: false
            referencedRelation: "attendance_logs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "overtime_logs_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "overtime_logs_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "overtime_logs_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "overtime_logs_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "overtime_logs_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_sessions: {
        Row: {
          amount_inr: number
          amount_paise: number
          created_at: string
          expires_at: string | null
          id: string
          invoice_id: string
          merchant_order_id: string
          org_id: string
          payment_instrument: string | null
          phonepe_order_id: string | null
          phonepe_payment_id: string | null
          phonepe_state: string | null
          raw_response: Json | null
          redirect_url: string | null
          status: string
          updated_at: string | null
        }
        Insert: {
          amount_inr: number
          amount_paise: number
          created_at?: string
          expires_at?: string | null
          id?: string
          invoice_id: string
          merchant_order_id: string
          org_id: string
          payment_instrument?: string | null
          phonepe_order_id?: string | null
          phonepe_payment_id?: string | null
          phonepe_state?: string | null
          raw_response?: Json | null
          redirect_url?: string | null
          status?: string
          updated_at?: string | null
        }
        Update: {
          amount_inr?: number
          amount_paise?: number
          created_at?: string
          expires_at?: string | null
          id?: string
          invoice_id?: string
          merchant_order_id?: string
          org_id?: string
          payment_instrument?: string | null
          phonepe_order_id?: string | null
          phonepe_payment_id?: string | null
          phonepe_state?: string | null
          raw_response?: Json | null
          redirect_url?: string | null
          status?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_sessions_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "billing_invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_sessions_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "payment_sessions_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_webhook_events: {
        Row: {
          created_at: string
          event_type: string | null
          id: string
          merchant_order_id: string | null
          processed: boolean | null
          raw_payload: Json
        }
        Insert: {
          created_at?: string
          event_type?: string | null
          id?: string
          merchant_order_id?: string | null
          processed?: boolean | null
          raw_payload: Json
        }
        Update: {
          created_at?: string
          event_type?: string | null
          id?: string
          merchant_order_id?: string | null
          processed?: boolean | null
          raw_payload?: Json
        }
        Relationships: []
      }
      payroll_runs: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          id: string
          month: number
          notes: string | null
          org_id: string
          paid_at: string | null
          run_by: string | null
          status: string | null
          total_deductions: number | null
          total_employer_pf: number | null
          total_gross: number | null
          total_net: number | null
          total_tds: number | null
          year: number
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          month: number
          notes?: string | null
          org_id: string
          paid_at?: string | null
          run_by?: string | null
          status?: string | null
          total_deductions?: number | null
          total_employer_pf?: number | null
          total_gross?: number | null
          total_net?: number | null
          total_tds?: number | null
          year: number
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          month?: number
          notes?: string | null
          org_id?: string
          paid_at?: string | null
          run_by?: string | null
          status?: string | null
          total_deductions?: number | null
          total_employer_pf?: number | null
          total_gross?: number | null
          total_net?: number | null
          total_tds?: number | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "payroll_runs_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_runs_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_runs_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_runs_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "payroll_runs_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_runs_run_by_fkey"
            columns: ["run_by"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_runs_run_by_fkey"
            columns: ["run_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_runs_run_by_fkey"
            columns: ["run_by"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
        ]
      }
      payslips: {
        Row: {
          absent_deduction: number | null
          advance_deduction: number | null
          arrear_amount: number | null
          basic: number | null
          bonus: number | null
          created_at: string
          days_absent: number | null
          days_leave: number | null
          days_paid_leave: number | null
          days_present: number | null
          employee_id: string
          esic_employee: number | null
          esic_employer: number | null
          gross_salary: number | null
          hra: number | null
          id: string
          is_published: boolean | null
          loan_deduction: number | null
          month: number
          net_salary: number | null
          org_id: string
          other_deductions: number | null
          other_earnings: number | null
          overtime_amount: number | null
          payroll_run_id: string
          pdf_url: string | null
          pf_employee: number | null
          pf_employer: number | null
          published_at: string | null
          reimbursements: number | null
          special_allowance: number | null
          tds: number | null
          total_deductions: number | null
          working_days: number | null
          year: number
        }
        Insert: {
          absent_deduction?: number | null
          advance_deduction?: number | null
          arrear_amount?: number | null
          basic?: number | null
          bonus?: number | null
          created_at?: string
          days_absent?: number | null
          days_leave?: number | null
          days_paid_leave?: number | null
          days_present?: number | null
          employee_id: string
          esic_employee?: number | null
          esic_employer?: number | null
          gross_salary?: number | null
          hra?: number | null
          id?: string
          is_published?: boolean | null
          loan_deduction?: number | null
          month: number
          net_salary?: number | null
          org_id: string
          other_deductions?: number | null
          other_earnings?: number | null
          overtime_amount?: number | null
          payroll_run_id: string
          pdf_url?: string | null
          pf_employee?: number | null
          pf_employer?: number | null
          published_at?: string | null
          reimbursements?: number | null
          special_allowance?: number | null
          tds?: number | null
          total_deductions?: number | null
          working_days?: number | null
          year: number
        }
        Update: {
          absent_deduction?: number | null
          advance_deduction?: number | null
          arrear_amount?: number | null
          basic?: number | null
          bonus?: number | null
          created_at?: string
          days_absent?: number | null
          days_leave?: number | null
          days_paid_leave?: number | null
          days_present?: number | null
          employee_id?: string
          esic_employee?: number | null
          esic_employer?: number | null
          gross_salary?: number | null
          hra?: number | null
          id?: string
          is_published?: boolean | null
          loan_deduction?: number | null
          month?: number
          net_salary?: number | null
          org_id?: string
          other_deductions?: number | null
          other_earnings?: number | null
          overtime_amount?: number | null
          payroll_run_id?: string
          pdf_url?: string | null
          pf_employee?: number | null
          pf_employer?: number | null
          published_at?: string | null
          reimbursements?: number | null
          special_allowance?: number | null
          tds?: number | null
          total_deductions?: number | null
          working_days?: number | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "payslips_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payslips_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payslips_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payslips_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "payslips_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payslips_payroll_run_id_fkey"
            columns: ["payroll_run_id"]
            isOneToOne: false
            referencedRelation: "payroll_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      performance_cycles: {
        Row: {
          created_at: string
          end_date: string
          id: string
          name: string
          org_id: string
          start_date: string
          status: string | null
        }
        Insert: {
          created_at?: string
          end_date: string
          id?: string
          name: string
          org_id: string
          start_date: string
          status?: string | null
        }
        Update: {
          created_at?: string
          end_date?: string
          id?: string
          name?: string
          org_id?: string
          start_date?: string
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "performance_cycles_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "performance_cycles_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      performance_reviews: {
        Row: {
          completed_at: string | null
          created_at: string
          cycle_id: string | null
          employee_id: string
          final_rating: number | null
          id: string
          improvement_areas: string | null
          manager_comments: string | null
          manager_rating: number | null
          org_id: string
          review_type: string | null
          reviewer_id: string
          self_comments: string | null
          self_rating: number | null
          status: string | null
          strengths: string | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          cycle_id?: string | null
          employee_id: string
          final_rating?: number | null
          id?: string
          improvement_areas?: string | null
          manager_comments?: string | null
          manager_rating?: number | null
          org_id: string
          review_type?: string | null
          reviewer_id: string
          self_comments?: string | null
          self_rating?: number | null
          status?: string | null
          strengths?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          cycle_id?: string | null
          employee_id?: string
          final_rating?: number | null
          id?: string
          improvement_areas?: string | null
          manager_comments?: string | null
          manager_rating?: number | null
          org_id?: string
          review_type?: string | null
          reviewer_id?: string
          self_comments?: string | null
          self_rating?: number | null
          status?: string | null
          strengths?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "performance_reviews_cycle_id_fkey"
            columns: ["cycle_id"]
            isOneToOne: false
            referencedRelation: "performance_cycles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "performance_reviews_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "performance_reviews_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "performance_reviews_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "performance_reviews_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "performance_reviews_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "performance_reviews_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "performance_reviews_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "performance_reviews_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
        ]
      }
      salary_components: {
        Row: {
          calculation_type: string
          created_at: string
          display_order: number | null
          id: string
          is_taxable: boolean | null
          name: string
          org_id: string
          structure_id: string
          type: string
          value: number
        }
        Insert: {
          calculation_type: string
          created_at?: string
          display_order?: number | null
          id?: string
          is_taxable?: boolean | null
          name: string
          org_id: string
          structure_id: string
          type: string
          value: number
        }
        Update: {
          calculation_type?: string
          created_at?: string
          display_order?: number | null
          id?: string
          is_taxable?: boolean | null
          name?: string
          org_id?: string
          structure_id?: string
          type?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "salary_components_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "salary_components_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salary_components_structure_id_fkey"
            columns: ["structure_id"]
            isOneToOne: false
            referencedRelation: "salary_structures"
            referencedColumns: ["id"]
          },
        ]
      }
      salary_structures: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          org_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          org_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          org_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "salary_structures_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "salary_structures_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      separation_requests: {
        Row: {
          actioned_by: string | null
          actioned_on: string | null
          created_at: string
          employee_id: string
          id: string
          last_working_day: string | null
          notice_period_days: number | null
          notice_waived: boolean | null
          org_id: string
          reason: string | null
          requested_date: string
          separation_type: string
          status: string | null
          updated_at: string
        }
        Insert: {
          actioned_by?: string | null
          actioned_on?: string | null
          created_at?: string
          employee_id: string
          id?: string
          last_working_day?: string | null
          notice_period_days?: number | null
          notice_waived?: boolean | null
          org_id: string
          reason?: string | null
          requested_date: string
          separation_type: string
          status?: string | null
          updated_at?: string
        }
        Update: {
          actioned_by?: string | null
          actioned_on?: string | null
          created_at?: string
          employee_id?: string
          id?: string
          last_working_day?: string | null
          notice_period_days?: number | null
          notice_waived?: boolean | null
          org_id?: string
          reason?: string | null
          requested_date?: string
          separation_type?: string
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "separation_requests_actioned_by_fkey"
            columns: ["actioned_by"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "separation_requests_actioned_by_fkey"
            columns: ["actioned_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "separation_requests_actioned_by_fkey"
            columns: ["actioned_by"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "separation_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "separation_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "separation_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "separation_requests_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "separation_requests_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      shift_assignments: {
        Row: {
          created_at: string
          created_by: string | null
          employee_id: string
          from_date: string
          id: string
          org_id: string
          shift_id: string
          to_date: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          employee_id: string
          from_date: string
          id?: string
          org_id: string
          shift_id: string
          to_date?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          employee_id?: string
          from_date?: string
          id?: string
          org_id?: string
          shift_id?: string
          to_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shift_assignments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shift_assignments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shift_assignments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shift_assignments_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shift_assignments_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shift_assignments_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shift_assignments_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "shift_assignments_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shift_assignments_shift_id_fkey"
            columns: ["shift_id"]
            isOneToOne: false
            referencedRelation: "shifts"
            referencedColumns: ["id"]
          },
        ]
      }
      shifts: {
        Row: {
          color: string | null
          created_at: string
          end_time: string
          grace_minutes: number | null
          id: string
          is_active: boolean | null
          is_night_shift: boolean | null
          name: string
          org_id: string
          start_time: string
        }
        Insert: {
          color?: string | null
          created_at?: string
          end_time: string
          grace_minutes?: number | null
          id?: string
          is_active?: boolean | null
          is_night_shift?: boolean | null
          name: string
          org_id: string
          start_time: string
        }
        Update: {
          color?: string | null
          created_at?: string
          end_time?: string
          grace_minutes?: number | null
          id?: string
          is_active?: boolean | null
          is_night_shift?: boolean | null
          name?: string
          org_id?: string
          start_time?: string
        }
        Relationships: [
          {
            foreignKeyName: "shifts_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "shifts_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_plans: {
        Row: {
          code: string
          created_at: string
          features: Json | null
          id: string
          is_active: boolean | null
          max_employees: number | null
          min_billing_amount: number
          name: string
          rate_per_day: number
        }
        Insert: {
          code: string
          created_at?: string
          features?: Json | null
          id?: string
          is_active?: boolean | null
          max_employees?: number | null
          min_billing_amount?: number
          name: string
          rate_per_day?: number
        }
        Update: {
          code?: string
          created_at?: string
          features?: Json | null
          id?: string
          is_active?: boolean | null
          max_employees?: number | null
          min_billing_amount?: number
          name?: string
          rate_per_day?: number
        }
        Relationships: []
      }
    }
    Views: {
      employee_snapshot: {
        Row: {
          assets_assigned: number | null
          date_of_joining: string | null
          department: string | null
          designation: string | null
          email: string | null
          employee_code: string | null
          employment_status: string | null
          employment_type: string | null
          full_name: string | null
          id: string | null
          latest_net_salary: number | null
          latest_rating: number | null
          manager_name: string | null
          org_id: string | null
          outstanding_loan: number | null
          pending_leaves: number | null
          present_this_month: number | null
          probation_status: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employees_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "employees_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      group_billing_summary: {
        Row: {
          due_date: string | null
          employee_count: number | null
          group_id: string | null
          group_name: string | null
          gst_amount: number | null
          invoice_number: string | null
          invoice_status: string | null
          month: number | null
          org_id: string | null
          org_name: string | null
          paid_at: string | null
          subsidiary_code: string | null
          subtotal: number | null
          total_amount: number | null
          year: number | null
        }
        Relationships: [
          {
            foreignKeyName: "organizations_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "organization_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      group_employee_view: {
        Row: {
          aadhaar_last4: string | null
          address_line1: string | null
          address_line2: string | null
          bank_account_no: string | null
          bank_ifsc: string | null
          bank_name: string | null
          blood_group: string | null
          city: string | null
          created_at: string | null
          date_of_birth: string | null
          date_of_joining: string | null
          date_of_leaving: string | null
          department_id: string | null
          designation_id: string | null
          email: string | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          emergency_contact_relation: string | null
          employee_code: string | null
          employee_scope: string | null
          employment_status: string | null
          employment_type: string | null
          esic_number: string | null
          exit_reason: string | null
          first_name: string | null
          gender: string | null
          group_id: string | null
          id: string | null
          is_group_level: boolean | null
          is_group_parent: boolean | null
          last_name: string | null
          manager_id: string | null
          notice_period_days: number | null
          org_id: string | null
          org_name: string | null
          pan: string | null
          phone: string | null
          pincode: string | null
          probation_end_date: string | null
          probation_status: string | null
          profile_photo_url: string | null
          rehire_eligible: boolean | null
          state: string | null
          subsidiary_code: string | null
          uan: string | null
          updated_at: string | null
          user_id: string | null
          work_location: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employees_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_designation_id_fkey"
            columns: ["designation_id"]
            isOneToOne: false
            referencedRelation: "designations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "organization_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "employees_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      payroll_compliance_view: {
        Row: {
          bank_account_no: string | null
          bank_ifsc: string | null
          bank_name: string | null
          basic: number | null
          days_absent: number | null
          days_leave: number | null
          days_present: number | null
          department: string | null
          employee_code: string | null
          employee_id: string | null
          esic_employee: number | null
          esic_employer: number | null
          esic_number: string | null
          full_name: string | null
          gross_salary: number | null
          month: number | null
          net_salary: number | null
          org_id: string | null
          pan: string | null
          pf_employee: number | null
          pf_employer: number | null
          tds: number | null
          total_esic: number | null
          total_pf: number | null
          uan: string | null
          year: number | null
        }
        Relationships: [
          {
            foreignKeyName: "payslips_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payslips_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payslips_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payslips_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "payslips_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      team_leave_calendar: {
        Row: {
          days_requested: number | null
          department: string | null
          employee_id: string | null
          employee_name: string | null
          from_date: string | null
          leave_type_code: string | null
          leave_type_name: string | null
          org_id: string | null
          profile_photo_url: string | null
          request_id: string | null
          status: string | null
          to_date: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leave_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_snapshot"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "group_employee_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "group_billing_summary"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "leave_requests_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      auto_confirm_probation: { Args: never; Returns: number }
      bulk_seed_leave_type_balances: {
        Args: { p_leave_type_id: string; p_org_id: string; p_year: number }
        Returns: number
      }
      calculate_full_final: {
        Args: { p_employee_id: string; p_org_id: string }
        Returns: Json
      }
      carry_forward_leave_balances: {
        Args: { p_from_year: number; p_org_id: string }
        Returns: undefined
      }
      check_manager_circular: {
        Args: { p_employee_id: string; p_new_manager_id: string }
        Returns: boolean
      }
      check_payroll_readiness: {
        Args: { p_month: number; p_org_id: string; p_year: number }
        Returns: Json
      }
      complete_employee_transfer: {
        Args: { p_transfer_id: string }
        Returns: Json
      }
      create_subsidiary:
        | {
            Args: {
              p_city?: string
              p_email: string
              p_group_id: string
              p_gstin?: string
              p_name: string
              p_phone?: string
              p_slug: string
              p_state?: string
              p_subsidiary_code: string
            }
            Returns: Json
          }
        | {
            Args: {
              p_city?: string
              p_email: string
              p_group_id: string
              p_gstin?: string
              p_is_parent?: boolean
              p_name: string
              p_phone?: string
              p_slug: string
              p_state?: string
              p_subsidiary_code: string
            }
            Returns: Json
          }
      decrement_leave_used: {
        Args: {
          p_days: number
          p_employee_id: string
          p_leave_type_id: string
          p_org_id: string
          p_year: number
        }
        Returns: undefined
      }
      generate_group_invoice: {
        Args: { p_group_id: string; p_month: number; p_year: number }
        Returns: Json
      }
      generate_monthly_invoices_for_all_orgs: { Args: never; Returns: number }
      get_attrition_rate: {
        Args: { p_months?: number; p_org_id: string }
        Returns: Json
      }
      get_dashboard_stats: { Args: { p_org_id: string }; Returns: Json }
      get_group_attendance_report: {
        Args: { p_date?: string; p_group_id: string }
        Returns: {
          absent: number
          attendance_pct: number
          late: number
          not_marked: number
          on_leave: number
          org_id: string
          org_name: string
          present: number
          subsidiary_code: string
          total_active: number
        }[]
      }
      get_group_billing_summary: {
        Args: { p_group_id: string; p_month: number; p_year: number }
        Returns: Json
      }
      get_group_dashboard_stats: { Args: { p_group_id: string }; Returns: Json }
      get_group_employees: {
        Args: {
          p_group_id: string
          p_limit?: number
          p_offset?: number
          p_scope?: string
          p_search?: string
        }
        Returns: Json
      }
      get_group_org_ids: { Args: { p_group_id: string }; Returns: string[] }
      get_invoice_payment_status: {
        Args: { p_invoice_id: string; p_org_id: string }
        Returns: Json
      }
      get_manager_depth: { Args: { p_employee_id: string }; Returns: number }
      get_manager_pending_actions: {
        Args: { p_manager_id: string; p_org_id: string }
        Returns: Json
      }
      get_monthly_attendance_summary: {
        Args: {
          p_manager_id?: string
          p_month: number
          p_org_id: string
          p_year: number
        }
        Returns: {
          absent: number
          department: string
          employee_code: string
          employee_id: string
          full_name: string
          half_day: number
          holiday: number
          late: number
          on_leave: number
          present: number
          total_hours: number
          working_days: number
        }[]
      }
      get_my_employee_id: { Args: never; Returns: string }
      get_my_group_id: { Args: never; Returns: string }
      get_my_group_role: { Args: never; Returns: string }
      get_my_org_id: { Args: never; Returns: string }
      get_my_role: { Args: never; Returns: string }
      get_subordinate_ids: { Args: { p_manager_id: string }; Returns: string[] }
      increment_leave_used: {
        Args: {
          p_days: number
          p_employee_id: string
          p_leave_type_id: string
          p_org_id: string
          p_year: number
        }
        Returns: undefined
      }
      initiate_employee_transfer: {
        Args: {
          p_employee_id: string
          p_from_org_id: string
          p_group_id: string
          p_new_ctc?: number
          p_new_department?: string
          p_new_designation?: string
          p_reason: string
          p_to_org_id: string
          p_transfer_date: string
          p_transfer_type?: string
        }
        Returns: Json
      }
      is_group_admin: { Args: never; Returns: boolean }
      is_shared_employee: { Args: { p_employee_id: string }; Returns: boolean }
      is_subordinate: {
        Args: { p_employee_id: string; p_manager_id: string }
        Returns: boolean
      }
      mark_employee_as_shared: {
        Args: { p_employee_id: string; p_group_id: string }
        Returns: Json
      }
      mark_overdue_invoices: { Args: never; Returns: number }
      seed_default_asset_types: {
        Args: { p_org_id: string }
        Returns: undefined
      }
      seed_default_leave_types: {
        Args: { p_org_id: string }
        Returns: undefined
      }
      seed_default_onboarding: {
        Args: { p_org_id: string }
        Returns: undefined
      }
      seed_employee_leave_balances: {
        Args: { p_employee_id: string; p_org_id: string; p_year?: number }
        Returns: undefined
      }
      setup_new_org: { Args: { p_org_id: string }; Returns: undefined }
      sync_group_leave_types_to_org: {
        Args: { p_group_id: string; p_org_id: string }
        Returns: number
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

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
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
