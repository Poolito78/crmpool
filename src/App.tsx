import { Component, lazy, Suspense, type ReactNode } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// Signatures d'un mélange d'anciens/nouveaux chunks après déploiement (cache PWA).
function isStaleChunkError(msg: string) {
  return /before initialization|reading 'default'|Failed to fetch dynamically imported module|error loading dynamically imported module|Unexpected token '<'/.test(msg);
}

// Purge le service worker + tous les caches puis recharge depuis le réseau.
// Indispensable : un ancien SW (sans skipWaiting) garde le contrôle tant que des
// onglets sont ouverts et continue de servir d'anciens chunks → un simple reload()
// ne suffit pas, il faut le désinscrire.
async function purgeAndReload() {
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map(r => r.unregister()));
    }
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map(k => caches.delete(k)));
    }
  } catch { /* ignore */ }
  window.location.reload();
}

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidCatch(error: Error) {
    // 1re occurrence d'une erreur de chunk périmé → purge SW + caches puis recharge.
    // Si ça se reproduit après (garde-fou déjà posé), c'est un vrai bug → on affiche l'erreur.
    if (isStaleChunkError(error?.message || '')) {
      try {
        if (sessionStorage.getItem('chunk-reload') !== '1') {
          sessionStorage.setItem('chunk-reload', '1');
          purgeAndReload();
        }
      } catch { /* ignore */ }
    }
  }
  render() {
    if (this.state.error) {
      const err = this.state.error as Error;
      // Chunk périmé, 1re fois → message neutre le temps de la purge + rechargement.
      const alreadyTried = (() => { try { return sessionStorage.getItem('chunk-reload') === '1'; } catch { return false; } })();
      if (isStaleChunkError(err.message || '') && !alreadyTried) {
        return (
          <div style={{ padding: 32, fontFamily: 'system-ui, sans-serif', textAlign: 'center', color: '#555' }}>
            Mise à jour de l'application en cours…
            <div style={{ marginTop: 16 }}>
              {/* autoFocus : Entrée recharge, il n'y a rien d'autre à saisir sur cet écran. */}
              <button
                autoFocus
                onClick={() => { try { sessionStorage.removeItem('chunk-reload'); } catch { /* ignore */ } purgeAndReload(); }}
                style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #ccc', background: '#fff', cursor: 'pointer' }}
              >
                Recharger maintenant
              </button>
            </div>
          </div>
        );
      }
      return (
        <div style={{ padding: 32, fontFamily: 'monospace', background: '#fee', border: '2px solid red', margin: 16, borderRadius: 8 }}>
          <h2 style={{ color: 'red' }}>Erreur React</h2>
          <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{err.message}</pre>
          <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all', fontSize: 11, color: '#555' }}>{err.stack}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { StoreProvider } from "@/lib/StoreContext";
import { SocietesProvider } from "@/hooks/useSocietes";
import { AuthProvider, useCurrentUser } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import CRMLayout from "@/components/CRMLayout";
// Auth/Reset chargés en statique (écrans d'entrée, requis immédiatement)
import Auth from "@/pages/Auth";
import ResetPassword from "@/pages/ResetPassword";
// Pages applicatives chargées à la demande (code-splitting → bundle initial allégé)
const Dashboard = lazy(() => import("@/pages/Dashboard"));
const Clients = lazy(() => import("@/pages/Clients"));
const Produits = lazy(() => import("@/pages/Produits"));
const Fournisseurs = lazy(() => import("@/pages/Fournisseurs"));
const DevisFournisseurs = lazy(() => import("@/pages/DevisFournisseurs"));
const Stock = lazy(() => import("@/pages/Stock"));
const Commandes = lazy(() => import("@/pages/Commandes"));
const CommandesClient = lazy(() => import("@/pages/CommandesClient"));
const Devis = lazy(() => import("@/pages/Devis"));
const CalculateurUPS = lazy(() => import("@/pages/CalculateurUPS"));
const CalculSurfacePochoirs = lazy(() => import("@/pages/CalculSurfacePochoirs"));
const PochoirsAlu = lazy(() => import("@/pages/PochoirsAlu"));
const CalculateurFlowfast = lazy(() => import("@/pages/CalculateurFlowfast"));
const GED = lazy(() => import("@/pages/GED"));
const FacturesClient = lazy(() => import("@/pages/FacturesClient"));
const FacturesFournisseur = lazy(() => import("@/pages/FacturesFournisseur"));
const CRM = lazy(() => import("@/pages/CRM"));
const StatsVariantes = lazy(() => import("@/pages/StatsVariantes"));
const VeilleConcurrence = lazy(() => import("@/pages/VeilleConcurrence"));
const Parametres = lazy(() => import("@/pages/Parametres"));
const NotFound = lazy(() => import("./pages/NotFound"));
// Fiche produit publique : ouverte depuis un lien de mail, par quelqu'un qui
// n'a pas de compte. Elle doit donc être servie AVANT toute garde de session.
const FichePublique = lazy(() => import("@/pages/FichePublique"));
// Tarif en ligne ISOFLOOR : le client s'y connecte par le mot de passe du
// tarif (fonction `tarif-catalogue`), sans compte MonCRM.
const TarifEnLigne = lazy(() => import("@/pages/TarifEnLigne"));

const queryClient = new QueryClient();

function AppRoutes() {
  const { session, loading, authEvent, active, canCrm, canAchat } = useCurrentUser();
  const { pathname } = useLocation();

  // ── Fiche produit publique ────────────────────────────────────────────────
  // Sortie de route délibérée, placée avant TOUTE garde (chargement, session,
  // compte actif) : le destinataire d'un devis n'a pas de compte, et un lien
  // de mail qui atterrit sur l'écran de connexion est un lien mort. La page ne
  // lit qu'une fonction Postgres ouverte à `anon`, sans prix.
  if (pathname === '/tarif') {
    return (
      <Suspense fallback={
        <div className="min-h-screen flex items-center justify-center bg-white">
          <div className="animate-spin w-8 h-8 border-4 border-[#FF2E17] border-t-transparent rounded-full" />
        </div>
      }>
        <Routes>
          <Route path="/tarif" element={<TarifEnLigne />} />
        </Routes>
      </Suspense>
    );
  }

  if (pathname.startsWith('/p/')) {
    return (
      <Suspense fallback={
        <div className="min-h-screen flex items-center justify-center bg-white">
          <div className="animate-spin w-8 h-8 border-4 border-[#FF2E17] border-t-transparent rounded-full" />
        </div>
      }>
        <Routes>
          <Route path="/p/:id" element={<FichePublique />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  // Password recovery flow — show reset form regardless of session state
  if (authEvent === 'PASSWORD_RECOVERY') {
    return (
      <Routes>
        <Route path="*" element={<ResetPassword />} />
      </Routes>
    );
  }

  if (!session) {
    return (
      <Routes>
        <Route path="/auth" element={<Auth />} />
        <Route path="*" element={<Navigate to="/auth" replace />} />
      </Routes>
    );
  }

  // Vérification de l'accès en cours
  if (active === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  // Compte inactif → accès totalement refusé
  if (!active) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background gap-4 text-center px-4">
        <div className="text-5xl">🔒</div>
        <h1 className="text-xl font-semibold">Accès refusé</h1>
        <p className="text-muted-foreground max-w-sm">
          Votre compte n'a pas accès à cette application. Contactez un administrateur pour obtenir les droits CRM.
        </p>
        <button
          onClick={() => supabase.auth.signOut()}
          className="mt-2 text-sm text-primary underline underline-offset-4"
        >
          Se déconnecter
        </button>
      </div>
    );
  }

  return (
    <SocietesProvider>
    <StoreProvider>
      <Suspense fallback={
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
        </div>
      }>
        {/* Chaque onglet de la coquille rend ces routes à sa propre adresse
            (`lib/onglets.ts`) : la coquille n'est plus une route parente. */}
        <Routes>
          <Route path="/auth" element={<Navigate to="/" replace />} />
          <Route path="*" element={<CRMLayout pages={<>
            <Route path="/" element={<Dashboard />} />
            <Route path="/clients" element={<Clients />} />
            <Route path="/produits" element={<Produits />} />
            <Route path="/fournisseurs" element={canAchat ? <Fournisseurs /> : <Navigate to="/" replace />} />
            <Route path="/devis-fournisseurs" element={canAchat ? <DevisFournisseurs /> : <Navigate to="/" replace />} />
            <Route path="/stock" element={<Stock />} />
            <Route path="/devis" element={<Devis />} />
            <Route path="/commandes" element={canAchat ? <Commandes /> : <Navigate to="/" replace />} />
            <Route path="/commandes-client" element={<CommandesClient />} />
            <Route path="/calculateur-ups" element={<CalculateurUPS />} />
            <Route path="/surface-pochoirs" element={<CalculSurfacePochoirs />} />
            <Route path="/pochoirs-alu" element={<PochoirsAlu />} />
            <Route path="/calculateur-flowfast" element={<CalculateurFlowfast />} />
            <Route path="/ged" element={<GED />} />
            <Route path="/factures-client" element={<FacturesClient />} />
            <Route path="/factures-fournisseur" element={canAchat ? <FacturesFournisseur /> : <Navigate to="/" replace />} />
            <Route path="/crm" element={canCrm ? <CRM /> : <Navigate to="/" replace />} />
            <Route path="/stats-variantes" element={<StatsVariantes />} />
            <Route path="/veille-concurrence" element={<VeilleConcurrence />} />
            <Route path="/parametres" element={<Parametres />} />
            <Route path="*" element={<NotFound />} />
          </>} />} />
        </Routes>
      </Suspense>
    </StoreProvider>
    </SocietesProvider>
  );
}

const App = () => (
  <ErrorBoundary>
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
