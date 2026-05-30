import { Profile, ProfileStore } from "./profile-schema";

const STORAGE_KEY = "autopilot_profiles";

const DEFAULT_STORE: ProfileStore = {
  profiles: [],
  active_profile_id: null,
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
