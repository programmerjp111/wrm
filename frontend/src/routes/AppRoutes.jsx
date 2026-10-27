import { Routes, Route, Navigate } from 'react-router-dom';
<<<<<<< HEAD
=======
import { useAuth } from '../context/AuthContext';
>>>>>>> staging
import AdminLayout from '../layouts/AdminLayout';
import SignIn from '../pages/auth/SignIn';
import Dashboard from '../pages/dashboard/Dashboard';
import Workflow from '../pages/workflow/Workflow';
import WorkflowEditorProvider from '../pages/workflow/WorkflowEditorContext';
<<<<<<< HEAD
import WorkflowBoard from '../pages/workflow/WorkflowBoard';
import StageDetail from '../pages/workflow/StageDetail';
=======
import PhaseList from '../pages/workflow/phase/PhaseList';
import StageDetail from '../pages/workflow/stage/StageDetail';
>>>>>>> staging
import Tasks from '../pages/tasks/Tasks';
import Talents from '../pages/talent/Talents';
import TalentDetail from '../pages/talent/TalentDetail';
import Agents from '../pages/agents/Agents';
import Photographers from '../pages/photographers/Photographers';
<<<<<<< HEAD
import Resources from '../pages/resources/Resources';
=======
import PhotographerDetail from '../pages/photographers/PhotographerDetail';
import Documents from '../pages/resources/Documents';
>>>>>>> staging
import EmailTemplates from '../pages/emails/EmailTemplates';
import Messages from '../pages/messages/Messages';
import Announcements from '../pages/announcements/Announcements';
import Settings from '../pages/settings/Settings';
import MyProfile from '../pages/profile/MyProfile';

<<<<<<< HEAD
=======
function RequireAuth({ children }) {
  const { auth } = useAuth();
  return auth ? children : <Navigate to="/sign-in" replace />;
}

>>>>>>> staging
export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/sign-in" element={<SignIn />} />

<<<<<<< HEAD
      <Route path="/" element={<AdminLayout />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="workflow" element={<Workflow />} />
        <Route path="workflow/:workflowId" element={<WorkflowEditorProvider />}>
          <Route index element={<WorkflowBoard />} />
          <Route path="stage/:stageId" element={<StageDetail />} />
        </Route>
=======
      <Route path="/" element={<RequireAuth><AdminLayout /></RequireAuth>}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        
        <Route path="workflow" element={<Workflow />} />
        <Route path="workflow/:workflowId" element={<WorkflowEditorProvider />}>
          <Route index element={<PhaseList />} />
          <Route path="stage/:stageId" element={<StageDetail />} />
        </Route>

>>>>>>> staging
        <Route path="tasks" element={<Tasks />} />
        <Route path="talent" element={<Talents />} />
        <Route path="talent/:id" element={<TalentDetail />} />
        <Route path="agents" element={<Agents />} />
        <Route path="photographers" element={<Photographers />} />
<<<<<<< HEAD
        <Route path="documents" element={<Resources />} />
=======
        <Route path="photographers/:id" element={<PhotographerDetail />} />
        <Route path="documents" element={<Documents />} />
>>>>>>> staging
        <Route path="email-templates" element={<EmailTemplates />} />
        <Route path="messages" element={<Messages />} />
        <Route path="announcements" element={<Announcements />} />
        <Route path="settings" element={<Settings />} />
        <Route path="profile" element={<MyProfile />} />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
