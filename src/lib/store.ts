import crypto from "crypto";
import {
  CategorySetting,
  CategorySlug,
  PlatformKey,
  PostRecord,
  PostStatus,
  PublishLogEntry,
  RawRecord,
  ReviewQueueItem,
  SourceRecord,
  UserRole,
  UserSession,
} from "@/types";
import { CATEGORY_META, formatPostVariants } from "@/lib/templates";

export interface StoredUser {
  id: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  createdBy: string | null;
  lastLogin: string | null;
}

export interface StoredSource extends SourceRecord {
  auth_config?: {
    api_key?: string;
    bearer_token?: string;
  };
}

export interface PipelineStore {
  users: StoredUser[];
  categories: CategorySetting[];
  sources: StoredSource[];
  rawRecords: RawRecord[];
  posts: PostRecord[];
  publishLogs: PublishLogEntry[];
}

function buildInitialCategories(): CategorySetting[] {
  const autoCategories = new Set<CategorySlug>(["course", "bootcamp", "webinar"]);
  return (Object.keys(CATEGORY_META) as CategorySlug[]).map((slug) => ({
    category: slug,
    label: CATEGORY_META[slug].label,
    emoji: CATEGORY_META[slug].emoji,
    enabled: true,
    publish_mode: autoCategories.has(slug) ? "auto_publish" : "manual_approval",
    manual_only: Boolean(CATEGORY_META[slug].manualOnly),
  }));
}

