export interface LegalDocuments {
  termsUrl: string | null;
  termsVersion: string | null;
  privacyUrl: string | null;
  privacyVersion: string | null;
  isDraft: boolean;
}

function readString(source: Record<string, unknown>, key: string): string | null {
  const value = source[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function validDocumentUrl(value: string | null): string | null {
  if (!value) return null;
  if (value.startsWith("/")) return value;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? value : null;
  } catch {
    return null;
  }
}

export function readLegalDocuments(env?: Record<string, unknown>): LegalDocuments {
  const source = env ?? ((import.meta as ImportMeta & { env?: Record<string, unknown> }).env ?? {});
  const isDevelopment = source.DEV === true || source.MODE === "development";
  return {
    termsUrl: validDocumentUrl(readString(source, "VITE_TERMS_URL")) ?? (isDevelopment ? "/terms" : null),
    termsVersion: readString(source, "VITE_TERMS_VERSION") ?? (isDevelopment ? "draft-0.1" : null),
    privacyUrl: validDocumentUrl(readString(source, "VITE_PRIVACY_URL")) ?? (isDevelopment ? "/privacy" : null),
    privacyVersion: readString(source, "VITE_PRIVACY_VERSION") ?? (isDevelopment ? "draft-0.1" : null),
    isDraft: isDevelopment && (!readString(source, "VITE_TERMS_VERSION") || !readString(source, "VITE_PRIVACY_VERSION")),
  };
}

export function hasConfiguredLegalDocuments(documents: LegalDocuments): boolean {
  return Boolean(documents.termsUrl && documents.termsVersion && documents.privacyUrl && documents.privacyVersion);
}
