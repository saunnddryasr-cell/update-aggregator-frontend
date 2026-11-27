export type UserRole = "admin" | "user";

export interface UserSession {
  id: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  lastLogin?: string;
}

export interface PostVariants {
  whatsapp: string;
  telegram: string;
  community: string;
}

export interface PostItem {
  id: string;
  category: string;
  title: string;
  org: string;
  description: string;
  deadline: string;
  location: string;
  eligibility: string;
  sourceLink: string;
  confidence: number;
  ingestedAt: string;
  variants: PostVariants;
}

export interface Source {
  id: string;
  name: string;
  type: "API" | "RSS" | "Scrape";
  pollIntervalMin: number;
  health: "healthy" | "stale" | "broken";
  enabled: boolean;
  endpointUrl?: string;
}

export interface CategorySetting {
  id: string;
  name: string;
  enabled: boolean;
  publishMode: "manual" | "auto";
  sources: Source[];
}

export interface PublishLogItem {
  id: string;
  timestamp: string;
  category: string;
  title: string;
  org: string;
  platforms: string[];
  publishedBy: string;
  reachEstimate?: string;
  sourceLink: string;
}

export interface ManualEntryPayload {
  category: string;
  title: string;
  org: string;
  description: string;
  deadline: string;
  link: string;
  location: string;
  eligibility: string;
}
