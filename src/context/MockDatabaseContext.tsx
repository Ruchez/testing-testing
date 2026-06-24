import { createContext, useContext, useState, ReactNode } from 'react';
import { Merchant, Product, Order, Rider, MerchantWarning, MerchantComplaint, MerchantStatus } from '../types/schema';

// 🧠 MOCK DB CONTEXT
// This acts as our "Server" for the prototype.
// It holds the state for Merchants, Products, and Orders in memory.

interface MockDatabaseData {
    merchants: Merchant[];
    products: Product[];
    orders: Order[];
    riders: Rider[];
    warnings: MerchantWarning[];
    complaints: MerchantComplaint[];

    // Actions
    updateMerchantStatus: (id: string, status: MerchantStatus) => void;
    registerMerchant: (merchant: Merchant) => void;
    updateMerchantSettings: (id: string, settings: Partial<Merchant>) => void;
    deleteMerchant: (id: string) => void;
    addOrder: (order: Order) => void;
    updateOrderStatus: (orderId: string, status: Order['status']) => void;

    // Product Actions
    addProduct: (product: Product) => void;
    updateProduct: (id: string, product: Partial<Product>) => void;
    deleteProduct: (id: string) => void;

    // Rider Actions
    acceptOrder: (riderId: string, orderId: string) => void;
    pickupOrder: (riderId: string, orderId: string) => void;
    completeDelivery: (riderId: string, orderId: string) => void;
    updateRiderStatus: (riderId: string, isOnline: boolean) => void;
    registerRider: (rider: Rider) => void;

    // Selectors
    getMerchantProducts: (merchantId: string) => Product[];
    getMerchantOrders: (merchantId: string) => Order[];
}

const MockDatabaseContext = createContext<MockDatabaseData | undefined>(undefined);

export const MockDatabaseProvider = ({ children }: { children: ReactNode }) => {

    // 1. DATA STATE - MERCHANTS (Zeroed for Production)
    const [merchants, setMerchants] = useState<Merchant[]>([]);

    /* 
    Persistence logic disabled for clean production start.
    To re-enable Supabase sync, replace these with fetch calls.
    */

    // 2. DATA STATE - PRODUCTS (Zeroed for Production)
    const [products, setProducts] = useState<Product[]>([]);

    // 3. DATA STATE - ORDERS (Zeroed for Production)
    const [orders, setOrders] = useState<Order[]>([]);

    // 4. DATA STATE - RIDERS (Zeroed for Production)
    const [riders, setRiders] = useState<Rider[]>([]);

    const [warnings] = useState<MerchantWarning[]>([]);
    const [complaints] = useState<MerchantComplaint[]>([]);

    // ACTIONS
    const updateMerchantStatus = (id: string, status: MerchantStatus) => {
        setMerchants(prev => prev.map(m => m.id === id ? { ...m, status } : m));
    };

    const registerMerchant = (merchant: Merchant) => {
        setMerchants(prev => [...prev, merchant]);
    };

    const updateMerchantSettings = (id: string, settings: Partial<Merchant>) => {
        setMerchants(prev => prev.map(m => m.id === id ? { ...m, ...settings } : m));
    };

    const deleteMerchant = (id: string) => {
        setMerchants(prev => prev.filter(m => m.id !== id));
    };

    const addOrder = (order: Order) => {
        setOrders(prev => [order, ...prev]);
    };

    const updateOrderStatus = (orderId: string, status: Order['status']) => {
        setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status } : o));
    };

    // Product Actions
    const addProduct = (product: Product) => {
        setProducts(prev => [...prev, product]);
    };

    const updateProduct = (id: string, product: Partial<Product>) => {
        setProducts(prev => prev.map(p => p.id === id ? { ...p, ...product } : p));
    };

    const deleteProduct = (id: string) => {
        setProducts(prev => prev.filter(p => p.id !== id));
    };

    // Rider Actions
    const acceptOrder = (riderId: string, orderId: string) => {
        setRiders(prev => prev.map(r => r.id === riderId ? { ...r, status: 'PICKING_UP', currentOrderId: orderId } : r));
        updateOrderStatus(orderId, 'RIDER_ASSIGNED');
    };

    const pickupOrder = (riderId: string, orderId: string) => {
        setRiders(prev => prev.map(r => r.id === riderId ? { ...r, status: 'DELIVERING' } : r));
        updateOrderStatus(orderId, 'PICKED_UP');
    };

    const completeDelivery = (riderId: string, orderId: string) => {
        setRiders(prev => prev.map(r => r.id === riderId ? {
            ...r,
            status: 'IDLE',
            currentOrderId: undefined,
            earnings: { today: r.earnings.today + 200 }
        } : r));
        updateOrderStatus(orderId, 'DELIVERED');
    };

    const updateRiderStatus = (riderId: string, isOnline: boolean) => {
        setRiders(prev => prev.map(r => r.id === riderId ? { ...r, isOnline } : r));
    };

    const registerRider = (rider: Rider) => {
        setRiders(prev => [...prev, rider]);
    };

    // SELECTORS
    const getMerchantProducts = (merchantId: string) => products.filter(p => p.merchantId === merchantId);
    const getMerchantOrders = () => orders;

    return (
        <MockDatabaseContext.Provider value={{
            merchants,
            products,
            orders,
            riders,
            warnings,
            complaints,
            updateMerchantStatus,
            registerMerchant,
            updateMerchantSettings,
            deleteMerchant,
            addOrder,
            updateOrderStatus,
            addProduct,
            updateProduct,
            deleteProduct,
            acceptOrder,
            pickupOrder,
            completeDelivery,
            updateRiderStatus,
            registerRider,
            getMerchantProducts,
            getMerchantOrders
        }}>
            {children}
        </MockDatabaseContext.Provider>
    );
};

export const useMockDatabase = () => {
    const context = useContext(MockDatabaseContext);
    if (!context) throw new Error('useMockDatabase must be used within a MockDatabaseProvider');
    return context;
};
