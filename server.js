const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { randomUUID } = require("node:crypto");

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "127.0.0.1";
const POSTMARK_API_BASE = "https://api.postmarkapp.com";
const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, "public");
const DATA_DIR = path.join(ROOT, "data");
const STATE_FILE = path.join(DATA_DIR, "state.json");
const SCHEMA_VERSION = 2;

const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
};

function isoNow() {
  return new Date().toISOString();
}

function getPostmarkConfig(state = null) {
  const saved = state?.integrationConfig?.postmark || {};
  return {
    serverToken: sanitizeText(process.env.POSTMARK_SERVER_TOKEN) || sanitizeText(saved.serverToken),
    fromEmail: sanitizeText(process.env.POSTMARK_FROM_EMAIL) || sanitizeText(saved.fromEmail),
    replyTo: sanitizeText(process.env.POSTMARK_REPLY_TO) || sanitizeText(saved.replyTo),
    broadcastStream:
      sanitizeText(process.env.POSTMARK_BROADCAST_STREAM) || sanitizeText(saved.broadcastStream) || "broadcast-outbound",
    transactionalStream:
      sanitizeText(process.env.POSTMARK_TRANSACTIONAL_STREAM) || sanitizeText(saved.transactionalStream) || "outbound",
    webhookSecret: sanitizeText(process.env.POSTMARK_WEBHOOK_SECRET) || sanitizeText(saved.webhookSecret),
  };
}

function isPostmarkConfigured(state = null) {
  const config = getPostmarkConfig(state);
  return Boolean(config.serverToken && config.fromEmail);
}

function ensureStateFile() {
  fs.mkdirSync(DATA_DIR, { recursive: true });

  if (!fs.existsSync(STATE_FILE)) {
    const now = isoNow();
    const contacts = [
      {
        id: "contact-cfo-1",
        email: "cfo1@example.com",
        name: "Lan Nguyen",
        title: "CFO",
        company: "Northstar Manufacturing",
        source: "apollo",
        status: "active",
        consentStatus: "prospecting-review",
        segmentIds: ["seed-executives"],
        tags: ["Leadership", "Finance"],
        apolloStage: "enriched",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "contact-cfo-2",
        email: "cfo2@example.com",
        name: "Minh Tran",
        title: "Finance Director",
        company: "Northstar Manufacturing",
        source: "apollo",
        status: "active",
        consentStatus: "prospecting-review",
        segmentIds: ["seed-executives"],
        tags: ["Leadership"],
        apolloStage: "enriched",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "contact-b2b-1",
        email: "procurement@example.com",
        name: "Anh Le",
        title: "Procurement Manager",
        company: "360 Components",
        source: "manual",
        status: "active",
        consentStatus: "subscribed",
        segmentIds: ["seed-b2b-tech"],
        tags: ["Operations"],
        apolloStage: "not-synced",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "contact-b2b-2",
        email: "marketing.ops@example.com",
        name: "Hoa Pham",
        title: "Marketing Operations Lead",
        company: "360 Components",
        source: "manual",
        status: "active",
        consentStatus: "subscribed",
        segmentIds: ["seed-b2b-tech"],
        tags: ["Marketing", "Growth"],
        apolloStage: "not-synced",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "contact-b2b-3",
        email: "growth.lead@example.com",
        name: "Khanh Vu",
        title: "Growth Lead",
        company: "360 Components",
        source: "manual",
        status: "active",
        consentStatus: "subscribed",
        segmentIds: ["seed-b2b-tech"],
        tags: ["Growth"],
        apolloStage: "not-synced",
        createdAt: now,
        updatedAt: now,
      },
    ];

    const initialState = {
      schemaVersion: SCHEMA_VERSION,
      brandProfile:
        "360Tech giao tiếp rõ ràng, giàu chuyên môn, không phô trương. Nội dung ngắn gọn, tinh tế, nhấn vào giá trị thực tế và độ tin cậy.",
      contacts,
      segments: [
        {
          id: "seed-b2b-tech",
          name: "Khach hang B2B cong nghe",
          notes: "Quan tam toi hieu qua van hanh, xu huong cong nghe va goc nhin chien luoc.",
          contactIds: ["contact-b2b-1", "contact-b2b-2", "contact-b2b-3"],
          source: "manual",
          apolloSearchConfig: null,
          createdAt: now,
          updatedAt: now,
        },
        {
          id: "seed-executives",
          name: "Nhom lanh dao va CFO",
          notes: "Quan tam den chi phi, ROI, van hanh tinh gon va chien luoc tang truong.",
          contactIds: ["contact-cfo-1", "contact-cfo-2"],
          source: "apollo",
          apolloSearchConfig: {
            titles: ["CFO", "Finance Director"],
            industries: ["Manufacturing", "Technology"],
          },
          createdAt: now,
          updatedAt: now,
        },
      ],
      campaigns: [],
      sendJobs: [],
      suppressions: [],
      integrationConfig: {
        postmark: {
          provider: "postmark",
          broadcastStream: "broadcast-outbound",
          transactionalStream: "outbound",
          status: "planned",
        },
        apollo: {
          provider: "apollo",
          status: "planned",
          lastSyncAt: null,
        },
      },
    };

    fs.writeFileSync(STATE_FILE, JSON.stringify(initialState, null, 2));
  }
}

function sanitizeText(value) {
  return String(value || "")
    .replace(/\r/g, "")
    .trim();
}

