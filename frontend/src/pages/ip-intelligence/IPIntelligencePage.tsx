import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  Crosshair,
  Globe2,
  History,
  Info,
  MapPin,
  Network,
  ScanSearch,
  Server,
  ShieldAlert,
  ShieldCheck,
  Waypoints,
} from "lucide-react";
import { PageHeader, SectionCard } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { Field, Input, Select } from "../../components/ui/Field";
import { DemoNotice } from "../../components/ui/DemoNotice";
import { ScoreGauge } from "../../components/ui/ScoreGauge";
import { ProgressBar } from "../../components/ui/Feedback";
import { IpTopologyMap } from "../../components/visuals/IpTopologyMap";
import { useToast } from "../../components/ui/Toast";
import { api, type IpResult, type OrgVerifyResult } from "../../services/intelligenceApi";
import { demoIpResult, demoOrgVerify } from "../../services/demoResults";
import { organisations } from "../../data/demo";
import { cn } from "../../lib/utils";

const flagMeta = [
  { key: "is_vpn", label: "VPN" },
  { key: "is_proxy", label: "Proxy" },
  { key: "is_tor", label: "Tor" },
  { key: "is_datacenter", label: "Datacenter" },
] as const;

const orgStatusTone = (status: string) =>
  status === "VERIFIED_MATCH" ? "ok" : status === "MISMATCH" ? "crit" : status === "PARTIAL_MATCH" ? "warn" : "muted";

