import {
  Profile,
  Employment,
  createEmptyProfile,
  createEmptyEmployment,
} from "../../lib/profile-schema";
import { UploadedDocument, createUploadedDocument } from "../../lib/documents-schema";
import { extractTextFromPDF, isPDFFile, isTextFile } from "../../lib/pdf-extract";
import {
  getProfileStore,
  saveProfile,
  deleteProfile,
  setActiveProfile,
  exportProfiles,
  importProfiles,
  getDocuments,
  saveDocument,
  deleteDocument,
  getApiKey,
  saveApiKey,
} from "../../lib/storage";

let currentProfile: Profile | null = null;

document.addEventListener("DOMContentLoaded", async () => {
  const store = await getProfileStore();

  renderProfileList(store.profiles, store.active_profile_id);

  if (store.active_profile_id) {
    const profile = store.profiles.find(
      (p) => p.id === store.active_profile_id,
    );
    if (profile) loadProfile(profile);
  }

  initDocumentUpload();
  initApiKey();

  document.getElementById("add-profile-btn")!.addEventListener("click", () => {
    const profile = createEmptyProfile("New Profile");
    saveProfile(profile).then(() => {
      reloadAndSelect(profile.id);
      showToast("Profile created");
    });
  });

  document.getElementById("profile-form")!.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!currentProfile) return;
    collectFormData();
    await saveProfile(currentProfile);
    renderProfileList(
      (await getProfileStore()).profiles,
      currentProfile.id,
    );
    showToast("Profile saved");
  });

  document.getElementById("clear-btn")!.addEventListener("click", () => {
    if (!currentProfile) return;
    showConfirm("Clear all fields in this profile?", () => {
      currentProfile!.personal = createEmptyProfile().personal;
      currentProfile!.core_skills = [];
      currentProfile!.employment = [];
      loadProfile(currentProfile!);
      showToast("Profile cleared");
    });
  });

  document.getElementById("delete-btn")!.addEventListener("click", () => {
    if (!currentProfile) return;
    showConfirm(`Delete profile "${currentProfile.name}"?`, async () => {
      await deleteProfile(currentProfile!.id);
      currentProfile = null;
      document.getElementById("profile-form")!.style.display = "none";
      document.getElementById("empty-state")!.style.display = "";
      const store = await getProfileStore();
      renderProfileList(store.profiles, store.active_profile_id);
      if (store.active_profile_id) {
        const p = store.profiles.find((pp) => pp.id === store.active_profile_id);
        if (p) loadProfile(p);
      }
      showToast("Profile deleted");
    });
  });

  document.getElementById("add-employment-btn")!.addEventListener("click", () => {
    if (!currentProfile) return;
    currentProfile.employment.push(createEmptyEmployment());
    renderEmployment(currentProfile.employment);
  });

  document.getElementById("skills_input")!.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      const input = e.target as HTMLInputElement;
      const skill = input.value.replace(",", "").trim();
      if (skill && currentProfile && !currentProfile.core_skills.includes(skill)) {
        currentProfile.core_skills.push(skill);
        renderSkills(currentProfile.core_skills);
        input.value = "";
      }
    }
  });

  document.getElementById("export-btn")!.addEventListener("click", async () => {
    const json = await exportProfiles();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "autopilot-profiles.json";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Profiles exported");
  });

  document.getElementById("import-btn")!.addEventListener("click", () => {
    document.getElementById("import-file")!.click();
  });

  document.getElementById("import-file")!.addEventListener("change", async (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const text = await file.text();
    try {
      const result = await importProfiles(text);
      const store = await getProfileStore();
      renderProfileList(store.profiles, store.active_profile_id);
      showToast(`Imported ${result.count} profile(s)`);
    } catch {
      showToast("Invalid profile file");
    }
    (e.target as HTMLInputElement).value = "";
  });
});

