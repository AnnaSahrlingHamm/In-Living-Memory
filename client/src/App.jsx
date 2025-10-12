// src/App.jsx
import { Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import MyMemorials from './pages/MyMemorials'
import MemorialDetail from './pages/MemorialDetail'
import AddNewMemorial from './pages/AddNewMemorial'
import PrivateRoute from './components/PrivateRoute'
import EditMemorial from './pages/EditMemorial';

export default function App() {
  console.log("[App] render");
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
  )
}
