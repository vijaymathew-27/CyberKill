import { useState } from "react";
import {
  ArrowRight,
  CalendarClock,
  CircleAlert,
  CircleCheck,
  Globe,
  History,
  Lock,
  ScanSearch,
  Server,
  ShieldAlert,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { PageHeader, SectionCard } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { Field, Input } from "../../components/ui/Field";
import { DemoNotice } from "../../components/ui/DemoNotice";
import { EmptyState } from "../../components/ui/Feedback";
import { ScoreGauge } from "../../components/ui/ScoreGauge";
import { useToast } from "../../components/ui/Toast";
import { api, type UrlResult } from "../../services/intelligenceApi";
import { demoUrlResult } from "../../services/demoResults";
import { cn, formatDateTime } from "../../lib/utils";

const redirectChain = [
  { status: 302, from: "https://secure-pay-verify.top/login", to: "https://track.cdn-redir.top/go?sid=8842" },
  { status: 301, from: "https://track.cdn-redir.top/go?sid=8842", to: "https://secure-pay-verify.top/verify/account" },
];

const recentReports = [
  { id: "URL-5512", domain: "secure-pay-verify.top", classification: "HIGH_RISK_PHISHING_URL", risk: 0.84, time: "2026-12-04T06:52:00Z" },
  { id: "URL-5508", domain: "sentinelpay-checkout.com", classification: "SUSPICIOUS_URL", risk: 0.61, time: "2026-12-03T20:18:00Z" },
  { id: "URL-5501", domain: "www.hdfcbank.com", classification: "BENIGN", risk: 0.02, time: "2026-12-03T12:30:00Z" },
];

const certificate = {
  issuer: "Let's Encrypt R3 (demo)",
  commonName: "secure-pay-verify.top",
  issuedDaysAgo: 4,
  expiresInDays: 86,
  valid: true,
};

export function WebsiteIntelligencePage() {
  const toast = useToast();
  const [url, setUrl] = useState("https://secure-pay-verify.top/login");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<UrlResult | null>(() => demoUrlResult("https://secure-pay-verify.top/login"));
  const [source, setSource] = useState<"live" | "demo" | null>("demo");

  const analyze = async () => {
    setError("");
    let parsed: URL;
    try {
      parsed = new URL(url.includes("://") ? url : `https://${url}`);
      if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("protocol");
    } catch {
      setError("Enter a valid http(s) URL, for example https://secure-pay-verify.top/login.");
      return;
    }
    setLoading(true);
    try {
      const res = await api.urlAnalyze(parsed.toString());
      setResult(res);
      setSource("live");
      toast.success("URL analysis complete", `${res.domain} · risk ${res.risk_score.toFixed(2)}`);
    } catch {
      setResult(demoUrlResult(parsed.toString()));
      setSource("demo");
      toast.warning("Website analyser offline — demo report shown", "No potentially malicious content was opened or executed.");
    } finally {
      setLoading(false);
    }
  };

  const classificationTone = result?.classification.includes("HIGH")
    ? "crit"
    : result?.classification === "SUSPICIOUS_URL"
      ? "warn"
      : "ok";

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Intelligence · Website"
        title="Website Intelligence"
        subtitle="Inspect phishing websites, impersonation domains, redirects and hosting reputation without ever opening malicious content."
        meta={
          <>
            <Badge tone={source === "live" ? "ok" : "warn"} dot>{source === "live" ? "Live analyser" : "Demo report"}</Badge>
            <DemoNotice compact />
          </>
        }
      />

      <div className="flex items-start gap-2.5 rounded-lg border border-line bg-panel px-4 py-3">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan" />
        <p className="text-[11px] leading-relaxed text-muted">
          <span className="font-medium text-ink">Safe investigation:</span> CyberKill inspects URLs, DNS and passive
          reputation records in an isolated environment. Potentially malicious pages are never browsed in your normal
          browser, and clicking extracted links is disabled.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-4">
          <SectionCard title="Submit a URL" subtitle="Domain, redirect & reputation analysis" icon={<Globe className="h-3.5 w-3.5" />}>
            <Field label="Website URL" htmlFor="site-url" error={error} required hint="http or https only. Private/loopback targets are blocked.">
              <Input
                id="site-url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && analyze()}
                placeholder="https://example.com/login"
                inputMode="url"
                autoComplete="url"
              />
            </Field>
            <Button variant="primary" className="mt-3 w-full" onClick={analyze} loading={loading}>
              <ScanSearch className="h-3.5 w-3.5" /> Analyse website
            </Button>
            <div className="mt-3">
              <p className="mb-1.5 text-[10px] font-medium tracking-wide text-faint uppercase">Sample URLs (demo)</p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "https://secure-pay-verify.top/login",
                  "https://sentinelpay-checkout.com",
                  "https://www.hdfcbank.com",
                ].map((sample) => (
                  <button
                    key={sample}
                    onClick={() => setUrl(sample)}
                    className="cursor-pointer rounded-md border border-line bg-canvas/60 px-2 py-1 font-mono text-[9.5px] text-muted transition hover:border-cyan/40 hover:text-cyan"
                  >
                    {sample.replace("https://", "")}
                  </button>
                ))}
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Recent reports" subtitle="URLs analysed this session" icon={<History className="h-3.5 w-3.5" />} bodyClassName="p-2">
            <ul className="space-y-0.5">
              {recentReports.map((r) => (
                <li key={r.id} className="rounded-lg px-2.5 py-2 transition hover:bg-ink/[0.02]">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-mono text-[10.5px] text-ink">{r.domain}</p>
                    <Badge tone={r.classification.includes("HIGH") ? "crit" : r.classification === "SUSPICIOUS_URL" ? "warn" : "ok"}>
                      {r.risk.toFixed(2)}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-[9px] text-faint">{formatDateTime(r.time)} · {r.classification.replace(/_/g, " ")}</p>
                </li>
              ))}
            </ul>
          </SectionCard>
        </div>

        <div className="space-y-4 xl:col-span-8">
          {!result ? (
            <SectionCard title="Website report" subtitle="Submit a URL to generate a report" icon={<ShieldAlert className="h-3.5 w-3.5" />}>
              <EmptyState title="No website analysed yet" description="Submit a URL to inspect redirects, certificates and hosting reputation." icon={<Globe className="h-5 w-5" />} />
            </SectionCard>
          ) : (
            <>
              <SectionCard
                title="Website analysis"
                subtitle={result.domain}
                icon={<Globe className="h-3.5 w-3.5" />}
                action={<Badge tone={source === "live" ? "ok" : "warn"}>{source === "live" ? "LIVE" : "DEMO"}</Badge>}
              >
                <div className="grid grid-cols-1 gap-5 md:grid-cols-[auto_1fr]">
                  <div className="flex flex-col items-center border-b border-line/60 pb-4 md:border-r md:border-b-0 md:pr-6 md:pb-0">
                    <ScoreGauge score={result.risk_score} label="Risk score" size={168} />
                    <Badge tone={classificationTone} className="mt-3">{result.classification.replace(/_/g, " ")}</Badge>
                  </div>
                  <div className="space-y-2.5">
                    <div className="rounded-lg border border-line bg-canvas/40 px-3 py-2">
                      <p className="text-[9.5px] tracking-wide text-faint uppercase">Submitted URL</p>
                      <p className="mt-0.5 break-all font-mono text-[10.5px] text-muted">{result.submitted_url}</p>
                    </div>
                    <div className="rounded-lg border border-line bg-canvas/40 px-3 py-2">
                      <p className="text-[9.5px] tracking-wide text-faint uppercase">Final destination</p>
                      <p className="mt-0.5 break-all font-mono text-[10.5px] text-ink">https://{result.domain}/verify/account</p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-lg border border-line bg-canvas/40 px-3 py-2">
                        <p className="text-[9.5px] tracking-wide text-faint uppercase">Domain age</p>
                        <p className="mt-0.5 text-xs font-medium text-ink">5 days (estimated)</p>
                      </div>
                      <div className="rounded-lg border border-line bg-canvas/40 px-3 py-2">
                        <p className="text-[9.5px] tracking-wide text-faint uppercase">HTTPS</p>
                        <p className={cn("mt-0.5 flex items-center gap-1 text-xs font-medium", result.uses_https ? "text-ok" : "text-crit")}>
                          {result.uses_https ? <Lock className="h-3 w-3" /> : <CircleAlert className="h-3 w-3" />}
                          {result.uses_https ? "Encrypted (TLS)" : "No TLS"}
                        </p>
                      </div>
                    </div>
                    <div className="rounded-lg border border-crit/20 bg-crit/[0.05] px-3 py-2.5">
                      <p className="text-[10px] font-semibold tracking-wide text-crit uppercase">Investigation recommendation</p>
                      <p className="mt-1 text-[11px] leading-relaxed text-muted">
                        Block this domain at the web gateway and notify customers. Submit the hostname for registrar
                        takedown. Do not reuse credentials entered on this page.
                      </p>
                    </div>
                  </div>
                </div>
              </SectionCard>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <SectionCard title="Redirect analysis" subtitle="Observed navigation path" icon={<ArrowRight className="h-3.5 w-3.5" />}>
                  <ol className="space-y-2">
                    {redirectChain.map((hop, i) => (
                      <li key={i} className="rounded-lg border border-line bg-canvas/40 px-3 py-2">
                        <div className="flex items-center gap-2">
                          <Badge tone={hop.status >= 300 ? "warn" : "ok"}>{hop.status}</Badge>
                          <span className="text-[10px] text-faint">redirect hop {i + 1}</span>
                        </div>
                        <p className="mt-1 break-all font-mono text-[9.5px] text-muted">{hop.from}</p>
                        <p className="flex items-center gap-1 text-[9px] text-faint">
                          <ArrowRight className="h-2.5 w-2.5" /> <span className="break-all font-mono">{hop.to}</span>
                        </p>
                      </li>
                    ))}
                  </ol>
                  <p className="mt-2 text-[10px] leading-relaxed text-faint">
                    Redirects through unrelated tracking domains are frequently used to evade blocklists.
                  </p>
                </SectionCard>

                <SectionCard title="Certificate & hosting" subtitle="TLS identity and infrastructure" icon={<Server className="h-3.5 w-3.5" />}>
                  <dl className="space-y-2">
                    <div className="flex items-center justify-between rounded-lg border border-line bg-canvas/40 px-3 py-2 text-[11px]">
                      <dt className="flex items-center gap-1.5 text-muted"><ShieldCheck className="h-3 w-3 text-ok" /> Certificate</dt>
                      <dd className="text-ink">{certificate.valid ? "Valid" : "Invalid"} · {certificate.issuer}</dd>
                    </div>
                    <div className="flex items-center justify-between rounded-lg border border-line bg-canvas/40 px-3 py-2 text-[11px]">
                      <dt className="flex items-center gap-1.5 text-muted"><CalendarClock className="h-3 w-3 text-warn" /> Issued</dt>
                      <dd className="tnum text-ink">{certificate.issuedDaysAgo} days ago</dd>
                    </div>
                    <div className="flex items-center justify-between rounded-lg border border-line bg-canvas/40 px-3 py-2 text-[11px]">
                      <dt className="flex items-center gap-1.5 text-muted"><Globe className="h-3 w-3 text-faint" /> Hosting</dt>
                      <dd className="text-ink">NL · AS49981 Bulletproof Hosting</dd>
                    </div>
                    <div className="flex items-center justify-between rounded-lg border border-line bg-canvas/40 px-3 py-2 text-[11px]">
                      <dt className="flex items-center gap-1.5 text-muted"><TriangleAlert className="h-3 w-3 text-warn" /> Reputation</dt>
                      <dd className="text-crit">Poor — flagged by 3 feeds</dd>
                    </div>
                  </dl>
                </SectionCard>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <SectionCard title="Domain similarity" subtitle="Closest trusted domain" icon={<ShieldCheck className="h-3.5 w-3.5" />}>
                  {result.lookalike_match ? (
                    <>
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-muted">Similarity to {result.lookalike_match.matched_trusted ?? "trusted domain"}</span>
                        <span className={cn("tnum font-semibold", result.lookalike_match.is_lookalike ? "text-crit" : "text-ok")}>
                          {Math.round(result.lookalike_match.similarity * 100)}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-ink/[0.05]">
                        <div
                          className={cn("h-full rounded-full", result.lookalike_match.is_lookalike ? "bg-crit" : "bg-ok")}
                          style={{ width: `${result.lookalike_match.similarity * 100}%` }}
                        />
                      </div>
                      <p className="mt-2 text-[11px] leading-relaxed text-muted">
                        {result.lookalike_match.reason ?? "No strong impersonation signal detected."}
                      </p>
                    </>
                  ) : (
                    <p className="text-[11px] text-muted">No trusted-domain comparison available.</p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {["Character substitution", "Hyphen insertion", "Suspicious TLD", "Unicode confusables"].map((t) => (
                      <Badge key={t} tone={result.risk_score >= 0.6 ? "crit" : "muted"}>{t}</Badge>
                    ))}
                  </div>
                </SectionCard>

                <SectionCard title="Detected indicators" subtitle="Why this page is suspicious" icon={<ShieldAlert className="h-3.5 w-3.5" />}>
                  <ul className="space-y-1.5">
                    {result.reasons.map((reason, i) => (
                      <li key={i} className="flex items-start gap-2 rounded-lg border border-warn/20 bg-warn/[0.05] px-3 py-2 text-[11px] leading-relaxed text-muted">
                        <CircleAlert className="mt-0.5 h-3 w-3 shrink-0 text-warn" /> {reason}
                      </li>
                    ))}
                    {result.reasons.length === 0 && (
                      <li className="flex items-start gap-2 rounded-lg border border-ok/20 bg-ok/[0.05] px-3 py-2 text-[11px] text-muted">
                        <CircleCheck className="mt-0.5 h-3 w-3 shrink-0 text-ok" /> No suspicious indicators detected.
                      </li>
                    )}
                  </ul>
                </SectionCard>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
