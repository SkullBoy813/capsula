import {
  createContext, useContext, useEffect, useMemo, useState,
} from 'react';
import { FREE_SHIPPING, SHIPPING } from '../../../shared/catalog.js';

const STORAGE_KEY = 'capsula_cart_v2';
const CartContext = createContext(null);

function readStoredCart() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readStoredCart);
  const [isCartOpen, setCartOpen] = useState(false);
  const [isCheckoutOpen, setCheckoutOpen] = useState(false);
  const [lastOrder, setLastOrder] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* localStorage cheio ou indisponível: o carrinho segue em memória */
    }
  }, [items]);

  const addItem = (item) => {
    setItems((prev) => [
      ...prev,
      { ...item, id: `i${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, qty: 1 },
    ]);
    setCartOpen(true);
  };

  const removeItem = (id) => setItems((prev) => prev.filter((item) => item.id !== id));

  const changeQty = (id, delta) => setItems((prev) => prev.map((item) => (
    item.id === id ? { ...item, qty: Math.max(1, item.qty + delta) } : item
  )));

  const clearCart = () => setItems([]);

  const openCheckout = () => {
    if (!items.length) return;
    setCartOpen(false);
    setCheckoutOpen(true);
  };

  const closeCheckout = () => {
    setCheckoutOpen(false);
    setLastOrder(null);
  };

  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const count = items.reduce((sum, item) => sum + item.qty, 0);
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING ? 0 : SHIPPING;
  const total = subtotal + shipping;

  const value = useMemo(() => ({
    items,
    count,
    subtotal,
    shipping,
    total,
    freeShipping: FREE_SHIPPING,
    isCartOpen,
    isCheckoutOpen,
    lastOrder,
    addItem,
    removeItem,
    changeQty,
    clearCart,
    openCart: () => setCartOpen(true),
    closeCart: () => setCartOpen(false),
    openCheckout,
    closeCheckout,
    setLastOrder,
  }), [items, count, subtotal, shipping, total, isCartOpen, isCheckoutOpen, lastOrder]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart precisa estar dentro de CartProvider');
  return context;
}
