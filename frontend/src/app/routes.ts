import { createBrowserRouter } from 'react-router';
import { Login } from './pages/Login';
import { SignUp } from './pages/SignUp';
import { ForgotPassword } from './pages/ForgotPassword';
import { Dashboard } from './pages/Dashboard';
import { ReportItem } from './pages/ReportItem';
import { Search } from './pages/Search';
import { ItemDetails } from './pages/ItemDetails';
import { AdminVerification } from './pages/AdminVerification';
import { Profile } from './pages/Profile';
import { Notifications } from './pages/Notifications';
import { DashboardLayout } from './components/layout/DashboardLayout';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: Login,
  },
  {
    path: '/signup',
    Component: SignUp,
  },
  {
    path: '/forgot-password',
    Component: ForgotPassword,
  },
  {
    path: '/',
    Component: DashboardLayout,
    children: [
      {
        path: 'home',
        Component: Dashboard,
      },
      {
        path: 'search',
        Component: Search,
      },
      {
        path: 'report',
        Component: ReportItem,
      },
      {
        path: 'item/:id',
        Component: ItemDetails,
      },
      {
        path: 'admin',
        Component: AdminVerification,
      },
      {
        path: 'profile',
        Component: Profile,
      },
      {
        path: 'notifications',
        Component: Notifications,
      },
    ],
  },
]);