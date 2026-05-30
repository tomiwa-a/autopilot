export interface Employment {
  id: string;
  company: string;
  role: string;
  start_date: string;
  end_date: string | null;
  highlights: string[];
}

export interface Profile {
  id: string;
  name: string;
  personal: {
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    location: string;
    github_url: string;
    linkedin_url: string;
  };
  core_skills: string[];
  employment: Employment[];
  created_at: string;
  updated_at: string;
}

export interface ProfileStore {
  profiles: Profile[];
  active_profile_id: string | null;
}

export function createEmptyProfile(name: string = "Untitled"): Profile {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    name,
    personal: {
      first_name: "",
      last_name: "",
      email: "",
      phone: "",
      location: "",
      github_url: "",
      linkedin_url: "",
    },
    core_skills: [],
    employment: [],
    created_at: now,
    updated_at: now,
  };
}

export function createEmptyEmployment(): Employment {
  return {
    id: crypto.randomUUID(),
    company: "",
    role: "",
    start_date: "",
    end_date: null,
    highlights: [],
  };
}
