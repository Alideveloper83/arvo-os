import { useState, useSyncExternalStore, type ReactNode } from "react";
import { Loader2, ShieldAlert, CheckCircle2, AlertTriangle, RefreshCw, Database } from "lucide-react";
import {
  subscribeRegistryStatus,
  getRegistryStatus,
  getServerRegistryStatus,
  confirmMigration,
  acknowledgeMigration,
  retryInitialization,
  writeFailureMessage,
  type RegistryStatus,
  type RecoveryReason,
} from "@/domains/projects";
import { Button } from "@/shared/ui/button";

/**
 * The whole-registry cutover gate (Task 001B). It replaces the entire app shell
 * whenever the authoritative registry is not ready, so no domain writer can fire
 * against unresolved storage. The reconciliation screen is deliberately honest:
 * the browser cannot verify that other tabs have closed, so the user confirms it.
 */
export function useRegistryStatus(): RegistryStatus {
  return useSyncExternalStore(subscribeRegistryStatus, getRegistryStatus, getServerRegistryStatus);
}

const RECOVERY_COPY: Record<RecoveryReason, { title: string; body: string }> = {
  "corrupt-destination": {
    title: "The saved registry is damaged",
    body: "The authoritative project document could not be read as valid data. It has been left untouched so nothing is overwritten. Your previous legacy snapshot is still preserved.",
  },
  "unsupported-destination": {
    title: "This registry uses a newer format",
    body: "The stored data was written by a newer version of ArVO. This build will not coerce it into an older shape. Update ArVO to continue; the data is preserved.",
  },
  "invalid-destination": {
    title: "The saved registry failed validation",
    body: "The authoritative document is structurally invalid. It has been preserved rather than repaired or replaced. The legacy snapshot remains available for controlled recovery.",
  },
  "corrupt-legacy": {
    title: "The legacy data could not be read",
    body: "The previous registry is present but damaged, so it cannot be migrated safely. ArVO will not seed over it. The original bytes are preserved for controlled recovery.",
  },
  "unsupported-legacy": {
    title: "The legacy data uses an unknown format",
    body: "The previous registry reports a schema this build does not understand. It will not be forced into a known version. The data is preserved unchanged.",
  },
  "invalid-legacy": {
    title: "The legacy data failed validation",
    body: "The previous registry contains malformed records. Migration refuses to drop them silently, so the source is preserved intact for controlled recovery.",
  },
  "removed-after-cutover": {
    title: "The authoritative registry is missing",
    body: "Storage was already upgraded, but the authoritative document has since been removed or cleared. ArVO will not re-import the legacy snapshot automatically, because edits made after cutover cannot be reconciled. The legacy snapshot is preserved.",
  },
  "marker-corrupt": {
    title: "The upgrade record is damaged",
    body: "The cutover marker could not be read, so ArVO cannot confirm whether migration completed. Nothing has been overwritten or re-imported. The legacy snapshot is preserved.",
  },
};

function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-background p-6">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-7 shadow-sm">{children}</div>
    </div>
  );
}

function Heading({ icon, title, body }: { icon: ReactNode; title: string; body: string }) {
  return (
    <div className="space-y-3">
      <div className="grid h-11 w-11 place-items-center rounded-xl border border-border bg-muted/50 text-primary">{icon}</div>
      <h1 className="text-lg font-semibold tracking-tight text-foreground">{title}</h1>
      <p className="text-[13px] leading-relaxed text-muted-foreground">{body}</p>
    </div>
  );
}

