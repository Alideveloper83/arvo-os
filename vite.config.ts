// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, nitro (build-only using cloudflare as a default target),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { mcpPlugin } from "@lovable.dev/mcp-js/stacks/tanstack/vite";

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  vite: {
    // The existing local environment uses NEXT_PUBLIC_* names. Keep VITE_*
    // canonical while explicitly exposing only these two public auth prefixes.
    envPrefix: ["VITE_", "NEXT_PUBLIC_"],
    // trustForwardedHost would derive the advertised origin from X-Forwarded-Host,
    // which is only safe behind a proxy that overwrites that header. We have no
    // such validated trust boundary, so the generated routes omit the option.
    plugins: [mcpPlugin({ trustForwardedHost: false })],
  },
});
