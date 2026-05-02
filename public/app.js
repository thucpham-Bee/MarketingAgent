const state = {
  brandProfile: "",
  segments: [],
  campaigns: [],
  contacts: [],
  sendJobs: [],
  suppressions: [],
  stats: {},
  integrations: {},
  runtimeConfig: {},
  messages: [],
  draft: null,
  savedCampaignId: null,
  currentView: "create",
  selectedSegmentIds: [],
  selectedCampaignId: null,
  selectedRecipientStatus: "all",
  selectedContactId: null,
  selectedCampaignStatus: "all",
  contactSearch: "",
  selectedContactSegment: "all",
  selectedContactIds: [],
  campaignSort: "latest",
  contactSort: "latest",
};

const elements = {
  navItems: [...document.querySelectorAll(".nav-item")],
  views: [...document.querySelectorAll(".view")],
  viewTitle: document.querySelector("#view-title"),
  conversation: document.querySelector("#conversation"),
  welcomeStage: document.querySelector("#welcome-stage"),
  workflowPanel: document.querySelector("#workflow-panel"),
  audienceStep: document.querySelector("#audience-step"),
  modeBadge: document.querySelector("#mode-badge"),
  sourceText: document.querySelector("#source-text"),
  briefInput: document.querySelector("#brief-input"),
  newsLinks: document.querySelector("#news-links"),
  brandProfile: document.querySelector("#brand-profile"),
  generateBtn: document.querySelector("#generate-btn"),
  refreshDraftBtn: document.querySelector("#refresh-draft-btn"),
  approveBtn: document.querySelector("#approve-btn"),
  sendEmailBtn: document.querySelector("#send-email-btn"),
  saveDraftBtn: document.querySelector("#save-draft-btn"),
  saveBrandBtn: document.querySelector("#save-brand-btn"),
  openBrandSheet: document.querySelector("#open-brand-sheet"),
  themeToggle: document.querySelector("#theme-toggle"),
  closeBrandSheet: document.querySelector("#close-brand-sheet"),
  brandSheet: document.querySelector("#brand-sheet"),
  brandShortcutBtn: document.querySelector("#brand-shortcut-btn"),
  toneOptions: document.querySelector("#tone-options"),
  ctaOptions: document.querySelector("#cta-options"),
  topicTags: document.querySelector("#topic-tags"),
  campaignName: document.querySelector("#campaign-name"),
  imageUrl: document.querySelector("#image-url"),
  subjectInput: document.querySelector("#subject-input"),
  previewInput: document.querySelector("#preview-input"),
  plainTextInput: document.querySelector("#plain-text-input"),
  recommendedSegments: document.querySelector("#recommended-segments"),
  selectAllSegments: document.querySelector("#select-all-segments"),
  htmlPreview: document.querySelector("#html-preview"),
  campaignList: document.querySelector("#campaign-list"),
  jobList: document.querySelector("#job-list"),
  emailDirectory: document.querySelector("#email-directory"),
  suppressionList: document.querySelector("#suppression-list"),
  campaignStats: document.querySelector("#campaign-stats"),
  campaignStatusFilters: document.querySelector("#campaign-status-filters"),
  campaignSort: document.querySelector("#campaign-sort"),
  campaignDetailPanel: document.querySelector("#campaign-detail-panel"),
  detailCampaignName: document.querySelector("#detail-campaign-name"),
  detailSummary: document.querySelector("#detail-summary"),
  recipientStatusFilters: document.querySelector("#recipient-status-filters"),
  campaignAnalytics: document.querySelector("#campaign-analytics"),
  recipientList: document.querySelector("#recipient-list"),
  directoryStats: document.querySelector("#directory-stats"),
  settingsStats: document.querySelector("#settings-stats"),
  contactSearch: document.querySelector("#contact-search"),
  contactSegmentFilter: document.querySelector("#contact-segment-filter"),
  contactSort: document.querySelector("#contact-sort"),
  bulkSegmentTarget: document.querySelector("#bulk-segment-target"),
  bulkAddSegmentBtn: document.querySelector("#bulk-add-segment-btn"),
  bulkApproveBtn: document.querySelector("#bulk-approve-btn"),
  bulkSuppressBtn: document.querySelector("#bulk-suppress-btn"),
  settingsPostmarkToken: document.querySelector("#settings-postmark-token"),
  settingsPostmarkFrom: document.querySelector("#settings-postmark-from"),
  settingsPostmarkReply: document.querySelector("#settings-postmark-reply"),
  settingsPostmarkBroadcast: document.querySelector("#settings-postmark-broadcast"),
  settingsPostmarkTransactional: document.querySelector("#settings-postmark-transactional"),
  settingsPostmarkWebhook: document.querySelector("#settings-postmark-webhook"),
  savePostmarkSettingsBtn: document.querySelector("#save-postmark-settings-btn"),
  contactDetailPanel: document.querySelector("#contact-detail-panel"),
  detailContactName: document.querySelector("#detail-contact-name"),
  detailContactSummary: document.querySelector("#detail-contact-summary"),
  contactCampaignHistory: document.querySelector("#contact-campaign-history"),
  apolloEmail: document.querySelector("#apollo-email"),
  apolloName: document.querySelector("#apollo-name"),
  apolloTitle: document.querySelector("#apollo-title"),
  apolloCompany: document.querySelector("#apollo-company"),
  apolloSegment: document.querySelector("#apollo-segment"),
  apolloImportBtn: document.querySelector("#apollo-import-btn"),
  suppressEmail: document.querySelector("#suppress-email"),
  suppressReason: document.querySelector("#suppress-reason"),
  suppressBtn: document.querySelector("#suppress-btn"),
  segmentPickTemplate: document.querySelector("#segment-pick-template"),
  campaignItemTemplate: document.querySelector("#campaign-item-template"),
  directoryItemTemplate: document.querySelector("#directory-item-template"),
  recipientItemTemplate: document.querySelector("#recipient-item-template"),
  statCardTemplate: document.querySelector("#stat-card-template"),
  suggestionChips: [...document.querySelectorAll(".suggestion-chip")],
};

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