function buildInitialSources(): StoredSource[] {
  const now = Date.now();
  const ago = (mins: number) => new Date(now - mins * 60_000).toISOString();

  return [
    // Active Phase (11 APIs + 2 low-risk scrapers = 13 connectors) per Document 4
    {
      id: "src_internshala",
      source_key: "internshala_api",
      name: "Internshala Official API",
      category: "internship",
      type: "API",
      base_url: "https://internshala.com/api/internships",
      has_auth: false,
      field_mapping: { title: "title", org: "company_name", deadline: "apply_by", link: "url", location: "location_names" },
      poll_frequency_minutes: 30,
      enabled: true,
      parked: false,
      health: "healthy",
      last_run_at: ago(8),
      last_success_at: ago(8),
      consecutive_failures: 0,
      latency_ms: 280,
      ingested_24h: 42,
    },
    {
      id: "src_unstop_jobs",
      source_key: "unstop_official_api",
      name: "Unstop Official API (Jobs & Hackathons)",
      category: "hackathon",
      type: "API",
      base_url: "https://unstop.com/api/public/opportunity/search-result",
      has_auth: false,
      field_mapping: { title: "title", org: "organisation.name", deadline: "end_date", link: "public_url" },
      poll_frequency_minutes: 30,
      enabled: true,
      parked: false,
      health: "healthy",
      last_run_at: ago(12),
      last_success_at: ago(12),
      consecutive_failures: 0,
      latency_ms: 340,
      ingested_24h: 29,
    },
    {
      id: "src_adzuna",
      source_key: "adzuna_in_api",
      name: "Adzuna India Free API",
      category: "job",
      type: "API",
      base_url: "https://api.adzuna.com/v1/api/jobs/in/search/1",
      has_auth: true,
      field_mapping: { title: "title", org: "company.display_name", location: "location.display_name", link: "redirect_url", description: "description" },
      poll_frequency_minutes: 60,
      enabled: true,
      parked: false,
      health: "healthy",
      last_run_at: ago(18),
      last_success_at: ago(18),
      consecutive_failures: 0,
      latency_ms: 410,
      ingested_24h: 64,
    },
    {
      id: "src_jooble",
      source_key: "jooble_api",
      name: "Jooble Free API",
      category: "job",
      type: "API",
      base_url: "https://jooble.org/api/",
      has_auth: true,
      field_mapping: { title: "title", org: "company", location: "location", link: "link", description: "snippet" },
      poll_frequency_minutes: 60,
      enabled: true,
      parked: false,
      health: "stale",
      last_run_at: ago(115),
      last_success_at: ago(3000),
      consecutive_failures: 1,
      latency_ms: 690,
      ingested_24h: 0,
      last_error: "Warning: HTTP 304 Not Modified / 0 new items ingested in > 48 hours.",
    },
    {
      id: "src_devpost",
      source_key: "devpost_api",
      name: "Devpost Official API",
      category: "hackathon",
      type: "API",
      base_url: "https://devpost.com/api/hackathons",
      has_auth: false,
      field_mapping: { title: "title", org: "organization_name", deadline: "submission_period_dates", link: "url" },
      poll_frequency_minutes: 120,
      enabled: true,
      parked: false,
      health: "healthy",
      last_run_at: ago(25),
      last_success_at: ago(25),
      consecutive_failures: 0,
      latency_ms: 230,
      ingested_24h: 11,
    },
    {
      id: "src_hackalist",
      source_key: "hackalist_org",
      name: "Hackalist.org Public API",
      category: "hackathon",
      type: "API",
      base_url: "https://www.hackalist.org/api/1.0/all.json",
      has_auth: false,
      field_mapping: { title: "title", org: "host", location: "city", deadline: "startDate", link: "url" },
      poll_frequency_minutes: 240,
      enabled: true,
      parked: false,
      health: "healthy",
      last_run_at: ago(45),
      last_success_at: ago(45),
      consecutive_failures: 0,
      latency_ms: 195,
      ingested_24h: 5,
    },
    {
      id: "src_coursera",
      source_key: "coursera_catalog_api",
      name: "Coursera Catalog API",
      category: "course",
      type: "API",
      base_url: "https://api.coursera.org/api/courses.v1",
      has_auth: true,
      field_mapping: { title: "name", org: "partnerIds", description: "description", link: "slug" },
      poll_frequency_minutes: 360,
      enabled: true,
      parked: false,
      health: "healthy",
      last_run_at: ago(90),
      last_success_at: ago(90),
      consecutive_failures: 0,
      latency_ms: 480,
      ingested_24h: 14,
    },
    {
      id: "src_udemy",
      source_key: "udemy_catalog_api",
      name: "Udemy Catalog API",
      category: "bootcamp",
      type: "API",
      base_url: "https://www.udemy.com/api-2.0/courses/",
      has_auth: true,
      field_mapping: { title: "title", org: "visible_instructors[0].title", description: "headline", link: "url" },
      poll_frequency_minutes: 360,
      enabled: true,
      parked: false,
      health: "healthy",
      last_run_at: ago(70),
      last_success_at: ago(70),
      consecutive_failures: 0,
      latency_ms: 510,
      ingested_24h: 19,
    },
    {
      id: "src_eventbrite",
      source_key: "eventbrite_api",
      name: "Eventbrite Official API",
      category: "webinar",
      type: "API",
      base_url: "https://www.eventbriteapi.com/v3/events/search/",
      has_auth: true,
      field_mapping: { title: "name.text", org: "organizer.name", deadline: "start.local", link: "url" },
      poll_frequency_minutes: 120,
      enabled: true,
      parked: false,
      health: "healthy",
      last_run_at: ago(33),
      last_success_at: ago(33),
      consecutive_failures: 0,
      latency_ms: 360,
      ingested_24h: 12,
    },
    {
      id: "src_meetup",
      source_key: "meetup_api",
      name: "Meetup Official API",
      category: "webinar",
      type: "API",
      base_url: "https://api.meetup.com/gql",
      has_auth: true,
      field_mapping: { title: "title", org: "group.name", deadline: "dateTime", link: "eventUrl" },
      poll_frequency_minutes: 120,
      enabled: true,
      parked: false,
      health: "healthy",
      last_run_at: ago(40),
      last_success_at: ago(40),
      consecutive_failures: 0,
      latency_ms: 290,
      ingested_24h: 8,
    },
    {
      id: "src_sarkari",
      source_key: "sarkariresult_aggregator",
      name: "Sarkariresult-style Aggregator",
      category: "admit_card",
      type: "Scrape",
      base_url: "https://www.sarkariresult.com/admitcard.php",
      has_auth: false,
      field_mapping: { title: "h1", org: "board", link: "a.href", deadline: "exam_date" },
      poll_frequency_minutes: 20,
      enabled: true,
      parked: false,
      health: "broken",
      last_run_at: ago(15),
      last_success_at: ago(320),
      consecutive_failures: 4,
      latency_ms: 3920,
      ingested_24h: 0,
      last_error: "HTTP 503 Service Unavailable after 3 retries (upstream rate-limit/challenge). Alert dispatched to Telegram admin group.",
    },
    {
      id: "src_buddy4study",
      source_key: "buddy4study_scholarships",
      name: "Buddy4Study Connector",
      category: "scholarship",
      type: "Scrape",
      base_url: "https://www.buddy4study.com/scholarships",
      has_auth: false,
      field_mapping: { title: "title", org: "provider", deadline: "last_date", eligibility: "eligibility_text", link: "url" },
      poll_frequency_minutes: 180,
      enabled: true,
      parked: false,
      health: "healthy",
      last_run_at: ago(55),
      last_success_at: ago(55),
      consecutive_failures: 0,
      latency_ms: 740,
      ingested_24h: 9,
    },
    // Parked / Future sources per Document 2 §2B & Document 4 §Future
    {
      id: "src_parked_shiksha",
      source_key: "shiksha_collegedunia_parked",
      name: "Shiksha.com / Collegedunia",
      category: "college_admission",
      type: "Scrape",
      base_url: "https://www.shiksha.com/college-admissions",
      has_auth: false,
      field_mapping: { title: "title", org: "institute", link: "url" },
      poll_frequency_minutes: 360,
      enabled: false,
      parked: true,
      parked_reason: "No public API; commercial lead-gen platform — verify ToS before enabling.",
      health: "stale",
      last_run_at: null,
      last_success_at: null,
      consecutive_failures: 0,
      latency_ms: 0,
      ingested_24h: 0,
    },
    {
      id: "src_parked_leverage",
      source_key: "leverage_edu_parked",
      name: "Leverage Edu",
      category: "study_abroad",
      type: "Scrape",
      base_url: "https://leverageedu.com/",
      has_auth: false,
      field_mapping: { title: "title", org: "university", link: "url" },
      poll_frequency_minutes: 360,
      enabled: false,
      parked: true,
      parked_reason: "No public API; paid counseling/lead-gen platform.",
      health: "stale",
      last_run_at: null,
      last_success_at: null,
      consecutive_failures: 0,
      latency_ms: 0,
      ingested_24h: 0,
    },
    {
      id: "src_parked_edx",
      source_key: "edx_catalog_parked",
      name: "edX Course Catalog API",
      category: "course",
      type: "API",
      base_url: "https://api.edx.org/catalog/v1/catalogs/",
      has_auth: true,
      field_mapping: { title: "title", org: "owners[0].name", description: "short_description", link: "marketing_url" },
      poll_frequency_minutes: 360,
      enabled: false,
      parked: true,
      parked_reason: "Requires partner credential approval rather than instant API key.",
      health: "stale",
      last_run_at: null,
      last_success_at: null,
      consecutive_failures: 0,
      latency_ms: 0,
      ingested_24h: 0,
    },
    {
      id: "src_parked_naukri",
      source_key: "naukri_indeed_linkedin_parked",
      name: "Naukri / Indeed / LinkedIn",
      category: "job",
      type: "Scrape",
      base_url: "https://www.naukri.com/",
      has_auth: false,
      field_mapping: { title: "title", org: "company", link: "url" },
      poll_frequency_minutes: 120,
      enabled: false,
      parked: true,
      parked_reason: "No viable public API & legal/ToS scraping risk; covered by Adzuna & Jooble.",
      health: "stale",
      last_run_at: null,
      last_success_at: null,
      consecutive_failures: 0,
      latency_ms: 0,
      ingested_24h: 0,
    },
    {
      id: "src_parked_hackerearth",
      source_key: "hackerearth_parked",
      name: "HackerEarth",
      category: "hackathon",
      type: "Scrape",
      base_url: "https://www.hackerearth.com/challenges/",
      has_auth: false,
      field_mapping: { title: "title", org: "company", deadline: "end_time", link: "url" },
      poll_frequency_minutes: 240,
      enabled: false,
      parked: true,
      parked_reason: "No confirmed public listing API.",
      health: "stale",
      last_run_at: null,
      last_success_at: null,
      consecutive_failures: 0,
      latency_ms: 0,
      ingested_24h: 0,
    },
  ];
}

