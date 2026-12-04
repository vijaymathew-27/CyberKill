import { Link, Route, Routes } from "react-router-dom";
import { Compass } from "lucide-react";
import { AppShell } from "./components/layout/AppShell";
import { CommandCentrePage } from "./pages/dashboard/CommandCentrePage";
import { BehaviourAnalysisPage } from "./pages/behaviour/BehaviourAnalysisPage";
import { KinesisGraphPage } from "./pages/graph/KinesisGraphPage";
import { CallerIntelligencePage } from "./pages/callers/CallerIntelligencePage";
import { EmailIntelligencePage } from "./pages/email/EmailIntelligencePage";
import { WebsiteIntelligencePage } from "./pages/websites/WebsiteIntelligencePage";
import { IPIntelligencePage } from "./pages/ip-intelligence/IPIntelligencePage";
import { DeviceIntelligencePage } from "./pages/devices/DeviceIntelligencePage";
import { InvestigationCentrePage } from "./pages/investigations/InvestigationCentrePage";
import { AlertsIncidentsPage } from "./pages/alerts/AlertsIncidentsPage";
import { OrganisationRegistryPage } from "./pages/organisations/OrganisationRegistryPage";
import { ReportsAnalyticsPage } from "./pages/reports/ReportsAnalyticsPage";
import { SettingsPage } from "./pages/settings/SettingsPage";
import { GlobalIntelligenceMapPage } from "./pages/map/GlobalIntelligenceMapPage";
import { SMSIntelligencePage } from "./pages/sms/SMSIntelligencePage";
import { SystemVisualization3DPage } from "./pages/visualization/SystemVisualization3DPage";
import { IntegrationsPage } from "./pages/integrations/IntegrationsPage";
import { LocationSharePage } from "./pages/location-share/LocationSharePage";
import { HowCyberKillWorksPage } from "./pages/how-it-works/HowCyberKillWorksPage";
import { LandingPage } from "./pages/landing/LandingPage";
import { LoginPage } from "./pages/auth/LoginPage";
import { RegisterPage } from "./pages/auth/RegisterPage";
import { ForgotPasswordPage } from "./pages/auth/ForgotPasswordPage";
import { Button } from "./components/ui/Button";

function NotFoundPage() {
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl border border-line bg-panel text-cyan">
        <Compass className="h-6 w-6" />
      </span>
      <p className="mt-4 font-mono text-xs text-faint">404 · ROUTE NOT FOUND</p>
      <h1 className="mt-1 text-xl font-semibold text-ink">This intelligence view does not exist</h1>
      <p className="mt-1 max-w-sm text-xs text-muted">
        The page may have moved. Return to the Command Centre to continue monitoring.
      </p>
      <Link to="/" className="mt-5">
        <Button variant="primary">Back to Command Centre</Button>
      </Link>
    </div>
  );
}

export function App() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<CommandCentrePage />} />
        <Route path="/behaviour" element={<BehaviourAnalysisPage />} />
        <Route path="/graph" element={<KinesisGraphPage />} />
        <Route path="/callers" element={<CallerIntelligencePage />} />
        <Route path="/email" element={<EmailIntelligencePage />} />
        <Route path="/websites" element={<WebsiteIntelligencePage />} />
        <Route path="/ip" element={<IPIntelligencePage />} />
        <Route path="/devices" element={<DeviceIntelligencePage />} />
        <Route path="/investigations" element={<InvestigationCentrePage />} />
        <Route path="/alerts" element={<AlertsIncidentsPage />} />
        <Route path="/organisations" element={<OrganisationRegistryPage />} />
        <Route path="/reports" element={<ReportsAnalyticsPage />} />
        <Route path="/map" element={<GlobalIntelligenceMapPage />} />
        <Route path="/sms" element={<SMSIntelligencePage />} />
        <Route path="/visualization-3d" element={<SystemVisualization3DPage />} />
        <Route path="/integrations" element={<IntegrationsPage />} />
        <Route path="/location-share" element={<LocationSharePage />} />
        <Route path="/share-location/:token" element={<LocationSharePage />} />
        <Route path="/how-it-works" element={<HowCyberKillWorksPage />} />
        <Route path="/welcome" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AppShell>
  );
}

export default App;
