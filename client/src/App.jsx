// src/App.jsx (eller där du definierar Router)
import { Routes, Route } from 'react-router-dom'
import Login from './pages/Login'
import MyMemorials from './pages/MyMemorials'
import MemorialDetail from './pages/MemorialDetail'
import AddNewMemorial from './pages/AddNewMemorial'
import RequireAuth from './components/RequireAuth'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
       <Route
          path="/mymemorials"
          element={<RequireAuth><MyMemorials /></RequireAuth>}
        />
        <Route
          path="/addmemorial"
          element={<RequireAuth><AddNewMemorial /></RequireAuth>}
        />
        <Route
          path="/memorial/:slug"
          element={<RequireAuth><MemorialDetail /></RequireAuth>}
        />
        <Route path="*" element={<Login />} />
      {/* <Route path="/memorial/preview" element={<MemorialDetail preview />} /> */}
    </Routes>
  )
}