function normalizeText(value) {
  return sanitizeText(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function collectEmails(rawEmails) {
  return [
    ...new Set(
      String(rawEmails || "")
        .split(/[\n,;]+/)
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean)
    ),
  ];
}

function parseLinks(rawLinks) {
  return sanitizeText(rawLinks)
    .split(/\n+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function extractSentences(text) {
  return sanitizeText(text)
    .split(/\n+/)
    .flatMap((line) => line.split(/(?<=[.!?])\s+/))
    .map((line) => line.trim())
    .filter(Boolean);
}

function sentenceCase(text) {
  if (!text) {
    return "";
  }
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function summarizeSource(sourceText, maxPoints = 3) {
  const sentences = extractSentences(sourceText);
  const selected = [];

  for (const sentence of sentences) {
    if (selected.length >= maxPoints) {
      break;
    }

    if (sentence.length < 26) {
      continue;
    }
    selected.push(sentenceCase(sentence));
  }

  if (!selected.length && sourceText.trim()) {
    selected.push(sentenceCase(sourceText.trim().slice(0, 160)));
  }

  return selected;
}

function inferTopicTags(sourceText, links) {
  const normalized = normalizeText(`${sourceText} ${links.join(" ")}`);
  const tagRules = [
    { label: "AI", keywords: ["ai", "genai", "automation", "tu dong"] },
    { label: "Marketing", keywords: ["marketing", "campaign", "email", "content"] },
    { label: "Operations", keywords: ["van hanh", "process", "quy trinh", "efficiency"] },
    { label: "Leadership", keywords: ["roi", "cfo", "ceo", "chien luoc", "strategy"] },
    { label: "Growth", keywords: ["lead", "growth", "pipeline", "conversion"] },
  ];

  return tagRules
    .filter((rule) => rule.keywords.some((keyword) => normalized.includes(keyword)))
    .map((rule) => rule.label)
    .slice(0, 3);
}

function toneInstruction(tone) {
  const map = {
    concise:
      "giu cau van ngan, trong tam, loai bo nhung cum tu thua va mo ta bang gia tri thuc te",
    editorial:
      "viet tinh te hon, co nhip dieu nhu mot ban tin chon loc va giu chat giong tu tin",
    consultative:
      "trinh bay nhu mot doi tac dang goi y, uu tien goc nhin huu ich va han che ban hang truc dien",
    energetic:
      "day nang luong, co nhieu dong tu hanh dong nhung van giu su chuyen nghiep",
  };

  return map[tone] || map.concise;
}

function suggestToneOptions(sourceText) {
  const normalized = normalizeText(sourceText);
  const options = [
    {
      id: "editorial",
      label: "Editorial tinh te",
      reason: "Phu hop khi muon tom y chinh thanh mot ban tin dep, ro va co chieu sau.",
    },
    {
      id: "concise",
      label: "Co dong thuc dung",
      reason: "Tot khi nguoi nhan can doc nhanh va nam gia tri chi trong vai dong.",
    },
    {
      id: "consultative",
      label: "Tu van chuyen gia",
      reason: "Hop voi nhom B2B can goc nhin doi tac thay vi ban hang truc tiep.",
    },
    {
      id: "energetic",
      label: "Nang luong thuyet phuc",
      reason: "Hop voi campaign can tao dong luc hanh dong ro rang hon.",
    },
  ];

  if (normalized.includes("bao cao") || normalized.includes("roi") || normalized.includes("chien luoc")) {
    return [options[2], options[0], options[1]];
  }
  if (normalized.includes("news") || normalized.includes("xu huong") || normalized.includes("trend")) {
    return [options[0], options[1], options[2]];
  }
  return [options[1], options[0], options[2]];
}

function suggestCtaOptions(objective, topicTags) {
  const primary =
    objective === "lead-generation"
      ? ["Dat lich tu van 20 phut", "Xem demo giai phap", "Nhan bo checklist trien khai"]
      : objective === "retention"
        ? ["Xem goi y toi uu tiep theo", "Trao doi voi doi ngu ho tro", "Nhan cap nhat moi nhat"]
        : ["Xem phan tich day du", "Doc ban tin chi tiet", "Nhan goi y phu hop voi doanh nghiep"];

  if (topicTags.includes("Leadership")) {
    primary.unshift("Xem ban tom tat cho lanh dao");
  }
  return [...new Set(primary)].slice(0, 4);
}

function guessCampaignName(sourceText, links) {
  const firstSentence = summarizeSource(sourceText, 1)[0] || "";
  if (links.length) {
    return `News rewrite: ${firstSentence.slice(0, 36) || "Campaign moi"}`;
  }
  return firstSentence ? `Email rewrite: ${firstSentence.slice(0, 36)}` : "Campaign moi";
}

function composeSubject(campaignName, objective, keyPoint) {
  if (campaignName) {
    return `${campaignName}: ${keyPoint.slice(0, 54)}`;
  }
  if (objective === "retention") {
    return "Goc nhin moi de giu khach hang gan hon";
  }
  if (objective === "lead-generation") {
    return "Mot noi dung ngan gon de mo them co hoi moi";
  }
  return `Cap nhat chon loc: ${keyPoint.slice(0, 48)}`;
}

function composePreview(highlights, objective) {
  const lead = highlights[0] || "Noi dung da duoc bien tap lai theo brand voice.";
  const suffix =
    objective === "nurture"
      ? "Tap trung vao gia tri de doc nhanh va de chia se."
      : "Vua gon, vua du suc goi mo hanh dong tiep theo.";
  return `${lead} ${suffix}`.slice(0, 160);
}

function composeIntro(audienceName, brandProfile, tone) {
  return `Gui toi nhom ${audienceName || "khach hang muc tieu"}, noi dung nay da duoc bien tap lai de phu hop voi giong thuong hieu va ${toneInstruction(
    tone
  )}. ${sanitizeText(brandProfile).slice(0, 170)}`;
}

function composeHtmlBody({ audienceName, highlights, cta, links, tone, imageUrl }) {
  const intro = composeIntro(audienceName, "", tone);
  const bullets = highlights
    .map((item) => `<li style="margin: 0 0 10px; color: #dce4ff; line-height: 1.7;">${item}</li>`)
    .join("");

  const imageBlock = imageUrl
    ? `<img src="${imageUrl}" alt="Campaign visual" style="display:block;width:100%;max-height:220px;object-fit:cover;border-radius:20px;margin:0 0 18px;">`
    : "";

  const refs = links.length
    ? `<p style="margin: 18px 0 0; color: #aeb6dd; line-height: 1.6;"><strong>Nguon tham khao:</strong><br>${links
        .map((link) => `<a href="${link}" style="color: #9ab1ff;">${link}</a>`)
        .join("<br>")}</p>`
    : "";

  return [
    `<section style="font-family:Avenir Next,Segoe UI,sans-serif;max-width:640px;margin:0 auto;padding:28px;border-radius:26px;background:linear-gradient(180deg,#171d42,#10152d);color:#f4f6ff;">`,
    imageBlock,
    `<p style="margin:0 0 18px;font-size:15px;line-height:1.75;color:#d8def8;">${intro}</p>`,
    `<ul style="padding-left:20px;margin:0 0 16px;">${bullets}</ul>`,
    cta
      ? `<p style="margin:22px 0 0;"><a href="#" style="display:inline-block;background:linear-gradient(135deg,#7162ff,#5f7cff);color:#ffffff;padding:12px 20px;border-radius:999px;text-decoration:none;">${cta}</a></p>`
      : "",
    refs,
    `</section>`,
  ].join("");
}

function composePlainText({ audienceName, highlights, cta, links, brandProfile, tone }) {
  const intro = composeIntro(audienceName, brandProfile, tone);
  const bulletLines = highlights.map((item) => `- ${item}`).join("\n");
  const ctaLine = cta ? `\nCall to action: ${cta}` : "";
  const refs = links.length ? `\nNguon tham khao:\n${links.join("\n")}` : "";
  return `${intro}\n\n${bulletLines}${ctaLine}${refs}`;
}

function makeContactRecord(email, extras = {}) {
  const now = isoNow();
  return {
    id: extras.id || randomUUID(),
    email: sanitizeText(email).toLowerCase(),
    name: sanitizeText(extras.name),
    title: sanitizeText(extras.title),
    company: sanitizeText(extras.company),
    source: sanitizeText(extras.source) || "manual",
    status: sanitizeText(extras.status) || "active",
    consentStatus: sanitizeText(extras.consentStatus) || "prospecting-review",
    segmentIds: Array.isArray(extras.segmentIds) ? [...new Set(extras.segmentIds.map((id) => sanitizeText(id)).filter(Boolean))] : [],
    tags: Array.isArray(extras.tags) ? extras.tags.map((item) => sanitizeText(item)).filter(Boolean) : [],
    apolloStage: sanitizeText(extras.apolloStage) || "not-synced",
    apolloPersonId: sanitizeText(extras.apolloPersonId) || "",
    createdAt: extras.createdAt || now,
    updatedAt: now,
  };
}

function makeSegmentRecord(segment, contactIds = []) {
  const now = isoNow();
  return {
    id: sanitizeText(segment.id) || randomUUID(),
    name: sanitizeText(segment.name) || "Segment moi",
    notes: sanitizeText(segment.notes),
    contactIds: [...new Set(contactIds.map((id) => sanitizeText(id)).filter(Boolean))],
    source: sanitizeText(segment.source) || "manual",
    apolloSearchConfig: segment.apolloSearchConfig || null,
    createdAt: segment.createdAt || now,
    updatedAt: now,
  };
}

function migrateState(legacyState) {
  if (legacyState.schemaVersion === SCHEMA_VERSION && Array.isArray(legacyState.contacts) && Array.isArray(legacyState.sendJobs) && Array.isArray(legacyState.suppressions)) {
    return legacyState;
  }

  const migrated = {
    schemaVersion: SCHEMA_VERSION,
    brandProfile: legacyState.brandProfile || "",
    contacts: [],
    segments: [],
    campaigns: [],
    sendJobs: [],
    suppressions: Array.isArray(legacyState.suppressions) ? legacyState.suppressions : [],
    integrationConfig: legacyState.integrationConfig || {
      postmark: {
        provider: "postmark",
        broadcastStream: "broadcast-outbound",
        transactionalStream: "outbound",
        status: "planned",
      },
      apollo: {
        provider: "apollo",
        status: "planned",
        lastSyncAt: null,
      },
    },
  };

  const contactByEmail = new Map();
  const contacts = [];

  (legacyState.contacts || []).forEach((contact) => {
    const record = makeContactRecord(contact.email, contact);
    contactByEmail.set(record.email, record);
    contacts.push(record);
  });

  (legacyState.segments || []).forEach((segment) => {
    const contactIds = [];
    const emails = Array.isArray(segment.emails) ? segment.emails : [];

    emails.forEach((email) => {
      const normalized = sanitizeText(email).toLowerCase();
      if (!normalized) {
        return;
      }

      let record = contactByEmail.get(normalized);
      if (!record) {
        record = makeContactRecord(normalized, {
          source: "migrated",
          consentStatus: "unknown",
        });
        contacts.push(record);
        contactByEmail.set(normalized, record);
      }

      record.segmentIds = [...new Set([...(record.segmentIds || []), sanitizeText(segment.id)])];
      contactIds.push(record.id);
    });

    migrated.segments.push(makeSegmentRecord(segment, contactIds));
  });

  migrated.contacts = contacts;

  (legacyState.campaigns || []).forEach((campaign) => {
    const recipientSegmentIds = Array.isArray(campaign.recipientSegmentIds)
      ? campaign.recipientSegmentIds
      : campaign.audienceSegmentId
        ? [campaign.audienceSegmentId]
        : [];

    migrated.campaigns.push({
      id: sanitizeText(campaign.id) || randomUUID(),
      campaignName: sanitizeText(campaign.campaignName) || "Campaign draft",
      recipientSegmentIds,
      recipientContactIds: Array.isArray(campaign.recipientContactIds) ? campaign.recipientContactIds : [],
      status: sanitizeText(campaign.status) || "draft",
      approvalStatus: campaign.status === "queued" ? "approved" : "pending",
      createdAt: campaign.createdAt || isoNow(),
      updatedAt: campaign.updatedAt || campaign.createdAt || isoNow(),
      generated: campaign.generated || null,
      sendQueuedAt: campaign.sendQueuedAt || null,
      recipientCount: campaign.recipientCount || 0,
      recipientDeliveries: Array.isArray(campaign.recipientDeliveries) ? campaign.recipientDeliveries : [],
      provider: "postmark",
      providerStream: "broadcast-outbound",
      notes: Array.isArray(campaign.notes) ? campaign.notes : [],
    });
  });

  migrated.campaigns.forEach((campaign) => {
    if (campaign.status === "queued") {
      migrated.sendJobs.push({
        id: randomUUID(),
        campaignId: campaign.id,
        provider: "postmark",
        providerStream: "broadcast-outbound",
        status: "queued",
        recipientCount: campaign.recipientCount || 0,
        processedCount: 0,
        failedCount: 0,
        createdAt: campaign.sendQueuedAt || campaign.updatedAt,
        attemptedAt: null,
      });
    }
  });

  return migrated;
}

function readState() {
  ensureStateFile();
  const raw = JSON.parse(fs.readFileSync(STATE_FILE, "utf8"));
  const migrated = migrateState(raw);
  if (JSON.stringify(raw) !== JSON.stringify(migrated)) {
    fs.writeFileSync(STATE_FILE, JSON.stringify(migrated, null, 2));
  }
  return migrated;
}

function writeState(state) {
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
}

function segmentContactCount(segment) {
  return Array.isArray(segment.contactIds) ? segment.contactIds.length : 0;
}

function hydrateSegments(state) {
  return state.segments.map((segment) => ({
    ...segment,
    contacts: state.contacts.filter((contact) => (contact.segmentIds || []).includes(segment.id)),
    emailCount: segmentContactCount(segment),
  }));
}

function activeContacts(state) {
  const suppressedEmails = new Set(state.suppressions.map((item) => sanitizeText(item.email).toLowerCase()));
  return state.contacts.filter(
    (contact) => contact.status !== "archived" && contact.consentStatus !== "unsubscribed" && !suppressedEmails.has(contact.email)
  );
}

function filterContactsForCampaign(state, segmentIds = [], explicitContactIds = []) {
  const suppressedEmails = new Set(state.suppressions.map((item) => sanitizeText(item.email).toLowerCase()));
  const allowedContactIds = explicitContactIds.length
    ? new Set(explicitContactIds)
    : new Set(
        state.contacts
          .filter((contact) => (contact.segmentIds || []).some((segmentId) => segmentIds.includes(segmentId)))
          .map((contact) => contact.id)
      );

  return state.contacts.filter(
    (contact) =>
      allowedContactIds.has(contact.id) &&
      contact.status === "active" &&
      contact.consentStatus !== "unsubscribed" &&
      !suppressedEmails.has(contact.email)
  );
}

function ensureCampaignDeliveries(state, campaign) {
  if (Array.isArray(campaign.recipientDeliveries) && campaign.recipientDeliveries.length) {
    return campaign.recipientDeliveries;
  }

  const contacts = filterContactsForCampaign(
    state,
    Array.isArray(campaign.recipientSegmentIds) ? campaign.recipientSegmentIds : [],
    Array.isArray(campaign.recipientContactIds) ? campaign.recipientContactIds : []
  );

  return contacts.length ? buildRecipientDeliveries(contacts) : [];
}

function summarizeIntegrations(state) {
  return {
    postmark: {
      ...state.integrationConfig.postmark,
      ...getPostmarkConfig(state),
    },
    apollo: state.integrationConfig.apollo,
  };
}

function buildDeliveryStats(state) {
  const active = state.contacts.filter((contact) => contact.status === "active").length;
  const subscribed = state.contacts.filter((contact) => contact.consentStatus === "subscribed").length;
  const review = state.contacts.filter((contact) => contact.consentStatus === "prospecting-review").length;
  const queuedJobs = state.sendJobs.filter((job) => job.status === "queued").length;
  return {
    activeContacts: active,
    subscribedContacts: subscribed,
    reviewContacts: review,
    queuedJobs,
    suppressions: state.suppressions.length,
  };
}

function buildRecipientDeliveries(contacts) {
  const demoStatuses = ["queued", "queued", "queued", "queued", "queued"];
  return contacts.map((contact, index) => ({
    id: randomUUID(),
    contactId: contact.id,
    email: contact.email,
    name: contact.name,
    company: contact.company,
    segmentIds: contact.segmentIds || [],
    status: demoStatuses[index % demoStatuses.length],
    providerMessageId: `pm_${randomUUID().slice(0, 12)}`,
    updatedAt: isoNow(),
  }));
}

function mapPostmarkEventToStatus(recordType) {
  const normalized = sanitizeText(recordType).toLowerCase();
  if (normalized === "delivery") {
    return "delivered";
  }
  if (normalized === "open") {
    return "opened";
  }
  if (normalized === "click") {
    return "clicked";
  }
  if (normalized === "bounce") {
    return "bounced";
  }
  if (normalized === "spamcomplaint") {
    return "spam-complaint";
  }
  if (normalized === "subscriptionchange") {
    return "unsubscribed";
  }
  return "";
}

async function sendCampaignViaPostmark({ campaign, contacts, state }) {
  const config = getPostmarkConfig(state);
  const messageStream = campaign.providerStream || config.broadcastStream;

  const results = [];
  for (const contact of contacts) {
    const payload = {
      From: config.fromEmail,
      To: contact.email,
      Subject: campaign.generated?.subject || campaign.campaignName,
      HtmlBody:
        campaign.generated?.htmlBody ||
        `<html><body><p>${campaign.generated?.plainText || ""}</p></body></html>`,
      TextBody: campaign.generated?.plainText || campaign.generated?.previewText || "",
      MessageStream: messageStream,
      TrackOpens: true,
      TrackLinks: "HtmlAndText",
      Metadata: {
        campaignId: campaign.id,
        contactId: contact.id,
      },
      Tag: `campaign-${campaign.id}`.slice(0, 1000),
    };

    if (config.replyTo) {
      payload.ReplyTo = config.replyTo;
    }

    const response = await fetch(`${POSTMARK_API_BASE}/email`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "X-Postmark-Server-Token": config.serverToken,
      },
      body: JSON.stringify(payload),
    });

    const json = await response.json().catch(() => ({}));
    results.push({
      contactId: contact.id,
      email: contact.email,
      ok: response.ok && json.ErrorCode === 0,
      messageId: json.MessageID || "",
      errorCode: json.ErrorCode || null,
      message: json.Message || "",
      submittedAt: json.SubmittedAt || isoNow(),
    });
  }

  return results;
}

function recommendSegments(sourceText, state) {
  const normalized = normalizeText(sourceText);
  const keywords = normalized.split(/[^a-z0-9]+/).filter((token) => token.length > 3);

  return hydrateSegments(state)
    .map((segment, index) => {
      const haystack = normalizeText(
        `${segment.name} ${segment.notes} ${segment.contacts
          .map((contact) => `${contact.title} ${contact.company} ${contact.tags.join(" ")}`)
          .join(" ")}`
      );

      let score = 0;
      keywords.forEach((keyword) => {
        if (haystack.includes(keyword)) {
          score += keyword.length > 6 ? 3 : 2;
        }
      });

      if (normalized.includes("ai") && haystack.includes("cong nghe")) {
        score += 4;
      }
      if ((normalized.includes("roi") || normalized.includes("chien luoc")) && (haystack.includes("cfo") || haystack.includes("finance"))) {
        score += 4;
      }

      return {
        id: segment.id,
        name: segment.name,
        notes: segment.notes,
        emailCount: segment.emailCount,
        score: score || Math.max(1, state.segments.length - index),
        reason:
          score > 4
            ? "Noi dung nay co do tuong dong ro voi moi quan tam cua nhom."
            : "Nhom nay van phu hop de nhan ban rewrite o giai doan thu nghiem.",
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);
}

function buildFallbackResult(payload, brandProfile, state) {
  const sourceText = sanitizeText(payload.sourceText);
  const links = parseLinks(payload.newsLinks);
  const highlights = summarizeSource(sourceText);
  const topicTags = inferTopicTags(sourceText, links);
  const toneOptions = suggestToneOptions(sourceText);
  const selectedTone = sanitizeText(payload.tone) || toneOptions[0]?.id || "concise";
  const ctaOptions = suggestCtaOptions(sanitizeText(payload.objective) || "nurture", topicTags);
  const selectedCta = sanitizeText(payload.ctaLabel) || ctaOptions[0] || "Xem chi tiet";
  const audienceName = sanitizeText(payload.audienceName);
  const campaignName = sanitizeText(payload.campaignName) || guessCampaignName(sourceText, links);
  const imageUrl = sanitizeText(payload.imageUrl);

  return {
    mode: "offline-template",
    campaignName,
    selectedTone,
    selectedCta,
    imageUrl,
    topicTags,
    toneOptions,
    ctaOptions,
    recommendedSegments: recommendSegments(sourceText, state),
    suggestedImagePrompt:
      "Hinh hero toi gian, tong mau xanh tim, hieu ung glow nhe, phong cach cong nghe cao cap.",
    subject: composeSubject(campaignName, sanitizeText(payload.objective) || "nurture", highlights[0] || "Noi dung da duoc bien tap"),
    previewText: composePreview(highlights, sanitizeText(payload.objective) || "nurture"),
    plainText: composePlainText({
      audienceName,
      highlights,
      cta: selectedCta,
      links,
      brandProfile,
      tone: selectedTone,
    }),
    htmlBody: composeHtmlBody({
      audienceName,
      highlights,
      cta: selectedCta,
      links,
      tone: selectedTone,
      imageUrl,
    }),
    editorialNotes: [
      "Agent goi y 3 giua tone uu tien de ban chon cach dien dat phu hop.",
      "Call to action da duoc rut gon de hop voi email marketing ngan gon.",
      "Ban co the sua lai content hoac doi image truoc khi approve va chon nguoi nhan.",
    ],
  };
}

async function generateCampaign(payload, brandProfile, state) {
  const fallbackResult = buildFallbackResult(payload, brandProfile, state);

  if (!process.env.OPENAI_API_KEY) {
    return fallbackResult;
  }

  const systemPrompt = [
    "Ban la chuyen gia email marketing B2B va UX writer.",
    "Nhiem vu: phan tich noi dung nguon, goi y tone, CTA, segment phu hop, va viet lai thanh email ngan gon tinh te.",
    "Tra ve JSON voi keys:",
    "campaignName, selectedTone, selectedCta, subject, previewText, plainText, htmlBody, editorialNotes, toneOptions, ctaOptions, topicTags, suggestedImagePrompt.",
    "toneOptions la mang object { id, label, reason }.",
    "ctaOptions la mang string.",
    "editorialNotes la mang string.",
    "Khong them markdown fence hay bat ky van ban nao ngoai JSON.",
  ].join(" ");

  const userPrompt = JSON.stringify({
    brandProfile,
    sourceText: sanitizeText(payload.sourceText),
    newsLinks: parseLinks(payload.newsLinks),
    objective: sanitizeText(payload.objective) || "nurture",
    audienceName: sanitizeText(payload.audienceName),
    campaignName: sanitizeText(payload.campaignName),
    tone: sanitizeText(payload.tone),
    ctaLabel: sanitizeText(payload.ctaLabel),
    imageUrl: sanitizeText(payload.imageUrl),
  });

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      input: [
        {
          role: "system",
          content: [{ type: "input_text", text: systemPrompt }],
        },
        {
          role: "user",
          content: [{ type: "input_text", text: userPrompt }],
        },
      ],
    }),
  });

  if (!response.ok) {
    return {
      ...fallbackResult,
      editorialNotes: [
        ...fallbackResult.editorialNotes,
        `OpenAI API chua phan hoi thanh cong (${response.status}), nen he thong da giu che do offline.`,
      ],
    };
  }

  const result = await response.json();
  const text = sanitizeText(result.output_text);

  try {
    const parsed = JSON.parse(text);
    return {
      ...fallbackResult,
      mode: "openai",
      campaignName: parsed.campaignName || fallbackResult.campaignName,
      selectedTone: parsed.selectedTone || fallbackResult.selectedTone,
      selectedCta: parsed.selectedCta || fallbackResult.selectedCta,
      subject: parsed.subject || fallbackResult.subject,
      previewText: parsed.previewText || fallbackResult.previewText,
      plainText: parsed.plainText || fallbackResult.plainText,
      htmlBody: parsed.htmlBody || fallbackResult.htmlBody,
      editorialNotes:
        Array.isArray(parsed.editorialNotes) && parsed.editorialNotes.length
          ? parsed.editorialNotes
          : fallbackResult.editorialNotes,
      toneOptions:
        Array.isArray(parsed.toneOptions) && parsed.toneOptions.length
          ? parsed.toneOptions
          : fallbackResult.toneOptions,
      ctaOptions:
        Array.isArray(parsed.ctaOptions) && parsed.ctaOptions.length
          ? parsed.ctaOptions
          : fallbackResult.ctaOptions,
      topicTags:
        Array.isArray(parsed.topicTags) && parsed.topicTags.length
          ? parsed.topicTags
          : fallbackResult.topicTags,
      suggestedImagePrompt: parsed.suggestedImagePrompt || fallbackResult.suggestedImagePrompt,
    };
  } catch (error) {
    return {
      ...fallbackResult,
      editorialNotes: [
        ...fallbackResult.editorialNotes,
        "OpenAI API da tra ve noi dung khong dung JSON, nen he thong dang hien ban offline on dinh hon.",
      ],
    };
  }
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload, null, 2);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";

    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 2_000_000) {
        reject(new Error("Payload too large"));
        req.destroy();
      }
    });

    req.on("end", () => {
      if (!raw) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(raw));
      } catch (error) {
        reject(new Error("Invalid JSON payload"));
      }
    });

    req.on("error", reject);
  });
}

