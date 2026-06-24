import { useParams, useNavigate } from 'react-router-dom';
import { useMockDatabase } from '../../context/MockDatabaseContext';
import { motion } from 'framer-motion';
import { Clock, ChevronLeft, Package, Bike } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function OrderStatus() {
    const { orderId } = useParams();
    const navigate = useNavigate();
    const { orders, merchants } = useMockDatabase();

    // In a real app, we'd fetch the order. Here we find it in mock DB or simulate it.
    const order = orders.find(o => o.id === orderId) || {
        id: orderId,
        status: 'PREPARING',
        total: 1250,
        merchantId: 'm1', // Fallback
        items: [],
        time_placed: new Date().toISOString()
    };

    const merchant = merchants.find(m => m.id === (order as any).merchantId) || merchants[0];

    // Simulate progress
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        // Animate progress bar
        const timer = setTimeout(() => setProgress(35), 500);
        return () => clearTimeout(timer);
    }, []);

    return (
        <div className="min-h-screen bg-[#FDFBF7] text-gray-900 font-sans pb-12">
            {/* Header */}
            <header className="bg-white border-b border-gray-100 px-6 py-4 sticky top-0 z-50">
                <div className="max-w-2xl mx-auto flex items-center justify-between">
                    <button onClick={() => navigate('/')} className="w-10 h-10 flex items-center justify-center hover:bg-gray-50 rounded-xl transition-all">
                        <ChevronLeft size={20} />
                    </button>
                    <h1 className="font-heading font-black tracking-tight">Order #{orderId}</h1>
                    <div className="w-10" />
                </div>
            </header>

            <main className="max-w-2xl mx-auto px-6 py-8 space-y-8">
                {/* Status Card */}
                <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="bg-white rounded-[2.5rem] p-8 shadow-[0_12px_48px_-12px_rgba(0,0,0,0.05)] text-center relative overflow-hidden"
                >
                    <div className="absolute top-0 left-0 w-full h-2 bg-gray-100">
                        <motion.div
                            className="h-full bg-[#D4AF37]"
                            initial={{ width: 0 }}
                            animate={{ width: `${progress}%` }}
                            transition={{ duration: 1.5, ease: "circOut" }}
                        />
                    </div>

                    <div className="w-24 h-24 bg-green-50 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6 ring-8 ring-green-50/50">
                        <Package size={40} />
                    </div>

                    <h2 className="text-3xl font-heading font-black tracking-tighter mb-2">Preparing your order</h2>
                    <p className="text-gray-400 font-medium">The kitchen is working on your magic.</p>

                    <div className="mt-8 flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-widest bg-gray-50 py-3 rounded-xl mx-auto max-w-[200px]">
                        <Clock size={16} className="text-[#D4AF37]" />
                        <span>Arriving in 25-35 min</span>
                    </div>
                </motion.div>

                {/* Rider Card (Placeholder) */}
                <div className="bg-white rounded-[2rem] p-6 border border-gray-100 flex items-center gap-6 opacity-60 grayscale">
                    <div className="w-16 h-16 bg-gray-200 rounded-2xl flex items-center justify-center">
                        <Bike size={24} className="text-gray-400" />
                    </div>
                    <div>
                        <h3 className="font-heading font-black text-lg">Rider Assignment</h3>
                        <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">Pending Merchant Confirmation</p>
                    </div>
                </div>

                {/* Order Details */}
                <div className="space-y-6">
                    <h3 className="font-heading font-black text-xl px-2">Order Summary</h3>
                    <div className="bg-white rounded-[2rem] p-8 border border-gray-100">
                        <div className="flex items-center gap-4 mb-8 pb-8 border-b border-gray-100">
                            <div className="w-12 h-12 rounded-xl bg-gray-100 overflow-hidden">
                                <img src={merchant?.logoUrl} alt={merchant?.businessName} className="w-full h-full object-cover" />
                            </div>
                            <div>
                                <h4 className="font-bold text-lg leading-none mb-1">{merchant?.businessName}</h4>
                                <span className="text-xs text-gray-400 font-bold uppercase tracking-widest">{merchant?.type}</span>
                            </div>
                        </div>

                        <div className="space-y-4">
                            {(order as any).items?.map((item: any, i: number) => (
                                <div key={i} className="flex justify-between items-start">
                                    <div className="flex gap-3">
                                        <span className="font-bold text-gray-300">x{item.quantity}</span>
                                        <span className="font-bold text-gray-900">{item.name}</span>
                                    </div>
                                    <span className="font-medium text-gray-500">{(item.price * item.quantity).toLocaleString()}</span>
                                </div>
                            ))}
                        </div>

                        <div className="mt-8 pt-8 border-t border-gray-100 flex justify-between items-center">
                            <span className="font-black text-xl">Total</span>
                            <span className="font-heading font-black text-2xl tracking-tight">KES {order.total.toLocaleString()}</span>
                        </div>
                    </div>
                </div>

                <div className="text-center pt-8">
                    <button className="text-gray-400 font-bold text-xs uppercase tracking-widest hover:text-[#D4AF37] transition-colors">
                        Need Help? Contact Support
                    </button>
                </div>
            </main>
        </div>
    );
}
