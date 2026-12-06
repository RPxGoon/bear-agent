import { useEffect, useState } from "react";
import { CheckCircle2, HardDrive, Radar, ShieldCheck } from "lucide-react";
import { Button } from "@nous-research/ui/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@nous-research/ui/ui/components/card";
import { Input } from "@nous-research/ui/ui/components/input";
import { Select, SelectOption } from "@nous-research/ui/ui/components/select";
import { api } from "@/lib/api";
import { localServersApi } from "@/lib/local-servers-api";
import type { LocalServerKind, LocalServerProbe } from "@/lib/local-servers-api";

/** Green "Free and Private" tag for local-model options. */
export function FreePrivateTag({ className = "" }: { className?: string }) {
  return (
    <span className={`bear-free-tag ${className}`}>
      <ShieldCheck className="h-3 w-3" aria-hidden />
      Free and Private
    </span>
  );
}

const LMSTUDIO_STEPS = [
  "Install LM Studio from lmstudio.ai (Windows, macOS or Linux).",
  "Open the Discover tab and download a model. Qwen 3, Llama 3.x or Gemma 3 in a size your machine fits are good starts.",
  "Open the Developer tab, load the model and switch on “Start server” (port 1234).",
  "Press “Detect” below, pick the model, and press “Use this model”. That’s it: no API key, nothing leaves your computer.",
];

interface Props {
  onSaved?: () => void;
}

export function LocalModelCard({ onSaved }: Props) {
  const [kinds, setKinds] = useState<LocalServerKind[]>([]);
  const [kind, setKind] = useState("lmstudio");
  const [baseUrl, setBaseUrl] = useState("http://127.0.0.1:1234/v1");
  const [busy, setBusy] = useState<"" | "scan" | "probe" | "save">("");
  const [result, setResult] = useState<LocalServerProbe | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [model, setModel] = useState("");
  const [saved, setSaved] = useState<string | null>(null);

  useEffect(() => {
    localServersApi
      .kinds()
      .then((r) => setKinds(r.kinds))
      .catch(() => setKinds([]));
  }, []);

  const showResult = (r: LocalServerProbe) => {
    setResult(r);
    setKind(r.kind);
    setBaseUrl(r.base_url);
    setModel(r.models[0] ?? "");
    setMessage(r.error);
  };

  const pickKind = (id: string) => {
    setKind(id);
    setResult(null);
    setMessage(null);
    setBaseUrl(kinds.find((k) => k.id === id)?.default_base_url ?? "");
  };

  const detect = async () => {
    setBusy("scan");
    setSaved(null);
    setMessage(null);
    try {
      const { found } = await localServersApi.scan();
      if (found.length) showResult(found[0]);
      else {
        setResult(null);
        setMessage(
          "No local server found on the usual ports. Start the server in LM Studio (Developer tab), or type its address and press “Test connection”.",
        );
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy("");
    }
  };

  const probe = async () => {
    setBusy("probe");
    setSaved(null);
    try {
      showResult(await localServersApi.probe({ kind, base_url: baseUrl }));
    } catch (e) {
      setResult(null);
      setMessage(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy("");
    }
  };

  const use = async () => {
    if (!result || !model) return;
    setBusy("save");
    try {
      await api.setModelAssignment({
        scope: "main",
        provider: result.provider,
        model,
        base_url: result.base_url,
      });
      setSaved(model);
      onSaved?.();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy("");
    }
  };

  const kindLabel = kinds.find((k) => k.id === kind)?.label ?? "LM Studio";

  return (
    <Card className="bear-local-card min-w-0 max-w-full overflow-hidden lg:col-span-2">
      <CardHeader>
        <div className="flex flex-wrap items-center gap-3">
          <HardDrive className="h-5 w-5 text-primary" aria-hidden />
          <CardTitle className="text-base">LM Studio &amp; local models</CardTitle>
          <FreePrivateTag />
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Run a model on your own computer and talk to it with Bear Agent. No subscription, no API
          key, and your conversations never leave your machine. Works with LM Studio, Ollama,
          llama.cpp, Jan, vLLM or any OpenAI-compatible server.
        </p>
      </CardHeader>
      <CardContent className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <ol className="bear-steps">
          {LMSTUDIO_STEPS.map((step, i) => (
            <li key={step}>
              <span className="bear-step-num">{i + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>

        <div className="grid content-start gap-3">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <label className="grid gap-1 text-xs text-muted-foreground">
              Server
              <Select value={kind} onValueChange={pickKind}>
                {(kinds.length ? kinds : [{ id: "lmstudio", label: "LM Studio" }]).map((k) => (
                  <SelectOption key={k.id} value={k.id}>
                    {k.label}
                  </SelectOption>
                ))}
              </Select>
            </label>
            <label className="grid gap-1 text-xs text-muted-foreground">
              Address
              <Input
                value={baseUrl}
                placeholder="http://127.0.0.1:1234/v1"
                onChange={(e) => setBaseUrl(e.target.value)}
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button onClick={detect} disabled={busy !== ""} prefix={<Radar />}>
              {busy === "scan" ? "Looking…" : "Detect"}
            </Button>
            <Button outlined onClick={probe} disabled={busy !== "" || !baseUrl.trim()}>
              {busy === "probe" ? "Connecting…" : "Test connection"}
            </Button>
          </div>

          {result?.ok && result.models.length > 0 && (
            <div className="grid gap-2 rounded-xl border border-current/10 p-3">
              <p className="text-sm">
                <CheckCircle2 className="mr-1 inline h-4 w-4 text-[#3ecf8e]" aria-hidden />
                Connected to {kindLabel} — {result.models.length} model
                {result.models.length === 1 ? "" : "s"} available.
              </p>
              <div className="flex flex-wrap items-end gap-2">
                <label className="grid min-w-[14rem] flex-1 gap-1 text-xs text-muted-foreground">
                  Model
                  <Select value={model} onValueChange={setModel}>
                    {result.models.map((m) => (
                      <SelectOption key={m} value={m}>
                        {m}
                      </SelectOption>
                    ))}
                  </Select>
                </label>
                <Button onClick={use} disabled={busy !== "" || !model}>
                  {busy === "save" ? "Saving…" : "Use this model"}
                </Button>
              </div>
            </div>
          )}

          {saved && (
            <p className="text-sm text-[#3ecf8e]" role="status">
              Bear Agent now talks to <strong>{saved}</strong> on your own machine. New chats use it
              right away.
            </p>
          )}
          {message && (
            <p className="text-sm text-muted-foreground" role="status">
              {message}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