function buildInitialRecordsAndPosts(): {
  rawRecords: RawRecord[];
  posts: PostRecord[];
  publishLogs: PublishLogEntry[];
} {
  const nowIso = new Date().toISOString();
  const rawRecords: RawRecord[] = [
    {
      id: "raw_101",
      category: "internship",
      title: "Data Analyst Intern",
      org: "Acme Analytics",
      description:
        "Work with product and engineering teams to build SQL dashboards, cohort funnels, and automated weekly KPI pipelines across cloud warehouses.",
      deadline: "15 Feb 2026",
      location: "Bangalore",
      eligibility: "2025 & 2026 Graduating Batches (B.Tech / B.Sc / BCA)",
      link: "https://internshala.com/internship/detail/xxxx",
      sourceName: "Internshala",
      scrapedAt: "2026-11-28T04:50:00.000Z",
      confidence: 97,
    },
    {
      id: "raw_102",
      category: "admit_card",
      title: "SSC CGL 2026 Admit Card",
      org: "Staff Selection Commission",
      description:
        "Tier-I examination hall tickets are now live region-wise on the official portal. Verify candidate photo, signature, and reporting shift prior to exam day.",
      link: "https://sarkariresult.com/xxxx",
      sourceName: "Sarkariresult-style Aggregator",
      scrapedAt: "2026-11-28T04:30:00.000Z",
      confidence: 99,
    },
    {
      id: "raw_103",
      category: "scholarship",
      title: "Buddy4Study National Merit Scholarship 2026",
      org: "Buddy4Study",
      description:
        "For undergraduate students from economically weaker sections pursuing full-time courses at recognized institutions. Covers annual tuition and academic books.",
      deadline: "28 Feb 2026",
      eligibility: "Family income below ₹2.5 LPA, minimum 60% in previous qualifying exam",
      link: "https://buddy4study.com/scholarship/xxxx",
      sourceName: "Buddy4Study",
      scrapedAt: "2026-11-28T04:10:00.000Z",
      confidence: 95,
    },
    {
      id: "raw_104",
      category: "hackathon",
      title: "BuildIndia Hackathon 2026",
      org: "Unstop",
      description:
        "A 48-hour national hackathon focused on fintech and climate-tech solutions, with mentorship sessions and a ₹5 lakh prize pool across tracks.",
      deadline: "10 Mar 2026",
      location: "Online",
      eligibility: "Open to all college students, teams of 2-4",
      link: "https://unstop.com/hackathons/xxxx",
      sourceName: "Unstop",
      scrapedAt: "2026-11-28T03:40:00.000Z",
      confidence: 96,
    },
  ];

  const posts: PostRecord[] = [];
  const platforms: PlatformKey[] = ["whatsapp", "telegram", "community"];

  for (const record of rawRecords) {
    const formatted = formatPostVariants(record);
    for (const platform of platforms) {
      posts.push({
        id: `post_${record.id}_${platform}`,
        rawRecordId: record.id,
        platform,
        bodyText: formatted[platform],
        status: "pending",
        editedBy: null,
        updatedAt: nowIso,
      });
    }
  }

  // Published sample logs for Document 8 Publish Log screen
  const publishedRaw1: RawRecord = {
    id: "raw_pub_001",
    category: "job",
    title: "Software Engineer II — Distributed Systems",
    org: "Stripe (via Adzuna)",
    description: "Build resilient payment processing services and distributed settlement pipelines.",
    deadline: "20 Dec 2026",
    location: "Bangalore (Hybrid)",
    eligibility: "2+ years backend experience",
    link: "https://stripe.com/jobs",
    sourceName: "Adzuna",
    scrapedAt: "2026-11-27T18:10:00.000Z",
    confidence: 98,
  };
  const publishedRaw2: RawRecord = {
    id: "raw_pub_002",
    category: "course",
    title: "Applied Machine Learning Systems",
    org: "Coursera",
    description: "Hands-on specialization covering feature stores, model evaluation, and inference pipelines.",
    link: "https://www.coursera.org/learn/applied-ml-systems",
    sourceName: "Coursera",
    scrapedAt: "2026-11-27T14:00:00.000Z",
    confidence: 99,
  };

  const formattedPub1 = formatPostVariants(publishedRaw1);
  const formattedPub2 = formatPostVariants(publishedRaw2);

  const publishLogs: PublishLogEntry[] = [
    {
      id: "log_101",
      platform: "whatsapp",
      published_at: "2026-11-27T19:42:00.000Z",
      published_by: "admin@pipeline.internal",
      channel_id: "wa_main_updates",
      post: {
        id: "post_pub_001_wa",
        body_text: formattedPub1.whatsapp,
        raw_record: publishedRaw1,
      },
    },
    {
      id: "log_102",
      platform: "telegram",
      published_at: "2026-11-27T19:42:05.000Z",
      published_by: "admin@pipeline.internal",
      channel_id: "tg_pipeline_channel",
      post: {
        id: "post_pub_001_tg",
        body_text: formattedPub1.telegram,
        raw_record: publishedRaw1,
      },
    },
    {
      id: "log_103",
      platform: "community",
      published_at: "2026-11-27T16:15:00.000Z",
      published_by: "Auto-Publish Mode",
      channel_id: "comm_courses_board",
      post: {
        id: "post_pub_002_comm",
        body_text: formattedPub2.community,
        raw_record: publishedRaw2,
      },
    },
  ];

  return { rawRecords, posts, publishLogs };
}

