import { Routes, Route, Navigate } from 'react-router-dom';

import Login from './pages/Login';
import MyMemorials from './pages/MyMemorials';
import MemorialDetail from './pages/MemorialDetail';
import AddNewMemorial from './pages/AddNewMemorial';
import EditMemorial from './pages/EditMemorial';
import PrivateRoute from './components/PrivateRoute';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route
        path="/mymemorials"
        element={
          <PrivateRoute>
            <MyMemorials />
          </PrivateRoute>
        }
      />

      <Route
        path="/addmemorial"
        element={
          <PrivateRoute>
            <AddNewMemorial />
          </PrivateRoute>
        }
      />

      <Route
        path="/memorial/:slug"
        element={
          <PrivateRoute>
            <MemorialDetail />
          </PrivateRoute>
        }
      />

      <Route
        path="/memorial/:slug/edit"
        element={
          <PrivateRoute>
            <EditMemorial />
          </PrivateRoute>
        }
      />

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}