function serveStaticFile(req, res) {
  const requestPath = req.url === "/" ? "/index.html" : req.url;
  const safePath = path.normalize(requestPath).replace(/^(\.\.[/\\])+/, "");
  const filePath = path.join(PUBLIC_DIR, safePath);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    sendJson(res, 403, { error: "Forbidden" });
    return;
  }

  fs.readFile(filePath, (error, fileBuffer) => {
    if (error) {
      sendJson(res, 404, { error: "Not found" });
      return;
    }

    const ext = path.extname(filePath);
    res.writeHead(200, {
      "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
      "Content-Length": fileBuffer.length,
    });
    res.end(fileBuffer);
  });
}

function buildClientState(state) {
  const postmarkConfig = getPostmarkConfig(state);
  return {
    schemaVersion: state.schemaVersion,
    brandProfile: state.brandProfile,
    segments: hydrateSegments(state).map((segment) => ({
      id: segment.id,
      name: segment.name,
      notes: segment.notes,
      source: segment.source,
      emailCount: segment.emailCount,
      apolloSearchConfig: segment.apolloSearchConfig,
    })),
    campaigns: state.campaigns.map((campaign) => ({
      ...campaign,
      recipientDeliveries: ensureCampaignDeliveries(state, campaign),
    })),
    contacts: state.contacts,
    sendJobs: state.sendJobs,
    suppressions: state.suppressions,
    integrations: summarizeIntegrations(state),
    stats: buildDeliveryStats(state),
    runtimeConfig: {
      postmarkConfigured: isPostmarkConfigured(state),
      postmarkFromEmail: postmarkConfig.fromEmail || "",
      postmarkBroadcastStream: postmarkConfig.broadcastStream,
    },
  };
}

