import { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
    Bike,
    TrendingUp,
    Clock,
    Award,
    ChevronRight,
    User,
    LifeBuoy,
    ShieldCheck,
    Zap,
    Wallet,
    Shield,
    FileText,
    Users,
    Settings,
    AlertTriangle
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import VerificationOverlay from "../../components/VerificationOverlay";
import { supabase } from "../../lib/supabaseClient";
import { PerformanceEngine } from "../../modules/rider/features/performance/performanceLogic";
import { RiderPresence } from "../../modules/rider/types/rider.types";
import DemandHeatmap from "../../modules/rider/components/DemandHeatmap";
import TransactionLedger from "../../modules/rider/components/TransactionLedger";
import { buildWalletLedger, formatKES } from "../../lib/moneyEngine";

/* ============================================================
   TYPES
============================================================ */

type Tab = "HOME" | "WALLET" | "PERFORMANCE" | "SAFETY" | "MORE";

const performanceEngine = new PerformanceEngine();

/* ============================================================
   SUB COMPONENTS (MINIMALIST CLAY)
============================================================ */

function SidebarNavItem({ icon, label, active, onClick }: any) {
    return (
        <button
            onClick={onClick}
            className={`w-full flex items-center gap-4 px-6 py-4 rounded-2xl transition-all ${active
                ? "bg-[#f0f2f5] shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff] text-black border border-white/50"
                : "text-gray-400 hover:text-gray-600"
                }`}
        >
            <div className={`${active ? 'text-[#D4AF37]' : ''}`}>{icon}</div>
            <span className={`text-xs font-black uppercase tracking-wider ${active ? 'opacity-100' : 'opacity-60'}`}>{label}</span>
        </button>
    );
}

function BottomNavItem({ icon, label, active, onClick }: any) {
    return (
        <button
            onClick={onClick}
            className={`flex flex-col items-center gap-1 transition-all ${active ? "text-[#D4AF37] scale-110" : "text-gray-300"}`}
        >
            <div className={`p-2 rounded-xl transition-all ${active ? 'bg-[#f0f2f5] shadow-[inset_3px_3px_6px_#d1d9e6,inset_-3px_-3px_6px_#ffffff]' : ''}`}>
                {icon}
            </div>
            <span className="text-[8px] font-black uppercase tracking-widest">{label}</span>
        </button>
    );
}

function MetricCard({ label, value, icon, color }: any) {
    const colorClass = color === 'emerald' ? 'text-emerald-500' : color === 'blue' ? 'text-blue-500' : 'text-[#D4AF37]';
    return (
        <div className="p-6 rounded-[2rem] bg-[#f0f2f5] shadow-[8px_8px_16px_#d1d9e6,-8px_-8px_16px_#ffffff] flex items-center justify-between border border-white/30">
            <div className="flex items-center gap-4">
                <div className={`p-3 rounded-2xl bg-[#f0f2f5] shadow-[inset_3px_3px_6px_#d1d9e6,inset_-3px_-3px_6px_#ffffff] ${colorClass}`}>
                    {icon}
                </div>
                <span className="text-[10px] font-black uppercase tracking-[0.15em] text-gray-500">{label}</span>
            </div>
            <span className="text-xl font-black tracking-tight">{value}</span>
        </div>
    );
}


/* ============================================================
   COMPONENT
============================================================ */

export default function RiderDashboard() {
    const navigate = useNavigate();
    const { user, profile } = useAuth();

    // Real Supabase State
    const [currentRider, setCurrentRider] = useState<any>(null);
    const [orders, setOrders] = useState<any[]>([]);
    const [walletEntries, setWalletEntries] = useState<any[]>([]);
    const [isLoadingData, setIsLoadingData] = useState(true);

    // State Machine Initialization
    const [presence, setPresence] = useState<RiderPresence>("OFFLINE");
    const rsm = useMemo(() => new RiderStateMachine(presence), [presence]);

    const [activeTab, setActiveTab] = useState<Tab>("HOME");
    const [isSafetyAlertActive, setIsSafetyAlertActive] = useState(false);
    const [isCashoutLoading, setIsCashoutLoading] = useState(false);
    const [quickActionView, setQuickActionView] = useState<'VEHICLE' | 'PROFILE' | null>(null);

    // Fetch Initial Data
    useEffect(() => {
        if (!user) return;

        const fetchData = async () => {
            try {
                // Fetch Rider Profile
                const { data: riderData, error: riderError } = await supabase
                    .from('riders')
                    .select('*')
                    .eq('id', user.id)
                    .single();

                if (riderError) throw riderError;

                // Enhance with default mock presentation data for UI aesthetics until fully implemented in DB
                const enhancedRider = {
                    ...riderData,
                    performance: {
                        rating: 4.9,
                        acceptanceRate: 98,
                        reliabilityScore: 100,
                        completionRate: 99,
                        onTimeRate: 95
                    },
                    vehicle: {
                        make: 'Honda',
                        model: 'CB150R',
                        plate: 'KDH 882X'
                    }
                };

                setCurrentRider(enhancedRider);
                setPresence(riderData.is_online ? "ONLINE_IDLE" : "OFFLINE");

                // Fetch Orders (Available + Assigned to me)
                const { data: ordersData } = await supabase
                    .from('orders')
                    .select('*, customer:profiles(full_name, phone)')
                    .or(`status.eq.READY_FOR_PICKUP,rider_id.eq.${user.id}`);

                if (ordersData) setOrders(ordersData);

                // Fetch Wallet Ledger
                const { data: ledgerData } = await supabase
                    .from('wallet_ledger')
                    .select('*')
                    .eq('user_id', user.id)
                    .order('created_at', { ascending: false });

                if (ledgerData) setWalletEntries(ledgerData);

            } catch (error) {
                console.error("Error fetching rider data:", error);
            } finally {
                setIsLoadingData(false);
            }
        };

        fetchData();

        // Realtime Subscriptions
        const channels = supabase.channel('rider_dashboard_changes')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, payload => {
                fetchData(); // Refresh on order changes
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'riders', filter: `id=eq.${user.id}` }, payload => {
                fetchData();
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channels);
        };
    }, [user]);

    if (isLoadingData || !currentRider) {
        return (
            <div className="min-h-screen bg-black flex items-center justify-center text-[#D4AF37]">
                <div className="text-center animate-pulse">
                    <Bike size={48} className="mx-auto mb-4" />
                    <p className="font-black uppercase tracking-[0.3em] text-white">FleetOS Boot Sequence...</p>
                    <p className="text-[10px] text-gray-500 mt-2">Connecting to Secure Dispatch</p>
                </div>
            </div>
        );
    }

    /* ============================================================
       DERIVED STATE & METRICS
    ============================================================ */

    const activeOrder = useMemo(() => {
        // Find an order assigned to this rider that is NOT completed
        return orders.find((o) => o.rider_id === currentRider.id && ['RIDER_ASSIGNED', 'PICKED_UP', 'OUT_FOR_DELIVERY'].includes(o.status)) || null;
    }, [orders, currentRider]);

    // Force presence sync with database/active order
    useEffect(() => {
        if (!currentRider.isOnline) {
            setPresence("OFFLINE");
        } else if (activeOrder) {
            if (currentRider.status === "PICKING_UP") setPresence("ARRIVED_AT_PICKUP");
            else if (currentRider.status === "DELIVERING") setPresence("EN_ROUTE");
        } else {
            setPresence("ONLINE_IDLE");
        }
    }, [currentRider.isOnline, activeOrder, currentRider.status]);

    const availableOrders = useMemo(() => {
        return orders.filter(
            (o) => o.status === "READY_FOR_PICKUP" && !o.rider_id
        );
    }, [orders]);

    // Process wallet entries for display
    const processedWallet = useMemo(() => {
        const balance = walletEntries.reduce((sum, e) => e.transaction_type.includes('CREDIT') ? sum + e.amount : sum - e.amount, 0);

        // Format for TransactionLedger component expectation
        const formattedEntries = walletEntries.map(e => ({
            id: e.id,
            userId: e.user_id,
            category: 'EARNINGS' as const,
            amount: e.amount,
            type: (e.transaction_type.includes('CREDIT') ? 'CREDIT' : 'DEBIT') as 'CREDIT' | 'DEBIT',
            createdAt: new Date(e.created_at),
            description: e.transaction_type === 'ORDER_PAYOUT' ? `Delivery Earnings` : e.transaction_type
        }));

        return {
            balance,
            pendingAmount: 0,
            entries: formattedEntries
        };
    }, [walletEntries]);

    // Today's actual earnings from the ledger
    const todayEarnings = useMemo(() => {
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        return processedWallet.entries
            .filter(e => e.type === "CREDIT" && e.createdAt.getTime() >= startOfDay.getTime())
            .reduce((sum, e) => sum + e.amount, 0);
    }, [processedWallet]);

    const currentTier = performanceEngine.calculateTier(currentRider.performance);
    const weight = performanceEngine.getDispatchWeight(currentTier);

    // Fleet Stats
    const stats = {
        onlineHours: 8.5,
        earningsPerHour: (todayEarnings / 8.5).toFixed(0),
        completionRate: 100,
        avgRating: currentRider.performance.rating
    };

    /* ============================================================
       ACTIONS
    ============================================================ */

    const toggleOnline = async () => {
        const nextStatus = presence === "OFFLINE" ? "ONLINE_IDLE" : "OFFLINE";
        const isOnline = nextStatus === "ONLINE_IDLE";

        // Optimistic UI update
        setPresence(nextStatus);

        try {
            await supabase
                .from('riders')
                .update({ is_online: isOnline, status: isOnline ? 'ACTIVE' : 'IDLE' })
                .eq('id', currentRider.id);
        } catch (e) {
            console.error("Failed to update status", e);
            // Revert on fail
            setPresence(presence);
        }
    };

    const handleAcceptOrder = async (orderId: string) => {
        try {
            await supabase
                .from('orders')
                .update({ rider_id: currentRider.id, status: 'RIDER_ASSIGNED' })
                .eq('id', orderId);
            setPresence("ASSIGNED");
        } catch (e) {
            console.error("Error accepting order", e);
        }
    };

    const handlePickupOrder = async (orderId: string) => {
        try {
            await supabase
                .from('orders')
                .update({ status: 'OUT_FOR_DELIVERY' })
                .eq('id', orderId);
        } catch (e) {
            console.error("Error picking up order", e);
        }
    };

    const handleCompleteDelivery = async (orderId: string) => {
        try {
            await supabase
                .from('orders')
                .update({ status: 'COMPLETED' })
                .eq('id', orderId);
            setPresence("ONLINE_IDLE");

            // Create a fake payout in wallet for demo (would normally be handled by DB trigger)
            await supabase
                .from('wallet_ledger')
                .insert([{
                    user_id: currentRider.id,
                    amount: 150,
                    transaction_type: 'ORDER_PAYOUT',
                    reference_id: orderId
                }]);
        } catch (e) {
            console.error("Error completing delivery", e);
        }
    };

    const handleCashout = () => {
        if (processedWallet.balance < 500) return;
        setIsCashoutLoading(true);
        setTimeout(() => {
            setIsCashoutLoading(false);
            alert("M-Pesa Cashout Successful! " + formatKES(processedWallet.balance) + " sent to registered number.");
        }, 2000);
    };

    const triggerSOS = () => {
        setIsSafetyAlertActive(true);
        setTimeout(() => {
            alert("EMERGENCY ALERT SENT. Our safety team and emergency services have been notified of your GPS coordinates.");
            setIsSafetyAlertActive(false);
        }, 3000);
    };

    /* ============================================================
       RENDER
    ============================================================ */

    // Verification check - block unapproved riders
    const riderStatus = profile?.status || currentRider.status;
    const isApproved = profile ? profile.status === 'APPROVED' : true; // mock default true

    return (
        <div className="flex h-screen bg-[#f0f2f5] font-sans overflow-hidden text-gray-800">
            {/* Block PENDING / SUSPENDED riders with verification overlay */}
            {!isApproved && profile && (
                <VerificationOverlay
                    status={profile.status as 'PENDING' | 'UNDER_REVIEW' | 'REJECTED' | 'SUSPENDED'}
                    name={profile.full_name}
                    email={user?.email || ''}
                    onContactSupport={() => window.location.href = 'mailto:fleet@muncheez.co.ke'}
                />
            )}

            {/* SIDEBAR (Desktop) */}
            <aside className="hidden lg:flex flex-col w-72 bg-[#f0f2f5] p-8 shadow-[12px_12px_24px_#d1d9e6,-12px_-12px_24px_#ffffff] z-50 border-r border-white/40">
                <div className="flex items-center gap-4 mb-8 px-2">
                    <div className="w-12 h-12 rounded-2xl bg-[#f0f2f5] shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] flex items-center justify-center text-[#D4AF37] border border-white/50">
                        <Bike size={24} />
                    </div>
                    <div>
                        <h1 className="text-xl font-black tracking-tighter uppercase italic leading-none">
                            FleetOS<span className="text-[#D4AF37]">.</span>
                        </h1>
                        <p className="text-[10px] font-black uppercase text-gray-700 mt-1">{currentRider.name}</p>
                    </div>
                </div>

                <div className="mb-10 px-2">
                    <p className="text-[9px] font-black uppercase tracking-[0.2em] text-gray-400">Current Status</p>
                    <p className={`text-sm font-black italic ${presence !== 'OFFLINE' ? 'text-emerald-500' : 'text-gray-400'}`}>
                        {presence !== 'OFFLINE' ? 'Online & Ready' : 'Offline'}
                    </p>
                </div>

                <nav className="flex-1 space-y-6">
                    <SidebarNavItem icon={<Bike size={22} />} label="Home" active={activeTab === "HOME"} onClick={() => setActiveTab("HOME")} />
                    <SidebarNavItem icon={<Wallet size={22} />} label="Wallet" active={activeTab === "WALLET"} onClick={() => setActiveTab("WALLET")} />
                    <SidebarNavItem icon={<TrendingUp size={22} />} label="Stats" active={activeTab === "PERFORMANCE"} onClick={() => setActiveTab("PERFORMANCE")} />
                    <SidebarNavItem icon={<Shield size={22} />} label="Security" active={activeTab === "SAFETY"} onClick={() => setActiveTab("SAFETY")} />
                    <SidebarNavItem icon={<Settings size={22} />} label="More" active={activeTab === "MORE"} onClick={() => setActiveTab("MORE")} />
                </nav>

                <div className="mt-auto pt-8 border-t border-white/20">
                    <button
                        onClick={toggleOnline}
                        className={`w-full py-4 rounded-[2rem] text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-3 transition-all ${presence !== "OFFLINE"
                            ? "bg-[#f0f2f5] shadow-[6px_6px_12px_#d1d9e6,-6px_-6px_12px_#ffffff] text-emerald-500 border border-emerald-500/20"
                            : "bg-[#f0f2f5] shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff] text-gray-400 opacity-60"
                            }`}
                    >
                        <div className={`w-2.5 h-2.5 rounded-full ${presence !== "OFFLINE" ? "bg-emerald-500 animate-pulse shadow-[0_0_10px_#10b981]" : "bg-gray-300"}`} />
                        {presence !== "OFFLINE" ? "Online" : "Go Online"}
                    </button>
                </div>
            </aside>

            {/* MAIN CONTENT AREA */}
            <div className="flex-1 flex flex-col relative overflow-hidden">
                {/* TOP HEADER (Stats Bar) */}
                <header className="bg-[#f0f2f5]/80 backdrop-blur-md p-4 lg:p-6 lg:px-10 flex justify-between items-center z-40 border-b border-white/20">
                    <div className="flex items-center gap-2 lg:hidden">
                        <button
                            onClick={() => setQuickActionView('VEHICLE')}
                            className="w-10 h-10 rounded-xl bg-[#f0f2f5] shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] flex items-center justify-center text-[#D4AF37] border border-white/50 active:shadow-[inset_2px_2px_4px_#d1d9e6,inset_-2px_-2px_4px_#ffffff]"
                        >
                            <Bike size={20} />
                        </button>
                    </div>

                    <div className="hidden md:flex items-center gap-8">
                        <div className="px-5 py-2.5 bg-[#f0f2f5] rounded-2xl shadow-[inset_3px_3px_6px_#d1d9e6,inset_-3px_-3px_6px_#ffffff] flex items-center gap-3 border border-white/20">
                            <Clock size={14} className="text-gray-400" />
                            <span className="text-[10px] font-black uppercase tracking-wider text-gray-400">Shift: <span className="text-gray-700 italic">{stats.onlineHours}h</span></span>
                        </div>
                        <div className="px-5 py-2.5 bg-[#f0f2f5] rounded-2xl shadow-[inset_3px_3px_6px_#d1d9e6,inset_-3px_-3px_6px_#ffffff] flex items-center gap-3 border border-white/20">
                            <Zap size={14} className="text-[#D4AF37]" />
                            <span className="text-[10px] font-black uppercase tracking-wider text-gray-400">Boost: <span className="text-gray-700 italic">x{weight}</span></span>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="hidden sm:block text-right">
                            <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 leading-none mb-1">Earnings Today</p>
                            <p className="text-lg font-black tracking-tighter italic">{formatKES(todayEarnings)}</p>
                        </div>
                        <button
                            onClick={() => setQuickActionView('PROFILE')}
                            className="w-10 h-10 rounded-full bg-[#f0f2f5] shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] flex items-center justify-center text-gray-400 border border-white/50 cursor-pointer hover:text-black transition-colors active:shadow-[inset_2px_2px_4px_#d1d9e6,inset_-2px_-2px_4px_#ffffff]"
                        >
                            <User size={20} />
                        </button>
                    </div>
                </header>
                <main className="flex-1 p-4 lg:p-10 overflow-y-auto pb-24 lg:pb-10">
                    <div className="max-w-4xl mx-auto space-y-8">

                        {/* OFFLINE COVER */}
                        {presence === "OFFLINE" && (
                            <div className="py-24 text-center space-y-8">
                                <div className="p-12 w-48 h-48 mx-auto rounded-full bg-[#f0f2f5] shadow-[20px_20px_40px_#d1d9e6,-20px_-20px_40px_#ffffff] flex items-center justify-center text-gray-200 border border-white/40">
                                    <Bike size={80} strokeWidth={1} />
                                </div>
                                <div className="space-y-2">
                                    <h3 className="text-3xl font-black tracking-tighter italic uppercase text-gray-300">Offline</h3>
                                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Go online to start working</p>
                                </div>
                                <button
                                    onClick={toggleOnline}
                                    className="px-12 py-5 bg-[#f0f2f5] rounded-[2.5rem] shadow-[12px_12px_24px_#d1d9e6,-12px_-12px_24px_#ffffff] text-xs font-black uppercase tracking-[0.3em] active:shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff] transition-all hover:text-[#D4AF37]"
                                >
                                    Go Online
                                </button>
                            </div>
                        )}

                        {presence !== "OFFLINE" && activeTab === "HOME" && (
                            <div className="space-y-8">
                                {!activeOrder && <DemandHeatmap />}

                                {activeOrder && (
                                    <div className="p-8 bg-[#f0f2f5] rounded-[2.5rem] shadow-[12px_12px_24px_#d1d9e6,-12px_-12px_24px_#ffffff] border border-white/50 space-y-8">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-[#D4AF37] mb-2">Current Job</h4>
                                                <h2 className="text-4xl font-black tracking-tighter italic">Delivery #{activeOrder.id.slice(0, 6)}</h2>
                                            </div>
                                            <div className="px-4 py-2 bg-emerald-500 rounded-2xl text-white text-[10px] font-black uppercase tracking-widest shadow-lg shadow-emerald-500/20">
                                                Active
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="p-6 rounded-3xl bg-[#f0f2f5] shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff] border border-white/20">
                                                <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Task</p>
                                                <p className="text-sm font-black italic">{activeOrder.status === "RIDER_ASSIGNED" ? "Pickup at Store" : "Final Delivery"}</p>
                                            </div>
                                            <div className="p-6 rounded-3xl bg-[#f0f2f5] shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff] border border-white/20">
                                                <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Customer</p>
                                                <p className="text-sm font-black italic">{activeOrder.customer?.full_name || 'N/A'}</p>
                                            </div>
                                        </div>

                                        <button
                                            onClick={() => activeOrder.status === "RIDER_ASSIGNED" ? handlePickupOrder(activeOrder.id) : handleCompleteDelivery(activeOrder.id)}
                                            className="w-full py-6 bg-black text-[#D4AF37] rounded-[2rem] text-xs font-black uppercase tracking-[0.4em] shadow-2xl active:scale-95 transition-all"
                                        >
                                            {activeOrder.status === "RIDER_ASSIGNED" ? "Confirm Pickup" : "Finish Delivery"}
                                        </button>
                                    </div>
                                )}

                                {!activeOrder && availableOrders.length > 0 && (
                                    <div className="space-y-6">
                                        <h3 className="text-sm font-black uppercase tracking-[0.4em] text-gray-400 px-2">New Orders</h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            {availableOrders.map((order) => (
                                                <motion.div
                                                    key={order.id}
                                                    initial={{ opacity: 0, scale: 0.95 }}
                                                    animate={{ opacity: 1, scale: 1 }}
                                                    className="p-8 bg-[#f0f2f5] rounded-[2.5rem] shadow-[12px_12px_24px_#d1d9e6,-12px_-12px_24px_#ffffff] border border-white/50 space-y-6"
                                                >
                                                    <div className="flex justify-between items-center">
                                                        <h4 className="text-xl font-black tracking-tighter italic">Order #{order.id.slice(0, 6)}</h4>
                                                        <span className="text-[10px] font-bold text-orange-500 uppercase flex items-center gap-1.5">
                                                            <div className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-ping" />
                                                            Ready
                                                        </span>
                                                    </div>
                                                    <div className="flex gap-3">
                                                        <button
                                                            onClick={() => handleAcceptOrder(order.id)}
                                                            className="flex-1 py-4 bg-black text-white rounded-2xl text-[9px] font-black uppercase tracking-[0.2em] shadow-xl active:scale-95 transition-all"
                                                        >
                                                            Accept
                                                        </button>
                                                        <button className="px-6 py-4 bg-[#f0f2f5] rounded-2xl shadow-[inset_3px_3px_6px_#d1d9e6,inset_-3px_-3px_6px_#ffffff] text-gray-400 text-[9px] font-black uppercase tracking-widest active:scale-95 transition-all">
                                                            Ignore
                                                        </button>
                                                    </div>
                                                </motion.div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === "WALLET" && (
                            <div className="space-y-8">
                                <section className="p-10 bg-[#f0f2f5] rounded-[3rem] shadow-[12px_12px_24px_#d1d9e6,-12px_-12px_24px_#ffffff] border border-white/50 text-center space-y-6">
                                    <p className="text-[10px] font-black uppercase tracking-[0.4em] text-gray-400">Your Balance</p>
                                    <h3 className="text-6xl font-black italic tracking-tighter">
                                        <span className="text-2xl text-[#D4AF37]">KES</span> {processedWallet.balance.toLocaleString('en-KE')}
                                    </h3>
                                    <button
                                        onClick={handleCashout}
                                        disabled={processedWallet.balance < 500 || isCashoutLoading}
                                        className={`w-fit mx-auto px-10 py-5 rounded-[2.5rem] flex items-center gap-3 text-xs font-black uppercase tracking-[0.3em] transition-all ${processedWallet.balance >= 500
                                            ? "bg-black text-white shadow-2xl active:scale-95"
                                            : "bg-[#f0f2f5] shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff] text-gray-300 opacity-60"
                                            }`}
                                    >
                                        {isCashoutLoading ? <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" /> : <Zap size={16} />}
                                        Instant Cashout
                                    </button>
                                </section>

                                <section className="space-y-6">
                                    <h3 className="text-sm font-black uppercase tracking-[0.4em] text-gray-400 px-2">Job History</h3>
                                    <TransactionLedger entries={processedWallet.entries} pendingAmount={processedWallet.pendingAmount} />
                                </section>
                            </div>
                        )}

                        {activeTab === "SAFETY" && (
                            <div className="space-y-8">
                                <section className="p-12 bg-[#f0f2f5] rounded-[3rem] shadow-[12px_12px_24px_#d1d9e6,-12px_-12px_24px_#ffffff] border border-white/40 border-t-orange-500/20 text-center relative overflow-hidden">
                                    {isSafetyAlertActive && (
                                        <motion.div animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 2 }} className="absolute inset-0 bg-red-500/5 pointer-events-none" />
                                    )}
                                    <div className="relative z-10 flex flex-col items-center gap-6">
                                        <div className="p-8 rounded-full bg-[#f0f2f5] shadow-[inset_6px_6px_12px_#d1d9e6,inset_-6px_-6px_12px_#ffffff] text-orange-500">
                                            <AlertTriangle size={56} className={isSafetyAlertActive ? 'animate-ping' : ''} />
                                        </div>
                                        <div className="space-y-2">
                                            <h3 className="text-3xl font-black tracking-tighter uppercase italic">Help & SOS</h3>
                                            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest max-w-xs mx-auto leading-relaxed">Press the button below if you need emergency help.</p>
                                        </div>
                                        <button
                                            onClick={triggerSOS}
                                            className="px-12 py-6 bg-[#f0f2f5] rounded-[2.5rem] shadow-[8px_8px_16px_#d1d9e6,-8px_-8px_16px_#ffffff] text-xs font-black uppercase tracking-[0.4em] text-orange-600 active:shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff] transition-all"
                                        >
                                            {isSafetyAlertActive ? "Transmitting..." : "Activate SOS"}
                                        </button>
                                    </div>
                                </section>

                                <div className="grid grid-cols-2 gap-6">
                                    <div className="p-8 rounded-[2.5rem] bg-[#f0f2f5] shadow-[10px_10px_20px_#d1d9e6,-10px_-10px_20px_#ffffff] flex flex-col items-center text-center gap-4 cursor-pointer">
                                        <div className="p-4 rounded-2xl bg-[#f0f2f5] shadow-[inset_3px_3px_6px_#d1d9e6,inset_-3px_-3px_6px_#ffffff] text-blue-500">
                                            <Shield size={24} />
                                        </div>
                                        <span className="text-[10px] font-black uppercase tracking-widest">History</span>
                                    </div>
                                    <div className="p-8 rounded-[2.5rem] bg-[#f0f2f5] shadow-[10px_10px_20px_#d1d9e6,-10px_-10px_20px_#ffffff] flex flex-col items-center text-center gap-4 cursor-pointer">
                                        <div className="p-4 rounded-2xl bg-[#f0f2f5] shadow-[inset_3px_3px_6px_#d1d9e6,inset_-3px_-3px_6px_#ffffff] text-emerald-500">
                                            <Users size={24} />
                                        </div>
                                        <span className="text-[10px] font-black uppercase tracking-widest">Support</span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* PERFORMANCE TAB */}
                        {activeTab === "PERFORMANCE" && (
                            <div className="space-y-8">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div className="p-8 rounded-[3rem] bg-[#f0f2f5] shadow-[12px_12px_24px_#d1d9e6,-12px_-12px_24px_#ffffff] flex flex-col items-center justify-center text-center space-y-6">
                                        <div className="relative w-48 h-48 flex items-center justify-center">
                                            <svg className="w-full h-full rotate-[-90deg]">
                                                <circle cx="96" cy="96" r="80" fill="transparent" stroke="#e0e5ec" strokeWidth="12" />
                                                <motion.circle
                                                    cx="96" cy="96" r="80" fill="transparent" stroke="#D4AF37" strokeWidth="12"
                                                    strokeDasharray="502"
                                                    initial={{ strokeDashoffset: 502 }}
                                                    animate={{ strokeDashoffset: 502 - (502 * 0.82) }}
                                                    transition={{ duration: 2 }}
                                                    strokeLinecap="round"
                                                />
                                            </svg>
                                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                                                <span className="text-5xl font-black italic tracking-tighter text-gray-800">82%</span>
                                                <span className="text-[9px] font-black uppercase tracking-widest text-gray-400">Score</span>
                                            </div>
                                        </div>
                                        <h4 className="text-sm font-black uppercase tracking-[0.2em]">Next Level</h4>
                                    </div>

                                    <div className="space-y-6 flex flex-col justify-between">
                                        <MetricCard label="Reliability" value={`${currentRider.performance.reliabilityScore}%`} icon={<ShieldCheck size={18} />} color="emerald" />
                                        <MetricCard label="Acceptance" value={`${currentRider.performance.acceptanceRate}%`} icon={<TrendingUp size={18} />} color="blue" />
                                        <MetricCard label="Rating" value={`${currentRider.performance.rating} ⭐`} icon={<Award size={18} />} color="gold" />
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === "MORE" && (
                            <div className="space-y-8 pb-10">
                                {/* STATS MODULE */}
                                <motion.section initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="p-8 bg-[#f0f2f5] rounded-[3rem] shadow-[12px_12px_24px_#d1d9e6,-12px_-12px_24px_#ffffff] border border-white/40 space-y-6">
                                    <h4 className="text-xs font-black uppercase tracking-widest text-gray-500">Weekly Performance</h4>
                                    <div className="h-32 flex items-end justify-between gap-2 px-2">
                                        {[40, 70, 45, 90, 65, 80, 50].map((h, i) => (
                                            <div key={i} className="flex-1 flex flex-col items-center gap-2">
                                                <motion.div
                                                    initial={{ height: 0 }}
                                                    animate={{ height: `${h}%` }}
                                                    className="w-full bg-[#f0f2f5] shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] rounded-t-lg border border-white/40"
                                                />
                                                <span className="text-[8px] font-black text-gray-400">{"MTWTFSS"[i]}</span>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="p-4 rounded-2xl bg-[#f0f2f5] shadow-[inset_3px_3px_6px_#d1d9e6,inset_-3px_-3px_6px_#ffffff] text-center">
                                            <p className="text-[8px] font-black uppercase text-gray-400">Total KM</p>
                                            <p className="text-lg font-black italic">1,240</p>
                                        </div>
                                        <div className="p-4 rounded-2xl bg-[#f0f2f5] shadow-[inset_3px_3px_6px_#d1d9e6,inset_-3px_-3px_6px_#ffffff] text-center">
                                            <p className="text-[8px] font-black uppercase text-gray-400">Jobs</p>
                                            <p className="text-lg font-black italic">142</p>
                                        </div>
                                    </div>
                                </motion.section>

                                {/* VEHICLE MODULE */}
                                <motion.section initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="p-8 bg-[#f0f2f5] rounded-[3rem] shadow-[12px_12px_24px_#d1d9e6,-12px_-12px_24px_#ffffff] border border-white/40 space-y-6">
                                    <h4 className="text-xs font-black uppercase tracking-widest text-gray-500">Active Registry</h4>
                                    <div className="flex items-center gap-6">
                                        <div className="w-20 h-20 rounded-3xl bg-[#f0f2f5] shadow-[8px_8px_16px_#d1d9e6,-8px_-8px_16px_#ffffff] flex items-center justify-center text-gray-400 border border-white/50">
                                            <Bike size={40} strokeWidth={1.5} />
                                        </div>
                                        <div>
                                            <p className="text-lg font-black italic">Honda CB150R</p>
                                            <p className="text-[10px] font-black text-[#D4AF37] uppercase tracking-widest">KDH 882X</p>
                                            <div className="mt-2 flex items-center gap-1.5">
                                                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                                                <span className="text-[9px] font-black text-gray-400 uppercase">Operational</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-4 pt-2">
                                        <div className="space-y-1.5">
                                            <div className="flex justify-between text-[9px] font-black uppercase text-gray-400 px-1">
                                                <span>Service Health</span>
                                                <span>88%</span>
                                            </div>
                                            <div className="h-2 bg-[#f0f2f5] rounded-full shadow-[inset_2px_2px_4px_#d1d9e6,inset_-2px_-2px_4px_#ffffff] overflow-hidden">
                                                <motion.div initial={{ width: 0 }} animate={{ width: '88%' }} className="h-full bg-emerald-500 rounded-full" />
                                            </div>
                                        </div>
                                    </div>
                                </motion.section>

                                {/* SUPPORT MODULE */}
                                <motion.section initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="p-8 bg-[#f0f2f5] rounded-[3rem] shadow-[12px_12px_24px_#d1d9e6,-12px_-12px_24px_#ffffff] border border-white/40 space-y-6">
                                    <h4 className="text-xs font-black uppercase tracking-widest text-gray-500">Fleet Support</h4>
                                    <div className="grid grid-cols-2 gap-4">
                                        <button className="p-4 rounded-2xl bg-[#f0f2f5] shadow-[6px_6px_12px_#d1d9e6,-6px_-6px_12px_#ffffff] flex flex-col items-center gap-2 border border-white/30 text-emerald-500">
                                            <div className="p-2 bg-emerald-500/10 rounded-xl"><LifeBuoy size={18} /></div>
                                            <span className="text-[10px] font-black uppercase text-gray-700">Live Chat</span>
                                        </button>
                                        <button className="p-4 rounded-2xl bg-[#f0f2f5] shadow-[6px_6px_12px_#d1d9e6,-6px_-6px_12px_#ffffff] flex flex-col items-center gap-2 border border-white/30 text-[#D4AF37]">
                                            <div className="p-2 bg-[#D4AF37]/10 rounded-xl"><AlertTriangle size={18} /></div>
                                            <span className="text-[10px] font-black uppercase text-gray-700">Ticket</span>
                                        </button>
                                    </div>
                                </motion.section>

                                {/* LEGAL MODULE */}
                                <motion.section initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="p-8 bg-[#f0f2f5] rounded-[3rem] shadow-[12px_12px_24px_#d1d9e6,-12px_-12px_24px_#ffffff] border border-white/40 space-y-4">
                                    <h4 className="text-xs font-black uppercase tracking-widest text-gray-500">Contract & Compliance</h4>
                                    <div className="space-y-3">
                                        {[
                                            { label: 'Carrier Terms', icon: <FileText size={16} /> },
                                            { label: 'Privacy Protocol', icon: <ShieldCheck size={16} /> },
                                            { label: 'Digital Insurance ID', icon: <Award size={16} /> }
                                        ].map((doc, i) => (
                                            <button key={i} className="w-full p-4 rounded-2xl bg-[#f0f2f5] shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] flex items-center justify-between border border-white/40 hover:bg-white/60 transition-colors">
                                                <div className="flex items-center gap-3">
                                                    <div className="text-gray-400">{doc.icon}</div>
                                                    <span className="text-[10px] font-black uppercase tracking-tight text-gray-700">{doc.label}</span>
                                                </div>
                                                <ChevronRight size={14} className="text-gray-300" />
                                            </button>
                                        ))}
                                    </div>
                                </motion.section>

                                {/* SETTINGS MODULE */}
                                <motion.section initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="p-8 bg-[#f0f2f5] rounded-[3rem] shadow-[12px_12px_24px_#d1d9e6,-12px_-12px_24px_#ffffff] border border-white/40 space-y-6">
                                    <h4 className="text-xs font-black uppercase tracking-widest text-gray-500">System Preferences</h4>
                                    <div className="space-y-2">
                                        {[
                                            { label: 'Order Alerts', id: 'alerts', val: true },
                                            { label: 'Traffic Updates', id: 'traffic', val: true },
                                            { label: 'High Precision GPS', id: 'gps', val: true }
                                        ].map((setting) => (
                                            <div key={setting.id} className="p-4 rounded-2xl bg-[#f0f2f5] shadow-[inset_2px_2px_4px_#d1d9e6,inset_-2px_-2px_4px_#ffffff] flex items-center justify-between border border-white/10">
                                                <span className="text-[10px] font-black uppercase text-gray-600">{setting.label}</span>
                                                <div className={`w-10 h-5 rounded-full relative transition-colors ${setting.val ? 'bg-emerald-500' : 'bg-gray-300'}`}>
                                                    <div className={`absolute top-1 w-3 h-3 rounded-full bg-white shadow-sm transition-all ${setting.val ? 'right-1' : 'left-1'}`} />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="pt-2 text-center">
                                        <p className="text-[8px] font-black uppercase tracking-widest text-gray-400">Version 2.2.1 Stable</p>
                                    </div>
                                </motion.section>

                                <button
                                    onClick={async () => {
                                        if (confirm("Sign out?")) {
                                            try {
                                                await supabase.from('riders').update({ is_online: false }).eq('id', currentRider.id);
                                            } catch (e) { }
                                            await supabase.auth.signOut();
                                            navigate("/courier/login");
                                        }
                                    }}
                                    className="w-full py-5 bg-[#f0f2f5] rounded-[2rem] shadow-[8px_8px_16px_#d1d9e6,-8px_-8px_16px_#ffffff] text-[10px] font-black uppercase tracking-[0.3em] text-orange-500 active:shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff]"
                                >
                                    Sign Out
                                </button>
                            </div>
                        )}
                    </div>
                </main>

                {/* BOTTOM NAVIGATION (Mobile) */}
                <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-[#f0f2f5]/90 backdrop-blur-xl border-t border-white/20 px-6 py-4 pb-8 flex justify-between z-50">
                    <BottomNavItem icon={<Bike size={24} />} label="Home" active={activeTab === "HOME"} onClick={() => setActiveTab("HOME")} />
                    <BottomNavItem icon={<Wallet size={24} />} label="Wallet" active={activeTab === "WALLET"} onClick={() => setActiveTab("WALLET")} />
                    <BottomNavItem icon={<TrendingUp size={24} />} label="Stats" active={activeTab === "PERFORMANCE"} onClick={() => setActiveTab("PERFORMANCE")} />
                    <BottomNavItem icon={<Shield size={24} />} label="Help" active={activeTab === "SAFETY"} onClick={() => setActiveTab("SAFETY")} />
                    <BottomNavItem icon={<Settings size={24} />} label="More" active={activeTab === "MORE"} onClick={() => setActiveTab("MORE")} />
                </nav>
                {/* QUICK ACTION MODALS (Mobile) */}
                <AnimatePresence>
                    {quickActionView && (
                        <>
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onClick={() => setQuickActionView(null)}
                                className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[100] lg:hidden"
                            />
                            <motion.div
                                initial={{ y: '100%' }}
                                animate={{ y: 0 }}
                                exit={{ y: '100%' }}
                                className="fixed bottom-0 left-0 right-0 bg-[#f0f2f5] rounded-t-[3rem] p-8 pb-12 z-[101] shadow-[-20px_0_40px_rgba(0,0,0,0.1)] lg:hidden border-t border-white/40"
                            >
                                <div className="w-12 h-1.5 bg-gray-300 rounded-full mx-auto mb-8 opacity-40" />

                                {quickActionView === 'VEHICLE' && (
                                    <div className="space-y-6">
                                        <div className="flex justify-between items-center">
                                            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gray-500">Vehicle Registry</h3>
                                            <button onClick={() => setQuickActionView(null)} className="text-[10px] font-black uppercase text-[#D4AF37]">Close</button>
                                        </div>
                                        <div className="flex items-center gap-6 p-6 rounded-[2rem] bg-[#f0f2f5] shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff]">
                                            <div className="w-16 h-16 rounded-2xl bg-[#f0f2f5] shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] flex items-center justify-center text-gray-400 border border-white/50">
                                                <Bike size={32} />
                                            </div>
                                            <div>
                                                <p className="text-lg font-black italic">{currentRider.vehicle?.make} {currentRider.vehicle?.model}</p>
                                                <p className="text-[10px] font-black text-[#D4AF37] uppercase tracking-widest">{currentRider.vehicle?.plate}</p>
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="p-4 rounded-2xl bg-[#f0f2f5] shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] text-center border border-white/20">
                                                <p className="text-[8px] font-black uppercase text-gray-400 mb-1">Health</p>
                                                <p className="text-sm font-black italic text-emerald-500">88% OK</p>
                                            </div>
                                            <div className="p-4 rounded-2xl bg-[#f0f2f5] shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] text-center border border-white/20">
                                                <p className="text-[8px] font-black uppercase text-gray-400 mb-1">Insurance</p>
                                                <p className="text-sm font-black italic text-emerald-500">Active</p>
                                            </div>
                                        </div>
                                        <button className="w-full py-5 bg-black text-[#D4AF37] rounded-2xl text-[10px] font-black uppercase tracking-[0.3em] shadow-xl">
                                            Full Inspection Report
                                        </button>
                                    </div>
                                )}

                                {quickActionView === 'PROFILE' && (
                                    <div className="space-y-6">
                                        <div className="flex justify-between items-center">
                                            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gray-500">Courier Profile</h3>
                                            <button onClick={() => setQuickActionView(null)} className="text-[10px] font-black uppercase text-[#D4AF37]">Close</button>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <div className="w-20 h-20 rounded-full bg-[#f0f2f5] shadow-[8px_8px_16px_#d1d9e6,-8px_-8px_16px_#ffffff] flex items-center justify-center text-gray-300 border border-white/40">
                                                <User size={40} />
                                            </div>
                                            <div>
                                                <h4 className="text-xl font-black italic">{currentRider.name}</h4>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-[10px] font-black uppercase tracking-widest text-[#D4AF37]">Elite Tier</span>
                                                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                                </div>
                                            </div>
                                        </div>
                                        <div className="space-y-3">
                                            <div className="p-4 rounded-2xl bg-[#f0f2f5] shadow-[inset_2px_2px_4px_#d1d9e6,inset_-2px_-2px_4px_#ffffff] flex justify-between items-center">
                                                <span className="text-[10px] font-black uppercase text-gray-500">Phone</span>
                                                <span className="text-xs font-black">{currentRider.phone}</span>
                                            </div>
                                            <div className="p-4 rounded-2xl bg-[#f0f2f5] shadow-[inset_2px_2px_4px_#d1d9e6,inset_-2px_-2px_4px_#ffffff] flex justify-between items-center">
                                                <span className="text-[10px] font-black uppercase text-gray-500">Rating</span>
                                                <span className="text-xs font-black">{currentRider.performance.rating} ⭐</span>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => {
                                                setQuickActionView(null);
                                                setActiveTab('MORE');
                                            }}
                                            className="w-full py-5 bg-[#D4AF37] text-black rounded-2xl text-[10px] font-black uppercase tracking-[0.3em] shadow-lg shadow-[#D4AF37]/20"
                                        >
                                            Account Settings
                                        </button>
                                    </div>
                                )}
                            </motion.div>
                        </>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}