function renderProfileList(profiles: Profile[], activeId: string | null) {
  const list = document.getElementById("profile-list")!;
  list.innerHTML = "";

  for (const profile of profiles) {
    const li = document.createElement("li");
    li.textContent = profile.name;
    if (profile.id === activeId) li.classList.add("active");
    li.addEventListener("click", async () => {
      await setActiveProfile(profile.id);
      loadProfile(profile);
      renderProfileList(profiles, profile.id);
    });
    list.appendChild(li);
  }
}

function loadProfile(profile: Profile) {
  currentProfile = profile;
  document.getElementById("empty-state")!.style.display = "none";
  document.getElementById("profile-form")!.style.display = "";
  document.getElementById("documents-section")!.style.display = "";
  document.getElementById("api-section")!.style.display = "";

  (document.getElementById("profile-name") as HTMLInputElement).value =
    profile.name;
  (document.getElementById("first_name") as HTMLInputElement).value =
    profile.personal.first_name;
  (document.getElementById("last_name") as HTMLInputElement).value =
    profile.personal.last_name;
  (document.getElementById("email") as HTMLInputElement).value =
    profile.personal.email;
  (document.getElementById("phone") as HTMLInputElement).value =
    profile.personal.phone;
  (document.getElementById("location") as HTMLInputElement).value =
    profile.personal.location;
  (document.getElementById("github_url") as HTMLInputElement).value =
    profile.personal.github_url;
  (document.getElementById("linkedin_url") as HTMLInputElement).value =
    profile.personal.linkedin_url;

  renderSkills(profile.core_skills);
  renderEmployment(profile.employment);
}

function collectFormData() {
  if (!currentProfile) return;
  currentProfile.name =
    (document.getElementById("profile-name") as HTMLInputElement).value ||
    "Untitled";
  currentProfile.personal.first_name = (
    document.getElementById("first_name") as HTMLInputElement
  ).value;
  currentProfile.personal.last_name = (
    document.getElementById("last_name") as HTMLInputElement
  ).value;
  currentProfile.personal.email = (
    document.getElementById("email") as HTMLInputElement
  ).value;
  currentProfile.personal.phone = (
    document.getElementById("phone") as HTMLInputElement
  ).value;
  currentProfile.personal.location = (
    document.getElementById("location") as HTMLInputElement
  ).value;
  currentProfile.personal.github_url = (
    document.getElementById("github_url") as HTMLInputElement
  ).value;
  currentProfile.personal.linkedin_url = (
    document.getElementById("linkedin_url") as HTMLInputElement
  ).value;

  const cards = document.querySelectorAll<HTMLElement>(".employment-card");
  currentProfile.employment = Array.from(cards).map((card) => ({
    id: card.dataset.id!,
    company: (
      card.querySelector('[name="company"]') as HTMLInputElement
    ).value,
    role: (card.querySelector('[name="role"]') as HTMLInputElement).value,
    start_date: (
      card.querySelector('[name="start_date"]') as HTMLInputElement
    ).value,
    end_date:
      (card.querySelector('[name="end_date"]') as HTMLInputElement).value ||
      null,
    highlights: Array.from(
      card.querySelectorAll<HTMLInputElement>(".highlight-row input"),
    )
      .map((i) => i.value.trim())
      .filter(Boolean),
  }));
}

function renderSkills(skills: string[]) {
  const container = document.getElementById("skills-tags")!;
  container.innerHTML = "";

  for (const skill of skills) {
    const tag = document.createElement("span");
    tag.className = "tag";
    tag.innerHTML = `${skill} <button type="button">&times;</button>`;
    tag.querySelector("button")!.addEventListener("click", () => {
      if (!currentProfile) return;
      currentProfile.core_skills = currentProfile.core_skills.filter(
        (s) => s !== skill,
      );
      renderSkills(currentProfile.core_skills);
    });
    container.appendChild(tag);
  }
}

