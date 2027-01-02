import { useEffect } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { ProtectedRoute } from "../components/common/ProtectedRoute";
import { AuthProvider, useAuth } from "../contexts/AuthContext";
import { PreferencesProvider, usePreferences } from "../contexts/PreferencesContext";
import { AppLayout } from "../layouts/AppLayout";
import { PublicLayout } from "../layouts/PublicLayout";
import { LoginPage } from "../pages/auth/LoginPage";
import { RegisterPage } from "../pages/auth/RegisterPage";
import { VerifyOTPPage } from "../pages/auth/VerifyOTPPage";
import { AssistantPage } from "../pages/dashboard/AssistantPage";
import { ComparePage } from "../pages/dashboard/ComparePage";
import { DashboardPage } from "../pages/dashboard/DashboardPage";
import { DiscoverPage } from "../pages/dashboard/DiscoverPage";
import { FamilyPage } from "../pages/dashboard/FamilyPage";
import { FoodDetailsPage } from "../pages/dashboard/FoodDetailsPage";
import { GoalsPage } from "../pages/dashboard/GoalsPage";
import { GymPage } from "../pages/dashboard/GymPage";
import { HistoryPage } from "../pages/dashboard/HistoryPage";
import { IngredientDetectorPage } from "../pages/dashboard/IngredientDetectorPage";
import { OnboardingPage } from "../pages/dashboard/OnboardingPage";
import { ProfilePage } from "../pages/dashboard/ProfilePage";
import { RemindersPage } from "../pages/dashboard/RemindersPage";
import { ScannerPage } from "../pages/dashboard/ScannerPage";
import { ShoppingPage } from "../pages/dashboard/ShoppingPage";
import { TrackPage } from "../pages/dashboard/TrackPage";
import { DisclaimerPage } from "../pages/public/DisclaimerPage";
import { FaqPage } from "../pages/public/FaqPage";
import { FeaturesPage } from "../pages/public/FeaturesPage";
import { GuidelinesPage } from "../pages/public/GuidelinesPage";
import { LandingPage } from "../pages/public/LandingPage";
import { PrivacyPage } from "../pages/public/PrivacyPage";
import { TermsPage } from "../pages/public/TermsPage";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);
  return null;
}

function HomeOrLanding() {
  const { isAuthenticated, initializing } = useAuth();
  const { t } = usePreferences();

  if (initializing) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center text-sm text-slate-600 dark:text-slate-300">
        {t.auth.working}
      </div>
    );
  }

  return isAuthenticated ? (
    <Navigate to="/dashboard" replace />
  ) : (
    <LandingPage />
  );
}

export function App() {
  return (
    <PreferencesProvider>
      <AuthProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            {/* Public / logged-out shell */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomeOrLanding />} />
              <Route path="/features" element={<FeaturesPage />} />
              <Route path="/guidelines" element={<GuidelinesPage />} />
              <Route path="/faq" element={<FaqPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/disclaimer" element={<DisclaimerPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/verify-otp" element={<VerifyOTPPage />} />
            </Route>

            {/* Authenticated 6-section app shell (desktop sidebar + mobile bottom nav + AI pill) */}
            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/scanner" element={<ScannerPage />} />
              <Route path="/foods/:id" element={<FoodDetailsPage />} />
              <Route path="/track" element={<TrackPage />} />
              <Route path="/discover" element={<DiscoverPage />} />
              <Route path="/discover/compare" element={<ComparePage />} />
              <Route path="/discover/ingredients" element={<IngredientDetectorPage />} />
              <Route path="/discover/shopping" element={<ShoppingPage />} />
              <Route path="/assistant" element={<AssistantPage />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/goals" element={<GoalsPage />} />
              <Route path="/gym" element={<GymPage />} />
              <Route path="/family" element={<FamilyPage />} />
              <Route path="/onboarding" element={<OnboardingPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/reminders" element={<RemindersPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </PreferencesProvider>
  );
}
