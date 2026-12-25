import { Routes, Route, Navigate } from 'react-router-dom';

// â”€â”€â”€ Layouts â”€â”€â”€
import PublicLayout from '../layouts/PublicLayout';
import TouristLayout from '../layouts/TouristLayout';
import AdminLayout from '../layouts/AdminLayout';

// â”€â”€â”€ Protected Route Wrapper â”€â”€â”€
import ProtectedRoute from '../components/ProtectedRoute';

// â”€â”€â”€ Public Pages â”€â”€â”€
import HomePage from '../pages/feature1/HomePage';
import AboutPage from '../pages/feature1/AboutPage';
import LoginPage from '../pages/feature1/LoginPage';
import RegisterPage from '../pages/feature1/RegisterPage';
import VerifyEmailPage from '../pages/feature1/VerifyEmailPage';
import ForgotPasswordPage from '../pages/feature1/ForgotPasswordPage';
import NotFoundPage from '../pages/feature1/NotFoundPage';
import ResetPasswordPage from '../pages/feature1/ResetPasswordPage';
// â”€â”€â”€ Tourist Pages â”€â”€â”€
import DashboardPage from '../pages/feature2/DashboardPage';
import DestinationsPage from '../pages/feature3/DestinationsPage';
import SearchPage from '../pages/feature2/SearchPage';
import CategoriesPage from '../pages/feature2/CategoriesPage';
import DestinationDetailPage from '../pages/feature3/DestinationDetailPage';
import ActivitiesPage from '../pages/feature3/ActivitiesPage';
import EnvironmentalDataPage from '../pages/feature5/EnvironmentalDataPage';
import ChatHistoryPage from '../pages/feature2/ChatHistoryPage';
import ActivityHistoryPage from '../pages/feature2/ActivityHistoryPage';
import RecommendationsPage from '../pages/feature2/RecommendationsPage';
import FavouritesPage from '../pages/feature2/FavouritesPage';
import ReviewsPage from '../pages/feature2/ReviewsPage';
import CampaignsPage from '../pages/feature4/CampaignsPage';
import CampaignDetailPage from '../pages/feature4/CampaignDetailPage';
import VolunteerRegistrationPage from '../pages/feature4/VolunteerRegistrationPage';
import DonationRequestPage from '../pages/feature4/DonationRequestPage';
import MyRequestsPage from '../pages/feature4/MyRequestsPage';
import GuidesPage from '../pages/feature3/GuidesPage';
import GuideDetailPage from '../pages/feature3/GuideDetailPage';
import ProfilePage from '../pages/feature2/ProfilePage';
import NotificationsPage from '../pages/feature2/NotificationsPage';
import StaysPage from '../pages/feature4/StaysPage';
import StayDetailPage from '../pages/feature4/StayDetailPage';

// â”€â”€â”€ Admin Pages â”€â”€â”€
import AdminLoginPage from '../pages/feature1/AdminLoginPage';
import AdminDashboardPage from '../pages/feature5/AdminDashboardPage';
import ManageDestinationsPage from '../pages/feature3/ManageDestinationsPage';
import AddDestinationPage from '../pages/feature3/AddDestinationPage';
import ManageCategoriesPage from '../pages/feature3/ManageCategoriesPage';
import ManageGuidesPage from '../pages/feature3/ManageGuidesPage';
import ManageUsersPage from '../pages/feature5/ManageUsersPage';
import ManageCampaignsPage from '../pages/feature4/ManageCampaignsPage';
import ModerationPage from '../pages/feature5/ModerationPage';
import AnalyticsPage from '../pages/feature5/AnalyticsPage';
import ExportPage from '../pages/feature5/ExportPage';
import ManageStaysPage from '../pages/feature4/ManageStaysPage';
import ManageConservationAlertsPage from '../pages/feature5/ManageConservationAlertsPage';
import ConservationAlertsPage from '../pages/feature5/ConservationAlertsPage';
import ManageCampaignRequestsPage from '../pages/feature4/ManageCampaignRequestsPage';

// â”€â”€â”€ Manager Pages â”€â”€â”€
import ManagerDashboardPage from '../pages/feature5/ManagerDashboardPage';
import HealthPage from '../pages/feature5/HealthPage';
import IntegrationsPage from '../pages/feature5/IntegrationsPage';
import SettingsPage from '../pages/feature5/SettingsPage';
import ManagerAnalyticsPage from '../pages/feature5/ManagerAnalyticsPage';

// â”€â”€â”€ Support Pages â”€â”€â”€
import HelpPage from '../pages/feature1/HelpPage';
import SupportPage from '../pages/feature1/SupportPage';

