// src/App.jsx (eller där du definierar Router)
import { Routes, Route } from 'react-router-dom'
import Login from './pages/Login'
import MyMemorials from './pages/MyMemorials'
import MemorialDetail from './pages/MemorialDetail'
import AddNewMemorial from './pages/AddNewMemorial'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      {/* <Route path="/" element={<MyMemorials />} /> */}
      <Route path="/mymemorials" element={<MyMemorials />} />
      <Route path="/addmemorial" element={<AddNewMemorial />} />
      <Route path="/memorial/:slug" element={<MemorialDetail />} />
      {/* <Route path="/memorial/preview" element={<MemorialDetail preview />} /> */}
    </Routes>
  )
}
