import { Link } from "@tanstack/react-router";
import { ArrowLeft, FileText } from "lucide-react";
import { XosLogo } from "@/shared/components/xos-logo";

export function LegalDocument({ kind }: { kind: "terms" | "privacy" }) {
  const terms = kind === "terms";
  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border/60 bg-card/30">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-5"><Link to="/"><XosLogo /></Link><Link to="/signup" className="text-sm text-muted-foreground hover:text-foreground">Back to signup</Link></div>
      </header>
      <article className="mx-auto max-w-3xl px-6 py-14 md:py-20">
        <Link to="/signup" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3.5 w-3.5" /> Account creation</Link>
        <div className="mt-8 flex items-start gap-4"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-primary/20 bg-primary/10 text-primary"><FileText className="h-5 w-5" /></div><div><p className="text-xs uppercase tracking-[0.2em] text-primary">ArVO · Draft 0.1</p><h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">{terms ? "Terms of Service" : "Privacy Policy"}</h1></div></div>
        <div className="mt-8 rounded-xl border border-warning/30 bg-warning/5 p-4 text-sm text-muted-foreground"><strong className="text-foreground">Draft pending legal review.</strong> This document is a product draft, not legal advice or an approved publication. Unknown legal details are marked for confirmation.</div>
        {terms ? <TermsContent /> : <PrivacyContent />}
      </article>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="mt-10"><h2 className="text-xl font-semibold tracking-tight">{title}</h2><div className="mt-3 space-y-3 text-sm leading-7 text-muted-foreground">{children}</div></section>;
}

function TermsContent() {
  return <div>
    <Section title="1. Introduction"><p>These Terms describe the terms on which you may use ArVO, a personal workspace for organizing projects, context, and work. ArVO is operated by <strong className="text-foreground">[CONFIRM OPERATOR LEGAL NAME]</strong>.</p></Section>
    <Section title="2. Eligibility"><p>You must be at least 18 years old to use ArVO. By creating an account, you confirm that you meet this requirement.</p></Section>
    <Section title="3. Your Account"><p>You are responsible for keeping your credentials secure and for activity under your account. Authentication is provided through Supabase. Do not share access to your account or use another person’s account without permission.</p></Section>
    <Section title="4. Using ArVO"><p>Use ArVO lawfully and do not interfere with the service, attempt unauthorized access, abuse integrations, or use the service to violate another person’s rights.</p></Section>
    <Section title="5. Your Content and Data"><p>You retain responsibility for content you submit. You must have the rights and permissions needed to use that content with ArVO. Current application records may remain in browser storage while server-backed data foundations are being completed.</p></Section>
    <Section title="6. AI Features and Outputs"><p>Some AI and agent capabilities are unavailable or under development. Where AI features are enabled, outputs may be inaccurate, incomplete, or unsuitable for your purpose. Review outputs before relying on them.</p></Section>
    <Section title="7. Third-Party Services"><p>ArVO may rely on third-party infrastructure, including Supabase authentication and services you choose to connect. Their terms and policies may also apply.</p></Section>
    <Section title="8. Availability and Changes"><p>ArVO may change, suspend, or discontinue features. We do not promise uninterrupted availability or that every planned capability will be available.</p></Section>
    <Section title="9. Account Suspension and Termination"><p>We may restrict or terminate access where reasonably necessary for security, legal compliance, or material misuse. Any operational process for this section remains subject to implementation and review.</p></Section>
    <Section title="10. Account Deletion"><p>The intended product policy includes a 30-day recovery period for requested account deletion. This recovery workflow is not yet operational in the current application and must not be treated as a guarantee until implemented.</p></Section>
    <Section title="11. Intellectual Property"><p>ArVO and its underlying software, branding, and design remain the property of their respective rights holders. These Terms do not transfer ownership to you.</p></Section>
    <Section title="12. Disclaimers"><p>ArVO is provided on an as-available basis. We do not guarantee perfect security, accuracy, uninterrupted service, or suitability for a particular purpose.</p></Section>
    <Section title="13. Limitation of Liability"><p><strong className="text-foreground">[CONFIRM LIMITATION LANGUAGE WITH LEGAL COUNSEL]</strong> To the extent permitted by law, ArVO should not be treated as responsible for indirect or consequential losses arising from use of the service.</p></Section>
    <Section title="14. Privacy"><p>Our draft <Link to="/privacy" className="text-foreground underline">Privacy Policy</Link> explains current browser storage, authentication, profile, and infrastructure processing.</p></Section>
    <Section title="15. Changes to These Terms"><p>We may revise these Terms. The displayed version and effective date should be updated when an approved revision is published.</p></Section>
    <Section title="16. Governing Law and Disputes"><p><strong className="text-foreground">[CONFIRM GOVERNING LAW, JURISDICTION, AND DISPUTE PROCESS]</strong></p></Section>
    <Section title="17. Contact"><p><strong className="text-foreground">[CONFIRM LEGAL CONTACT EMAIL AND ADDRESS]</strong></p></Section>
  </div>;
}

