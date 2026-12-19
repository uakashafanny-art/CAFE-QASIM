import React, { createContext, useCallback, useContext, useEffect, useReducer, useRef } from 'react';
import {
  CART_STORAGE_KEY,
  CART_SYNC_EVENT,
  MAX_CART_ITEM_QTY,
  loadSanitizedCart,
  reconcileCartWithCatalog,
  sanitizeCartItems,
  type CartItem,
} from '../lib/cartStorage';
import type { Deal, MenuItem } from '../types/db';

export type { CartItem };

interface CartState {
  items: CartItem[];
}

type CartAction =
  | { type: 'ADD'; payload: Omit<CartItem, 'key' | 'qty'> & { qty?: number } }
  | { type: 'SET_QTY'; key: string; qty: number }
  | { type: 'REMOVE'; key: string }
  | { type: 'CLEAR' }
  | { type: 'REPLACE'; items: CartItem[] };

function loadInitialCartState(): CartState {
  return { items: loadSanitizedCart() };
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
            i.key === key ? { ...i, qty: Math.min(MAX_CART_ITEM_QTY, i.qty + addQty) } : i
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
            qty: Math.min(MAX_CART_ITEM_QTY, addQty),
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
          i.key === action.key ? { ...i, qty: Math.min(MAX_CART_ITEM_QTY, action.qty) } : i
        ),
      };
    }
    case 'REMOVE':
      return { items: state.items.filter((i) => i.key !== action.key) };
    case 'CLEAR':
      return { items: [] };
    case 'REPLACE':
      return { items: action.items };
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
  syncCatalog: (menuItems: MenuItem[], deals: Deal[]) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, undefined, loadInitialCartState);
  const stateRef = useRef(state);
  const lastSerializedRef = useRef<string>(JSON.stringify(state));

  useEffect(() => {
    stateRef.current = state;
    const serialized = JSON.stringify(state);
    if (serialized === lastSerializedRef.current) return;
    lastSerializedRef.current = serialized;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, serialized);
      window.dispatchEvent(new CustomEvent(CART_SYNC_EVENT, { detail: state.items }));
    } catch {
      // ignore storage errors
    }
  }, [state]);

  // Cross-tab localStorage sync + visibility focus reconciliation
  useEffect(() => {
    const syncFromStorage = (rawValue: string | null) => {
      if (!rawValue) {
        const emptySerialized = JSON.stringify({ items: [] });
        if (lastSerializedRef.current !== emptySerialized) {
          lastSerializedRef.current = emptySerialized;
          dispatch({ type: 'REPLACE', items: [] });
        }
        return;
      }
      try {
        const parsed = JSON.parse(rawValue);
        const { items } = sanitizeCartItems(parsed);
        const nextSerialized = JSON.stringify({ items });
        if (nextSerialized !== lastSerializedRef.current) {
          lastSerializedRef.current = nextSerialized;
          dispatch({ type: 'REPLACE', items });
        }
      } catch {
        // ignore corrupt external write
      }
    };

    const onStorage = (e: StorageEvent) => {
      if (e.key === null) {
        syncFromStorage(null);
      } else if (e.key === CART_STORAGE_KEY) {
        syncFromStorage(e.newValue);
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        try {
          syncFromStorage(window.localStorage.getItem(CART_STORAGE_KEY));
        } catch {
          // ignore
        }
      }
    };

    window.addEventListener('storage', onStorage);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('storage', onStorage);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const syncCatalog = useCallback((menuItems: MenuItem[], deals: Deal[]) => {
    const { items, changed } = reconcileCartWithCatalog(
      stateRef.current.items,
      menuItems,
      deals
    );
    if (changed) {
      dispatch({ type: 'REPLACE', items });
    }
  }, []);

  const totalCount = state.items.reduce((sum, i) => sum + i.qty, 0);
  const subtotal = state.items.reduce((sum, i) => sum + i.rate * i.qty, 0);

  return (
    <CartContext.Provider
      value={{
        items: state.items,
        totalCount,
        subtotal,
        addItem: useCallback(
          (item, qty = 1) => dispatch({ type: 'ADD', payload: { ...item, qty } }),
          []
        ),
        setQty: useCallback((key, qty) => dispatch({ type: 'SET_QTY', key, qty }), []),
        removeItem: useCallback((key) => dispatch({ type: 'REMOVE', key }), []),
        clearCart: useCallback(() => dispatch({ type: 'CLEAR' }), []),
        syncCatalog,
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
