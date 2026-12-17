import React, { createContext, useContext, useEffect, useReducer } from 'react';

export interface CartItem {
  key: string; // e.g., "item:1" or "deal:101"
  type: 'item' | 'deal';
  id: number;
  name: string;
  rate: number;
  image_url: string | null;
  qty: number;
}

interface CartState {
  items: CartItem[];
}

type CartAction =
  | { type: 'ADD'; payload: Omit<CartItem, 'key' | 'qty'> & { qty?: number } }
  | { type: 'SET_QTY'; key: string; qty: number }
  | { type: 'REMOVE'; key: string }
  | { type: 'CLEAR' };

const CART_STORAGE_KEY = 'cafe_qasim_cart_v1';

function loadInitialCart(): CartState {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return { items: [] };
    const parsed = JSON.parse(raw) as CartState;
    return Array.isArray(parsed?.items) ? parsed : { items: [] };
  } catch {
    return { items: [] };
  }
}

function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'ADD': {
      const key = `${action.payload.type}:${action.payload.id}`;
      const addQty = Math.max(1, action.payload.qty ?? 1);
      const existing = state.items.find((i) => i.key === key);
      if (existing) {
        return {
          items: state.items.map((i) =>
            i.key === key ? { ...i, qty: Math.min(20, i.qty + addQty) } : i
          ),
        };
      }
      return {
        items: [
          ...state.items,
          {
            key,
            type: action.payload.type,
            id: action.payload.id,
            name: action.payload.name,
            rate: action.payload.rate,
            image_url: action.payload.image_url,
            qty: Math.min(20, addQty),
          },
        ],
      };
    }
    case 'SET_QTY': {
      if (action.qty <= 0) {
        return { items: state.items.filter((i) => i.key !== action.key) };
      }
      return {
        items: state.items.map((i) =>
          i.key === action.key ? { ...i, qty: Math.min(20, action.qty) } : i
        ),
      };
    }
    case 'REMOVE':
      return { items: state.items.filter((i) => i.key !== action.key) };
    case 'CLEAR':
      return { items: [] };
    default:
      return state;
  }
}

interface CartContextValue {
  items: CartItem[];
  totalCount: number;
  subtotal: number;
  addItem: (item: Omit<CartItem, 'key' | 'qty'>, qty?: number) => void;
  setQty: (key: string, qty: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, undefined, loadInitialCart);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }, [state]);

  const totalCount = state.items.reduce((sum, i) => sum + i.qty, 0);
  const subtotal = state.items.reduce((sum, i) => sum + i.rate * i.qty, 0);

  return (
    <CartContext.Provider
      value={{
        items: state.items,
        totalCount,
        subtotal,
        addItem: (item, qty = 1) => dispatch({ type: 'ADD', payload: { ...item, qty } }),
        setQty: (key, qty) => dispatch({ type: 'SET_QTY', key, qty }),
        removeItem: (key) => dispatch({ type: 'REMOVE', key }),
        clearCart: () => dispatch({ type: 'CLEAR' }),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