function PrivacyContent() {
  return <div>
    <Section title="1. Who operates ArVO"><p>ArVO is operated by <strong className="text-foreground">[CONFIRM OPERATOR LEGAL NAME]</strong>. Contact details are not yet confirmed for publication.</p></Section>
    <Section title="2. Information users provide"><p>Users may provide account credentials, full name, country selection, project information, tasks, documents, knowledge, memories, conversations, and other content entered into the application.</p></Section>
    <Section title="3. Account and authentication information"><p>Supabase Auth handles authentication information such as email identity and session state. ArVO uses a browser-persisted Supabase session. Passwords are handled by Supabase and are not stored in ArVO application records.</p></Section>
    <Section title="4. Profile information"><p>A planned Supabase profile foundation includes full name, country name and code, signup provider, onboarding status, legal timestamps, and deletion status. Its migration is prepared in this repository but deployment status is <strong className="text-foreground">[CONFIRM BEFORE PUBLICATION]</strong>.</p></Section>
    <Section title="5. Country information"><p>Arvo does not currently collect country information during authentication or onboarding. Optional country support may be introduced later through account settings. Arvo does not request GPS permission, latitude, longitude, or precise location.</p></Section>
    <Section title="6. User content"><p>Projects, tasks, documents, knowledge, memories, agents, notifications, and related records are currently primarily stored in browser storage. They are not all server-persisted through Supabase.</p></Section>
    <Section title="7. Conversations and messages"><p>Conversation records and drafts are currently maintained in browser storage. No active AI provider integration was verified in this repository, so ArVO does not currently claim that conversation content is sent to an AI provider.</p></Section>
    <Section title="8. Technical and diagnostic information"><p>The hosting and authentication infrastructure may process technical request information such as IP address, device, browser, and network metadata. Exact provider retention and logging settings are <strong className="text-foreground">[CONFIRM BEFORE PUBLICATION]</strong>.</p></Section>
    <Section title="9. Cookies and browser storage"><p>ArVO uses local browser storage for application records and session-related state. Supabase Auth persists its session under the configured ArVO auth storage key. Users can clear browser storage, but doing so may remove locally stored application records.</p></Section>
    <Section title="10. How information is used"><p>Information is used to authenticate accounts, display the workspace, preserve user-entered local records, operate requested features, maintain security, and diagnose failures.</p></Section>
    <Section title="11. Supabase and infrastructure providers"><p>Supabase is used for authentication and is prepared for profile persistence. Hosting and build infrastructure may process requests. Current provider contracts, locations, and retention settings require confirmation.</p></Section>
    <Section title="12. AI providers and third parties"><p>No active AI-provider processing of user content was verified. If an AI or integration provider is enabled later, this policy should be updated before that processing begins.</p></Section>
    <Section title="13. Retention"><p>Browser-local records remain until deleted by the application, cleared by the user, or removed by browser policies. Server-side retention for profiles and future account data is <strong className="text-foreground">[CONFIRM BEFORE PUBLICATION]</strong>.</p></Section>
    <Section title="14. Account deletion and recovery"><p>A 30-day deletion recovery policy is planned, but account deletion and recovery are not operational in the current application. Do not rely on this draft as confirmation that deletion can currently be requested or recovered.</p></Section>
    <Section title="15. Security limitations"><p>ArVO uses Supabase authentication, row-level security preparation, typed validation, and browser safeguards. These measures do not guarantee perfect security, and the current browser-local architecture has data-loss and device-access risks.</p></Section>
    <Section title="16. International transfers"><p>Infrastructure providers may process information in countries other than where you live. Locations and transfer mechanisms are <strong className="text-foreground">[CONFIRM BEFORE PUBLICATION]</strong>.</p></Section>
    <Section title="17. Privacy rights and requests"><p>For privacy requests, contact <strong className="text-foreground">[CONFIRM PRIVACY CONTACT EMAIL]</strong>. Applicable rights and response procedures require legal review.</p></Section>
    <Section title="18. Children’s privacy"><p>ArVO is restricted to people aged 18 or older and is not intended for children.</p></Section>
    <Section title="19. Policy changes"><p>This draft may change before publication. The version and effective date must be updated after legal review.</p></Section>
    <Section title="20. Contact"><p><strong className="text-foreground">[CONFIRM OPERATOR LEGAL NAME, CONTACT EMAIL, AND ADDRESS]</strong></p></Section>
  </div>;
}
