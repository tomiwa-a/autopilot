import { Profile } from "./profile-schema";
import { UploadedDocument } from "./documents-schema";
import { ChatMessage } from "./deepseek";

export function buildSystemPrompt(
  profile: Profile,
  documents: UploadedDocument[],
): string {
  const parts: string[] = [];

  parts.push("You are AutoPilot, an AI job application assistant.");
  parts.push("You generate tailored, professional responses for job applications.");
  parts.push("Be concise, specific, and use the user's actual experience.");
  parts.push("");

  parts.push("## User Profile");
  parts.push(`Name: ${profile.personal.first_name} ${profile.personal.last_name}`);
  parts.push(`Email: ${profile.personal.email}`);
  parts.push(`Phone: ${profile.personal.phone || "Not provided"}`);
  parts.push(`Location: ${profile.personal.location || "Not provided"}`);
  parts.push(`GitHub: ${profile.personal.github_url || "Not provided"}`);
  parts.push(`LinkedIn: ${profile.personal.linkedin_url || "Not provided"}`);
  parts.push("");

  if (profile.core_skills.length > 0) {
    parts.push(`## Core Skills`);
    parts.push(profile.core_skills.join(", "));
    parts.push("");
  }

  if (profile.employment.length > 0) {
    parts.push("## Employment History");
    for (const emp of profile.employment) {
      const end = emp.end_date || "Present";
      parts.push(`### ${emp.role} at ${emp.company} (${emp.start_date} – ${end})`);
      if (emp.highlights.length > 0) {
        for (const h of emp.highlights) {
          parts.push(`- ${h}`);
        }
      }
      parts.push("");
    }
  }

  if (documents.length > 0) {
    parts.push("## Uploaded Documents (Context)");
    for (const doc of documents) {
      parts.push(`### ${doc.filename}`);
      parts.push(doc.content_text.slice(0, 4000));
      parts.push("");
    }
  }

  return parts.join("\n");
}

export function buildFormFillPrompt(
  systemPrompt: string,
  jobDescription: string,
  fieldLabel: string,
  fieldType: string,
): ChatMessage[] {
  return [
    { role: "system", content: systemPrompt },
    {
      role: "user",
      content: `Generate a tailored response for a job application form field.

## Job Description
${jobDescription.slice(0, 3000)}

## Field to Fill
Label: "${fieldLabel}"
Type: ${fieldType}

Rules:
- Return ONLY the field value, no explanations or labels
- For short fields (name, email, etc.), return just the value
- For textarea fields (cover letter, summary), write 2-3 paragraphs max
- Match the user's tone and technical depth
- Reference specific projects/experience from the profile
- Do not use placeholders like [Company Name] — infer from the job description`,
    },
  ];
}

export function buildCoverLetterPrompt(
  systemPrompt: string,
  jobDescription: string,
): ChatMessage[] {
  return [
    { role: "system", content: systemPrompt },
    {
      role: "user",
      content: `Write a professional cover letter for this job application.

## Job Description
${jobDescription.slice(0, 3000)}

Rules:
- 3 paragraphs: intro, body (matching experience to role), closing
- Reference specific skills and projects from the user's profile
- Be specific about why this company/role is a good fit
- Keep it under 300 words
- Professional but not generic — avoid clichés
- Return only the cover letter text, no subject line or metadata`,
    },
  ];
}

export function buildChatDraftPrompt(
  systemPrompt: string,
  conversationHistory: string,
  intent: string,
): ChatMessage[] {
  return [
    { role: "system", content: systemPrompt },
    {
      role: "user",
      content: `Generate a professional message draft for this conversation.

## Conversation History
${conversationHistory}

## Intent
${intent}

Rules:
- Keep it concise (2-4 sentences)
- Professional tone
- Match the context of the conversation
- Return only the message text`,
    },
  ];
}
