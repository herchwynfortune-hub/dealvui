'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { CartItem } from '@/lib/types'

const STORAGE_KEY = 'vietdeal_cart'

interface CartContextValue {
  items: CartItem[]
  addItem: (item: CartItem) => void
  removeItem: (dealId: string) => void
  setQuantity: (dealId: string, quantity: number) => void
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
      const existing = prev.find((i) => i.dealId === item.dealId)
      if (existing) {
        return prev.map((i) => (i.dealId === item.dealId ? { ...i, quantity: i.quantity + item.quantity } : i))
      }
      return [...prev, item]
    })
  }

  const removeItem = (dealId: string) => {
    setItems((prev) => prev.filter((i) => i.dealId !== dealId))
  }

  const setQuantity = (dealId: string, quantity: number) => {
    if (quantity <= 0) return removeItem(dealId)
    setItems((prev) => prev.map((i) => (i.dealId === dealId ? { ...i, quantity } : i)))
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
