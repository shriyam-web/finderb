'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { demoAddresses, seedOrders } from '@/data/ecommerce/account';
import { getDefaultVariant, getProductById, getVariant } from '@/lib/ecommerce/catalog';
import type { Address, CartItem, ParentOrder } from '@/lib/ecommerce/types';

const STORAGE_KEY = 'finderb-ecom-state-v1';
const CHANGE_EVENT = 'finderb-ecom-change';

type EcommerceState = {
  cart: CartItem[];
  wishlist: string[];
  recentlyViewed: string[];
  pincode: string;
  addresses: Address[];
  orders: ParentOrder[];
};

type EcommerceContextValue = EcommerceState & {
  hydrated: boolean;
  cartCount: number;
  addToCart: (productId: string, variantId?: string, quantity?: number) => void;
  updateQty: (productId: string, variantId: string, quantity: number) => void;
  removeFromCart: (productId: string, variantId: string) => void;
  saveForLater: (productId: string, variantId: string, saved: boolean) => void;
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  markViewed: (productId: string) => void;
  setPincode: (pincode: string) => void;
  addAddress: (address: Address) => void;
  placeDemoOrder: (input: {
    addressId: string;
    payment: ParentOrder['payment'];
    coupon?: string;
  }) => ParentOrder | null;
  cancelOrder: (orderId: string) => void;
  requestReturn: (orderId: string, suborderId: string) => void;
};

const EcommerceContext = createContext<EcommerceContextValue | null>(null);

const defaultState: EcommerceState = {
  cart: [],
  wishlist: ['p-ghee', 'p-buds'],
  recentlyViewed: [],
  pincode: '560038',
  addresses: demoAddresses,
  orders: seedOrders,
};

let memoryState: EcommerceState = defaultState;
let hydrated = false;

function readState(): EcommerceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw) as Partial<EcommerceState>;
    return {
      ...defaultState,
      ...parsed,
      addresses: parsed.addresses?.length ? parsed.addresses : demoAddresses,
      orders: parsed.orders?.length ? parsed.orders : seedOrders,
    };
  } catch {
    return defaultState;
  }
}

