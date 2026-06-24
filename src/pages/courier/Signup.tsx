import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
    Bike,
    Car,
    Smartphone,
    Upload,
    Shield,
    CheckCircle,
    ArrowRight,
    ChevronLeft,
    User,
    Mail,
    Phone,
    Camera,
    Lock as LockIcon,
    ArrowLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../../lib/supabaseClient';

type Step = 'BIO' | 'FLEET' | 'ASSET' | 'SAFETY' | 'COMPLIANCE' | 'SUCCESS';
type VehicleType = 'Foot' | 'Bicycle' | 'Motorbike' | 'Car';

export default function CourierSignup() {
    const navigate = useNavigate();
    const [step, setStep] = useState<Step>('BIO');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Form State
    const [formData, setFormData] = useState({
        name: '',
        phone: '',
        email: '',
        password: '',
        vehicleType: 'Motorbike' as VehicleType,
        make: '',
        model: '',
        plate: '',
        docs: {
            id: false,
            license: false,
            logbook: false
        },
        safetyGear: {
            thermalBag: false,
            helmet: false,
            vest: false
        }
    });

    // const { registerRider } = useMockDatabase(); // Legacy: Now handled via Supabase Auth

    const handleNext = () => {
        if (step === 'BIO') setStep('FLEET');
        else if (step === 'FLEET') {
            if (formData.vehicleType === 'Foot') setStep('SAFETY');
            else setStep('ASSET');
        }
        else if (step === 'ASSET') setStep('SAFETY');
        else if (step === 'SAFETY') setStep('COMPLIANCE');
        else if (step === 'COMPLIANCE') {
            setIsLoading(true);

            // 2. Wrap mock logic in real Supabase Auth for Phase 2
            const registerCourier = async () => {
                try {
                    const { data, error: authError } = await supabase.auth.signUp({
                        email: formData.email,
                        password: formData.password,
                        options: {
                            emailRedirectTo: `${window.location.origin}/courier/dashboard`,
                            data: {
                                full_name: formData.name,
                                role: 'courier',
                                vehicle_type: formData.vehicleType
                            }
                        }
                    });

                    if (authError) throw authError;

                    if (data.user) {
                        // After successful auth, we still keep the "PENDING" seed entry for local tracking 
                        // but the real source of truth is now moving to profiles table in Supabase.
                        setStep('SUCCESS');
                    }
                } catch (err: any) {
                    let message = err.message || 'Registration failed';
                    if (message.toLowerCase().includes('rate limit')) {
                        message = "Email rate limit reached. Please wait a while before trying again, or use a different email.";
                    }
                    setError(message);
                } finally {
                    setIsLoading(false);
                }
            };

            registerCourier();
        }
    };

    const handleBack = () => {
        if (step === 'FLEET') setStep('BIO');
        else if (step === 'ASSET') setStep('FLEET');
        else if (step === 'SAFETY') {
            if (formData.vehicleType === 'Foot') setStep('FLEET');
            else setStep('ASSET');
        }
        else if (step === 'COMPLIANCE') setStep('SAFETY');
    };

    const toggleDoc = (doc: keyof typeof formData.docs) => {
        setFormData(prev => ({
            ...prev,
            docs: { ...prev.docs, [doc]: !prev.docs[doc] }
        }));
    };

    return (
        <div className="min-h-screen bg-white flex flex-col lg:flex-row overflow-hidden font-sans">

            {/* Left Column: Progress Sidebar (Classy & Informative) */}
            <div className="lg:w-[40%] xl:w-[35%] bg-[#f0f2f5] border-r border-white hidden lg:flex flex-col justify-between p-16 relative overflow-hidden">
                {/* Visual Flair */}
                <div className="absolute top-[-10%] left-[-10%] w-[400px] h-[400px] rounded-full bg-[#f0f2f5] shadow-[20px_20px_60px_#d1d9e6,-20px_-20px_60px_#ffffff] blur-sm opacity-50" />

                <div className="relative z-10">
                    <div className="flex items-center gap-4 mb-16">
                        <div className="w-10 h-10 rounded-2xl bg-[#f0f2f5] flex items-center justify-center shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] border border-white/40">
                            <Bike size={20} className="text-[#D4AF37]" />
                        </div>
                        <span className="text-lg font-black tracking-tighter uppercase italic text-black">FleetOS<span className="text-[#D4AF37]">.</span></span>
                    </div>

                    <h2 className="text-4xl font-black tracking-tighter leading-tight mb-12">
                        JOIN THE<br /><span className="text-[#D4AF37]">ELITE FLEET</span>
                    </h2>

                    {/* Classy Progress Indicator */}
                    <div className="space-y-8">
                        {[
                            { id: 'BIO', label: 'Operator Details' },
                            { id: 'FLEET', label: 'Vehicle Class' },
                            { id: 'ASSET', label: 'Asset Logs' },
                            { id: 'SAFETY', label: 'Safety Protocol' },
                            { id: 'COMPLIANCE', label: 'Verification' }
                        ].map((s, idx) => {
                            const isActive = step === s.id;
                            const isPast = ['BIO', 'FLEET', 'ASSET', 'SAFETY', 'COMPLIANCE', 'SUCCESS'].indexOf(step) > idx;

                            return (
                                <div key={s.id} className="flex items-center gap-6 group">
                                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${isActive
                                        ? 'bg-[#D4AF37] text-black shadow-lg shadow-[#D4AF37]/20 scale-110'
                                        : isPast ? 'bg-emerald-500 text-white' : 'bg-[#f0f2f5] text-gray-300 shadow-[2px_2px_4px_#d1d9e6,-2px_-2px_4px_#ffffff]'}`}>
                                        {isPast ? <CheckCircle size={14} /> : <span className="text-[10px] font-black">{idx + 1}</span>}
                                    </div>
                                    <div className="flex flex-col">
                                        <span className={`text-[10px] font-black uppercase tracking-[0.2em] transition-all ${isActive ? 'text-black opacity-100' : 'text-gray-400 opacity-60'}`}>
                                            Step 0{idx + 1}
                                        </span>
                                        <span className={`text-xs font-bold transition-all ${isActive ? 'text-black' : 'text-gray-400'}`}>
                                            {s.label}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className="relative z-10 pt-12 border-t border-gray-200">
                    <p className="text-gray-300 text-[10px] font-black uppercase tracking-[0.4em]">Muncheez Intelligence &copy; 2026</p>
                </div>
            </div>

            {/* Right Column: Interaction Form */}
            <div className="flex-1 flex flex-col items-center justify-center p-8 lg:p-20 bg-white">
                <div className="w-full max-w-md">
                    {/* Mobile Branding Component */}
                    <div className="lg:hidden text-center mb-10">
                        <Link
                            to="/courier/login"
                            className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-[#D4AF37] mb-8 hover:opacity-70 transition-all group"
                        >
                            <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
                            Back to Login
                        </Link>
                        <div className="w-12 h-12 rounded-2xl bg-[#f0f2f5] flex items-center justify-center shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] mx-auto mb-4 border border-white/40">
                            <Bike size={24} className="text-[#D4AF37]" />
                        </div>
                        <h1 className="text-xl font-black tracking-tighter uppercase italic">
                            FleetOS<span className="text-[#D4AF37]">.</span> Onboarding
                        </h1>
                    </div>

                    <div className="hidden lg:block mb-8">
                        <Link
                            to="/courier/login"
                            className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-gray-300 hover:text-black transition-all group"
                        >
                            <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
                            Back to Login
                        </Link>
                    </div>

                    <div className="mb-10 lg:mb-14">
                        <h3 className="text-2xl font-black tracking-tight mb-2">
                            {step === 'BIO' && "Operator Profile"}
                            {step === 'FLEET' && "Vehicle Selection"}
                            {step === 'ASSET' && "Asset Identity"}
                            {step === 'SAFETY' && "Safety Protocol"}
                            {step === 'COMPLIANCE' && "Document Scan"}
                            {step === 'SUCCESS' && "Verification Sent"}
                        </h3>
                        <p className="text-gray-400 text-[10px] font-black uppercase tracking-[0.2em]">Required for enterprise access</p>
                    </div>

                    {error && (
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="mb-8 p-4 bg-red-500/5 border border-red-500/10 text-red-500 rounded-2xl text-[10px] font-black uppercase text-center tracking-widest"
                        >
                            {error}
                        </motion.div>
                    )}

                    <AnimatePresence mode="wait">
                        {step === 'BIO' && (
                            <motion.div
                                key="bio"
                                initial={{ x: 20, opacity: 0 }}
                                animate={{ x: 0, opacity: 1 }}
                                exit={{ x: -20, opacity: 0 }}
                                className="space-y-6"
                            >
                                <div className="space-y-4">
                                    <Input icon={<User size={18} />} label="Full Legal Name" placeholder="e.g. Kevin Otieno" value={formData.name} onChange={(v) => setFormData({ ...formData, name: v })} />
                                    <Input icon={<Phone size={18} />} label="Phone Number (M-Pesa)" placeholder="07XX XXX XXX" value={formData.phone} onChange={(v) => setFormData({ ...formData, phone: v })} />
                                    <Input icon={<Mail size={18} />} label="Email Address" placeholder="k.otieno@fleetos.com" value={formData.email} onChange={(v) => setFormData({ ...formData, email: v })} />
                                    <Input icon={<LockIcon size={18} />} type="password" label="Secure Password" placeholder="••••••••" value={formData.password} onChange={(v) => setFormData({ ...formData, password: v })} />
                                </div>
                                <div className="flex items-center justify-between pt-8">
                                    <Link to="/courier/login" className="text-xs font-black uppercase tracking-widest text-[#D4AF37] hover:underline">
                                        Already an Operator? Sign in
                                    </Link>
                                    <Button label="Fleet Selection" onClick={handleNext} disabled={!formData.name || !formData.email || !formData.password} />
                                </div>

                                <div className="pt-12 mt-12 border-t border-gray-100 flex flex-col gap-4">
                                    <span className="text-[10px] font-black uppercase tracking-widest text-gray-300 block">Wrong Terminal?</span>
                                    <div className="flex items-center gap-4">
                                        <Link to="/signup" className="text-[10px] font-black text-gray-400 hover:text-[#4A90E2] uppercase tracking-[0.2em]">Customer App</Link>
                                        <span className="w-1 h-1 rounded-full bg-gray-100" />
                                        <Link to="/partner/signup" className="text-[10px] font-black text-gray-400 hover:text-[#D4AF37] uppercase tracking-[0.2em]">Merchant Collective</Link>
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {step === 'FLEET' && (
                            <motion.div
                                key="fleet"
                                initial={{ x: 20, opacity: 0 }}
                                animate={{ x: 0, opacity: 1 }}
                                exit={{ x: -20, opacity: 0 }}
                                className="space-y-6"
                            >
                                <div className="grid grid-cols-2 gap-3">
                                    <ToggleCard
                                        active={formData.vehicleType === 'Foot'}
                                        onClick={() => setFormData({ ...formData, vehicleType: 'Foot' })}
                                        label="On Foot"
                                        icon={<Smartphone size={24} />}
                                    />
                                    <ToggleCard
                                        active={formData.vehicleType === 'Bicycle'}
                                        onClick={() => setFormData({ ...formData, vehicleType: 'Bicycle' })}
                                        label="Bicycle"
                                        icon={<Bike size={24} />}
                                    />
                                    <ToggleCard
                                        active={formData.vehicleType === 'Motorbike'}
                                        onClick={() => setFormData({ ...formData, vehicleType: 'Motorbike' })}
                                        label="Motorbike"
                                        icon={<Bike size={24} className="rotate-12" />}
                                    />
                                    <ToggleCard
                                        active={formData.vehicleType === 'Car'}
                                        onClick={() => setFormData({ ...formData, vehicleType: 'Car' })}
                                        label="Compact Car"
                                        icon={<Car size={24} />}
                                    />
                                </div>
                                <div className="flex items-center justify-between pt-8">
                                    <IconButton icon={<ChevronLeft size={20} />} onClick={handleBack} />
                                    <Button label="Asset Registry" onClick={handleNext} />
                                </div>
                            </motion.div>
                        )}

                        {step === 'ASSET' && (
                            <motion.div
                                key="asset"
                                initial={{ x: 20, opacity: 0 }}
                                animate={{ x: 0, opacity: 1 }}
                                exit={{ x: -20, opacity: 0 }}
                                className="space-y-6"
                            >
                                <div className="space-y-4">
                                    <Input label="Vehicle Make" placeholder="e.g. Honda / Toyota" value={formData.make} onChange={(v) => setFormData({ ...formData, make: v })} />
                                    <Input label="Model Name" placeholder="e.g. Ace 125 / Civic" value={formData.model} onChange={(v) => setFormData({ ...formData, model: v })} />
                                    <Input label="License Plate" placeholder="e.g. KMDQ 123X" value={formData.plate} onChange={(v) => setFormData({ ...formData, plate: v })} />
                                </div>
                                <div className="flex items-center justify-between pt-8">
                                    <IconButton icon={<ChevronLeft size={20} />} onClick={handleBack} />
                                    <Button label="Safety Steps" onClick={handleNext} />
                                </div>
                            </motion.div>
                        )}

                        {step === 'SAFETY' && (
                            <motion.div
                                key="safety"
                                initial={{ x: 20, opacity: 0 }}
                                animate={{ x: 0, opacity: 1 }}
                                exit={{ x: -20, opacity: 0 }}
                                className="space-y-6"
                            >
                                <div className="space-y-4">
                                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#D4AF37] text-center">Equipment Checklist</p>

                                    <UploadRow
                                        label="Thermal Delivery Bag"
                                        active={formData.safetyGear.thermalBag}
                                        onClick={() => setFormData({ ...formData, safetyGear: { ...formData.safetyGear, thermalBag: !formData.safetyGear.thermalBag } })}
                                    />

                                    {(formData.vehicleType === 'Motorbike' || formData.vehicleType === 'Bicycle') && (
                                        <UploadRow
                                            label="Safety Helmet"
                                            active={formData.safetyGear.helmet}
                                            onClick={() => setFormData({ ...formData, safetyGear: { ...formData.safetyGear, helmet: !formData.safetyGear.helmet } })}
                                        />
                                    )}

                                    <UploadRow
                                        label="High-Visibility Vest"
                                        active={formData.safetyGear.vest}
                                        onClick={() => setFormData({ ...formData, safetyGear: { ...formData.safetyGear, vest: !formData.safetyGear.vest } })}
                                    />
                                </div>

                                <div className="bg-white/50 p-6 rounded-[2rem] border border-white/40 flex gap-4 shadow-[inner_2px_2px_4px_#d1d9e6,inset_-2px_-2px_4px_#ffffff]">
                                    <Shield className="text-[#D4AF37] shrink-0" size={24} />
                                    <p className="text-[10px] font-bold text-gray-500 leading-relaxed">
                                        Safety is our Priority. All operators must wear high-vis vests and use approved thermal bags for food safety.
                                    </p>
                                </div>

                                <div className="flex items-center justify-between pt-8">
                                    <IconButton icon={<ChevronLeft size={20} />} onClick={handleBack} />
                                    <Button label="Finalize" onClick={handleNext} />
                                </div>
                            </motion.div>
                        )}

                        {step === 'COMPLIANCE' && (
                            <motion.div
                                key="compliance"
                                initial={{ x: 20, opacity: 0 }}
                                animate={{ x: 0, opacity: 1 }}
                                exit={{ x: -20, opacity: 0 }}
                                className="space-y-6"
                            >
                                <div className="space-y-3 relative overflow-hidden">
                                    {isLoading && (
                                        <motion.div
                                            initial={{ top: -10 }}
                                            animate={{ top: "110%" }}
                                            transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                                            className="absolute left-0 right-0 h-1 bg-[#D4AF37] z-20 shadow-[0_0_15px_#D4AF37]"
                                        />
                                    )}
                                    <UploadRow label="ID or Passport" active={formData.docs.id} onClick={() => toggleDoc('id')} />
                                    <UploadRow label="Rider License" active={formData.docs.license} onClick={() => toggleDoc('license')} />
                                    {formData.vehicleType !== 'Foot' && formData.vehicleType !== 'Bicycle' && (
                                        <UploadRow label="Vehicle Logbook" active={formData.docs.logbook} onClick={() => toggleDoc('logbook')} />
                                    )}
                                </div>

                                <div className="bg-white/50 p-6 rounded-[2rem] border border-white/40 flex gap-4 shadow-[inner_2px_2px_4px_#d1d9e6,inset_-2px_-2px_4px_#ffffff]">
                                    <Shield className="text-[#D4AF37] shrink-0" size={24} />
                                    <p className="text-[10px] font-bold text-gray-500 leading-relaxed">
                                        I hereby consent to a background check and agree to adhere to the FleetOS safety protocols for my vehicle type.
                                    </p>
                                </div>

                                <div className="flex gap-3">
                                    <IconButton icon={<ChevronLeft />} onClick={handleBack} />
                                    <Button
                                        label={isLoading ? "Scanning..." : "Initialize Profile"}
                                        onClick={handleNext}
                                        disabled={isLoading}
                                    />
                                </div>
                            </motion.div>
                        )}

                        {step === 'SUCCESS' && (
                            <motion.div
                                key="success"
                                initial={{ scale: 0.9, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                className="text-center py-10"
                            >
                                <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-green-500/20">
                                    <Mail size={40} className="text-black" />
                                </div>
                                <h2 className="text-2xl font-black mb-2 uppercase tracking-tight">Verify Your Email</h2>
                                <p className="text-sm text-gray-500 mb-8 max-w-[280px] mx-auto">
                                    We've sent a secure link to your email. <strong>You must verify it before you can log in.</strong> After login, your account will await admin approval.
                                </p>
                                <button
                                    onClick={() => navigate('/courier/login')}
                                    className="px-10 py-4 bg-black text-[#D4AF37] rounded-xl font-black uppercase text-xs tracking-widest shadow-xl active:scale-95 transition-all"
                                >
                                    Proceed to Login
                                </button>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                <p className="text-center mt-8 text-gray-300 text-[10px] font-black uppercase tracking-[0.4em]">
                    FleetOS Secure Transmission &copy; 2026
                </p>
            </div>
        </div>
    );
}

/* ============================================================
   UI COMPONENTS
============================================================ */

function Input({ label, placeholder, icon, value, onChange, type = "text" }: { label: string; placeholder: string; icon?: any; value: string; onChange: (v: string) => void; type?: string }) {
    return (
        <div className="space-y-3">
            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 ml-1">{label}</label>
            <div className="relative">
                {icon && <div className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-300">{icon}</div>}
                <input
                    type={type}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className={`w-full bg-[#f0f2f5] shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff] rounded-2xl ${icon ? 'pl-16' : 'pl-8'} pr-8 py-6 text-sm font-bold text-black placeholder-gray-300 focus:outline-none transition-all border-none hover:shadow-[inset_6px_6px_12px_#d1d9e6,inset_-6px_-6px_12px_#ffffff]`}
                    placeholder={placeholder}
                />
            </div>
        </div>
    );
}

function ToggleCard({ label, icon, active, onClick }: { label: string; icon: any; active: boolean; onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            className={`p-8 rounded-[2.5rem] border transition-all active:scale-95 flex flex-col items-center justify-center gap-6 ${active
                ? 'bg-[#f0f2f5] shadow-[inset_6px_6px_12px_#d1d9e6,inset_-6px_-6px_12px_#ffffff] text-[#D4AF37] border-white/50'
                : 'bg-[#f0f2f5] shadow-[12px_12px_24px_#d1d9e6,-12px_-12px_24px_#ffffff] text-gray-400 hover:text-gray-600 border-white/20'}`}
        >
            <div className={`p-4 rounded-2xl transition-all ${active ? 'bg-[#D4AF37]/10 text-[#D4AF37]' : ''}`}>{icon}</div>
            <span className="text-[10px] font-black uppercase tracking-[0.3em]">{label}</span>
        </button>
    );
}

function UploadRow({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            className={`w-full p-6 rounded-2xl border flex items-center justify-between transition-all ${active
                ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-600 shadow-[inset_2px_2px_4px_rgba(16,185,129,0.1)]'
                : 'bg-[#f0f2f5] shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff] text-gray-400 hover:bg-white/10 border-white/20'}`}
        >
            <div className="flex items-center gap-5">
                {active ? <CheckCircle size={24} className="text-emerald-500" /> : <Camera size={24} className="text-gray-300" />}
                <span className="text-xs font-black uppercase tracking-widest">{label}</span>
            </div>
            {active ? (
                <span className="text-[10px] font-black uppercase px-3 py-1.5 bg-emerald-500 text-white rounded-xl shadow-lg shadow-emerald-500/20">Verified</span>
            ) : (
                <Upload size={20} />
            )}
        </button>
    );
}

function Button({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) {
    return (
        <button
            onClick={onClick}
            disabled={disabled}
            className="group flex items-center gap-3 text-black disabled:opacity-30 transition-all hover:gap-5"
        >
            <span className="font-serif italic text-lg border-b border-black/20 group-hover:border-black transition-all pb-1 leading-none">
                {label}
            </span>
            <ArrowRight size={22} className="text-[#D4AF37] group-hover:translate-x-1 transition-transform" />
        </button>
    );
}

function IconButton({ icon, onClick }: { icon: any; onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            className="text-gray-300 hover:text-black transition-all p-2 hover:scale-110 active:scale-90"
        >
            {icon}
        </button>
    );
}