async function request(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Unexpected error" }));
    throw new Error(error.error || "Request failed");
  }

  return response.json();
}

function segmentNameById(id) {
  return state.segments.find((segment) => segment.id === id)?.name || "Unknown segment";
}

function contactById(id) {
  return state.contacts.find((contact) => contact.id === id) || null;
}

function statusClass(value) {
  return `status-${String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}`;
}

function applyStatusPill(node, value) {
  node.className = `status-pill ${statusClass(value)}`;
  node.textContent = value;
}

function applyTheme(theme) {
  document.body.dataset.theme = theme;
  elements.themeToggle.textContent = theme === "light" ? "Dark mode" : "White mode";
  localStorage.setItem("email-marketing-theme", theme);
}

function setView(view) {
  state.currentView = view;
  elements.navItems.forEach((item) => item.classList.toggle("active", item.dataset.view === view));
  elements.views.forEach((panel) => panel.classList.toggle("active", panel.dataset.viewPanel === view));

  const titles = {
    campaigns: "Campaign đang chạy",
    create: "Tạo email marketing",
    emails: "Danh sách email",
    settings: "Settings",
  };

  elements.viewTitle.textContent = titles[view] || "Email Marketing";
}

function addMessage(role, text) {
  state.messages.push({ role, text });
  renderConversation();
}

function renderConversation() {
  elements.conversation.innerHTML = "";

  state.messages.forEach((message) => {
    const article = document.createElement("article");
    article.className = `message ${message.role}`;
    article.innerHTML = `<span class="message-title">${message.role === "user" ? "Bạn" : "Agent"}</span>${escapeHtml(
      message.text
    ).replaceAll("\n", "<br>")}`;
    elements.conversation.appendChild(article);
  });

  elements.welcomeStage.classList.toggle("hidden", state.messages.length > 0);
}

function renderStatCards(container, items) {
  container.innerHTML = "";
  items.forEach((item) => {
    const card = elements.statCardTemplate.content.firstElementChild.cloneNode(true);
    card.querySelector(".stat-label").textContent = item.label;
    card.querySelector(".stat-value").textContent = item.value;
    container.appendChild(card);
  });
}

function renderSegmentSelect() {
  elements.apolloSegment.innerHTML = "";
  elements.contactSegmentFilter.innerHTML = "";
  elements.bulkSegmentTarget.innerHTML = "";

  const allOption = document.createElement("option");
  allOption.value = "all";
  allOption.textContent = "All segments";
  elements.contactSegmentFilter.appendChild(allOption);

  const bulkPlaceholder = document.createElement("option");
  bulkPlaceholder.value = "";
  bulkPlaceholder.textContent = "Chọn segment";
  elements.bulkSegmentTarget.appendChild(bulkPlaceholder);

  state.segments.forEach((segment) => {
    const option = document.createElement("option");
    option.value = segment.id;
    option.textContent = `${segment.name} (${segment.emailCount})`;
    elements.apolloSegment.appendChild(option);

    const filterOption = document.createElement("option");
    filterOption.value = segment.id;
    filterOption.textContent = segment.name;
    elements.contactSegmentFilter.appendChild(filterOption);

    const bulkOption = document.createElement("option");
    bulkOption.value = segment.id;
    bulkOption.textContent = segment.name;
    elements.bulkSegmentTarget.appendChild(bulkOption);
  });

  elements.contactSegmentFilter.value = state.selectedContactSegment;
}

function renderSettings() {
  renderStatCards(elements.settingsStats, [
    {
      label: "Postmark runtime",
      value: state.runtimeConfig.postmarkConfigured ? "configured" : "not configured",
    },
    {
      label: "From email",
      value: state.runtimeConfig.postmarkFromEmail || "-",
    },
    {
      label: "Broadcast stream",
      value: state.runtimeConfig.postmarkBroadcastStream || "-",
    },
    {
      label: "Deploy target",
      value: "Vercel ready",
    },
  ]);

  const config = state.integrations.postmark || {};
  elements.settingsPostmarkToken.value = config.serverToken || "";
  elements.settingsPostmarkFrom.value = config.fromEmail || "";
  elements.settingsPostmarkReply.value = config.replyTo || "";
  elements.settingsPostmarkBroadcast.value = config.broadcastStream || "broadcast-outbound";
  elements.settingsPostmarkTransactional.value = config.transactionalStream || "outbound";
  elements.settingsPostmarkWebhook.value = config.webhookSecret || "";
}

