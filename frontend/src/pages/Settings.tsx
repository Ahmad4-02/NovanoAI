/* */
import React, { useState, useEffect } from 'react';
import { 
  User, Lock, Settings, Shield, ChevronRight, Bell, Sliders, Save, 
  Phone, Mail, Smartphone, Globe, Calendar, LogOut, UserCog,
  UserPlus, Edit2, Trash2 
} from 'lucide-react';
import { supabase } from '../supabase/supabaseClient'; 
import toast from 'react-hot-toast';

type SettingSection = "profile" | "security" | "preferences" | "notifications" | "system";

const SettingsPage: React.FC = () => {
    const [activeSection, setActiveSection] = useState<SettingSection>("profile");
    const [userRole, setUserRole] = useState<string>("supervisor");
    const [loading, setLoading] = useState(false);

    // Form States
    const [profile, setProfile] = useState({ name: '', username: '', email: '', phone: '' });
    const [security, setSecurity] = useState({ currentPass: '', newPass: '', confirmPass: '' });
    const [twoFA, setTwoFA] = useState(false);
    
    // Notification States
    const [notifyEmail, setNotifyEmail] = useState(true);
    const [notifySystem, setNotifySystem] = useState(true);

    useEffect(() => {
        fetchUserData();
    }, []);

    const fetchUserData = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
            const { data } = await supabase.from("UsersTable").select("*").eq("user_id", user.id).single();
            if (data) {
                setProfile({
                    name: data.FullName || "",
                    username: user.email?.split('@')[0] || "user",
                    email: data.Email || user.email || "",
                    phone: data.PhoneNumber || ""
                });
                setUserRole(data.Role || "supervisor");
                setNotifyEmail(data.NotifyEmail ?? true);
                setNotifySystem(data.NotifySystem ?? true);
            }
        }
    };

    // ✨ 1. تحديث الملف الشخصي والإيميل
    const handleUpdateProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            // تحديث الإيميل في نظام الحماية (Auth)
            // تحديث الإيميل في نظام الحماية (Auth)
                if (profile.email !== user.email) {
                    const { error: authError } = await supabase.auth.updateUser({ email: profile.email });
                    if (authError) throw authError;
                    toast.success("Verification link sent to new email! 📧");
                }

            // تحديث البيانات في الجدول (Database)
            const { error: dbError } = await supabase.from("UsersTable").update({
                FullName: profile.name,
                Email: profile.email,
                PhoneNumber: profile.phone
            }).eq("user_id", user.id);
            
            if (dbError) throw dbError;
            toast.success("Profile updated successfully! ✅");
        } catch (error: any) {
            toast.error(error.message);
        } finally { setLoading(false); }
    };

    // ✨ 2. تغيير كلمة المرور (Security Logic)
    const handleChangePassword = async (e: React.FormEvent) => {
        e.preventDefault();
        if (security.newPass !== security.confirmPass) {
            toast.error("New passwords do not match! ❌");
            return;
        }
        setLoading(true);
        try {
            const { error } = await supabase.auth.updateUser({
                password: security.newPass
            });
            if (error) throw error;
            toast.success("Password changed successfully! 🔐");
            setSecurity({ currentPass: '', newPass: '', confirmPass: '' });
        } catch (error: any) {
            toast.error(error.message);
        } finally { setLoading(false); }
    };

    const handleSaveNotifications = async () => {
        setLoading(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            const { error } = await supabase
                .from("UsersTable")
                .update({ 
                    NotifyEmail: notifyEmail, 
                    NotifySystem: notifySystem 
                })
                .eq("user_id", user?.id);

            if (error) throw error;
            toast.success("Notification preferences saved! 🔔");
        } catch (error: any) {
            toast.error(error.message);
        } finally { setLoading(false); }
    };

    const navItems = [
        { key: "profile", label: "Profile", icon: <User size={20}/> },
        { key: "security", label: "Security", icon: <Shield size={20}/> },
        { key: "preferences", label: "Preferences", icon: <Sliders size={20}/> },
        { key: "notifications", label: "Notifications", icon: <Bell size={20}/> },
        ...(userRole === 'admin' ? [{ key: "system", label: "System", icon: <Settings size={20}/> }] : []),
    ];

    return (
        <div className="p-4 md:p-8 max-w-7xl mx-auto text-white text-left" dir="ltr">
            <header className="mb-10">
                <h1 className="text-3xl font-bold flex items-center gap-3 text-goldDark">
                    <Settings size={32} /> System Settings
                </h1>
                <p className="text-gray-400 mt-2">Manage your account, security, and global preferences.</p>
            </header>

            <div className="flex flex-col lg:flex-row gap-8">
                {/* 1. Sidebar Navigation */}
                <div className="lg:w-1/4 space-y-2">
                    {navItems.map(item => (
                        <button key={item.key} onClick={() => setActiveSection(item.key as SettingSection)}
                            className={`w-full flex items-center justify-between p-4 rounded-2xl border transition-all ${
                                activeSection === item.key 
                                ? "bg-goldDark text-black font-bold border-goldDark shadow-lg" 
                                : "bg-[#0b1120] text-gray-400 border-gray-800 hover:bg-gray-800"
                            }`}>
                            <div className="flex items-center gap-3">{item.icon}<span>{item.label}</span></div>
                            <ChevronRight size={16} />
                        </button>
                    ))}
                </div>

                {/* 2. Main Content Area */}
                <div className="lg:w-3/4 space-y-6">
                    <div className="bg-[#0b1120] p-6 md:p-10 rounded-3xl border border-gray-800 shadow-2xl">
                        
                        {/* --- Section 1: Profile Settings --- */}
                        {activeSection === "profile" && (
                            <form onSubmit={handleUpdateProfile} className="space-y-8">
                                <h3 className="text-xl font-bold flex items-center gap-2 border-b border-gray-800 pb-4">
                                    <User size={22} className="text-goldDark" /> Personal Information
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-sm text-gray-400">Full Name</label>
                                        <input className="w-full p-4 bg-[#020617] border border-gray-700 rounded-2xl outline-none text-white focus:border-goldDark" value={profile.name} onChange={e => setProfile({...profile, name: e.target.value})} />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm text-gray-400">Username</label>
                                        <input className="w-full p-4 bg-[#020617] border border-gray-700 rounded-2xl outline-none text-gray-500" value={profile.username} readOnly />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm text-gray-400">Email Address</label>
                                        <input className="w-full p-4 bg-[#020617] border border-gray-700 rounded-2xl outline-none text-white focus:border-goldDark" value={profile.email} onChange={e => setProfile({...profile, email: e.target.value})} />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm text-gray-400">Phone Number</label>
                                        <input className="w-full p-4 bg-[#020617] border border-gray-700 rounded-2xl outline-none text-white focus:border-goldDark" value={profile.phone} onChange={e => setProfile({...profile, phone: e.target.value})} />
                                    </div>
                                </div>
                                <button type="submit" disabled={loading} className="bg-goldDark text-black px-10 py-4 rounded-2xl font-black hover:opacity-90 flex items-center gap-2">
                                    <Save size={20}/> {loading ? "Saving..." : "Update Profile"}
                                </button>
                            </form>
                        )}

                        {/* --- Section 2: Security Settings --- */}
                        {activeSection === "security" && (
                            <div className="space-y-10">
                                <form onSubmit={handleChangePassword} className="space-y-6">
                                    <h3 className="text-xl font-bold flex items-center gap-3"><Lock size={22} className="text-goldDark" /> Change Password</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <input type="password" placeholder="Current Password" value={security.currentPass} onChange={e => setSecurity({...security, currentPass: e.target.value})} className="w-full p-4 bg-[#020617] border border-gray-700 rounded-2xl text-white outline-none focus:border-goldDark" />
                                        <input type="password" placeholder="New Password" required value={security.newPass} onChange={e => setSecurity({...security, newPass: e.target.value})} className="w-full p-4 bg-[#020617] border border-gray-700 rounded-2xl text-white outline-none focus:border-goldDark" />
                                        <input type="password" placeholder="Confirm Password" required value={security.confirmPass} onChange={e => setSecurity({...security, confirmPass: e.target.value})} className="w-full p-4 bg-[#020617] border border-gray-700 rounded-2xl text-white outline-none focus:border-goldDark" />
                                    </div>
                                    <button type="submit" disabled={loading} className="bg-white text-black px-8 py-3 rounded-2xl font-bold hover:bg-gray-200">
                                        {loading ? "Updating..." : "Change Password"}
                                    </button>
                                </form>

                                <div className="p-6 bg-[#020617] border border-gray-800 rounded-3xl flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <Shield size={24} className="text-goldDark" />
                                        <div>
                                            <h4 className="font-bold">Two-Factor Authentication (2FA)</h4>
                                            <p className="text-sm text-gray-500">Status: {twoFA ? "Enabled" : "Disabled"}</p>
                                        </div>
                                    </div>
                                    <button onClick={() => setTwoFA(!twoFA)} className={`w-14 h-8 rounded-full transition-all relative ${twoFA ? 'bg-green-500' : 'bg-gray-700'}`}>
                                        <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${twoFA ? 'left-7' : 'left-1'}`} />
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* --- Section 4: Notifications --- */}
                        {activeSection === "notifications" && (
                            <div className="space-y-6">
                                <h3 className="text-xl font-bold flex items-center gap-3"><Bell size={22} className="text-goldDark" /> Notifications</h3>
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between p-4 bg-[#020617] rounded-2xl border border-gray-800">
                                        <span className="text-gray-300">Email Notifications</span>
                                        <input type="checkbox" className="w-5 h-5 accent-goldDark cursor-pointer" checked={notifyEmail} onChange={(e) => setNotifyEmail(e.target.checked)} />
                                    </div>
                                    <div className="flex items-center justify-between p-4 bg-[#020617] rounded-2xl border border-gray-800">
                                        <span className="text-gray-300">In-System Alerts</span>
                                        <input type="checkbox" className="w-5 h-5 accent-goldDark cursor-pointer" checked={notifySystem} onChange={(e) => setNotifySystem(e.target.checked)} />
                                    </div>
                                </div>
                                <button onClick={handleSaveNotifications} disabled={loading} className="bg-goldDark text-black px-10 py-4 rounded-2xl font-bold hover:opacity-90">
                                    {loading ? "Saving..." : "Save Notifications"}
                                </button>
                            </div>
                        )}

                        {/* --- Section 5: Preferences & System --- */}
                        {activeSection === "preferences" && (
                            <div className="space-y-8">
                                <h3 className="text-xl font-bold flex items-center gap-3"><Sliders size={22} className="text-goldDark" /> App Preferences</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div className="space-y-2">
                                        <label className="text-sm text-gray-400 flex items-center gap-2"><Globe size={14}/> Language</label>
                                        <select className="w-full p-4 bg-[#020617] border border-gray-700 rounded-2xl text-white outline-none focus:border-goldDark">
                                            <option>English (EN)</option>
                                            <option>Turkish (TR)</option>
                                            <option>Arabic (AR)</option>
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm text-gray-400 flex items-center gap-2"><Calendar size={14}/> Timezone</label>
                                        <select className="w-full p-4 bg-[#020617] border border-gray-700 rounded-2xl text-white outline-none focus:border-goldDark">
                                            <option>Europe/Istanbul (GMT+3)</option>
                                            <option>Asia/Riyadh (GMT+3)</option>
                                        </select>
                                    </div>
                                </div>
                                <button className="bg-goldDark text-black px-10 py-4 rounded-2xl font-bold">Save Preferences</button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SettingsPage;