const globalForStore = globalThis as unknown as {
  __pipelineStore?: PipelineStore;
};

export function getStore(): PipelineStore {
  if (!globalForStore.__pipelineStore) {
    const { rawRecords, posts, publishLogs } = buildInitialRecordsAndPosts();
    globalForStore.__pipelineStore = {
      users: [],
      categories: buildInitialCategories(),
      sources: buildInitialSources(),
      rawRecords,
      posts,
      publishLogs,
    };
  }
  return globalForStore.__pipelineStore;
}

export function sanitizeUser(user: StoredUser): UserSession {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
    createdBy: user.createdBy,
    lastLogin: user.lastLogin,
  };
}

export function sanitizeSource(source: StoredSource): SourceRecord {
  const { auth_config: _removed, ...rest } = source;
  return {
    ...rest,
    has_auth: Boolean(source.has_auth || _removed?.api_key || _removed?.bearer_token),
  };
}

export function buildReviewQueueItems(
  store: PipelineStore,
  filters?: { status?: PostStatus; category?: string }
): ReviewQueueItem[] {
  const targetStatus = filters?.status ?? "pending";
  const categoryFilter = filters?.category?.trim() || "";

  // Group posts by rawRecordId
  const grouped = new Map<string, PostRecord[]>();
  for (const post of store.posts) {
    if (post.status !== targetStatus) continue;
    const list = grouped.get(post.rawRecordId) || [];
    list.push(post);
    grouped.set(post.rawRecordId, list);
  }

  const items: ReviewQueueItem[] = [];
  for (const [rawId, postGroup] of Array.from(grouped.entries())) {
    const raw = store.rawRecords.find((r) => r.id === rawId);
    if (!raw) continue;
    if (categoryFilter && raw.category !== categoryFilter) continue;

    const wa = postGroup.find((p: PostRecord) => p.platform === "whatsapp");
    const tg = postGroup.find((p: PostRecord) => p.platform === "telegram");
    const comm = postGroup.find((p: PostRecord) => p.platform === "community");

    items.push({
      id: raw.id,
      raw_record: raw,
      posts: {
        whatsapp: wa,
        telegram: tg,
        community: comm,
      },
      variants: {
        whatsapp: wa?.bodyText ?? "",
        telegram: tg?.bodyText ?? "",
        community: comm?.bodyText ?? "",
      },
      status: targetStatus,
    });
  }

  return items;
}

export function publishRawRecordPosts(
  store: PipelineStore,
  rawId: string,
  publishedBy: string
): PostRecord[] {
  const raw = store.rawRecords.find((r) => r.id === rawId);
  if (!raw) return [];

  const nowIso = new Date().toISOString();
  const approvedPosts: PostRecord[] = [];
  const channelMap: Record<PlatformKey, string> = {
    whatsapp: "wa_main_updates",
    telegram: "tg_pipeline_channel",
    community: "comm_general_board",
  };

  for (const post of store.posts) {
    if (post.rawRecordId === rawId && post.status !== "approved") {
      post.status = "approved";
      post.updatedAt = nowIso;
      approvedPosts.push(post);

      store.publishLogs.unshift({
        id: `log_${crypto.randomUUID()}`,
        platform: post.platform,
        published_at: nowIso,
        published_by: publishedBy,
        channel_id: channelMap[post.platform],
        post: {
          id: post.id,
          body_text: post.bodyText,
          raw_record: raw,
        },
      });
    }
  }

  return approvedPosts;
}