function renderEmployment(employment: Employment[]) {
  const container = document.getElementById("employment-list")!;
  container.innerHTML = "";

  for (const emp of employment) {
    const card = document.createElement("div");
    card.className = "employment-card";
    card.dataset.id = emp.id;
    card.innerHTML = `
      <div class="employment-card-header">
        <span>Position</span>
        <button type="button" class="btn-ghost remove-employment">Remove</button>
      </div>
      <div class="employment-grid">
        <div class="field">
          <label>Company</label>
          <input type="text" name="company" value="${emp.company}" />
        </div>
        <div class="field">
          <label>Role</label>
          <input type="text" name="role" value="${emp.role}" />
        </div>
        <div class="field">
          <label>Start date</label>
          <input type="month" name="start_date" value="${emp.start_date}" />
        </div>
        <div class="field">
          <label>End date</label>
          <input type="month" name="end_date" value="${emp.end_date || ""}" />
        </div>
        <div class="field-full">
          <label>Highlights</label>
          <div class="highlights-list"></div>
          <button type="button" class="btn-ghost add-highlight" style="margin-top:6px">+ Add highlight</button>
        </div>
      </div>
    `;

    const highlightsList = card.querySelector(".highlights-list")!;
    for (const h of emp.highlights) {
      addHighlightRow(highlightsList, h);
    }

    card.querySelector(".add-highlight")!.addEventListener("click", () => {
      addHighlightRow(highlightsList, "");
    });

    card.querySelector(".remove-employment")!.addEventListener("click", () => {
      if (!currentProfile) return;
      currentProfile.employment = currentProfile.employment.filter(
        (e) => e.id !== emp.id,
      );
      renderEmployment(currentProfile.employment);
    });

    container.appendChild(card);
  }
}

function addHighlightRow(container: Element, value: string) {
  const row = document.createElement("div");
  row.className = "highlight-row";
  row.innerHTML = `
    <input type="text" value="${value}" placeholder="e.g. Reduced latency by 40%" />
    <button type="button">&times;</button>
  `;
  row.querySelector("button")!.addEventListener("click", () => row.remove());
  container.appendChild(row);
}

async function reloadAndSelect(id: string) {
  const store = await getProfileStore();
  renderProfileList(store.profiles, store.active_profile_id);
  const profile = store.profiles.find((p) => p.id === id);
  if (profile) loadProfile(profile);
}

function showConfirm(message: string, onConfirm: () => void) {
  const overlay = document.getElementById("confirm-dialog")!;
  const msg = document.getElementById("confirm-message")!;
  msg.textContent = message;
  overlay.style.display = "";

  const cancel = document.getElementById("confirm-cancel")!;
  const ok = document.getElementById("confirm-ok")!;

  const cleanup = () => {
    overlay.style.display = "none";
    cancel.removeEventListener("click", cleanup);
    ok.removeEventListener("click", onOk);
  };

  const onOk = () => {
    cleanup();
    onConfirm();
  };

  cancel.addEventListener("click", cleanup);
  ok.addEventListener("click", onOk);
}

function showToast(message: string) {
  const existing = document.querySelector(".toast");
  existing?.remove();

  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  document.body.appendChild(toast);
}

// --- Document Upload ---

function initDocumentUpload() {
  const uploadArea = document.getElementById("upload-area")!;
  const fileInput = document.getElementById("doc-upload") as HTMLInputElement;
  const browseBtn = document.getElementById("browse-btn")!;

  browseBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    fileInput.click();
  });

  uploadArea.addEventListener("click", () => fileInput.click());

  uploadArea.addEventListener("dragover", (e) => {
    e.preventDefault();
    uploadArea.classList.add("drag-over");
  });

  uploadArea.addEventListener("dragleave", () => {
    uploadArea.classList.remove("drag-over");
  });

  uploadArea.addEventListener("drop", (e) => {
    e.preventDefault();
    uploadArea.classList.remove("drag-over");
    handleFiles(e.dataTransfer?.files).catch((err) => {
      console.error("[AutoPilot] Drop handler error:", err);
    });
  });

  fileInput.addEventListener("change", (e) => {
    handleFiles((e.target as HTMLInputElement).files).catch((err) => {
      console.error("[AutoPilot] File input error:", err);
    });
    fileInput.value = "";
  });

  loadDocuments();
}