function filteredCampaigns() {
  const filtered = state.campaigns.filter((campaign) => {
    if (state.selectedCampaignStatus === "all") {
      return true;
    }
    return (campaign.status || "").toLowerCase() === state.selectedCampaignStatus;
  });

  return filtered.sort((a, b) => {
    if (state.campaignSort === "recipients") {
      return (b.recipientCount || 0) - (a.recipientCount || 0);
    }
    if (state.campaignSort === "open-rate") {
      const openRateA = campaignOpenRate(a);
      const openRateB = campaignOpenRate(b);
      return openRateB - openRateA;
    }
    return new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0);
  });
}

function filteredContacts() {
  const query = state.contactSearch.trim().toLowerCase();
  const filtered = state.contacts.filter((contact) => {
    const matchesQuery =
      !query ||
      [contact.email, contact.name, contact.company, contact.title]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query));

    const matchesSegment =
      state.selectedContactSegment === "all" || (contact.segmentIds || []).includes(state.selectedContactSegment);

    return matchesQuery && matchesSegment;
  });

  return filtered.sort((a, b) => {
    if (state.contactSort === "company") {
      return String(a.company || "~").localeCompare(String(b.company || "~"));
    }
    if (state.contactSort === "segment") {
      return String(segmentNameById(a.segmentIds?.[0]) || "~").localeCompare(String(segmentNameById(b.segmentIds?.[0]) || "~"));
    }
    return new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0);
  });
}

function campaignMetrics(campaign) {
  const deliveries = Array.isArray(campaign.recipientDeliveries) ? campaign.recipientDeliveries : [];
  const total = deliveries.length || campaign.recipientCount || 0;
  const delivered = deliveries.filter((item) => item.status === "delivered").length;
  const opened = deliveries.filter((item) => item.status === "opened").length;
  const clicked = deliveries.filter((item) => item.status === "clicked").length;
  return { total, delivered, opened, clicked };
}

function campaignOpenRate(campaign) {
  const metrics = campaignMetrics(campaign);
  return metrics.total ? metrics.opened / metrics.total : 0;
}

function buildPreviewHtml() {
  if (!state.draft) {
    return "";
  }

  const paragraphs = (state.draft.plainText || "")
    .split(/\n{2,}/)
    .map((item) => item.trim())
    .filter(Boolean)
    .map(
      (paragraph) =>
        `<p style="margin:0 0 14px;line-height:1.75;color:#dbe2ff;">${escapeHtml(paragraph).replaceAll("\n", "<br>")}</p>`
    )
    .join("");

  const image = state.draft.imageUrl
    ? `<img src="${escapeHtml(state.draft.imageUrl)}" alt="Campaign image" style="display:block;width:100%;max-height:220px;object-fit:cover;border-radius:18px;margin:0 0 18px;">`
    : "";

  const cta = state.draft.selectedCta
    ? `<div style="margin-top:18px;"><span style="display:inline-block;padding:12px 18px;border-radius:999px;background:linear-gradient(135deg,#7266ff,#4a9dff);color:#fff;font-weight:700;">${escapeHtml(state.draft.selectedCta)}</span></div>`
    : "";

  return `
    <section style="max-width:640px;margin:0 auto;padding:24px;border-radius:24px;background:linear-gradient(180deg,#191f45,#0f1430);font-family:Avenir Next,Segoe UI,sans-serif;">
      ${image}
      <div style="margin-bottom:12px;color:#ffffff;font-size:22px;font-weight:700;line-height:1.3;">${escapeHtml(state.draft.subject || "")}</div>
      <div style="margin-bottom:18px;color:#9ea9d8;font-size:14px;line-height:1.6;">${escapeHtml(state.draft.previewText || "")}</div>
      ${paragraphs}
      ${cta}
    </section>
  `;
}

function renderToneOptions() {
  elements.toneOptions.innerHTML = "";
  (state.draft?.toneOptions || []).forEach((tone) => {
    const button = document.createElement("button");
    button.className = `choice-card ${state.draft.selectedTone === tone.id ? "active" : ""}`;
    button.innerHTML = `<h4>${escapeHtml(tone.label)}</h4><p>${escapeHtml(tone.reason)}</p>`;
    button.addEventListener("click", () => {
      state.draft.selectedTone = tone.id;
      regenerateDraft();
    });
    elements.toneOptions.appendChild(button);
  });
}

function renderCtaOptions() {
  elements.ctaOptions.innerHTML = "";
  (state.draft?.ctaOptions || []).forEach((cta) => {
    const button = document.createElement("button");
    button.className = `select-chip ${state.draft.selectedCta === cta ? "active" : ""}`;
    button.textContent = cta;
    button.addEventListener("click", () => {
      state.draft.selectedCta = cta;
      regenerateDraft();
    });
    elements.ctaOptions.appendChild(button);
  });
}

function renderTopicTags() {
  elements.topicTags.innerHTML = "";
  (state.draft?.topicTags || []).forEach((tag) => {
    const tagNode = document.createElement("span");
    tagNode.className = "select-chip active";
    tagNode.textContent = tag;
    elements.topicTags.appendChild(tagNode);
  });
}

function syncEditorFromDraft() {
  if (!state.draft) {
    return;
  }

  elements.modeBadge.textContent = state.draft.mode === "openai" ? "OpenAI connected" : "Offline template";
  elements.campaignName.value = state.draft.campaignName || "";
  elements.imageUrl.value = state.draft.imageUrl || "";
  elements.subjectInput.value = state.draft.subject || "";
  elements.previewInput.value = state.draft.previewText || "";
  elements.plainTextInput.value = state.draft.plainText || "";
  elements.htmlPreview.innerHTML = buildPreviewHtml();
}