function emit() {
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function ensureClientState() {
  if (typeof window === 'undefined' || hydrated) return;
  memoryState = readState();
  hydrated = true;
}

function writeState(next: EcommerceState) {
  memoryState = next;
  hydrated = true;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  emit();
}

function subscribe(onStoreChange: () => void) {
  const onChange = () => {
    memoryState = readState();
    hydrated = true;
    onStoreChange();
  };
  window.addEventListener('storage', onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  if (!hydrated) {
    ensureClientState();
    queueMicrotask(onStoreChange);
  }
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function getSnapshot() {
  ensureClientState();
  return memoryState;
}

function getServerSnapshot() {
  return defaultState;
}

function getHydratedSnapshot() {
  return hydrated;
}

function getHydratedServerSnapshot() {
  return false;
}

export function EcommerceProvider({ children }: { children: ReactNode }) {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const isHydrated = useSyncExternalStore(subscribe, getHydratedSnapshot, getHydratedServerSnapshot);

  const addToCart = useCallback((productId: string, variantId?: string, quantity = 1) => {
    ensureClientState();
    const product = getProductById(productId);
    if (!product) return;
    const variant = variantId ? getVariant(product, variantId) : getDefaultVariant(product);
    if (variant.stock <= 0) return;
    const prev = memoryState;
    const existing = prev.cart.find(
      (item) => item.productId === productId && item.variantId === variant.id && !item.savedForLater
    );
    writeState({
      ...prev,
      cart: existing
        ? prev.cart.map((item) =>
            item === existing ? { ...item, quantity: Math.min(item.quantity + quantity, variant.stock) } : item
          )
        : [...prev.cart, { productId, variantId: variant.id, quantity, savedForLater: false }],
    });
  }, []);

  const updateQty = useCallback((productId: string, variantId: string, quantity: number) => {
    ensureClientState();
    const prev = memoryState;
    writeState({
      ...prev,
      cart:
        quantity <= 0
          ? prev.cart.filter((item) => !(item.productId === productId && item.variantId === variantId))
          : prev.cart.map((item) =>
              item.productId === productId && item.variantId === variantId ? { ...item, quantity } : item
            ),
    });
  }, []);

  const removeFromCart = useCallback((productId: string, variantId: string) => {
    ensureClientState();
    const prev = memoryState;
    writeState({
      ...prev,
      cart: prev.cart.filter((item) => !(item.productId === productId && item.variantId === variantId)),
    });
  }, []);

  const saveForLater = useCallback((productId: string, variantId: string, saved: boolean) => {
    ensureClientState();
    const prev = memoryState;
    writeState({
      ...prev,
      cart: prev.cart.map((item) =>
        item.productId === productId && item.variantId === variantId ? { ...item, savedForLater: saved } : item
      ),
    });
  }, []);

  const toggleWishlist = useCallback((productId: string) => {
    ensureClientState();
    const prev = memoryState;
    writeState({
      ...prev,
      wishlist: prev.wishlist.includes(productId)
        ? prev.wishlist.filter((id) => id !== productId)
        : [...prev.wishlist, productId],
    });
  }, []);

  const markViewed = useCallback((productId: string) => {
    ensureClientState();
    const prev = memoryState;
    writeState({
      ...prev,
      recentlyViewed: [productId, ...prev.recentlyViewed.filter((id) => id !== productId)].slice(0, 12),
    });
  }, []);

  const placeDemoOrder = useCallback(
    (input: { addressId: string; payment: ParentOrder['payment']; coupon?: string }) => {
      ensureClientState();
      const prev = memoryState;
      const active = prev.cart.filter((item) => !item.savedForLater);
      if (!active.length) return null;
      const grouped = new Map<string, CartItem[]>();
      for (const item of active) {
        const product = getProductById(item.productId);
        if (!product) continue;
        const list = grouped.get(product.sellerId) ?? [];
        list.push(item);
        grouped.set(product.sellerId, list);
      }
      const stamp = new Date();
      const parentId = `FB-${String(stamp.getFullYear()).slice(2)}${String(stamp.getMonth() + 1).padStart(2, '0')}${String(stamp.getDate()).padStart(2, '0')}-${String(stamp.getHours()).padStart(2, '0')}${String(stamp.getMinutes()).padStart(2, '0')}`;
      let subtotal = 0;
      const suborders = Array.from(grouped.entries()).map(([sellerId, items], index) => {
        const mapped = items.map((item) => {
          const product = getProductById(item.productId)!;
          const variant = getVariant(product, item.variantId);
          subtotal += variant.price * item.quantity;
          return {
            productId: item.productId,
            variantId: item.variantId,
            quantity: item.quantity,
            price: variant.price,
          };
        });
        return {
          id: `${parentId}-${String.fromCharCode(65 + index)}`,
          sellerId,
          status: 'placed' as const,
          items: mapped,
          shipping: 0,
          tracking: [
            { label: 'Order placed', at: 'Just now', done: true },
            { label: 'Seller confirmation', at: '', done: false },
            { label: 'Packed', at: '', done: false },
            { label: 'Shipped', at: '', done: false },
            { label: 'Delivered', at: '', done: false },
          ],
        };
      });
      const discount = input.coupon?.toUpperCase() === 'FBSTORE100' ? 100 : 0;
      const shipping = subtotal >= 499 ? 0 : 49;
      const order: ParentOrder = {
        id: parentId,
        placedAt: stamp.toISOString(),
        addressId: input.addressId,
        payment: input.payment,
        paymentStatus: input.payment === 'cod_demo' ? 'pending_demo' : 'paid_demo',
        coupon: input.coupon,
        subtotal,
        discount,
        shipping,
        total: subtotal - discount + shipping,
        suborders,
      };
      writeState({
        ...prev,
        orders: [order, ...prev.orders],
        cart: prev.cart.filter((item) => item.savedForLater),
      });
      return order;
    },
    []
  );

  const value = useMemo<EcommerceContextValue>(
    () => ({
      ...state,
      hydrated: isHydrated,
      cartCount: state.cart.filter((item) => !item.savedForLater).reduce((sum, item) => sum + item.quantity, 0),
      addToCart,
      updateQty,
      removeFromCart,
      saveForLater,
      toggleWishlist,
      isWishlisted: (productId) => state.wishlist.includes(productId),
      markViewed,
      setPincode: (pincode) => {
        ensureClientState();
        writeState({ ...memoryState, pincode });
      },
      addAddress: (address) => {
        ensureClientState();
        writeState({ ...memoryState, addresses: [...memoryState.addresses, address] });
      },
      placeDemoOrder,
      cancelOrder: (orderId) => {
        ensureClientState();
        writeState({
          ...memoryState,
          orders: memoryState.orders.map((order) =>
            order.id === orderId
              ? { ...order, suborders: order.suborders.map((sub) => ({ ...sub, status: 'cancelled' })) }
              : order
          ),
        });
      },
      requestReturn: (orderId, suborderId) => {
        ensureClientState();
        writeState({
          ...memoryState,
          orders: memoryState.orders.map((order) =>
            order.id === orderId
              ? {
                  ...order,
                  suborders: order.suborders.map((sub) =>
                    sub.id === suborderId ? { ...sub, status: 'return_requested' } : sub
                  ),
                }
              : order
          ),
        });
      },
    }),
    [state, isHydrated, addToCart, updateQty, removeFromCart, saveForLater, toggleWishlist, markViewed, placeDemoOrder]
  );

  return <EcommerceContext.Provider value={value}>{children}</EcommerceContext.Provider>;
}

export function useEcommerce() {
  const ctx = useContext(EcommerceContext);
  if (!ctx) throw new Error('useEcommerce must be used within EcommerceProvider');
  return ctx;
}
