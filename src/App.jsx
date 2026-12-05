import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import ErrorBoundary from './components/ui/ErrorBoundary';
import { Toaster } from 'sonner';
import { PageLoader } from './components/ui/Spinner';
import { ENABLE_MOCK } from './config';

// Tudo é carregado sob demanda: quem abre /policy ou um deep link não
// descarrega o painel nem o SDK do Firebase.
const AuthRoot = lazy(() => import('./auth/AdminRoot').then((m) => ({ default: m.AuthRoot })));
const AdminShell = lazy(() => import('./auth/AdminRoot').then((m) => ({ default: m.AdminShell })));
const LoginPage = lazy(() => import('./auth/LoginPage'));
const Dashboard = lazy(() => import('./components/Dashboard'));
const CreateChallengeForm = lazy(() => import('./components/CreateChallengeForm'));
const ChallengesList = lazy(() => import('./components/ChallengesList'));
const UsersList = lazy(() => import('./components/UsersList'));
const ModerationPanel = lazy(() => import('./components/ModerationPanel'));
const WinnersConfirmation = lazy(() => import('./components/WinnersConfirmation'));
const MockDataPanel = lazy(() => import('./components/MockDataPanel'));
const PrivacyPolicy = lazy(() => import('./public/PrivacyPolicy'));
const AccountDeletion = lazy(() => import('./public/AccountDeletion'));
const SharePage = lazy(() => import('./public/SharePage'));
const InvitePage = lazy(() => import('./public/InvitePage'));
const SponsorsPage = lazy(() => import('./components/SponsorsPage'));
const SponsorReport = lazy(() => import('./components/SponsorReport'));
const AuthAccountsPage = lazy(() => import('./components/AuthAccountsPage'));
const UserDetailPage = lazy(() => import('./components/users/UserDetailPage'));
const AuditLog = lazy(() => import('./components/AuditLog'));
const InviteCampaignsPage = lazy(() => import('./components/InviteCampaignsPage'));
const NotificationsPage = lazy(() => import('./components/NotificationsPage'));
const AdminBareShell = lazy(() => import('./auth/AdminRoot').then((m) => ({ default: m.AdminBareShell })));
const HomePage = lazy(() => import('./public/HomePage'));
const NotFoundPage = lazy(() => import('./public/NotFoundPage'));
const GeneralReportPage = lazy(() => import('./components/GeneralReportPage'));
const BrandReportPage = lazy(() => import('./components/BrandReportPage'));
const PrizeDeliveriesPage = lazy(() => import('./components/PrizeDeliveriesPage'));

export default function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
      <Suspense fallback={<PageLoader light />}>
        <Routes>
          {/* Públicas */}
          <Route path="/policy" element={<PrivacyPolicy />} />
          <Route path="/privacidade" element={<PrivacyPolicy />} />
          <Route path="/eliminar-conta" element={<AccountDeletion />} />
          <Route path="/entry/:challengeId/:entryId" element={<SharePage />} />
          <Route path="/challenge/:challengeId" element={<SharePage />} />
          <Route path="/invite/:code" element={<InvitePage />} />

          <Route element={<AuthRoot />}>
            <Route path="/login" element={<LoginPage />} />

            {/* Painel — exige sessão com custom claim admin */}
            <Route element={<AdminShell />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/cc" element={<CreateChallengeForm />} />
              <Route path="/cl" element={<ChallengesList />} />
              <Route path="/marcas" element={<SponsorsPage />} />
              <Route path="/marcas/:sponsorId" element={<SponsorReport />} />
              <Route path="/ul" element={<UsersList />} />
              <Route path="/ul/:uid" element={<UserDetailPage />} />
              <Route path="/contas" element={<AuthAccountsPage />} />
              <Route path="/auditoria" element={<AuditLog />} />
              <Route path="/convites" element={<InviteCampaignsPage />} />
              <Route path="/notificacoes" element={<NotificationsPage />} />
              <Route path="/wc" element={<WinnersConfirmation />} />
              <Route path="/premios" element={<PrizeDeliveriesPage />} />
              <Route path="/mc" element={<ModerationPanel />} />
              {ENABLE_MOCK && <Route path="/mock" element={<MockDataPanel />} />}
            </Route>

            {/* Relatórios em folhas A4, sem o menu do painel */}
            <Route element={<AdminBareShell />}>
              <Route path="/relatorio/:challengeId" element={<BrandReportPage />} />
              <Route path="/relatorio-geral" element={<GeneralReportPage />} />
            </Route>
          </Route>

          <Route path="/" element={<HomePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
      </ErrorBoundary>
      <Toaster theme="dark" position="top-right" richColors closeButton />
    </BrowserRouter>
  );
}
