import { fetchJSON } from "@/lib/api";

/** Client for `/api/local-servers`: LM Studio and other OpenAI-compatible servers on this machine. */

export interface LocalServerKind {
  id: string;
  label: string;
  provider: string;
  default_base_url: string;
}

export interface LocalServerProbe {
  ok: boolean;
  kind: string;
  base_url: string;
  provider: string;
  models: string[];
  error: string | null;
}

export const localServersApi = {
  kinds: () => fetchJSON<{ kinds: LocalServerKind[] }>("/api/local-servers/kinds"),
  probe: (body: { kind: string; base_url?: string }) =>
    fetchJSON<LocalServerProbe>("/api/local-servers/probe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  scan: () =>
    fetchJSON<{ found: LocalServerProbe[] }>("/api/local-servers/scan", { method: "POST" }),
};
