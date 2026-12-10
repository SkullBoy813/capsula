import { useEffect } from 'react';
import { Route, Routes } from 'react-router-dom';
import { CartProvider } from './context/CartContext.jsx';
import { applyTheme } from './theme.js';
import CartDrawer from './components/CartDrawer.jsx';
import CheckoutModal from './components/CheckoutModal.jsx';
import Home from './pages/Home.jsx';
import Editor from './pages/Editor.jsx';
import Admin from './pages/Admin.jsx';

export default function App() {
  useEffect(() => {
    let alive = true;
    fetch('/api/config')
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => { if (alive && data?.theme) applyTheme(data.theme); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  return (
    <CartProvider>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/editor" element={<Editor />} />
        <Route path="/admin" element={<Admin />} />
      </Routes>
      <CartDrawer />
      <CheckoutModal />
    </CartProvider>
  );
}