async function handleFiles(files: FileList | undefined | null) {
  if (!files) return;

  for (const file of Array.from(files)) {
    let text = "";

    try {
      if (isPDFFile(file)) {
        const buffer = await file.arrayBuffer();
        text = await extractTextFromPDF(buffer);
      } else if (isTextFile(file)) {
        text = await file.text();
      } else {
        showToast(`Unsupported file type: ${file.name}`);
        continue;
      }
    } catch (err) {
      console.error("[AutoPilot] File extraction failed:", err);
      showToast(`Failed to read ${file.name}: ${err instanceof Error ? err.message : "Unknown error"}`);
      continue;
    }

    if (!text.trim()) {
      showToast(`No text content found in ${file.name}`);
      continue;
    }

    const doc = createUploadedDocument(file.name, "other", text);
    await saveDocument(doc);
    showToast(`Uploaded ${file.name}`);
  }

  await loadDocuments();
}

async function loadDocuments() {
  const docs = await getDocuments();
  const container = document.getElementById("documents-list")!;
  container.innerHTML = "";

  for (const doc of docs) {
    const card = document.createElement("div");
    card.className = "doc-card";
    card.innerHTML = `
      <span class="doc-icon">📄</span>
      <div class="doc-info">
        <div class="doc-name">${doc.filename}</div>
        <div class="doc-meta">
          <span>${doc.word_count.toLocaleString()} words</span>
          <span>${doc.char_count.toLocaleString()} chars</span>
          <span>${doc.chunks.length} chunk${doc.chunks.length !== 1 ? "s" : ""}</span>
        </div>
      </div>
      <div class="doc-actions">
        <button type="button" class="btn-danger remove-doc" data-id="${doc.id}">Remove</button>
      </div>
    `;

    card.querySelector(".remove-doc")!.addEventListener("click", async (e) => {
      const id = (e.target as HTMLElement).dataset.id!;
      await deleteDocument(id);
      showToast("Document removed");
      await loadDocuments();
    });

    container.appendChild(card);
  }
}

// --- API Key ---

function initApiKey() {
  const keyInput = document.getElementById("api-key") as HTMLInputElement;
  const toggleBtn = document.getElementById("toggle-key-visibility")!;
  const testBtn = document.getElementById("test-api-btn")!;

  getApiKey().then((key) => {
    if (key) keyInput.value = key;
  });

  keyInput.addEventListener("change", async () => {
    await saveApiKey(keyInput.value.trim());
    showToast("API key saved");
  });

  toggleBtn.addEventListener("click", () => {
    const isPassword = keyInput.type === "password";
    keyInput.type = isPassword ? "text" : "password";
    toggleBtn.textContent = isPassword ? "Hide" : "Show";
  });

  testBtn.addEventListener("click", async () => {
    const key = keyInput.value.trim();
    if (!key) {
      showApiStatus("error", "Please enter an API key");
      return;
    }

    showApiStatus("loading", "Testing connection...");
    testBtn.disabled = true;

    try {
      const response = await browser.runtime.sendMessage({
        type: "TEST_API_KEY",
        apiKey: key,
      });

      if (response?.ok) {
        showApiStatus("success", "Connection successful");
      } else {
        showApiStatus("error", response?.error || "Connection failed");
      }
    } catch {
      showApiStatus("error", "Failed to reach API");
    }

    testBtn.disabled = false;
  });
}

function showApiStatus(type: "success" | "error" | "loading", message: string) {
  const el = document.getElementById("api-status")!;
  el.className = `api-status ${type}`;
  el.textContent = message;
}
