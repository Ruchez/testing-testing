import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowLeft, Mail, Lock, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabaseClient';

export default function PartnerLogin() {
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        try {
            const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password });
            if (authError) throw authError;

            if (data.user) {
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('role')
                    .eq('id', data.user.id)
                    .single();

                if (profile && profile.role !== 'merchant') {
                    await supabase.auth.signOut();
                    setError(`This account is registered as a ${profile.role}. Please use the correct portal for your account type.`);
                    return;
                }

                navigate('/partner/dashboard');
            }
        } catch (err: any) {
            setError(err.message || 'Invalid business email or password.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#FDFBF7] flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
            {/* Architectural Grid Background */}
            <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#D4AF37 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

            <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
                <Link
                    to="/"
                    className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D4AF37] mb-8 hover:opacity-70 transition-all group mx-auto w-fit"
                >
                    <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
                    Back to Selection
                </Link>
                <Link to="/" className="flex justify-center mb-12 group transition-all">
                    <span className="font-heading font-bold text-3xl tracking-tighter text-gray-900 group-hover:text-[#D4AF37]">
                        Muncheez<span className="text-[#D4AF37]">.</span>
                    </span>
                </Link>
                <div className="text-center space-y-4">
                    <h2 className="text-4xl font-heading font-light text-gray-900 tracking-tight">
                        Partner Portal.
                    </h2>
                    <p className="text-sm text-gray-500 font-light italic">
                        "Empowering Nairobi’s Local Legends."
                    </p>
                </div>
            </div>

            <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
                className="mt-12 sm:mx-auto sm:w-full sm:max-w-md relative z-10"
            >
                <div className="bg-white py-12 px-8 shadow-[0_48px_96px_-32px_rgba(212,175,55,0.15)] border border-[#D4AF37]/10 sm:rounded-[2.5rem] sm:px-12 ring-1 ring-black/5">
                    <form onSubmit={handleLogin} className="space-y-8">
                        {error && (
                            <div className="bg-red-50 text-red-600 p-4 rounded-xl text-xs font-bold uppercase tracking-widest border border-red-100 italic">
                                {error}
                            </div>
                        )}
                        <div>
                            <label className="block text-[10px] font-bold uppercase tracking-[0.3em] text-[#D4AF37] mb-3">
                                Business Email
                            </label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 flex items-center pointer-events-none text-gray-400">
                                    <Mail size={16} />
                                </div>
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="block w-full px-6 py-3 border-b border-gray-100 bg-transparent text-gray-900 focus:outline-none focus:border-[#D4AF37] sm:text-sm transition-all"
                                    placeholder="business@legacy.com"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-[10px] font-bold uppercase tracking-[0.3em] text-[#D4AF37] mb-3">
                                Password
                            </label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 flex items-center pointer-events-none text-gray-400">
                                    <Lock size={16} />
                                </div>
                                <input
                                    type="password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="block w-full px-6 py-3 border-b border-gray-100 bg-transparent text-gray-900 focus:outline-none focus:border-[#D4AF37] sm:text-sm transition-all"
                                    placeholder="••••••••"
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="group w-full flex justify-between items-center py-5 px-8 rounded-2xl text-sm font-bold text-white bg-gray-900 hover:bg-[#D4AF37] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-500 uppercase tracking-widest"
                        >
                            {isLoading ? (
                                <>
                                    Authenticating...
                                    <Loader2 size={18} className="animate-spin" />
                                </>
                            ) : (
                                <>
                                    Enter Portal
                                    <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                                </>
                            )}
                        </button>
                    </form>

                    <div className="mt-10 flex flex-col gap-6 text-center border-t border-gray-50 pt-8">
                        <Link to="/partner/signup" className="text-xs font-bold text-[#D4AF37] uppercase tracking-widest hover:underline">
                            Request to Join the Collective
                        </Link>

                        <div className="flex flex-col gap-3 pt-2">
                            <span className="text-[10px] font-bold uppercase tracking-widest text-gray-300 block">Wrong Door?</span>
                            <div className="flex items-center justify-center gap-4">
                                <Link to="/login" className="text-[10px] font-bold text-gray-400 hover:text-[#4A90E2] uppercase tracking-[0.2em]">Customer Sign In</Link>
                                <span className="w-1 h-1 rounded-full bg-gray-100" />
                                <Link to="/courier/login" className="text-[10px] font-bold text-gray-400 hover:text-black uppercase tracking-[0.2em]">Courier Terminal</Link>
                            </div>
                        </div>
                    </div>
                </div>
            </motion.div>
        </div>
    );
}
