import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Bike, Smartphone, Lock, ArrowRight, ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';
import { supabase } from '../../lib/supabaseClient';

export default function CourierLogin() {
    const navigate = useNavigate();

    // Auth State
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        try {
            const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password });
            if (authError) throw authError;

            if (data.user) {
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('role')
                    .eq('id', data.user.id)
                    .single();

                if (profile && profile.role !== 'courier') {
                    await supabase.auth.signOut();
                    const portals: Record<string, string> = {
                        customer: '/login',
                        merchant: '/partner/login',
                        admin: '/admin/login',
                    };
                    setError(`This account is registered as a ${profile.role}. Please use ${portals[profile.role] || 'the correct portal'}.`);
                    return;
                }

                navigate('/courier/dashboard');
            }
        } catch (err: any) {
            setError(err.message || 'Access Denied. Verification failed.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-white flex flex-col lg:flex-row overflow-hidden font-sans">

            {/* Left Column: Brand Visual (Classy & Minimalist) */}
            <div className="lg:w-[42%] xl:w-[45%] bg-[#f0f2f5] border-r border-white hidden lg:flex flex-col justify-between p-20 relative overflow-hidden">
                {/* Abstract Claymorphic Shapes for "Classy" vibe */}
                <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-[#f0f2f5] shadow-[20px_20px_60px_#d1d9e6,-20px_-20px_60px_#ffffff] blur-sm opacity-50" />
                <div className="absolute bottom-[-5%] right-[-5%] w-[300px] h-[300px] rounded-full bg-[#f0f2f5] shadow-[inset_20px_20px_60px_#d1d9e6,inset_-20px_-20px_60px_#ffffff] blur-sm opacity-50" />

                <div className="relative z-10">
                    <motion.div
                        initial={{ x: -20, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        className="flex items-center gap-4 mb-20"
                    >
                        <div className="w-12 h-12 rounded-2xl bg-[#f0f2f5] flex items-center justify-center shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] border border-white/40">
                            <Bike size={24} className="text-[#D4AF37]" />
                        </div>
                        <span className="text-xl font-black tracking-tighter uppercase italic">FleetOS<span className="text-[#D4AF37]">.</span></span>
                    </motion.div>

                    <motion.div
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.2 }}
                    >
                        <h2 className="text-5xl font-black tracking-tighter leading-none mb-6">
                            ELITE<br />OPERATOR<br /><span className="text-[#D4AF37]">TERMINAL</span>
                        </h2>
                        <p className="text-gray-400 text-sm font-bold uppercase tracking-[0.2em] max-w-sm leading-relaxed">
                            Secure authentication gateway for Nairobi's premier courier network.
                        </p>
                    </motion.div>
                </div>

                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.4 }}
                    className="relative z-10"
                >
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600">Core Systems Active</span>
                    </div>
                    <p className="text-gray-300 text-[10px] font-black uppercase tracking-[0.4em]">Muncheez Intelligence &copy; 2026</p>
                </motion.div>
            </div>

            {/* Right Column: Interaction Form */}
            <div className="flex-1 flex flex-col items-center justify-center p-8 lg:p-20 bg-white">
                <div className="w-full max-w-md">
                    {/* Mobile Branding (Only visible on small screens) */}
                    <div className="lg:hidden text-center mb-12">
                        <Link
                            to="/"
                            className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-[#D4AF37] mb-8 hover:opacity-70 transition-all group"
                        >
                            <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
                            Back to Selection
                        </Link>
                        <div className="w-16 h-16 rounded-[1.5rem] bg-[#f0f2f5] flex items-center justify-center shadow-[8px_8px_16px_#d1d9e6,-8px_-8px_16px_#ffffff] mx-auto mb-6 border border-white/50">
                            <Bike size={32} className="text-[#D4AF37]" />
                        </div>
                        <h1 className="text-2xl font-black tracking-tighter uppercase italic">
                            FleetOS<span className="text-[#D4AF37]">.</span> Terminal
                        </h1>
                    </div>

                    <div className="hidden lg:block mb-8">
                        <Link
                            to="/"
                            className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-gray-300 hover:text-black transition-all group"
                        >
                            <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
                            Back to Selection
                        </Link>
                    </div>

                    <div className="mb-10 lg:mb-14">
                        <h3 className="text-2xl font-black tracking-tight mb-2">Welcome Back</h3>
                        <p className="text-gray-400 text-[10px] font-black uppercase tracking-[0.2em]">Enter credentials to begin shift</p>
                    </div>

                    <form onSubmit={handleLogin} className="space-y-8">
                        <div className="space-y-3">
                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 ml-1">Operator Email</label>
                            <div className="relative">
                                <Smartphone className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-300" size={18} />
                                <input
                                    type="email"
                                    className="w-full bg-[#f0f2f5] shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff] rounded-2xl pl-16 pr-8 py-6 text-black placeholder-gray-300 focus:outline-none transition-all tracking-tight text-sm border-none hover:shadow-[inset_6px_6px_12px_#d1d9e6,inset_-6px_-6px_12px_#ffffff]"
                                    placeholder="operator@fleetos.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-3">
                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 ml-1">Secure Password</label>
                            <div className="relative">
                                <Lock className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-300" size={18} />
                                <input
                                    type="password"
                                    className="w-full bg-[#f0f2f5] shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff] rounded-2xl pl-16 pr-8 py-6 text-black placeholder-gray-300 focus:outline-none transition-all tracking-tight text-sm border-none hover:shadow-[inset_6px_6px_12px_#d1d9e6,inset_-6px_-6px_12px_#ffffff]"
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        {error && (
                            <motion.div
                                initial={{ scale: 0.9, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                className="bg-red-500/5 border border-red-500/10 text-red-500 py-4 rounded-2xl text-[10px] font-black uppercase text-center tracking-widest"
                            >
                                {error}
                            </motion.div>
                        )}

                        <div className="flex justify-end pt-10">
                            <button
                                type="submit"
                                disabled={isLoading}
                                className="group flex items-center gap-3 text-black disabled:opacity-30 transition-all hover:gap-5 border-none bg-transparent p-0 outline-none focus:outline-none"
                            >
                                <span className="font-serif italic text-xl border-b border-black/20 group-hover:border-black transition-all pb-1 leading-none uppercase tracking-widest">
                                    {isLoading ? 'Wait...' : 'login'}
                                </span>
                                <ArrowRight size={24} className="text-[#D4AF37] group-hover:translate-x-1 transition-transform" />
                            </button>
                        </div>
                    </form>

                    <div className="mt-14 pt-8 border-t border-gray-100 flex flex-col gap-6">
                        <div className="flex items-center justify-between">
                            <p className="text-gray-400 text-[10px] font-black uppercase tracking-widest">
                                New Operator?
                            </p>
                            <Link to="/courier/signup" className="text-black font-black uppercase text-[10px] tracking-widest border-b-2 border-[#D4AF37] pb-1 hover:border-black transition-all">
                                Apply to Drive
                            </Link>
                        </div>

                        <div className="flex flex-col gap-3 pt-2">
                            <span className="text-[10px] font-black uppercase tracking-widest text-gray-300 block">Wrong Door?</span>
                            <div className="flex items-center gap-4">
                                <Link to="/login" className="text-[10px] font-black text-gray-400 hover:text-[#4A90E2] uppercase tracking-[0.2em]">Customer Sign In</Link>
                                <span className="w-1 h-1 rounded-full bg-gray-100" />
                                <Link to="/partner/login" className="text-[10px] font-black text-gray-400 hover:text-[#D4AF37] uppercase tracking-[0.2em]">Merchant Portal</Link>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
