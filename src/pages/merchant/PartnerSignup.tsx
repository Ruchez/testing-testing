import { motion } from 'framer-motion';
import { Mail, ArrowRight, Store, ArrowLeft, Lock as LockIcon, UtensilsCrossed, ShoppingBag } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { useState } from 'react';
import { supabase } from '../../lib/supabaseClient';

type OnboardingStep = 'IDENTITY' | 'DNA' | 'COMPLIANCE' | 'SUCCESS';
type MerchantType = 'Restaurant' | 'Supermarket' | 'Pharmacy';

export default function PartnerSignup() {
    const navigate = useNavigate();

    const [currentStep, setCurrentStep] = useState<OnboardingStep>('IDENTITY');

    // Form State
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        businessName: '',
        type: 'Restaurant' as MerchantType,
        address: '',
        phone: '',
        kraPin: '',
        healthPermit: '',
        mpesaTill: ''
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const updateField = (field: string, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // If not in the final step, just proceed
        if (currentStep === 'IDENTITY') {
            setCurrentStep('DNA');
            return;
        }
        if (currentStep === 'DNA') {
            setCurrentStep('COMPLIANCE');
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const { data, error: authError } = await supabase.auth.signUp({
                email: formData.email,
                password: formData.password,
                options: {
                    emailRedirectTo: `${window.location.origin}/partner/dashboard`,
                    data: {
                        full_name: formData.businessName,
                        role: 'merchant',
                        merchant_type: formData.type,
                        address: formData.address,
                        phone: formData.phone,
                        kra_pin: formData.kraPin,
                        health_permit: formData.healthPermit,
                        mpesa_till: formData.mpesaTill,
                        status: 'PENDING'
                    }
                }
            });

            if (authError) throw authError;

            if (data.user) {
                setCurrentStep('SUCCESS');
                // navigate('/auth/verify-email', { state: { email: formData.email } });
            }
        } catch (err: any) {
            let message = err.message || 'Signup failed';
            if (message.toLowerCase().includes('rate limit')) {
                message = "Email rate limit reached. Please wait a while before trying again, or use a different email.";
            }
            setError(message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#FDFBF7] flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
            {/* Architectural Grid Background */}
            <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#D4AF37 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

            <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
                <Link
                    to="/partner/login"
                    className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D4AF37] mb-8 hover:opacity-70 transition-all group mx-auto w-fit"
                >
                    <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
                    Back to Login
                </Link>
                <Link to="/" className="flex justify-center mb-12 group transition-all">
                    <span className="font-heading font-bold text-3xl tracking-tighter text-gray-900 group-hover:text-[#D4AF37]">
                        Muncheez<span className="text-[#D4AF37]">.</span>
                    </span>
                </Link>

                <div className="text-center space-y-4 mb-12">
                    <div className="flex justify-center gap-2 mb-4">
                        {['IDENTITY', 'DNA', 'COMPLIANCE'].map((s, i) => (
                            <div
                                key={s}
                                className={`h-1 w-12 rounded-full transition-all duration-500 ${['IDENTITY', 'DNA', 'COMPLIANCE', 'SUCCESS'].indexOf(currentStep) >= i
                                    ? 'bg-[#D4AF37] shadow-[0_0_10px_rgba(212,175,55,0.4)]'
                                    : 'bg-gray-200'
                                    }`}
                            />
                        ))}
                    </div>
                    <h2 className="text-4xl font-heading font-bold text-gray-900 tracking-tight">
                        {currentStep === 'IDENTITY' && "Partner Genesis."}
                        {currentStep === 'DNA' && "Business DNA."}
                        {currentStep === 'COMPLIANCE' && "Audit Ready."}
                        {currentStep === 'SUCCESS' && "Verification Sent."}
                    </h2>
                    <p className="text-sm text-gray-500 font-light italic">
                        {currentStep === 'IDENTITY' && "Secure your spot in Nairobi's premier collective."}
                        {currentStep === 'DNA' && "Define your category and physical presence."}
                        {currentStep === 'COMPLIANCE' && "Finalize legal and settlement requirements."}
                        {currentStep === 'SUCCESS' && "Check your inbox to activate your terminal."}
                    </p>
                </div>
            </div>

            <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
                className="sm:mx-auto sm:w-full sm:max-w-md relative z-10"
            >
                {currentStep === 'SUCCESS' ? (
                    <div className="bg-white py-12 px-8 shadow-2xl border border-[#D4AF37]/10 sm:rounded-[2.5rem] text-center space-y-8">
                        <div className="w-20 h-20 bg-[#D4AF37]/10 rounded-full flex items-center justify-center mx-auto text-[#D4AF37]">
                            <Mail size={40} />
                        </div>
                        <h3 className="text-2xl font-heading font-bold">Verify Your Email</h3>
                        <p className="text-sm text-gray-500 max-w-sm mx-auto">
                            We've sent a secure link to <strong>{formData.email}</strong>. <br /><br />
                            <strong>You MUST click that link to verify your email before logging in.</strong> Once verified, return here to log into your terminal.
                        </p>
                        <button
                            onClick={() => navigate('/partner/login')}
                            className="w-full py-4 bg-black text-white rounded-2xl font-bold uppercase tracking-widest text-xs hover:bg-[#D4AF37] hover:text-black transition-all"
                        >
                            Proceed to Login
                        </button>
                    </div>
                ) : (
                    <div className="bg-white py-12 px-8 shadow-[0_48px_96px_-32px_rgba(212,175,55,0.15)] border border-[#D4AF37]/10 sm:rounded-[2.5rem] sm:px-12 ring-1 ring-black/5">
                        {error && (
                            <div className="mb-6 p-4 bg-red-50 rounded-xl border border-red-100 flex items-center gap-3">
                                <div className="w-1.5 h-1.5 rounded-full bg-red-400" />
                                <p className="text-xs font-bold text-red-600 tracking-tight">{error}</p>
                            </div>
                        )}

                        <form className="space-y-8" onSubmit={handleSubmit}>
                            {currentStep === 'IDENTITY' && (
                                <div className="space-y-8">
                                    <div>
                                        <label className="block text-[10px] font-bold uppercase tracking-[0.3em] text-[#D4AF37] mb-3">Business Name</label>
                                        <div className="relative">
                                            <div className="absolute inset-y-0 left-0 flex items-center pointer-events-none text-gray-400"><Store size={16} /></div>
                                            <input type="text" required value={formData.businessName} onChange={(e) => updateField('businessName', e.target.value)} className="block w-full px-8 py-3 border-b border-gray-100 bg-transparent text-gray-900 focus:outline-none focus:border-[#D4AF37] sm:text-sm transition-all" placeholder="e.g., Mama’s Kitchen" />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-bold uppercase tracking-[0.3em] text-[#D4AF37] mb-3">Business Email</label>
                                        <div className="relative">
                                            <div className="absolute inset-y-0 left-0 flex items-center pointer-events-none text-gray-400"><Mail size={16} /></div>
                                            <input type="email" required value={formData.email} onChange={(e) => updateField('email', e.target.value)} className="block w-full px-8 py-3 border-b border-gray-100 bg-transparent text-gray-900 focus:outline-none focus:border-[#D4AF37] sm:text-sm transition-all" placeholder="business@legacy.com" />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-bold uppercase tracking-[0.3em] text-[#D4AF37] mb-3">Create Password</label>
                                        <div className="relative">
                                            <div className="absolute inset-y-0 left-0 flex items-center pointer-events-none text-gray-400"><LockIcon size={16} /></div>
                                            <input type="password" required value={formData.password} onChange={(e) => updateField('password', e.target.value)} className="block w-full px-8 py-3 border-b border-gray-100 bg-transparent text-gray-900 focus:outline-none focus:border-[#D4AF37] sm:text-sm transition-all" placeholder="Minimum 8 characters" />
                                        </div>
                                    </div>
                                </div>
                            )}

                            {currentStep === 'DNA' && (
                                <div className="space-y-8">
                                    <div>
                                        <label className="block text-[10px] font-bold uppercase tracking-[0.3em] text-[#D4AF37] mb-4">Business Category</label>
                                        <div className="grid grid-cols-1 gap-3">
                                            {['Restaurant', 'Supermarket', 'Pharmacy'].map((type) => (
                                                <button
                                                    key={type}
                                                    type="button"
                                                    onClick={() => setFormData(prev => ({ ...prev, type: type as MerchantType }))}
                                                    className={`w-full p-4 rounded-xl border-2 transition-all flex items-center justify-between group ${formData.type === type ? 'border-[#D4AF37] bg-[#D4AF37]/5' : 'border-gray-50 hover:border-gray-200'
                                                        }`}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${formData.type === type ? 'bg-[#D4AF37] text-white' : 'bg-gray-100 text-gray-400'
                                                            }`}>
                                                            {type === 'Restaurant' && <UtensilsCrossed size={18} />}
                                                            {type === 'Supermarket' && <ShoppingBag size={18} />}
                                                            {type === 'Pharmacy' && <Store size={18} />}
                                                        </div>
                                                        <span className={`text-sm font-bold tracking-tight ${formData.type === type ? 'text-black' : 'text-gray-500'}`}>
                                                            {type}
                                                        </span>
                                                    </div>
                                                    <div className={`w-4 h-4 rounded-full border-2 transition-all ${formData.type === type ? 'border-[#D4AF37] bg-[#D4AF37] shadow-[0_0_0_2px_white_inset]' : 'border-gray-200'
                                                        }`} />
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-bold uppercase tracking-[0.3em] text-[#D4AF37] mb-3">Physical Address / Branch</label>
                                        <input type="text" required value={formData.address} onChange={(e) => updateField('address', e.target.value)} className="block w-full px-4 py-3 border-b border-gray-100 bg-transparent text-gray-900 focus:outline-none focus:border-[#D4AF37] text-sm transition-all" placeholder="e.g., Sarit Centre, Westlands" />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-bold uppercase tracking-[0.3em] text-[#D4AF37] mb-3">Business Phone</label>
                                        <input type="tel" required value={formData.phone} onChange={(e) => updateField('phone', e.target.value)} className="block w-full px-4 py-3 border-b border-gray-100 bg-transparent text-gray-900 focus:outline-none focus:border-[#D4AF37] text-sm transition-all font-mono" placeholder="+254..." />
                                    </div>
                                </div>
                            )}

                            {currentStep === 'COMPLIANCE' && (
                                <div className="space-y-8">
                                    <div className="p-4 bg-amber-50 border border-amber-100 rounded-xl">
                                        <p className="text-[10px] font-bold text-amber-700 uppercase tracking-widest leading-relaxed">
                                            Compliance is required for all legal entities operating on the Muncheez Network.
                                        </p>
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-bold uppercase tracking-[0.3em] text-[#D4AF37] mb-3">KRA PIN Number</label>
                                        <input type="text" required value={formData.kraPin} onChange={(e) => updateField('kraPin', e.target.value.toUpperCase())} className="block w-full px-4 py-3 border-b border-gray-100 bg-transparent text-gray-900 focus:outline-none focus:border-[#D4AF37] text-sm transition-all font-mono uppercase" placeholder="P00..." />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-bold uppercase tracking-[0.3em] text-[#D4AF37] mb-3">Health Permit Status</label>
                                        <select required value={formData.healthPermit} onChange={(e) => updateField('healthPermit', e.target.value)} className="block w-full px-4 py-3 border-b border-gray-100 bg-transparent text-gray-900 focus:outline-none focus:border-[#D4AF37] text-sm transition-all">
                                            <option value="">Select Status</option>
                                            <option value="VALID">Valid Permit Held</option>
                                            <option value="RENEWAL">Renewal in Progress</option>
                                            <option value="NEW">New Application</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-bold uppercase tracking-[0.3em] text-[#D4AF37] mb-3">M-Pesa Till / Paybill</label>
                                        <input type="text" required value={formData.mpesaTill} onChange={(e) => updateField('mpesaTill', e.target.value)} className="block w-full px-4 py-3 border-b border-gray-100 bg-transparent text-gray-900 focus:outline-none focus:border-[#D4AF37] text-sm transition-all font-mono" placeholder="Enter Shortcode" />
                                    </div>
                                </div>
                            )}

                            <div className="flex gap-4">
                                {currentStep !== 'IDENTITY' && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (currentStep === 'DNA') setCurrentStep('IDENTITY');
                                            if (currentStep === 'COMPLIANCE') setCurrentStep('DNA');
                                        }}
                                        className="w-20 flex justify-center items-center py-5 border border-gray-100 rounded-2xl text-gray-400 hover:text-black hover:border-black transition-all"
                                    >
                                        <ArrowLeft size={18} />
                                    </button>
                                )}
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="group flex-1 flex justify-between items-center py-5 px-8 rounded-2xl text-sm font-bold text-white bg-gray-900 hover:bg-[#D4AF37] disabled:bg-gray-400 transition-all duration-500 uppercase tracking-widest shadow-xl shadow-gray-100"
                                >
                                    {loading ? 'Processing...' : currentStep === 'COMPLIANCE' ? 'Finalize Onboarding' : 'Continue'}
                                    <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                                </button>
                            </div>
                        </form>

                        <div className="mt-10 flex flex-col gap-6 text-center border-t border-gray-50 pt-8">
                            <Link to="/partner/login" className="text-xs font-bold text-[#D4AF37] uppercase tracking-widest hover:underline">
                                Already a Partner? Sign in
                            </Link>

                            <div className="flex flex-col gap-3 pt-2">
                                <span className="text-[10px] font-bold uppercase tracking-widest text-gray-300 block">Genesis Audit</span>
                                <div className="flex items-center justify-center gap-4">
                                    <Link to="/signup" className="text-[10px] font-bold text-gray-400 hover:text-[#4A90E2] uppercase tracking-[0.2em]">Customer</Link>
                                    <span className="w-1 h-1 rounded-full bg-gray-100" />
                                    <Link to="/courier/signup" className="text-[10px] font-bold text-gray-400 hover:text-black uppercase tracking-[0.2em]">Courier</Link>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </motion.div>
        </div>
    );
}
