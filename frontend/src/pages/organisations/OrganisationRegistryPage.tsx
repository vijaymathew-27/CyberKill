import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  BadgeCheck,
  Building2,
  CalendarDays,
  Copy,
  Flag,
  Globe,
  Mail,
  Network,
  Search,
  ShieldCheck,
  ShieldQuestion,
  Siren,
} from "lucide-react";
import { PageHeader, SectionCard } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { Field, Input, SearchInput, Select, Textarea } from "../../components/ui/Field";
import { DemoNotice } from "../../components/ui/DemoNotice";
import { Modal } from "../../components/ui/Overlay";
import { EmptyState } from "../../components/ui/Feedback";
import { useToast } from "../../components/ui/Toast";
import { organisations } from "../../data/demo";
import { api, type OrgVerifyResult } from "../../services/intelligenceApi";
import { demoOrgVerify } from "../../services/demoResults";
import { cn, relativeTime } from "../../lib/utils";

type Coverage = "all" | "strict" | "high";

export function OrganisationRegistryPage() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const preset = params.get("org");
  const [selectedId, setSelectedId] = useState(
    preset && organisations.some((o) => o.id === preset) ? preset : organisations[0].id,
  );
  const [search, setSearch] = useState("");
  const [coverage, setCoverage] = useState<Coverage>("all");

  const [verifyDomain, setVerifyDomain] = useState("");
  const [verifyAsn, setVerifyAsn] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<OrgVerifyResult | null>(null);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportDomain, setReportDomain] = useState("");
  const [reportNote, setReportNote] = useState("");
  const [reportError, setReportError] = useState("");
  const [reported, setReported] = useState<Record<string, string[]>>({});

  const org = organisations.find((o) => o.id === selectedId) ?? organisations[0];

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return organisations.filter((o) => {
      if (coverage === "strict" && o.dmarcPolicy !== "reject") return false;
      if (coverage === "high" && o.matchConfidence < 0.95) return false;
      if (!q) return true;
      return [o.name, o.sector, ...o.officialDomains, ...o.authorisedAsns].join(" ").toLowerCase().includes(q);
    });
  }, [search, coverage]);

  const select = (id: string) => {
    setSelectedId(id);
    setVerifyResult(null);
    setVerifyDomain("");
    setVerifyAsn("");
    setParams({ org: id }, { replace: true });
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied to clipboard", text);
    } catch {
      toast.error("Clipboard unavailable", "Select and copy the value manually.");
    }
  };

  const verify = async () => {
    if (!verifyDomain.trim() && !verifyAsn.trim()) {
      toast.warning("Provide at least one value", "Enter a domain or ASN to compare.");
      return;
    }
    setVerifying(true);
    try {
      const res = await api.orgVerify(org.id, verifyDomain || undefined, verifyAsn || undefined);
      setVerifyResult(res);
      toast.success("Registry comparison complete", res.status.replace(/_/g, " "));
    } catch {
      const res = demoOrgVerify(org.id, verifyDomain || undefined, verifyAsn || undefined);
      setVerifyResult(res);
      toast.warning("Registry service offline — demo comparison", res.reasons[0]);
    } finally {
      setVerifying(false);
    }
  };

  const submitReport = () => {
    const domain = reportDomain.trim().toLowerCase();
    if (!domain || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) {
      setReportError("Enter a valid domain, e.g. hdfcbank-secure.in");
      return;
    }
    setReportError("");
    setReported((prev) => ({ ...prev, [org.id]: [...(prev[org.id] ?? []), domain] }));
    toast.success("Impersonation report filed", `${domain} added to registry review queue.`);
    setReportOpen(false);
    setReportDomain("");
    setReportNote("");
  };

  const strictCount = organisations.filter((o) => o.dmarcPolicy === "reject").length;
  const domainCount = organisations.reduce((sum, o) => sum + o.officialDomains.length, 0);
  const currentReports = reported[org.id] ?? [];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Investigation · Trust registry"
        title="Organisation Registry"
        subtitle="Verified infrastructure records used to distinguish genuine organisational contact from impersonation."
        meta={
          <>
            <Badge tone="ok" dot>{organisations.length} verified entities</Badge>
            <DemoNotice compact />
          </>
        }
        actions={
          <Button variant="primary" onClick={() => setReportOpen(true)}>
            <Flag className="h-3.5 w-3.5" /> Report impersonation
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Verified organisations", value: organisations.length, icon: ShieldCheck },
          { label: "Official domains", value: domainCount, icon: Globe },
          { label: "DMARC reject policy", value: strictCount, icon: BadgeCheck },
          { label: "Registry confidence", value: "94%", icon: ShieldQuestion },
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

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-4">
          <SectionCard title="Registry records" subtitle={`${visible.length} of ${organisations.length}`} icon={<Building2 className="h-3.5 w-3.5" />} bodyClassName="space-y-3">
            <SearchInput value={search} onChange={setSearch} placeholder="Search name, domain or ASN…" ariaLabel="Search registry" />
            <Select aria-label="Filter registry coverage" value={coverage} onChange={(e) => setCoverage(e.target.value as Coverage)}>
              <option value="all">All verified organisations</option>
              <option value="strict">DMARC reject only</option>
              <option value="high">Confidence ≥ 95%</option>
            </Select>
            <ul className="space-y-2">
              {visible.map((o) => {
                const active = o.id === org.id;
                return (
                  <li key={o.id}>
                    <button
                      onClick={() => select(o.id)}
                      className={cn(
                        "w-full cursor-pointer rounded-lg border px-3 py-2.5 text-left transition",
                        active
                          ? "border-cyan/40 bg-cyan/[0.06]"
                          : "border-line bg-canvas/40 hover:border-line-strong hover:bg-raised/60",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-ink">{o.name}</span>
                        <Badge tone={(o.matchConfidence >= 0.95 ? "ok" : o.matchConfidence >= 0.9 ? "cyan" : "warn")}>
                          {Math.round(o.matchConfidence * 100)}%
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-[10px] text-faint">{o.sector}</p>
                      <p className="mt-1 truncate font-mono text-[10px] text-muted">{o.officialDomains[0]}</p>
                    </button>
                  </li>
                );
              })}
            </ul>
            {visible.length === 0 && (
              <EmptyState icon={<Search className="h-5 w-5" />} title="No records match" description="Try a different name, domain or filter." />
            )}
          </SectionCard>
        </div>

        <div className="space-y-4 xl:col-span-8">
          <SectionCard
            title={org.name}
            subtitle={`${org.sector} · ${org.id}`}
            icon={<Building2 className="h-3.5 w-3.5" />}
            action={<Badge tone="ok" dot>VERIFIED INFRASTRUCTURE</Badge>}
          >
            <div className="flex flex-wrap items-center gap-4 border-b border-line pb-4">
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-xl border border-ok/25 bg-ok/10 text-ok">
                  <ShieldCheck className="h-6 w-6" />
                </span>
                <div>
                  <p className="text-[10px] tracking-wide text-faint uppercase">Match confidence</p>
                  <p className="tnum text-xl font-semibold text-ink">{Math.round(org.matchConfidence * 100)}%</p>
                </div>
              </div>
              <div className="h-8 w-px bg-line" aria-hidden />
              <div>
                <p className="flex items-center gap-1 text-[10px] tracking-wide text-faint uppercase"><CalendarDays className="h-3 w-3" /> Last verified</p>
                <p className="text-xs text-ink">{org.verifiedDate}</p>
              </div>
              <div>
                <p className="text-[10px] tracking-wide text-faint uppercase">DMARC policy</p>
                <Badge tone={org.dmarcPolicy === "reject" ? "ok" : org.dmarcPolicy === "quarantine" ? "warn" : "crit"}>
                  {org.dmarcPolicy.toUpperCase()}
                </Badge>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold tracking-wide text-faint uppercase">
                  <Globe className="h-3 w-3" /> Official domains
                </p>
                <ul className="space-y-1">
                  {org.officialDomains.map((d) => (
                    <li key={d} className="flex items-center justify-between gap-2 rounded-lg border border-line bg-canvas/40 px-3 py-1.5">
                      <span className="font-mono text-[10.5px] text-ink">{d}</span>
                      <button onClick={() => copy(d)} aria-label={`Copy domain ${d}`} className="cursor-pointer text-faint transition hover:text-cyan">
                        <Copy className="h-3 w-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold tracking-wide text-faint uppercase">
                  <Mail className="h-3 w-3" /> Mail infrastructure
                </p>
                <ul className="space-y-1">
                  {org.mailInfrastructure.map((m) => (
                    <li key={m} className="truncate rounded-lg border border-line bg-canvas/40 px-3 py-1.5 font-mono text-[10.5px] text-muted">{m}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold tracking-wide text-faint uppercase">
                  <Network className="h-3 w-3" /> IP ranges
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {org.ipRanges.map((ip) => (
                    <Badge key={ip} tone="neutral">{ip}</Badge>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold tracking-wide text-faint uppercase">
                  <Network className="h-3 w-3" /> Authorised ASNs
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {org.authorisedAsns.map((asn) => (
                    <Badge key={asn} tone="brand">{asn}</Badge>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-canvas/40 px-3 py-2.5">
              <div>
                <p className="text-[9.5px] tracking-wide text-faint uppercase">Fraud contact</p>
                <p className="font-mono text-[10.5px] text-ink">{org.contactEmail}</p>
              </div>
              <Button variant="secondary" size="sm" onClick={() => copy(org.contactEmail)}>
                <Copy className="h-3 w-3" /> Copy contact
              </Button>
            </div>
          </SectionCard>

          <SectionCard
            title="Verify observed infrastructure"
            subtitle="Compare an email domain or network origin against this record"
            icon={<ShieldQuestion className="h-3.5 w-3.5" />}
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Observed domain" htmlFor="org-verify-domain" hint="Domain from sender address or link">
                <Input id="org-verify-domain" value={verifyDomain} onChange={(e) => setVerifyDomain(e.target.value)} placeholder={org.officialDomains[0]} />
              </Field>
              <Field label="Observed ASN" htmlFor="org-verify-asn" hint="Network origin, if known">
                <Input id="org-verify-asn" value={verifyAsn} onChange={(e) => setVerifyAsn(e.target.value)} placeholder={org.authorisedAsns[0]} />
              </Field>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="text-[10px] text-faint">A mismatch is an inconsistency signal, not proof of fraud.</p>
              <Button variant="primary" size="sm" onClick={verify} loading={verifying}>
                <ShieldCheck className="h-3.5 w-3.5" /> Compare
              </Button>
            </div>

            {verifyResult && (
              <div
                className={cn(
                  "mt-3 rounded-lg border px-3 py-2.5",
                  verifyResult.status === "VERIFIED_MATCH" && "border-ok/30 bg-ok/[0.05]",
                  verifyResult.status === "MISMATCH" && "border-crit/30 bg-crit/[0.05]",
                  verifyResult.status === "PARTIAL_MATCH" && "border-warn/30 bg-warn/[0.05]",
                  verifyResult.status === "INSUFFICIENT_EVIDENCE" && "border-line bg-canvas/40",
                )}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={verifyResult.status === "VERIFIED_MATCH" ? "ok" : verifyResult.status === "MISMATCH" ? "crit" : "warn"}>
                    {verifyResult.status.replace(/_/g, " ")}
                  </Badge>
                  {verifyDomain && <span className="font-mono text-[10px] text-muted">{verifyDomain}</span>}
                  {verifyAsn && <span className="font-mono text-[10px] text-muted">{verifyAsn}</span>}
                </div>
                <ul className="mt-1.5 space-y-0.5">
                  {verifyResult.reasons.map((r, i) => (
                    <li key={i} className="text-[10.5px] text-muted">• {r}</li>
                  ))}
                </ul>
              </div>
            )}
          </SectionCard>

          {currentReports.length > 0 && (
            <SectionCard title="Impersonation reports" subtitle="Locally filed in this session" icon={<Siren className="h-3.5 w-3.5" />}>
              <ul className="space-y-1.5">
                {currentReports.map((d) => (
                  <li key={d} className="flex items-center justify-between gap-2 rounded-lg border border-crit/25 bg-crit/[0.04] px-3 py-2">
                    <span className="font-mono text-[10.5px] text-ink">{d}</span>
                    <Badge tone="warn">Under review</Badge>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[10px] text-faint">Filed {relativeTime(new Date().toISOString())} · demo session only</p>
            </SectionCard>
          )}
        </div>
      </div>

      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report an impersonation domain"
        description={`Linked to ${org.name} · ${org.id}`}
        size="md"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setReportOpen(false)}>Cancel</Button>
            <Button variant="primary" size="sm" onClick={submitReport}>
              <Flag className="h-3.5 w-3.5" /> File report
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Suspected impersonation domain" htmlFor="report-domain" error={reportError} required hint="Example: hdfcbank-secure.in">
            <Input id="report-domain" value={reportDomain} onChange={(e) => setReportDomain(e.target.value)} placeholder="domain.example" autoComplete="off" />
          </Field>
          <Field label="Context" htmlFor="report-note" hint="Where was this domain observed?">
            <Textarea id="report-note" value={reportNote} onChange={(e) => setReportNote(e.target.value)} placeholder="SMS link, email sender domain, customer report…" />
          </Field>
          <p className="rounded-lg border border-line bg-canvas/40 px-3 py-2 text-[10px] leading-relaxed text-faint">
            Reports are stored locally for this demo. In production, filings would route to the registry review queue
            and the organisation's published fraud contact.
          </p>
        </div>
      </Modal>
    </div>
  );
}