/**
 * AppRoutes â€” Central route configuration for EcoLanka.
 *
 * Route hierarchy:
 * 1. Public routes (PublicLayout) â€” accessible to everyone
 * 2. Tourist routes (TouristLayout + ProtectedRoute) â€” requires 'tourist' role
 * 3. Admin routes (AdminLayout + ProtectedRoute) â€” requires 'admin' role
 * 4. Manager routes (AdminLayout + ProtectedRoute) â€” requires 'manager' role
 * 5. Support routes (PublicLayout) â€” accessible to everyone
 * 6. Catch-all â†’ 404
 */
export default function AppRoutes() {
  return (
    <Routes>
      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          ðŸŒ PUBLIC ROUTES â€” No authentication required
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="verify-email" element={<VerifyEmailPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        {/* Support pages share the public layout */}
        <Route path="help" element={<HelpPage />} />
        <Route path="support" element={<SupportPage />} />

        {/* 404 â€” explicit path and catch-all */}
        <Route path="error/404" element={<NotFoundPage />} />
      </Route>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          ðŸ§³ TOURIST ROUTES â€” Requires 'tourist' authentication
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <Route
        element={
          <ProtectedRoute requiredRole="tourist">
            <TouristLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="destinations" element={<DestinationsPage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="destinations/:id" element={<DestinationDetailPage />} />
        <Route path="destinations/:id/activities" element={<ActivitiesPage />} />
        <Route path="environmental-data" element={<EnvironmentalDataPage />} />
        <Route path="conservation-alerts" element={<ConservationAlertsPage />} />
        <Route path="chat-history" element={<ChatHistoryPage />} />
        <Route path="activity-history" element={<ActivityHistoryPage />} />
        <Route path="recommendations" element={<RecommendationsPage />} />
        <Route path="favourites" element={<FavouritesPage />} />
        <Route path="reviews" element={<ReviewsPage />} />
        <Route path="campaigns" element={<CampaignsPage />} />
        <Route path="campaigns/:id" element={<CampaignDetailPage />} />
        <Route path="volunteer-registration" element={<VolunteerRegistrationPage />} />
        <Route path="donation-request" element={<DonationRequestPage />} />
        <Route path="my-requests" element={<MyRequestsPage />} />
        <Route path="guides" element={<GuidesPage />} />
        <Route path="guides/:id" element={<GuideDetailPage />} /><Route path="profile" element={<ProfilePage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="stays" element={<StaysPage />} />
        <Route path="stays/:id" element={<StayDetailPage />} />
      </Route>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          ðŸ› ï¸ ADMIN ROUTES â€” Requires 'admin' authentication
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <Route path="admin/login" element={<AdminLoginPage />} />
      <Route
        element={
          <ProtectedRoute requiredRole="admin">
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route path="admin" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="admin/dashboard" element={<AdminDashboardPage />} />
        <Route path="admin/profile" element={<ProfilePage />} />
        <Route path="admin/manage-destinations" element={<ManageDestinationsPage />} />
        <Route path="admin/manage-destinations/add" element={<AddDestinationPage />} />
        <Route path="admin/manage-categories" element={<ManageCategoriesPage />} />
        <Route path="admin/manage-guides" element={<ManageGuidesPage />} />
        <Route path="admin/manage-users" element={<ManageUsersPage />} />
        <Route path="admin/manage-campaigns" element={<ManageCampaignsPage />} />
        <Route path="admin/moderation" element={<ModerationPage />} />
        <Route path="admin/analytics" element={<AnalyticsPage />} />
        <Route path="admin/export" element={<ExportPage />} />
        <Route path="admin/manage-stays" element={<ManageStaysPage />} />
        <Route path="admin/conservation-alerts" element={<ManageConservationAlertsPage />} />
        <Route path="admin/requests" element={<ManageCampaignRequestsPage />} />
        <Route path="admin/settings" element={<SettingsPage />} />
        <Route path="admin/integrations" element={<IntegrationsPage />} />
      </Route>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          âš™ï¸ MANAGER ROUTES â€” Requires 'manager' authentication
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <Route
        element={
          <ProtectedRoute requiredRole="manager">
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route path="manager" element={<Navigate to="/manager/dashboard" replace />} />
        <Route path="manager/dashboard" element={<ManagerDashboardPage />} />
        <Route path="manager/profile" element={<ProfilePage />} />
        <Route path="manager/health" element={<HealthPage />} />
        <Route path="manager/integrations" element={<IntegrationsPage />} />
        <Route path="manager/settings" element={<SettingsPage />} />
        <Route path="manager/analytics" element={<ManagerAnalyticsPage />} />
        <Route path="manager/requests" element={<ManageCampaignRequestsPage />} />
      </Route>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          ðŸš« CATCH-ALL â€” 404 Not Found
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}











