import { Profile, ProfileStore } from "./profile-schema";
import { UploadedDocument, DocumentStore } from "./documents-schema";

const STORAGE_KEY = "autopilot_profiles";
const DOCS_KEY = "autopilot_documents";
const API_KEY_KEY = "autopilot_api_key";

const DEFAULT_STORE: ProfileStore = {
  profiles: [],
  active_profile_id: null,
};

const DEFAULT_DOC_STORE: DocumentStore = {
  documents: [],
};

export async function getProfileStore(): Promise<ProfileStore> {
  const result = await browser.storage.local.get(STORAGE_KEY);
  return (result[STORAGE_KEY] as ProfileStore) || DEFAULT_STORE;
}

export async function saveProfileStore(store: ProfileStore): Promise<void> {
  await browser.storage.local.set({ [STORAGE_KEY]: store });
}

export async function getActiveProfile(): Promise<Profile | null> {
  const store = await getProfileStore();
  if (!store.active_profile_id) return null;
  return store.profiles.find((p) => p.id === store.active_profile_id) || null;
}

export async function saveProfile(profile: Profile): Promise<void> {
  const store = await getProfileStore();
  profile.updated_at = new Date().toISOString();

  const idx = store.profiles.findIndex((p) => p.id === profile.id);
  if (idx >= 0) {
    store.profiles[idx] = profile;
  } else {
    store.profiles.push(profile);
    if (!store.active_profile_id) {
      store.active_profile_id = profile.id;
    }
  }

  await saveProfileStore(store);
}

export async function deleteProfile(id: string): Promise<void> {
  const store = await getProfileStore();
  store.profiles = store.profiles.filter((p) => p.id !== id);
  if (store.active_profile_id === id) {
    store.active_profile_id = store.profiles[0]?.id || null;
  }
  await saveProfileStore(store);
}

export async function setActiveProfile(id: string): Promise<void> {
  const store = await getProfileStore();
  store.active_profile_id = id;
  await saveProfileStore(store);
}

export async function exportProfiles(): Promise<string> {
  const store = await getProfileStore();
  return JSON.stringify(store, null, 2);
}

export async function importProfiles(json: string): Promise<{ count: number }> {
  const data = JSON.parse(json) as ProfileStore;
  if (!data.profiles || !Array.isArray(data.profiles)) {
    throw new Error("Invalid profile data: missing profiles array");
  }

  const store = await getProfileStore();
  for (const profile of data.profiles) {
    if (!profile.id || !profile.personal) continue;
    const exists = store.profiles.findIndex((p) => p.id === profile.id);
    if (exists >= 0) {
      store.profiles[exists] = profile;
    } else {
      store.profiles.push(profile);
    }
  }

  if (data.active_profile_id && !store.active_profile_id) {
    store.active_profile_id = data.active_profile_id;
  }

  await saveProfileStore(store);
  return { count: data.profiles.length };
}

// --- Document Storage ---

export async function getDocumentStore(): Promise<DocumentStore> {
  const result = await browser.storage.local.get(DOCS_KEY);
  return (result[DOCS_KEY] as DocumentStore) || DEFAULT_DOC_STORE;
}

export async function saveDocument(doc: UploadedDocument): Promise<void> {
  const store = await getDocumentStore();
  const idx = store.documents.findIndex((d) => d.id === doc.id);
  if (idx >= 0) {
    store.documents[idx] = doc;
  } else {
    store.documents.push(doc);
  }
  await browser.storage.local.set({ [DOCS_KEY]: store });
}

export async function deleteDocument(id: string): Promise<void> {
  const store = await getDocumentStore();
  store.documents = store.documents.filter((d) => d.id !== id);
  await browser.storage.local.set({ [DOCS_KEY]: store });
}

export async function getDocuments(): Promise<UploadedDocument[]> {
  const store = await getDocumentStore();
  return store.documents;
}

// --- API Key Storage ---

export async function getApiKey(): Promise<string> {
  const result = await browser.storage.local.get(API_KEY_KEY);
  return (result[API_KEY_KEY] as string) || "";
}

export async function saveApiKey(key: string): Promise<void> {
  await browser.storage.local.set({ [API_KEY_KEY]: key });
}
