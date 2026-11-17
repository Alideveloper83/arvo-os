import assert from "node:assert/strict";
import { hasConfiguredLegalDocuments, readLegalDocuments } from "./legal-documents";

const draft = readLegalDocuments({ MODE: "development" });
assert.equal(draft.termsUrl, "/terms");
assert.equal(draft.privacyUrl, "/privacy");
assert.equal(draft.termsVersion, "draft-0.1");
assert.equal(draft.privacyVersion, "draft-0.1");
assert.equal(draft.isDraft, true);
assert.equal(hasConfiguredLegalDocuments(draft), true, "development fallback enables explicitly labelled draft signup");

const production = readLegalDocuments({ MODE: "production" });
assert.equal(production.termsUrl, null);
assert.equal(production.privacyUrl, null);
assert.equal(production.isDraft, false);
assert.equal(hasConfiguredLegalDocuments(production), false, "production never falls back to draft documents");

const configured = readLegalDocuments({
  VITE_TERMS_URL: "/terms",
  VITE_TERMS_VERSION: "draft-0.1",
  VITE_PRIVACY_URL: "/privacy",
  VITE_PRIVACY_VERSION: "draft-0.1",
});
assert.equal(hasConfiguredLegalDocuments(configured), true);
assert.equal(configured.isDraft, false);

console.log("LEGAL-DOCUMENTS: local draft links, configuration gate and versions pass");
