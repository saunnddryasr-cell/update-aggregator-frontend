import { CategorySlug, PostVariants, RawRecord } from "@/types";

export const CATEGORY_META: Record<CategorySlug, { emoji: string; label: string; manualOnly?: boolean }> = {
  job: { emoji: "💼", label: "Job Opening" },
  internship: { emoji: "🎓", label: "Internship" },
  hackathon: { emoji: "🏆", label: "Hackathon" },
  course: { emoji: "📚", label: "New Course" },
  bootcamp: { emoji: "📚", label: "Bootcamp" },
  webinar: { emoji: "🎤", label: "Webinar" },
  admit_card: { emoji: "🎫", label: "Admit Card Released" },
  exam_notification: { emoji: "📋", label: "Exam Notification" },
  scholarship: { emoji: "🎓", label: "Scholarship" },
  education_loan: { emoji: "💰", label: "Education Loan Update", manualOnly: true },
  college_admission: { emoji: "🏫", label: "College Admission", manualOnly: true },
  study_abroad: { emoji: "✈️", label: "Study Abroad", manualOnly: true },
  school_update: { emoji: "🏫", label: "School Update", manualOnly: true },
};

export function getCategoryMeta(category: string): { emoji: string; label: string } {
  if (category in CATEGORY_META) {
    const meta = CATEGORY_META[category as CategorySlug];
    return { emoji: meta.emoji, label: meta.label };
  }
  return { emoji: "📢", label: category };
}

/**
 * Document 7 §4: Escape *, _, [, ], (, ), ` in dynamic text inserted into Telegram Markdown.
 */
export function escapeTelegramMarkdown(text: string): string {
  return text.replace(/([*_\[\]()\`])/g, "\\$1");
}

/**
 * Document 7 §6: Truncate to 200 characters at the nearest sentence boundary,
 * or nearest word boundary + '…' if no sentence boundary exists within 200 chars.
 */
export function truncateDescription(description: string, maxLen = 200): string {
  const clean = description.trim().replace(/\s+/g, " ");
  if (clean.length <= maxLen) return clean;

  const slice = clean.slice(0, maxLen);
  // Look for sentence boundary (. ! ?) followed by space or end
  const sentenceRe = /[.!?](?=\s|$)/g;
  let lastSentenceIdx = -1;
  let match: RegExpExecArray | null;
  while ((match = sentenceRe.exec(slice)) !== null) {
    lastSentenceIdx = match.index;
  }
  if (lastSentenceIdx >= 40) {
    return slice.slice(0, lastSentenceIdx + 1).trim();
  }

  // Fallback to nearest word boundary
  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace > 20 ? slice.slice(0, lastSpace) : slice;
  return `${cut.trimEnd()}…`;
}

/**
 * Document 7 §3, §4, §5: Format normalized fields into WhatsApp, Telegram, and Community post variants.
 * Missing fields are omitted with no blank lines or "None".
 */
export function formatPostVariants(record: RawRecord): PostVariants {
  const { emoji, label } = getCategoryMeta(record.category);
  const title = record.title.trim();
  const org = record.org.trim();
  const location = record.location?.trim() || "";
  const deadline = record.deadline?.trim() || "";
  const eligibility = record.eligibility?.trim() || "";
  const description = record.description?.trim() || "";
  const link = record.link.trim();
  const sourceName = record.sourceName?.trim() || org;
  const collectedDate = (record.scrapedAt || new Date().toISOString()).slice(0, 10);

  // WhatsApp (short)
  const waLines = [
    `${emoji} ${label}: ${title}`,
    `${org}${location ? ` — ${location}` : ""}`,
  ];
  if (deadline) waLines.push(`🗓 Deadline: ${deadline}`);
  if (link) waLines.push(`🔗 ${link}`);
  const whatsapp = waLines.join("\n");

  // Telegram (Markdown with escaping + 200-char truncated description)
  const tgParts: string[] = [
    `*${emoji} ${escapeTelegramMarkdown(label)}*`,
    "",
    `*${escapeTelegramMarkdown(title)}*`,
    `${escapeTelegramMarkdown(org)}${location ? ` | ${escapeTelegramMarkdown(location)}` : ""}`,
  ];

  if (description) {
    tgParts.push("", escapeTelegramMarkdown(truncateDescription(description, 200)));
  }

  const tgMeta: string[] = [];
  if (deadline) tgMeta.push(`📅 *Deadline:* ${escapeTelegramMarkdown(deadline)}`);
  if (eligibility) tgMeta.push(`✅ *Eligibility:* ${escapeTelegramMarkdown(eligibility)}`);
  if (tgMeta.length > 0) {
    tgParts.push("", ...tgMeta);
  }

  if (link) {
    tgParts.push("", `🔗 [Apply / View Details](${link})`);
  }
  tgParts.push("", `_Source: ${escapeTelegramMarkdown(sourceName)}_`);
  const telegram = tgParts.join("\n");

  // Community (detailed)
  const commParts: string[] = [
    `${emoji} ${label}: ${title}`,
    "",
    `Organization: ${org}`,
  ];
  if (location) commParts.push(`Location: ${location}`);
  if (deadline) commParts.push(`Deadline: ${deadline}`);
  if (eligibility) commParts.push(`Eligibility: ${eligibility}`);

  if (description) {
    commParts.push("", description);
  }
  if (link) {
    commParts.push("", `👉 Full details and application: ${link}`);
  }
  commParts.push("", "---", `Source: ${sourceName} | Collected: ${collectedDate}`);
  const community = commParts.join("\n");

  return { whatsapp, telegram, community };
}