function renderRecommendedSegments() {
  elements.recommendedSegments.innerHTML = "";

  (state.draft?.recommendedSegments || []).forEach((segment) => {
    const node = elements.segmentPickTemplate.content.firstElementChild.cloneNode(true);
    const checkbox = node.querySelector(".segment-checkbox");
    checkbox.value = segment.id;
    checkbox.checked = state.selectedSegmentIds.includes(segment.id);
    node.classList.toggle("active", checkbox.checked);
    node.querySelector("h4").textContent = segment.name;
    node.querySelector(".score-pill").textContent = `Score ${segment.score}`;
    node.querySelector(".segment-note").textContent = segment.reason;
    node.querySelector(".segment-meta").textContent = `${segment.emailCount} contacts · ${segment.notes}`;

    checkbox.addEventListener("change", () => {
      if (checkbox.checked) {
        state.selectedSegmentIds = [...new Set([...state.selectedSegmentIds, segment.id])];
      } else {
        state.selectedSegmentIds = state.selectedSegmentIds.filter((id) => id !== segment.id);
      }
      renderRecommendedSegments();
    });

    node.addEventListener("click", (event) => {
      if (event.target !== checkbox) {
        checkbox.checked = !checkbox.checked;
        checkbox.dispatchEvent(new Event("change"));
      }
    });

    elements.recommendedSegments.appendChild(node);
  });

  elements.selectAllSegments.checked =
    (state.draft?.recommendedSegments || []).length > 0 &&
    state.selectedSegmentIds.length === (state.draft?.recommendedSegments || []).length;
}

function renderWorkflow() {
  const hasDraft = Boolean(state.draft);
  elements.workflowPanel.classList.toggle("hidden", !hasDraft);
  if (!hasDraft) {
    return;
  }
  renderToneOptions();
  renderCtaOptions();
  renderTopicTags();
  syncEditorFromDraft();
  renderRecommendedSegments();
}

function renderCampaigns() {
  renderStatCards(elements.campaignStats, [
    { label: "Campaigns", value: String(state.campaigns.length) },
    { label: "Queued jobs", value: String(state.stats.queuedJobs || 0) },
    { label: "Postmark stream", value: state.integrations.postmark?.broadcastStream || "-" },
    { label: "Apollo sync", value: state.integrations.apollo?.status || "planned" },
  ]);
  elements.campaignSort.value = state.campaignSort;

  const campaignStatusOptions = ["all", ...new Set(state.campaigns.map((campaign) => (campaign.status || "draft").toLowerCase()))];
  elements.campaignStatusFilters.innerHTML = "";
  campaignStatusOptions.forEach((status) => {
    const button = document.createElement("button");
    button.className = `select-chip ${state.selectedCampaignStatus === status ? "active" : ""}`;
    button.textContent = status;
    button.addEventListener("click", () => {
      state.selectedCampaignStatus = status;
      renderCampaigns();
    });
    elements.campaignStatusFilters.appendChild(button);
  });

  const visibleCampaigns = filteredCampaigns();
  elements.campaignList.innerHTML = "";
  if (!visibleCampaigns.length) {
    const empty = document.createElement("p");
    empty.className = "list-note";
    empty.textContent = "Không có campaign nào khớp với bộ lọc hiện tại.";
    elements.campaignList.appendChild(empty);
  } else {
    if (!state.selectedCampaignId || !visibleCampaigns.some((campaign) => campaign.id === state.selectedCampaignId)) {
      state.selectedCampaignId = visibleCampaigns[0].id;
    }

    visibleCampaigns.forEach((campaign) => {
      const node = elements.campaignItemTemplate.content.firstElementChild.cloneNode(true);
      node.classList.toggle("is-selected", campaign.id === state.selectedCampaignId);
      node.querySelector("h3").textContent = campaign.campaignName;
      node.querySelector(".list-note").textContent = campaign.generated?.subject || "Chưa có subject";
      node.querySelector(".list-meta").textContent = [
        `Trạng thái: ${campaign.status}`,
        `Approval: ${campaign.approvalStatus || "pending"}`,
        `${campaign.recipientCount || 0} người nhận`,
        `Open rate ${(campaignOpenRate(campaign) * 100).toFixed(0)}%`,
      ].join(" · ");

      const sendButton = node.querySelector(".send-button");
      if (campaign.status === "queued") {
        sendButton.disabled = true;
        applyStatusPill(sendButton, "queued");
      } else {
        sendButton.textContent = "Queue send";
      }

      sendButton.addEventListener("click", async (event) => {
        event.stopPropagation();
        sendButton.disabled = true;
        sendButton.textContent = "Đang queue...";
        try {
          await request(`/api/campaigns/${campaign.id}/send`, {
            method: "POST",
            body: JSON.stringify({
              recipientSegmentIds: campaign.recipientSegmentIds || [],
              recipientContactIds: campaign.recipientContactIds || [],
            }),
          });
          await bootstrap();
        } catch (error) {
          alert(error.message);
          sendButton.disabled = false;
          sendButton.textContent = "Queue send";
        }
      });

      node.addEventListener("click", () => {
        state.selectedCampaignId = campaign.id;
        renderCampaigns();
      });

      elements.campaignList.appendChild(node);
    });
  }

  elements.jobList.innerHTML = "";
  if (!state.sendJobs.length) {
    const empty = document.createElement("p");
    empty.className = "list-note";
    empty.textContent = "Chưa có send job nào được tạo.";
    elements.jobList.appendChild(empty);
  } else {
    state.sendJobs.forEach((job) => {
      const node = elements.campaignItemTemplate.content.firstElementChild.cloneNode(true);
      node.querySelector("h3").textContent = `Job ${job.id.slice(0, 8)}`;
      node.querySelector(".list-note").textContent = `Campaign ${job.campaignId}`;
      node.querySelector(".list-meta").textContent = `${job.provider} · ${job.providerStream} · ${job.recipientCount} recipients · ${job.status}`;
      const button = node.querySelector(".send-button");
      button.disabled = true;
      applyStatusPill(button, job.status);
      elements.jobList.appendChild(node);
    });
  }

  renderCampaignDetail();
}

