export type UserRole = "admin" | "user";

export type CategorySlug =
  | "job"
  | "internship"
  | "hackathon"
  | "course"
  | "bootcamp"
  | "webinar"
  | "admit_card"
  | "exam_notification"
  | "scholarship"
  | "education_loan"
  | "college_admission"
  | "study_abroad"
  | "school_update";

export type PublishMode = "manual_approval" | "auto_publish";
export type SourceType = "API" | "RSS" | "Scrape";
export type HealthStatus = "healthy" | "stale" | "broken";
export type PlatformKey = "whatsapp" | "telegram" | "community";
export type PostStatus = "pending" | "approved" | "rejected" | "snoozed";

export interface UserSession {
  id: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt?: string;
  createdBy?: string | null;
  lastLogin?: string | null;
}

export interface RawRecord {
  id: string;
  category: CategorySlug;
  title: string;
  org: string;
  description: string;
  deadline?: string;
  location?: string;
  eligibility?: string;
  link: string;
  sourceName: string;
  scrapedAt: string;
  confidence?: number;
}

export interface PostRecord {
  id: string;
  rawRecordId: string;
  platform: PlatformKey;
  bodyText: string;
  status: PostStatus;
  editedBy?: string | null;
  updatedAt: string;
}

export interface PostVariants {
  whatsapp: string;
  telegram: string;
  community: string;
}

export interface ReviewQueueItem {
  id: string; // rawRecordId
  raw_record: RawRecord;
  posts: {
    whatsapp?: PostRecord;
    telegram?: PostRecord;
    community?: PostRecord;
  };
  variants: PostVariants;
  status: PostStatus;
}

export interface SourceRecord {
  id: string;
  source_key: string;
  name: string;
  category: CategorySlug;
  type: SourceType;
  base_url: string;
  has_auth: boolean;
  field_mapping: Record<string, string>;
  poll_frequency_minutes: number;
  enabled: boolean;
  parked: boolean;
  parked_reason?: string;
  health: HealthStatus;
  last_run_at: string | null;
  last_success_at: string | null;
  consecutive_failures: number;
  latency_ms: number;
  ingested_24h: number;
  last_error?: string;
}

export interface CategorySetting {
  category: CategorySlug;
  label: string;
  emoji: string;
  enabled: boolean;
  publish_mode: PublishMode;
  manual_only?: boolean;
}

export interface PublishLogEntry {
  id: string;
  platform: PlatformKey;
  published_at: string;
  published_by: string;
  channel_id: string;
  post: {
    id: string;
    body_text: string;
    raw_record: RawRecord;
  };
}

export interface ManualEntryPayload {
  category: CategorySlug;
  title: string;
  org: string;
  description: string;
  deadline: string;
  link: string;
  location: string;
  eligibility: string;
}
