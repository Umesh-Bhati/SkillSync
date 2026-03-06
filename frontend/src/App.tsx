import { Routes, Route, Navigate } from 'react-router-dom';
import AppPage from './pages/AppPage';
import TrendingAILandingPage from './pages/TrendingAILandingPage';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';
import AtsResumePage from './pages/AtsResumePage';
import ResumeBuilderPage from './pages/ResumeBuilderPage';
import DashboardLayout from './components/DashboardLayout';
import DashboardPage from './pages/DashboardPage';
import JobSearchPage from './pages/JobSearchPage';
import JobDetailPage from './pages/JobDetailPage';
import ApplicationsPage from './pages/ApplicationsPage';
import InterviewsPage from './pages/InterviewsPage';
import InterviewSessionPage from './pages/InterviewSessionPage';
import ProfilePage from './pages/ProfilePage';

function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<TrendingAILandingPage />} />
      <Route path="/ats-resume" element={<AtsResumePage />} />
      <Route path="/resume-builder" element={<ResumeBuilderPage />} />
      <Route path="/app" element={<AppPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Dashboard Routes (with sidebar layout) */}
      <Route path="/dashboard" element={<DashboardLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="jobs" element={<JobSearchPage />} />
        <Route path="jobs/:jobId" element={<JobDetailPage />} />
        <Route path="applications" element={<ApplicationsPage />} />
        <Route path="interviews" element={<InterviewsPage />} />
        <Route path="interviews/:sessionId" element={<InterviewSessionPage />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
