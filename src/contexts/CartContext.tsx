'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { CartItem } from '@/lib/types'

// Bumped from vietdeal_cart: deals now have tiers, so cart entries are
// keyed by tierId instead of dealId. An old cart under the previous key
// just never loads -- fine for ephemeral client-only state.
const STORAGE_KEY = 'vietdeal_cart_v2'

interface CartContextValue {
  items: CartItem[]
  addItem: (item: CartItem) => void
  removeItem: (tierId: string) => void
  setQuantity: (tierId: string, quantity: number) => void
  clear: () => void
  totalAmount: number
}

const CartContext = createContext<CartContextValue | undefined>(undefined)

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) setItems(JSON.parse(raw))
    } catch {
      // Ignore -- a private window or cleared storage just starts with an empty cart.
    }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      // Storage may be unavailable; the cart just won't persist across reloads.
    }
  }, [items, hydrated])

  const addItem = (item: CartItem) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.tierId === item.tierId)
      if (existing) {
        return prev.map((i) => (i.tierId === item.tierId ? { ...i, quantity: i.quantity + item.quantity } : i))
      }
      return [...prev, item]
    })
  }

  const removeItem = (tierId: string) => {
    setItems((prev) => prev.filter((i) => i.tierId !== tierId))
  }

  const setQuantity = (tierId: string, quantity: number) => {
    if (quantity <= 0) return removeItem(tierId)
    setItems((prev) => prev.map((i) => (i.tierId === tierId ? { ...i, quantity } : i)))
  }

  const clear = () => setItems([])

  const totalAmount = items.reduce((sum, i) => sum + i.dealPrice * i.quantity, 0)

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, setQuantity, clear, totalAmount }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within a CartProvider')
  return ctx
}