export function IPIntelligencePage() {
  const toast = useToast();
  const [ip, setIp] = useState("185.220.101.4");
  const [ipError, setIpError] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<IpResult>(() => demoIpResult("185.220.101.4"));
  const [source, setSource] = useState<"live" | "demo">("demo");

  const [orgId, setOrgId] = useState("hdfcbank");
  const [observedDomain, setObservedDomain] = useState("hdfcbank-secure.in");
  const [observedAsn, setObservedAsn] = useState("AS205100");
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<OrgVerifyResult>(() =>
    demoOrgVerify("hdfcbank", "hdfcbank-secure.in", "AS205100"),
  );

  const selectedOrg = useMemo(() => organisations.find((o) => o.id === orgId), [orgId]);

  const lookup = async () => {
    const candidate = ip.trim();
    if (!/^[0-9a-fA-F:.]+$/.test(candidate) || candidate.length < 3) {
      setIpError("Enter a valid IPv4 or IPv6 address.");
      return;
    }
    setIpError("");
    setLoading(true);
    try {
      const res = await api.ipAnalyze(candidate);
      setResult(res);
      setSource("live");
      toast.success("IP intelligence retrieved", `${res.ip_address} · risk ${res.risk_score.toFixed(2)}`);
    } catch {
      setResult(demoIpResult(candidate));
      setSource("demo");
      toast.warning("IP provider unreachable — demo intelligence shown", "Geolocation is approximate and never proof of identity.");
    } finally {
      setLoading(false);
    }
  };

  const verify = async () => {
    setVerifying(true);
    try {
      const res = await api.orgVerify(orgId, observedDomain, observedAsn);
      setVerifyResult(res);
      toast.success("Infrastructure comparison complete", res.status.replace(/_/g, " "));
    } catch {
      const demo = demoOrgVerify(orgId, observedDomain, observedAsn);
      setVerifyResult(demo);
      toast.warning("Registry service offline — demo comparison shown", demo.reasons[0]);
    } finally {
      setVerifying(false);
    }
  };

  const activeFlags = flagMeta.filter((f) => result[f.key]);
  const evidenceConfidence = Math.max(0.32, 0.9 - activeFlags.length * 0.15);
  const dnsRecords = [
    { type: "PTR", value: result.reverse_dns ?? "not disclosed", ttl: "3600" },
    { type: "A", value: result.ip_address, ttl: "300" },
    { type: "ASN", value: result.asn ?? "—", ttl: "registry" },
    { type: "NETNAME", value: result.org ?? "—", ttl: "registry" },
    { type: "COUNTRY", value: result.country ?? "—", ttl: "geoip" },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Intelligence · IP & Infrastructure"
        title="IP Intelligence"
        subtitle="Investigate IP addresses and compare observed infrastructure with verified organisation records."
        meta={
          <>
            <Badge tone={source === "live" ? "ok" : "warn"} dot>{source === "live" ? "Live provider" : "Demo provider"}</Badge>
            <DemoNotice compact />
          </>
        }
        actions={
          <Link to="/organisations">
            <Button variant="secondary">
              <Building2 className="h-3.5 w-3.5" /> Organisation registry
            </Button>
          </Link>
        }
      />

      <div className="flex items-start gap-2.5 rounded-lg border border-line bg-panel px-4 py-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan" />
        <p className="text-[11px] leading-relaxed text-muted">
          <span className="font-medium text-ink">Important distinction:</span> network ownership, approximate IP
          geolocation and actual organisational identity are different things. A geographical IP mismatch is not proof
          of fraud — it may reflect VPNs, cloud hosting or carrier routing.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-4">
          <SectionCard title="IP lookup" subtitle="IPv4 & IPv6 intelligence" icon={<Server className="h-3.5 w-3.5" />}>
            <Field label="IP address" htmlFor="ip-input" error={ipError} required hint="Supports IPv4 and IPv6. Private ranges are flagged.">
              <Input
                id="ip-input"
                value={ip}
                onChange={(e) => setIp(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && lookup()}
                placeholder="203.0.113.24"
                inputMode="text"
                autoComplete="off"
              />
            </Field>
            <Button variant="primary" className="mt-3 w-full" onClick={lookup} loading={loading}>
              <ScanSearch className="h-3.5 w-3.5" /> Analyse IP
            </Button>
            <div className="mt-3">
              <p className="mb-1.5 text-[10px] font-medium tracking-wide text-faint uppercase">Sample IPs (demo)</p>
              <div className="flex flex-wrap gap-1.5">
                {["185.220.101.4", "45.133.1.22", "142.250.190.46"].map((sample) => (
                  <button
                    key={sample}
                    onClick={() => setIp(sample)}
                    className="cursor-pointer rounded-md border border-line bg-canvas/60 px-2 py-1 font-mono text-[10px] text-muted transition hover:border-cyan/40 hover:text-cyan"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Analyst notes" subtitle="How to interpret IP evidence" icon={<Crosshair className="h-3.5 w-3.5" />}>
            <ul className="space-y-2 text-[11px] leading-relaxed text-muted">
              <li className="flex items-start gap-2"><CircleAlert className="mt-0.5 h-3 w-3 shrink-0 text-warn" /> VPN, proxy or Tor indicators raise risk but do not alone prove malicious intent.</li>
              <li className="flex items-start gap-2"><CircleAlert className="mt-0.5 h-3 w-3 shrink-0 text-warn" /> Datacenter hosting is common for legitimate cloud services and for fraud infrastructure.</li>
              <li className="flex items-start gap-2"><CircleCheck className="mt-0.5 h-3 w-3 shrink-0 text-ok" /> Corroborate IP indicators with authentication, device and payment telemetry.</li>
            </ul>
          </SectionCard>
        </div>

        <div className="xl:col-span-8">
          <SectionCard
            title="IP intelligence report"
            subtitle={result.ip_address}
            icon={<Globe2 className="h-3.5 w-3.5" />}
            action={<Badge tone={source === "live" ? "ok" : "warn"}>{source === "live" ? "LIVE" : "DEMO"}</Badge>}
          >
            <div className="grid grid-cols-1 gap-5 md:grid-cols-[auto_1fr]">
              <div className="flex flex-col items-center border-b border-line/60 pb-4 md:border-r md:border-b-0 md:pr-6 md:pb-0">
                <ScoreGauge score={result.risk_score} label="Threat reputation" size={168} />
                <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                  {activeFlags.length > 0 ? (
                    activeFlags.map((f) => <Badge key={f.key} tone="crit">{f.label}</Badge>)
                  ) : (
                    <Badge tone="ok">No anonymising flags</Badge>
                  )}
                </div>
              </div>
              <div className="space-y-3">
                <dl className="grid grid-cols-2 gap-2">
                  {[
                    { label: "Approximate location", value: result.country ?? "Unknown", icon: MapPin },
                    { label: "ASN", value: result.asn ?? "—", icon: Network },
                    { label: "Organisation / ISP", value: result.org ?? "—", icon: Building2 },
                    { label: "Reverse DNS", value: result.reverse_dns ?? "Not available", icon: Waypoints },
                    { label: "Address type", value: result.is_public ? "Public" : "Private / reserved", icon: Globe2 },
                    { label: "Provider", value: result.provider, icon: Server },
                  ].map((s) => {
                    const Icon = s.icon;
                    return (
                      <div key={s.label} className="rounded-lg border border-line bg-canvas/40 px-3 py-2">
                        <dt className="flex items-center gap-1 text-[9.5px] tracking-wide text-faint uppercase">
                          <Icon className="h-3 w-3" /> {s.label}
                        </dt>
                        <dd className="mt-0.5 truncate font-mono text-[10.5px] text-ink" title={s.value}>{s.value}</dd>
                      </div>
                    );
                  })}
                </dl>

                <div>
                  <p className="mb-1.5 text-[10px] font-semibold tracking-wide text-faint uppercase">Reputation signals</p>
                  <ul className="space-y-1.5">
                    {result.reasons.map((r, i) => (
                      <li key={i} className="flex items-start gap-2 rounded-lg border border-line bg-canvas/40 px-3 py-2 text-[11px] leading-relaxed text-muted">
                        <ShieldAlert className="mt-0.5 h-3 w-3 shrink-0 text-warn" /> {r}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </SectionCard>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <SectionCard
          className="xl:col-span-5"
          title="Network topology"
          subtitle="Observed endpoint relationships — synthetic"
          icon={<Network className="h-3.5 w-3.5" />}
          action={<Badge tone="cyan" dot>Demo graph</Badge>}
        >
          <IpTopologyMap
            ip={result.ip_address}
            asn={result.asn ?? "Unknown"}
            org={result.org ?? "Unknown"}
            country={result.country ?? "Unknown"}
            reverseDns={result.reverse_dns ?? "Not disclosed"}
            flags={activeFlags.map((f) => f.label)}
          />
        </SectionCard>

        <SectionCard
          className="xl:col-span-7"
          title="Passive DNS & technical metadata"
          subtitle="Resolution records and registry attributes from the demo provider"
          icon={<Server className="h-3.5 w-3.5" />}
          action={<Badge tone="neutral">SYNTHETIC</Badge>}
        >
          <div className="overflow-hidden rounded-lg border border-line">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-line bg-canvas/50">
                  {["Record", "Value", "TTL / source"].map((h) => (
                    <th key={h} className="px-3 py-1.5 text-[9px] font-semibold tracking-[0.1em] text-faint uppercase">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {dnsRecords.map((r) => (
                  <tr key={r.type} className="border-b border-line/50 last:border-0">
                    <td className="px-3 py-2 font-mono text-[10px] text-cyan">{r.type}</td>
                    <td className="px-3 py-2 font-mono text-[10px] text-ink">
                      <span className="line-clamp-1 break-all">{r.value}</span>
                    </td>
                    <td className="px-3 py-2 font-mono text-[9.5px] text-faint">{r.ttl}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div className="rounded-lg border border-line bg-canvas/40 px-3 py-2">
              <p className="text-[9px] tracking-wide text-faint uppercase">Evidence confidence</p>
              <p className="tnum mt-0.5 text-sm font-semibold text-ink">{(evidenceConfidence * 100).toFixed(0)}%</p>
              <ProgressBar value={evidenceConfidence} tone={evidenceConfidence >= 0.75 ? "cyan" : "warn"} className="mt-1.5" label="IP evidence confidence" />
            </div>
            <div className="rounded-lg border border-line bg-canvas/40 px-3 py-2">
              <p className="text-[9px] tracking-wide text-faint uppercase">First observed</p>
              <p className="mt-0.5 font-mono text-[11px] text-ink">2026-11-28 14:02Z</p>
              <p className="mt-0.5 text-[9px] text-faint">demo record</p>
            </div>
            <div className="rounded-lg border border-line bg-canvas/40 px-3 py-2">
              <p className="text-[9px] tracking-wide text-faint uppercase">Last observed</p>
              <p className="mt-0.5 font-mono text-[11px] text-ink">2026-12-04 09:41Z</p>
              <p className="mt-0.5 text-[9px] text-faint">demo record</p>
            </div>
          </div>

          <p className="mt-2.5 flex items-start gap-1.5 text-[9.5px] leading-relaxed text-faint">
            <Info className="mt-0.5 h-3 w-3 shrink-0" />
            Passive DNS and hosting metadata describe infrastructure, not the person or organisation operating it.
            Confidence reflects evidence completeness, not a fraud determination.
          </p>
        </SectionCard>
      </div>

      <SectionCard
        title="Organisation infrastructure verification"
        subtitle="Compare observed email or website infrastructure with a verified registry record"
        icon={<Building2 className="h-3.5 w-3.5" />}
        action={<Badge tone={orgStatusTone(verifyResult.status)}>{verifyResult.status.replace(/_/g, " ")}</Badge>}
      >
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div>
            <div className="space-y-3">
              <Field label="Organisation" htmlFor="org-select" required>
                <Select id="org-select" value={orgId} onChange={(e) => setOrgId(e.target.value)}>
                  {organisations.map((o) => (
                    <option key={o.id} value={o.id}>{o.name}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Observed domain" htmlFor="observed-domain" hint="Domain seen in the email sender or website">
                <Input id="observed-domain" value={observedDomain} onChange={(e) => setObservedDomain(e.target.value)} placeholder="hdfcbank.com" />
              </Field>
              <Field label="Observed ASN" htmlFor="observed-asn">
                <Input id="observed-asn" value={observedAsn} onChange={(e) => setObservedAsn(e.target.value)} placeholder="AS18207" />
              </Field>
              <Button variant="primary" className="w-full" onClick={verify} loading={verifying}>
                <ShieldCheck className="h-3.5 w-3.5" /> Compare infrastructure
              </Button>
            </div>
            {selectedOrg && (
              <div className="mt-4 rounded-lg border border-line bg-canvas/40 px-3 py-2.5">
                <p className="text-[10px] font-semibold tracking-wide text-faint uppercase">Registry snapshot</p>
                <p className="mt-1 text-[11px] text-ink">{selectedOrg.name} · {selectedOrg.sector}</p>
                <p className="mt-1 font-mono text-[10px] text-muted">{selectedOrg.officialDomains.join(" · ")}</p>
                <p className="mt-0.5 font-mono text-[10px] text-muted">{selectedOrg.authorisedAsns.join(" · ")} · DMARC {selectedOrg.dmarcPolicy}</p>
                <Link to={`/organisations?org=${selectedOrg.id}`} className="mt-2 inline-flex items-center gap-1 text-[10px] text-cyan hover:underline">
                  Open registry record <ChevronRight className="h-3 w-3" />
                </Link>
              </div>
            )}
          </div>

          <div
            className={cn(
              "rounded-xl border p-4",
              verifyResult.status === "VERIFIED_MATCH" && "border-ok/30 bg-ok/[0.05]",
              verifyResult.status === "MISMATCH" && "border-crit/30 bg-crit/[0.05]",
              verifyResult.status === "PARTIAL_MATCH" && "border-warn/30 bg-warn/[0.05]",
              verifyResult.status === "INSUFFICIENT_EVIDENCE" && "border-line bg-canvas/40",
            )}
          >
            <div className="flex items-center gap-2">
              {verifyResult.status === "VERIFIED_MATCH" ? (
                <CheckCircle2 className="h-4 w-4 text-ok" />
              ) : (
                <CircleAlert className={cn("h-4 w-4", verifyResult.status === "MISMATCH" ? "text-crit" : "text-warn")} />
              )}
              <p className="text-sm font-semibold text-ink">{verifyResult.status.replace(/_/g, " ")}</p>
            </div>
            <p className="mt-1 text-[11px] text-muted">{verifyResult.organisation_name ?? "Unknown organisation"}</p>

            <div className="mt-4 space-y-2">
              <ComparisonRow label="Observed domain" value={observedDomain || "—"} expected={selectedOrg?.officialDomains.join(", ") ?? "—"} />
              <ComparisonRow label="Observed ASN" value={observedAsn || "—"} expected={selectedOrg?.authorisedAsns.join(", ") ?? "—"} />
            </div>

            <div className="mt-4">
              <p className="mb-1.5 text-[10px] font-semibold tracking-wide text-faint uppercase">Evidence</p>
              <ul className="space-y-1">
                {verifyResult.reasons.map((r, i) => (
                  <li key={i} className="text-[11px] leading-relaxed text-muted">• {r}</li>
                ))}
              </ul>
            </div>

            <p className="mt-4 flex items-start gap-1.5 text-[10px] leading-relaxed text-faint">
              <Info className="mt-0.5 h-3 w-3 shrink-0" />
              A mismatch indicates infrastructure inconsistency — not necessarily fraud. Confirm through additional
              evidence before escalation.
            </p>
          </div>
        </div>
      </SectionCard>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Verified organisations", value: "6", icon: Building2 },
          { label: "Registry coverage", value: "94%", icon: ShieldCheck },
          { label: "IPs assessed (24h)", value: "17,630", icon: Server },
          { label: "Anonymising flags", value: "1,082", icon: History },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="glass-stat flex items-center gap-3 rounded-xl px-4 py-3">
              <span className="grid h-8 w-8 place-items-center rounded-lg border border-line bg-raised text-cyan">
                <Icon className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[10px] tracking-wide text-faint uppercase">{s.label}</p>
                <p className="tnum text-base font-semibold text-ink">{s.value}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ComparisonRow({ label, value, expected }: { label: string; value: string; expected: string }) {
  const match = expected.split(",").map((s) => s.trim().toLowerCase()).includes(value.trim().toLowerCase());
  return (
    <div className="rounded-lg border border-line/70 bg-panel/60 px-3 py-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[9.5px] tracking-wide text-faint uppercase">{label}</span>
        <span className={cn("text-[9px] font-semibold", match ? "text-ok" : "text-crit")}>{match ? "MATCH" : "NO MATCH"}</span>
      </div>
      <p className="mt-0.5 truncate font-mono text-[10.5px] text-ink" title={value}>{value}</p>
      <p className="truncate font-mono text-[9.5px] text-faint" title={expected}>Registry: {expected}</p>
    </div>
  );
}
