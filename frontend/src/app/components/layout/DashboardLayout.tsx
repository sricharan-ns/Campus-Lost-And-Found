import { Outlet } from 'react-router';
import { Sidebar } from './Sidebar';
import { ProtectedRoute } from '../ProtectedRoute';

export function DashboardLayout() {
  return (
    <ProtectedRoute>
      <div className="flex h-screen bg-gray-50">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Outlet />
        </div>
      </div>
    </ProtectedRoute>
  );
}