export function RegistryGate({ status }: { status: RegistryStatus }) {
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);

  if (status.phase === "checking") {
    return (
      <Frame>
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-primary" /> Preparing your workspace…
        </div>
      </Frame>
    );
  }

  if (status.phase === "unsupported") {
    return (
      <Frame>
        <Heading icon={<ShieldAlert className="h-5 w-5" />} title="This browser can't save safely"
          body="ArVO coordinates every save with the Web Locks API, which this browser or context does not provide (for example, an insecure HTTP origin). To avoid losing data, saves are disabled here. Open ArVO in a current browser over HTTPS." />
        <Button className="mt-5 w-full" variant="outline" onClick={retryInitialization}>
          <RefreshCw className="mr-2 h-3.5 w-3.5" /> Try again
        </Button>
      </Frame>
    );
  }

  if (status.phase === "blocked") {
    return (
      <Frame>
        <Heading icon={<ShieldAlert className="h-5 w-5" />} title="Browser storage is blocked"
          body="ArVO could not read your browser storage. It may be disabled, full, or blocked by privacy settings. No data has been changed. Enable storage for this site and try again." />
        <Button className="mt-5 w-full" variant="outline" onClick={retryInitialization}>
          <RefreshCw className="mr-2 h-3.5 w-3.5" /> Try again
        </Button>
      </Frame>
    );
  }

  if (status.phase === "reconciliation-required") {
    const start = async () => {
      setBusy(true);
      await confirmMigration();
      setBusy(false);
    };
    return (
      <Frame>
        <Heading icon={<Database className="h-5 w-5" />} title="Upgrade project storage"
          body="ArVO is moving your whole project registry to a new, safer storage format. Your existing data is preserved as a recovery snapshot and is never deleted by this upgrade." />
        <div className="mt-4 space-y-3 rounded-xl border border-border bg-muted/30 p-4 text-[12px] leading-relaxed text-muted-foreground">
          <p className="font-medium text-foreground">Before you continue:</p>
          <ul className="list-disc space-y-1.5 pl-4">
            <li>Close or reload <span className="text-foreground">every other ArVO tab</span>. Older tabs keep writing to the old storage and can't be coordinated.</li>
            <li>Reconcile any unsaved work in those tabs <span className="text-foreground">before</span> closing them.</li>
            <li>ArVO can't detect or verify that other tabs have closed — this step is your confirmation.</li>
            <li>Edits made in obsolete tabs after the upgrade are <span className="text-foreground">not</span> reconciled automatically.</li>
          </ul>
        </div>
        <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-[12px] leading-relaxed text-foreground">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--primary)]"
          />
          I have closed or reloaded all other ArVO tabs and reconciled any unsaved work.
        </label>
        <Button className="mt-5 w-full" disabled={!confirmed || busy} onClick={start}>
          {busy ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : null}
          {busy ? "Upgrading…" : "Start upgrade"}
        </Button>
      </Frame>
    );
  }

  if (status.phase === "migrating") {
    return (
      <Frame>
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-primary" /> Upgrading your project storage…
        </div>
      </Frame>
    );
  }

  if (status.phase === "migrated") {
    return (
      <Frame>
        <Heading icon={<CheckCircle2 className="h-5 w-5" />} title="Storage upgraded"
          body="Your project registry now lives in the new versioned storage. The previous data is preserved as a recovery snapshot and will not be re-imported. Edits made in obsolete tabs after this point are not reconciled automatically." />
        <Button className="mt-5 w-full" onClick={acknowledgeMigration}>Continue</Button>
      </Frame>
    );
  }

  if (status.phase === "failed") {
    return (
      <Frame>
        <Heading icon={<AlertTriangle className="h-5 w-5" />} title="The upgrade couldn't finish"
          body={`${writeFailureMessage(status.reason)} Your legacy data is intact and nothing was partially activated. You can retry safely — a valid destination is never overwritten.`} />
        <Button className="mt-5 w-full" onClick={() => { void confirmMigration(); }}>
          <RefreshCw className="mr-2 h-3.5 w-3.5" /> Retry upgrade
        </Button>
      </Frame>
    );
  }

  if (status.phase === "recovery-required") {
    const copy = RECOVERY_COPY[status.reason];
    return (
      <Frame>
        <Heading icon={<ShieldAlert className="h-5 w-5" />} title={copy.title} body={copy.body} />
        <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground/80">
          Post-cutover edits made in obsolete tabs are not merged or discarded automatically. Recovery is a controlled, manual step so conflicting changes are never silently resolved.
        </p>
        <Button className="mt-5 w-full" variant="outline" onClick={retryInitialization}>
          <RefreshCw className="mr-2 h-3.5 w-3.5" /> Re-check storage
        </Button>
      </Frame>
    );
  }

  return null;
}