function renderCampaignDetail() {
  const campaign = state.campaigns.find((item) => item.id === state.selectedCampaignId);
  elements.recipientList.innerHTML = "";
  elements.recipientStatusFilters.innerHTML = "";
  elements.campaignAnalytics.innerHTML = "";

  if (!campaign) {
    elements.detailCampaignName.textContent = "Chọn một campaign";
    elements.detailSummary.textContent = "Click vào một campaign để xem người nhận và trạng thái email.";
    return;
  }

  elements.detailCampaignName.textContent = campaign.campaignName;
  elements.detailSummary.textContent = [
    campaign.generated?.subject || "Chưa có subject",
    `${campaign.recipientCount || 0} recipients`,
    `Status ${campaign.status}`,
  ].join(" · ");
  const metrics = campaignMetrics(campaign);
  [
    `delivered ${metrics.delivered}`,
    `opened ${metrics.opened}`,
    `clicked ${metrics.clicked}`,
  ].forEach((text) => {
    const chip = document.createElement("span");
    chip.className = "select-chip";
    chip.textContent = text;
    elements.campaignAnalytics.appendChild(chip);
  });

  const deliveries = Array.isArray(campaign.recipientDeliveries) ? campaign.recipientDeliveries : [];
  const filterValues = ["all", ...new Set(deliveries.map((item) => item.status))];
  if (!filterValues.includes(state.selectedRecipientStatus)) {
    state.selectedRecipientStatus = "all";
  }

  filterValues.forEach((status) => {
    const button = document.createElement("button");
    button.className = `select-chip ${state.selectedRecipientStatus === status ? "active" : ""}`;
    button.textContent = status;
    button.addEventListener("click", () => {
      state.selectedRecipientStatus = status;
      renderCampaignDetail();
    });
    elements.recipientStatusFilters.appendChild(button);
  });

  if (!deliveries.length) {
    const empty = document.createElement("p");
    empty.className = "list-note";
    empty.textContent = "Campaign này chưa có danh sách email đã queue hoặc gửi.";
    elements.recipientList.appendChild(empty);
    return;
  }

  deliveries
    .filter((delivery) => state.selectedRecipientStatus === "all" || delivery.status === state.selectedRecipientStatus)
    .forEach((delivery) => {
    const node = elements.recipientItemTemplate.content.firstElementChild.cloneNode(true);
    node.classList.add("is-clickable");
    node.querySelector("h4").textContent = delivery.email;
    node.querySelector(".list-note").textContent = [delivery.name, delivery.company].filter(Boolean).join(" · ") || "Recipient";
    node.querySelector(".list-meta").textContent = [
      `Segments: ${(delivery.segmentIds || []).map(segmentNameById).join(", ") || "-"}`,
      delivery.providerMessageId || "",
    ]
      .filter(Boolean)
      .join(" · ");
    applyStatusPill(node.querySelector(".status-pill"), delivery.status);
    node.addEventListener("click", () => {
      state.selectedContactId = delivery.contactId;
      setView("emails");
      renderDirectory();
    });
    elements.recipientList.appendChild(node);
  });
}

function renderContactDetail() {
  elements.contactCampaignHistory.innerHTML = "";
  const contact = contactById(state.selectedContactId);

  if (!contact) {
    elements.detailContactName.textContent = "Chọn một contact";
    elements.detailContactSummary.textContent = "Click vào một email để xem hồ sơ contact và lịch sử campaign.";
    return;
  }

  elements.detailContactName.textContent = contact.name || contact.email;
  elements.detailContactSummary.textContent = [
    contact.email,
    contact.title || "No title",
    contact.company || "No company",
    `Consent ${contact.consentStatus}`,
    `Source ${contact.source}`,
  ].join(" · ");

  const relatedCampaigns = state.campaigns
    .map((campaign) => ({
      campaign,
      delivery: (campaign.recipientDeliveries || []).find((item) => item.contactId === contact.id),
    }))
    .filter((item) => item.delivery);

  if (!relatedCampaigns.length) {
    const empty = document.createElement("p");
    empty.className = "list-note";
    empty.textContent = "Contact này chưa xuất hiện trong campaign nào.";
    elements.contactCampaignHistory.appendChild(empty);
    return;
  }

  relatedCampaigns.forEach(({ campaign, delivery }) => {
    const node = elements.recipientItemTemplate.content.firstElementChild.cloneNode(true);
    node.querySelector("h4").textContent = campaign.campaignName;
    node.querySelector(".list-note").textContent = campaign.generated?.subject || "No subject";
    node.querySelector(".list-meta").textContent = [
      delivery.status,
      campaign.providerStream || "",
      delivery.updatedAt || "",
    ]
      .filter(Boolean)
      .join(" · ");
    applyStatusPill(node.querySelector(".status-pill"), delivery.status);
    elements.contactCampaignHistory.appendChild(node);
  });
}