async function handleRequest(req, res) {
  try {
    if (req.method === "GET" && req.url === "/api/state") {
      const state = readState();
      sendJson(res, 200, buildClientState(state));
      return;
    }

    if (req.method === "POST" && req.url === "/api/rewrite") {
      const payload = await readRequestBody(req);
      const state = readState();
      const result = await generateCampaign(payload, state.brandProfile, state);
      sendJson(res, 200, result);
      return;
    }

    if (req.method === "POST" && req.url === "/api/brand-profile") {
      const payload = await readRequestBody(req);
      const state = readState();
      state.brandProfile = sanitizeText(payload.brandProfile) || state.brandProfile;
      writeState(state);
      sendJson(res, 200, { ok: true, brandProfile: state.brandProfile });
      return;
    }

    if (req.method === "POST" && req.url === "/api/segments") {
      const payload = await readRequestBody(req);
      const state = readState();
      const emails = collectEmails(payload.emails);
      const segmentId = randomUUID();
      const createdContacts = [];

      emails.forEach((email) => {
        const existing = state.contacts.find((contact) => contact.email === email);
        if (existing) {
          existing.segmentIds = [...new Set([...(existing.segmentIds || []), segmentId])];
          existing.updatedAt = isoNow();
          createdContacts.push(existing.id);
          return;
        }

        const contact = makeContactRecord(email, {
          source: "manual",
          consentStatus: "subscribed",
          segmentIds: [segmentId],
        });
        state.contacts.unshift(contact);
        createdContacts.push(contact.id);
      });

      const segment = makeSegmentRecord(
        {
          id: segmentId,
          name: sanitizeText(payload.name) || "Segment moi",
          notes: sanitizeText(payload.notes),
        },
        createdContacts
      );

      state.segments.unshift(segment);
      writeState(state);
      sendJson(res, 201, segment);
      return;
    }

    if (req.method === "POST" && req.url === "/api/contacts/import") {
      const payload = await readRequestBody(req);
      const state = readState();
      const contact = makeContactRecord(payload.email, {
        name: payload.name,
        title: payload.title,
        company: payload.company,
        source: "apollo",
        consentStatus: "prospecting-review",
        segmentIds: Array.isArray(payload.segmentIds) ? payload.segmentIds : [],
        tags: Array.isArray(payload.tags) ? payload.tags : [],
        apolloStage: "enriched",
        apolloPersonId: payload.apolloPersonId || `apollo_${randomUUID().slice(0, 8)}`,
      });

      const existing = state.contacts.find((item) => item.email === contact.email);
      if (existing) {
        existing.name = contact.name || existing.name;
        existing.title = contact.title || existing.title;
        existing.company = contact.company || existing.company;
        existing.source = "apollo";
        existing.apolloStage = "enriched";
        existing.apolloPersonId = contact.apolloPersonId;
        existing.tags = [...new Set([...(existing.tags || []), ...(contact.tags || [])])];
        existing.segmentIds = [...new Set([...(existing.segmentIds || []), ...(contact.segmentIds || [])])];
        existing.updatedAt = isoNow();
      } else {
        state.contacts.unshift(contact);
      }

      state.segments.forEach((segment) => {
        if ((contact.segmentIds || []).includes(segment.id)) {
          segment.contactIds = [...new Set([...(segment.contactIds || []), existing ? existing.id : contact.id])];
          segment.updatedAt = isoNow();
        }
      });

      state.integrationConfig.apollo.lastSyncAt = isoNow();
      state.integrationConfig.apollo.status = "connected-ready";
      writeState(state);
      sendJson(res, 201, { ok: true, contact: existing || contact });
      return;
    }

    if (req.method === "POST" && req.url === "/api/contacts/bulk") {
      const payload = await readRequestBody(req);
      const state = readState();
      const contactIds = Array.isArray(payload.contactIds)
        ? payload.contactIds.map((item) => sanitizeText(item)).filter(Boolean)
        : [];

      if (!contactIds.length) {
        sendJson(res, 400, { error: "contactIds is required" });
        return;
      }

      const contacts = state.contacts.filter((contact) => contactIds.includes(contact.id));
      const action = sanitizeText(payload.action);

      if (action === "add-to-segment") {
        const segmentId = sanitizeText(payload.segmentId);
        const segment = state.segments.find((item) => item.id === segmentId);
        if (!segment) {
          sendJson(res, 404, { error: "Segment not found" });
          return;
        }

        contacts.forEach((contact) => {
          contact.segmentIds = [...new Set([...(contact.segmentIds || []), segmentId])];
          contact.updatedAt = isoNow();
          segment.contactIds = [...new Set([...(segment.contactIds || []), contact.id])];
        });
        segment.updatedAt = isoNow();
      }

      if (action === "approve-for-sending") {
        contacts.forEach((contact) => {
          contact.consentStatus = "subscribed";
          contact.updatedAt = isoNow();
        });
      }

      if (action === "suppress") {
        contacts.forEach((contact) => {
          const exists = state.suppressions.find((item) => item.email === contact.email);
          if (!exists) {
            state.suppressions.unshift({
              id: randomUUID(),
              email: contact.email,
              reason: sanitizeText(payload.reason) || "bulk-suppression",
              createdAt: isoNow(),
            });
          }
          contact.updatedAt = isoNow();
        });
      }

      writeState(state);
      sendJson(res, 200, { ok: true, updated: contacts.length });
      return;
    }

    if (req.method === "POST" && req.url === "/api/suppressions") {
      const payload = await readRequestBody(req);
      const state = readState();
      const email = sanitizeText(payload.email).toLowerCase();
      if (!email) {
        sendJson(res, 400, { error: "Email is required" });
        return;
      }

      const existing = state.suppressions.find((item) => item.email === email);
      if (!existing) {
        state.suppressions.unshift({
          id: randomUUID(),
          email,
          reason: sanitizeText(payload.reason) || "manual-suppression",
          createdAt: isoNow(),
        });
      }
      writeState(state);
      sendJson(res, 201, { ok: true });
      return;
    }

    if (req.method === "POST" && req.url === "/api/settings/postmark") {
      const payload = await readRequestBody(req);
      const state = readState();
      state.integrationConfig.postmark.serverToken = sanitizeText(payload.serverToken);
      state.integrationConfig.postmark.fromEmail = sanitizeText(payload.fromEmail);
      state.integrationConfig.postmark.replyTo = sanitizeText(payload.replyTo);
      state.integrationConfig.postmark.broadcastStream =
        sanitizeText(payload.broadcastStream) || "broadcast-outbound";
      state.integrationConfig.postmark.transactionalStream =
        sanitizeText(payload.transactionalStream) || "outbound";
      state.integrationConfig.postmark.webhookSecret = sanitizeText(payload.webhookSecret);
      state.integrationConfig.postmark.status = isPostmarkConfigured(state) ? "connected-ready" : "planned";
      writeState(state);
      sendJson(res, 200, {
        ok: true,
        postmark: summarizeIntegrations(state).postmark,
      });
      return;
    }

    if (req.method === "POST" && req.url === "/api/postmark/webhook") {
      const payload = await readRequestBody(req);
      const state = readState();
      const config = getPostmarkConfig(state);
      const incomingSecret = sanitizeText(req.headers["x-postmark-webhook-secret"]);

      if (config.webhookSecret && incomingSecret !== config.webhookSecret) {
        sendJson(res, 403, { error: "Invalid webhook secret" });
        return;
      }
      const status = mapPostmarkEventToStatus(payload.RecordType);
      const messageId = sanitizeText(payload.MessageID);
      const recipient = sanitizeText(payload.Recipient || payload.Email).toLowerCase();

      if (!status || !messageId || !recipient) {
        sendJson(res, 200, { ok: true, ignored: true });
        return;
      }

      state.campaigns.forEach((campaign) => {
        const deliveries = Array.isArray(campaign.recipientDeliveries) ? campaign.recipientDeliveries : [];
        deliveries.forEach((delivery) => {
          if (delivery.email === recipient && delivery.providerMessageId === messageId) {
            delivery.status = status;
            delivery.updatedAt = isoNow();
          }
        });
      });

      if (status === "bounced" || status === "spam-complaint" || status === "unsubscribed") {
        const exists = state.suppressions.find((item) => item.email === recipient);
        if (!exists) {
          state.suppressions.unshift({
            id: randomUUID(),
            email: recipient,
            reason: status,
            createdAt: isoNow(),
          });
        }

        const contact = state.contacts.find((item) => item.email === recipient);
        if (contact) {
          contact.consentStatus = status === "unsubscribed" ? "unsubscribed" : contact.consentStatus;
          contact.updatedAt = isoNow();
        }
      }

      writeState(state);
      sendJson(res, 200, { ok: true });
      return;
    }

    if (req.method === "POST" && req.url === "/api/campaigns") {
      const payload = await readRequestBody(req);
      const state = readState();
      const campaign = {
        id: randomUUID(),
        campaignName: sanitizeText(payload.campaignName) || "Campaign draft",
        recipientSegmentIds: Array.isArray(payload.recipientSegmentIds)
          ? payload.recipientSegmentIds.map((item) => sanitizeText(item)).filter(Boolean)
          : [],
        recipientContactIds: Array.isArray(payload.recipientContactIds)
          ? payload.recipientContactIds.map((item) => sanitizeText(item)).filter(Boolean)
          : [],
        status: sanitizeText(payload.status) || "draft",
        approvalStatus: sanitizeText(payload.approvalStatus) || "pending",
        createdAt: isoNow(),
        updatedAt: isoNow(),
        generated: payload.generated || null,
        sendQueuedAt: null,
        recipientCount: 0,
        recipientDeliveries: [],
        provider: "postmark",
        providerStream: state.integrationConfig.postmark.broadcastStream,
        notes: [],
      };

      state.campaigns.unshift(campaign);
      writeState(state);
      sendJson(res, 201, campaign);
      return;
    }

    if (req.method === "POST" && req.url.startsWith("/api/campaigns/") && req.url.endsWith("/approve")) {
      const campaignId = req.url.split("/")[3];
      const payload = await readRequestBody(req);
      const state = readState();
      const campaign = state.campaigns.find((item) => item.id === campaignId);

      if (!campaign) {
        sendJson(res, 404, { error: "Campaign not found" });
        return;
      }

      campaign.approvalStatus = "approved";
      campaign.recipientSegmentIds = Array.isArray(payload.recipientSegmentIds) ? payload.recipientSegmentIds : campaign.recipientSegmentIds;
      campaign.updatedAt = isoNow();
      writeState(state);
      sendJson(res, 200, { ok: true, campaign });
      return;
    }

    if (req.method === "POST" && req.url.startsWith("/api/campaigns/") && req.url.endsWith("/send")) {
      const campaignId = req.url.split("/")[3];
      const payload = await readRequestBody(req);
      const state = readState();
      const campaign = state.campaigns.find((item) => item.id === campaignId);

      if (!campaign) {
        sendJson(res, 404, { error: "Campaign not found" });
        return;
      }

      const segmentIds =
        Array.isArray(payload.recipientSegmentIds) && payload.recipientSegmentIds.length
          ? payload.recipientSegmentIds
          : campaign.recipientSegmentIds;
      const explicitContactIds =
        Array.isArray(payload.recipientContactIds) && payload.recipientContactIds.length
          ? payload.recipientContactIds
          : campaign.recipientContactIds;
      const contacts = filterContactsForCampaign(state, segmentIds, explicitContactIds);
      const recipientDeliveries = buildRecipientDeliveries(contacts);

      const job = {
        id: randomUUID(),
        campaignId: campaign.id,
        provider: "postmark",
        providerStream: state.integrationConfig.postmark.broadcastStream,
        status: "queued",
        recipientCount: contacts.length,
        processedCount: 0,
        failedCount: 0,
        createdAt: isoNow(),
        attemptedAt: null,
      };

      campaign.status = "queued";
      campaign.approvalStatus = "approved";
      campaign.updatedAt = isoNow();
      campaign.sendQueuedAt = isoNow();
      campaign.recipientCount = contacts.length;
      campaign.recipientSegmentIds = segmentIds;
      campaign.recipientContactIds = contacts.map((contact) => contact.id);
      campaign.recipientDeliveries = recipientDeliveries;
      campaign.sendJobId = job.id;

      state.sendJobs.unshift(job);
      state.integrationConfig.postmark.status = isPostmarkConfigured(state) ? "connected-ready" : "planned";

      if (isPostmarkConfigured(state)) {
        const results = await sendCampaignViaPostmark({ campaign, contacts, state });
        const deliveryMap = new Map(results.map((item) => [item.contactId, item]));
        let processedCount = 0;
        let failedCount = 0;

        campaign.recipientDeliveries = campaign.recipientDeliveries.map((delivery) => {
          const result = deliveryMap.get(delivery.contactId);
          if (!result) {
            return delivery;
          }

          if (result.ok) {
            processedCount += 1;
            return {
              ...delivery,
              status: "sent",
              providerMessageId: result.messageId || delivery.providerMessageId,
              updatedAt: result.submittedAt || isoNow(),
            };
          }

          failedCount += 1;
          return {
            ...delivery,
            status: "failed",
            errorCode: result.errorCode,
            errorMessage: result.message,
            updatedAt: isoNow(),
          };
        });

        job.status = failedCount ? (processedCount ? "partial-failed" : "failed") : "sent";
        job.processedCount = processedCount;
        job.failedCount = failedCount;
        job.attemptedAt = isoNow();
        campaign.status = failedCount ? (processedCount ? "partial-failed" : "failed") : "sent";
      }

      writeState(state);

      sendJson(res, 200, {
        ok: true,
        message: isPostmarkConfigured(state)
          ? "Campaign da duoc gui qua Postmark. Webhook se tiep tuc cap nhat delivered/opened/clicked/bounce."
          : "Campaign da duoc dua vao hang doi noi bo. Them POSTMARK_SERVER_TOKEN va POSTMARK_FROM_EMAIL de gui that qua Postmark.",
        campaign,
        job,
      });
      return;
    }

    if (req.method === "GET") {
      serveStaticFile(req, res);
      return;
    }

    sendJson(res, 405, { error: "Method not allowed" });
  } catch (error) {
    sendJson(res, 500, { error: error.message || "Unexpected error" });
  }
}

const server = http.createServer(handleRequest);

ensureStateFile();

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    console.log(`Email Marketing Studio running at http://${HOST}:${PORT}`);
  });
}

module.exports = handleRequest;
module.exports.handler = handleRequest;
module.exports.collectEmails = collectEmails;
module.exports.generateCampaign = generateCampaign;
module.exports.parseLinks = parseLinks;
module.exports.readState = readState;
module.exports.summarizeSource = summarizeSource;