function renderDirectory() {
  renderStatCards(elements.directoryStats, [
    { label: "Active contacts", value: String(state.stats.activeContacts || 0) },
    { label: "Subscribed", value: String(state.stats.subscribedContacts || 0) },
    { label: "Review needed", value: String(state.stats.reviewContacts || 0) },
    { label: "Suppressions", value: String(state.stats.suppressions || 0) },
  ]);
  elements.contactSort.value = state.contactSort;

  elements.emailDirectory.innerHTML = "";
  const visibleContacts = filteredContacts();
  if (!visibleContacts.length) {
    const empty = document.createElement("p");
    empty.className = "list-note";
    empty.textContent = "Không có contact nào khớp với bộ lọc hiện tại.";
    elements.emailDirectory.appendChild(empty);
  }
  if (!state.selectedContactId && visibleContacts.length) {
    state.selectedContactId = visibleContacts[0].id;
  }
  if (state.selectedContactId && !visibleContacts.some((contact) => contact.id === state.selectedContactId)) {
    state.selectedContactId = visibleContacts[0]?.id || null;
  }

  visibleContacts.forEach((contact) => {
    const node = elements.directoryItemTemplate.content.firstElementChild.cloneNode(true);
    node.classList.toggle("is-selected", contact.id === state.selectedContactId);
    const checkbox = node.querySelector(".contact-checkbox");
    checkbox.checked = state.selectedContactIds.includes(contact.id);
    checkbox.addEventListener("click", (event) => {
      event.stopPropagation();
    });
    checkbox.addEventListener("change", () => {
      if (checkbox.checked) {
        state.selectedContactIds = [...new Set([...state.selectedContactIds, contact.id])];
      } else {
        state.selectedContactIds = state.selectedContactIds.filter((id) => id !== contact.id);
      }
    });
    node.querySelector("h3").textContent = contact.email;
    node.querySelector(".list-note").textContent = [contact.name, contact.title, contact.company].filter(Boolean).join(" · ") || "Chưa có hồ sơ";
    node.querySelector(".list-meta").textContent = [
      `Nguồn: ${contact.source}`,
      `Consent: ${contact.consentStatus}`,
      `Segments: ${(contact.segmentIds || []).map(segmentNameById).join(", ") || "none"}`,
    ].join(" · ");
    applyStatusPill(node.querySelector(".status-pill"), contact.apolloStage || contact.status);
    node.addEventListener("click", () => {
      state.selectedContactId = contact.id;
      renderDirectory();
    });
    elements.emailDirectory.appendChild(node);
  });

  elements.suppressionList.innerHTML = "";
  if (!state.suppressions.length) {
    const empty = document.createElement("p");
    empty.className = "list-note";
    empty.textContent = "Chưa có email nào trong suppression list.";
    elements.suppressionList.appendChild(empty);
  } else {
    state.suppressions.forEach((item) => {
      const node = elements.campaignItemTemplate.content.firstElementChild.cloneNode(true);
      node.querySelector("h3").textContent = item.email;
      node.querySelector(".list-note").textContent = item.reason || "manual-suppression";
      node.querySelector(".list-meta").textContent = item.createdAt || "";
      const button = node.querySelector(".send-button");
      button.disabled = true;
      applyStatusPill(button, "suppressed");
      elements.suppressionList.appendChild(node);
    });
  }

  renderContactDetail();
}

async function bulkUpdateContacts(action) {
  if (!state.selectedContactIds.length) {
    alert("Hãy chọn ít nhất một contact.");
    return;
  }

  const payload = {
    contactIds: state.selectedContactIds,
    action,
  };

  if (action === "add-to-segment") {
    if (!elements.bulkSegmentTarget.value) {
      alert("Chọn segment trước khi add.");
      return;
    }
    payload.segmentId = elements.bulkSegmentTarget.value;
  }

  if (action === "suppress") {
    payload.reason = "bulk-suppression";
  }

  await request("/api/contacts/bulk", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  state.selectedContactIds = [];
  await bootstrap();
}

function applyEditorChanges() {
  if (!state.draft) {
    return;
  }
  state.draft.campaignName = elements.campaignName.value.trim();
  state.draft.imageUrl = elements.imageUrl.value.trim();
  state.draft.subject = elements.subjectInput.value.trim();
  state.draft.previewText = elements.previewInput.value.trim();
  state.draft.plainText = elements.plainTextInput.value.trim();
  elements.htmlPreview.innerHTML = buildPreviewHtml();
}

async function regenerateDraft() {
  if (!state.draft) {
    return;
  }

  elements.refreshDraftBtn.disabled = true;
  elements.refreshDraftBtn.textContent = "Regenerating...";

  try {
    const result = await request("/api/rewrite", {
      method: "POST",
      body: JSON.stringify({
        campaignName: state.draft.campaignName,
        sourceText: state.draft.sourceText,
        newsLinks: state.draft.newsLinks,
        tone: state.draft.selectedTone,
        ctaLabel: state.draft.selectedCta,
        imageUrl: state.draft.imageUrl,
        objective: "nurture",
      }),
    });

    state.draft = {
      ...state.draft,
      ...result,
      sourceText: state.draft.sourceText,
      newsLinks: state.draft.newsLinks,
      brief: state.draft.brief,
    };
    renderWorkflow();
  } catch (error) {
    alert(error.message);
  } finally {
    elements.refreshDraftBtn.disabled = false;
    elements.refreshDraftBtn.textContent = "Regenerate";
  }
}

async function createDraftFromComposer() {
  const sourceText = elements.sourceText.value.trim();
  const newsLinks = elements.newsLinks.value.trim();
  const brief = elements.briefInput.value.trim();

  if (!sourceText && !newsLinks) {
    alert("Hãy dán email gốc hoặc ít nhất một link news để agent xử lý.");
    return;
  }

  addMessage("user", [brief, sourceText, newsLinks].filter(Boolean).join("\n\n"));
  elements.generateBtn.disabled = true;
  elements.generateBtn.textContent = "Đang phân tích...";

  try {
    const result = await request("/api/rewrite", {
      method: "POST",
      body: JSON.stringify({
        campaignName: brief,
        sourceText,
        newsLinks,
        objective: "nurture",
      }),
    });

    state.draft = {
      ...result,
      sourceText,
      newsLinks,
      brief,
    };
    state.savedCampaignId = null;
    state.selectedSegmentIds = (result.recommendedSegments || []).map((segment) => segment.id);
    addMessage(
      "assistant",
      "Mình đã phân tích nội dung. Bạn có thể chọn tone, chỉnh CTA, sửa content hoặc ảnh, rồi approve để audience agent gợi ý nhóm khách hàng phù hợp."
    );
    renderWorkflow();
    elements.sourceText.value = "";
    elements.newsLinks.value = "";
    elements.briefInput.value = "";
  } catch (error) {
    alert(error.message);
  } finally {
    elements.generateBtn.disabled = false;
    elements.generateBtn.textContent = "Gửi cho agent";
  }
}

async function saveDraft() {
  if (!state.draft) {
    return;
  }

  applyEditorChanges();
  const payload = {
    campaignName: state.draft.campaignName || state.draft.subject,
    recipientSegmentIds: state.selectedSegmentIds,
    status: "draft",
    approvalStatus: "pending",
    generated: state.draft,
  };

  const campaign = await request("/api/campaigns", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  state.savedCampaignId = campaign.id;
  await bootstrap();
  addMessage("assistant", "Bản email này đã được lưu nháp và chờ approve.");
}

async function approveDraft() {
  applyEditorChanges();
  elements.audienceStep.classList.remove("hidden");
  addMessage("assistant", "Chiến lược đã được approve. Audience agent đang đề xuất các nhóm khách hàng phù hợp.");

  if (state.savedCampaignId) {
    await request(`/api/campaigns/${state.savedCampaignId}/approve`, {
      method: "POST",
      body: JSON.stringify({
        recipientSegmentIds: state.selectedSegmentIds,
      }),
    });
    await bootstrap();
  }

  renderRecommendedSegments();
}

async function sendDraft() {
  if (!state.draft) {
    return;
  }

  applyEditorChanges();
  if (!state.selectedSegmentIds.length) {
    alert("Hãy chọn ít nhất một nhóm khách hàng trước khi gửi.");
    return;
  }

  if (!state.savedCampaignId) {
    const campaign = await request("/api/campaigns", {
      method: "POST",
      body: JSON.stringify({
        campaignName: state.draft.campaignName || state.draft.subject,
        recipientSegmentIds: state.selectedSegmentIds,
        status: "draft",
        approvalStatus: "approved",
        generated: state.draft,
      }),
    });
    state.savedCampaignId = campaign.id;
  } else {
    await request(`/api/campaigns/${state.savedCampaignId}/approve`, {
      method: "POST",
      body: JSON.stringify({
        recipientSegmentIds: state.selectedSegmentIds,
      }),
    });
  }

  elements.sendEmailBtn.disabled = true;
  elements.sendEmailBtn.textContent = "Đang queue...";

  try {
    await request(`/api/campaigns/${state.savedCampaignId}/send`, {
      method: "POST",
      body: JSON.stringify({
        recipientSegmentIds: state.selectedSegmentIds,
      }),
    });
    addMessage("assistant", "Email đã được đưa vào Postmark queue. Bạn có thể theo dõi trong mục Campaigns.");
    await bootstrap();
    setView("campaigns");
  } catch (error) {
    alert(error.message);
  } finally {
    elements.sendEmailBtn.disabled = false;
    elements.sendEmailBtn.textContent = "Gửi email";
  }
}

async function importApolloContact() {
  const email = elements.apolloEmail.value.trim();
  if (!email) {
    alert("Cần có email để import contact.");
    return;
  }

  await request("/api/contacts/import", {
    method: "POST",
    body: JSON.stringify({
      email,
      name: elements.apolloName.value.trim(),
      title: elements.apolloTitle.value.trim(),
      company: elements.apolloCompany.value.trim(),
      segmentIds: elements.apolloSegment.value ? [elements.apolloSegment.value] : [],
      tags: ["Apollo", "Imported"],
    }),
  });

  elements.apolloEmail.value = "";
  elements.apolloName.value = "";
  elements.apolloTitle.value = "";
  elements.apolloCompany.value = "";
  await bootstrap();
}

async function suppressEmail() {
  const email = elements.suppressEmail.value.trim();
  if (!email) {
    alert("Nhập email cần suppression trước.");
    return;
  }

  await request("/api/suppressions", {
    method: "POST",
    body: JSON.stringify({
      email,
      reason: elements.suppressReason.value.trim(),
    }),
  });

  elements.suppressEmail.value = "";
  elements.suppressReason.value = "";
  await bootstrap();
}

async function saveBrand() {
  const brandProfile = elements.brandProfile.value.trim();
  if (!brandProfile) {
    alert("Hãy nhập brand voice trước khi lưu.");
    return;
  }

  await request("/api/brand-profile", {
    method: "POST",
    body: JSON.stringify({ brandProfile }),
  });

  state.brandProfile = brandProfile;
  elements.brandSheet.classList.add("hidden");
}

async function savePostmarkSettings() {
  const payload = {
    serverToken: elements.settingsPostmarkToken.value.trim(),
    fromEmail: elements.settingsPostmarkFrom.value.trim(),
    replyTo: elements.settingsPostmarkReply.value.trim(),
    broadcastStream: elements.settingsPostmarkBroadcast.value.trim(),
    transactionalStream: elements.settingsPostmarkTransactional.value.trim(),
    webhookSecret: elements.settingsPostmarkWebhook.value.trim(),
  };

  await request("/api/settings/postmark", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  await bootstrap();
  setView("settings");
}

async function bootstrap() {
  const freshState = await request("/api/state");
  state.brandProfile = freshState.brandProfile;
  state.segments = freshState.segments;
  state.campaigns = freshState.campaigns;
  state.contacts = freshState.contacts;
  state.sendJobs = freshState.sendJobs;
  state.suppressions = freshState.suppressions;
  state.stats = freshState.stats;
  state.integrations = freshState.integrations;
  state.runtimeConfig = freshState.runtimeConfig || {};

  elements.brandProfile.value = state.brandProfile;
  renderSegmentSelect();
  renderCampaigns();
  renderDirectory();
  renderSettings();
  renderConversation();
  renderWorkflow();
}

elements.navItems.forEach((item) => {
  item.addEventListener("click", () => setView(item.dataset.view));
});

elements.suggestionChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    elements.sourceText.value = chip.dataset.prompt;
    elements.sourceText.focus();
  });
});

elements.generateBtn.addEventListener("click", createDraftFromComposer);
elements.refreshDraftBtn.addEventListener("click", regenerateDraft);
elements.approveBtn.addEventListener("click", approveDraft);
elements.sendEmailBtn.addEventListener("click", sendDraft);
elements.saveDraftBtn.addEventListener("click", saveDraft);
elements.saveBrandBtn.addEventListener("click", saveBrand);
elements.apolloImportBtn.addEventListener("click", importApolloContact);
elements.suppressBtn.addEventListener("click", suppressEmail);

elements.openBrandSheet.addEventListener("click", () => {
  elements.brandSheet.classList.remove("hidden");
});

elements.brandShortcutBtn.addEventListener("click", () => {
  elements.brandSheet.classList.remove("hidden");
});

elements.closeBrandSheet.addEventListener("click", () => {
  elements.brandSheet.classList.add("hidden");
});

elements.selectAllSegments.addEventListener("change", () => {
  if (!state.draft) {
    return;
  }

  state.selectedSegmentIds = elements.selectAllSegments.checked
    ? (state.draft.recommendedSegments || []).map((segment) => segment.id)
    : [];
  renderRecommendedSegments();
});

elements.contactSearch.addEventListener("input", () => {
  state.contactSearch = elements.contactSearch.value;
  renderDirectory();
});

elements.contactSegmentFilter.addEventListener("change", () => {
  state.selectedContactSegment = elements.contactSegmentFilter.value;
  renderDirectory();
});

elements.campaignSort.addEventListener("change", () => {
  state.campaignSort = elements.campaignSort.value;
  renderCampaigns();
});

elements.contactSort.addEventListener("change", () => {
  state.contactSort = elements.contactSort.value;
  renderDirectory();
});

elements.bulkAddSegmentBtn.addEventListener("click", async () => {
  await bulkUpdateContacts("add-to-segment");
});

elements.bulkApproveBtn.addEventListener("click", async () => {
  await bulkUpdateContacts("approve-for-sending");
});

elements.bulkSuppressBtn.addEventListener("click", async () => {
  await bulkUpdateContacts("suppress");
});

elements.savePostmarkSettingsBtn.addEventListener("click", async () => {
  await savePostmarkSettings();
});

[elements.campaignName, elements.imageUrl, elements.subjectInput, elements.previewInput, elements.plainTextInput].forEach(
  (input) => {
    input.addEventListener("input", applyEditorChanges);
  }
);

bootstrap().catch((error) => {
  console.error(error);
  alert("Không tải được dữ liệu khởi tạo.");
});

const savedTheme = localStorage.getItem("email-marketing-theme") || "dark";
applyTheme(savedTheme);

elements.themeToggle.addEventListener("click", () => {
  const nextTheme = document.body.dataset.theme === "light" ? "dark" : "light";
  applyTheme(nextTheme);
});
