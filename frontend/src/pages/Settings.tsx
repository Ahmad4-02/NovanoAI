import React, { useState } from 'react';
import { User, Lock, Save, Globe, Settings, Shield, ChevronLeft } from 'lucide-react';

type SettingSection = "profile" | "general" | "security";

const UserProfileSettings: React.FC = () => {
    const [name, setName] = useState("مدير النظام");
    const [email, setEmail] = useState("admin@yourdomain.com");
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [isSaving, setIsSaving] = useState(false);

    const handleUpdateProfile = (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        // [منطق تحديث الملف الشخصي مع Supabase هنا]
        setTimeout(() => { 
            setIsSaving(false);
            alert("تم تحديث الملف الشخصي بنجاح!");
        }, 1500);
    };
    
    const handleChangePassword = (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        // [منطق تغيير كلمة المرور مع Supabase هنا]
        setTimeout(() => {
            setIsSaving(false);
            alert("تم تغيير كلمة المرور بنجاح!");
            setCurrentPassword("");
            setNewPassword("");
        }, 1500);
    };

    const InputField: React.FC<{ label: string, value: string, onChange: (v: string) => void, type?: string }> = ({ label, value, onChange, type = 'text' }) => (
        <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
            <input
                type={type}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                // تم تعديل الخلفية إلى رمادي فاتح والنص أسود
                className="w-full p-3 bg-gray-100 border border-gray-300 rounded-xl focus:ring-goldDark focus:border-goldDark text-black transition"
                required
            />
        </div>
    );

    return (
        <div className="space-y-8 text-black">
            {/* قسم تحديث المعلومات الأساسية */}
            <form onSubmit={handleUpdateProfile} className="bg-white p-6 rounded-2xl shadow-xl border border-gray-100">
                <h3 className="text-xl font-bold mb-4 text-gray-800 flex items-center gap-2">
                    <User size={20} className="text-goldDark"/> تحديث المعلومات الشخصية
                </h3>
                <InputField label="الاسم الكامل" value={name} onChange={setName} />
                <InputField label="البريد الإلكتروني" value={email} onChange={setEmail} type="email" />
                <button
                    type="submit"
                    className="flex items-center gap-2 mt-4 px-6 py-2 bg-goldDark text-black rounded-xl font-bold hover:bg-yellow-600 transition disabled:opacity-50"
                    disabled={isSaving}
                >
                    {isSaving ? "جاري الحفظ..." : <><Save size={18} /> حفظ التغييرات</>}
                </button>
            </form>

            {/* قسم تغيير كلمة المرور */}
            <form onSubmit={handleChangePassword} className="bg-white p-6 rounded-2xl shadow-xl border border-gray-100">
                <h3 className="text-xl font-bold mb-4 text-gray-800 flex items-center gap-2">
                    <Lock size={20} className="text-goldDark"/> تغيير كلمة المرور
                </h3>
                <InputField label="كلمة المرور الحالية" value={currentPassword} onChange={setCurrentPassword} type="password" />
                <InputField label="كلمة المرور الجديدة" value={newPassword} onChange={setNewPassword} type="password" />
                <button
                    type="submit"
                    className="flex items-center gap-2 mt-4 px-6 py-2 bg-goldDark text-black rounded-xl font-bold hover:bg-yellow-600 transition disabled:opacity-50"
                    disabled={isSaving || !currentPassword || !newPassword}
                >
                    {isSaving ? "جاري التغيير..." : <><Lock size={18} /> تغيير كلمة المرور</>}
                </button>
            </form>
        </div>
    );
};

// ** ب. مكون الإعدادات العامة (GeneralSettings) **
const GeneralSettings: React.FC = () => {
    const [timezone, setTimezone] = useState("Asia/Riyadh");
    const [currency, setCurrency] = useState("SAR");

    return (
        <div className="bg-white p-6 rounded-2xl shadow-xl space-y-6 text-black border border-gray-100">
            <h3 className="text-xl font-bold mb-4 text-gray-800 flex items-center gap-2">
                <Globe size={20} className="text-goldDark"/> الإعدادات العامة للنظام
            </h3>

            {/* إعداد المنطقة الزمنية */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">المنطقة الزمنية</label>
                <select
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    // تم تعديل الخلفية إلى رمادي فاتح والنص أسود
                    className="w-full p-3 bg-gray-100 border border-gray-300 rounded-xl focus:ring-goldDark focus:border-goldDark text-black transition"
                >
                    <option value="Asia/Riyadh">الرياض (GMT+3)</option>
                    <option value="Africa/Cairo">القاهرة (GMT+2)</option>
                    <option value="Asia/Dubai">دبي (GMT+4)</option>
                </select>
            </div>

            {/* إعداد العملة الافتراضية */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">العملة الافتراضية</label>
                <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    // تم تعديل الخلفية إلى رمادي فاتح والنص أسود
                    className="w-full p-3 bg-gray-100 border border-gray-300 rounded-xl focus:ring-goldDark focus:border-goldDark text-black transition"
                >
                    <option value="SAR">ريال سعودي (SAR)</option>
                    <option value="USD">دولار أمريكي (USD)</option>
                    <option value="AED">درهم إماراتي (AED)</option>
                </select>
            </div>
            
            <button
                className="flex items-center gap-2 px-6 py-2 bg-goldDark text-black rounded-xl font-bold hover:bg-yellow-600 transition"
            >
                <Save size={18} /> حفظ الإعدادات العامة
            </button>
        </div>
    );
};

// ** ج. مكون الأمان والنظام (SecuritySettings) **
const SecuritySettings: React.FC = () => {
    const [showKey, setShowKey] = useState(false);
    // بيانات وهمية لمفاتيح API
    const API_KEY = "sk-proj-xxxxxxxxxxxxxxxxxxxxxxxx";

    return (
        <div className="bg-white p-6 rounded-2xl shadow-xl space-y-6 text-black border border-gray-100">
            <h3 className="text-xl font-bold mb-4 text-gray-800 flex items-center gap-2">
                <Shield size={20} className="text-goldDark"/> الأمان والنظام
            </h3>
            
            {/* مفتاح API (مثال على إعداد متقدم) */}
            <div className="border-b border-gray-200 pb-4">
                <h4 className="text-lg font-medium text-gray-800 mb-2">مفتاح الوصول العام (API Key)</h4>
                <p className="text-sm text-gray-500 mb-3">يُستخدم لربط خدمات خارجية بالنظام.</p>
                <div className="flex gap-2">
                    <input
                        type={showKey ? "text" : "password"}
                        readOnly
                        value={API_KEY}
                         // تم تعديل الخلفية إلى رمادي فاتح والنص أسود
                        className="flex-grow p-3 bg-gray-100 border border-gray-300 rounded-xl text-black"
                    />
                    <button
                        onClick={() => setShowKey(!showKey)}
                        className="px-4 py-2 bg-gray-200 text-gray-700 rounded-xl hover:bg-gray-300 transition text-sm"
                    >
                        {showKey ? "إخفاء" : "إظهار"}
                    </button>
                    <button
                        onClick={() => navigator.clipboard.writeText(API_KEY)}
                        className="px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition text-sm"
                    >
                        نسخ
                    </button>
                </div>
            </div>

            {/* سجل النشاط (مثال) */}
            <div>
                <h4 className="text-lg font-medium text-gray-800 mb-2">سجل النشاط الحديث</h4>
                <ul className="text-sm text-gray-600 space-y-1 bg-gray-50 p-3 rounded-lg">
                    <li>[2025-12-10 10:30] - تحديث الملف الشخصي بواسطة المدير.</li>
                    <li>[2025-12-09 15:00] - محاولة تسجيل دخول فاشلة من IP: 192.168.1.1</li>
                    <li>[2025-12-09 09:00] - تم إنشاء فاتورة جديدة.</li>
                </ul>
            </div>
        </div>
    );
};


// --- 3. المكون الرئيسي لصفحة الإعدادات (SettingsPage) ---

const SettingsPage: React.FC = () => {
    const [activeSection, setActiveSection] = useState<SettingSection>("profile");

    const renderSection = () => {
        switch (activeSection) {
            case "profile":
                return <UserProfileSettings />;
            case "general":
                return <GeneralSettings />;
            case "security":
                return <SecuritySettings />;
            default:
                return <UserProfileSettings />;
        }
    };

    const navItems: { key: SettingSection, label: string, icon: React.ReactElement }[] = [
        { key: "profile", label: "ملف المستخدم", icon: <User size={18} /> },
        { key: "general", label: "إعدادات عامة", icon: <Globe size={18} /> },
        { key: "security", label: "الأمان والنظام", icon: <Shield size={18} /> },
    ];

    return (
        // تم تغيير لون الخلفية الخارجية للحفاظ على تناسق التصميم الداكن العام
        <div className="p-6 bg-dark1 min-h-screen text-white">
            <h1 className="text-3xl font-bold mb-6 text-goldDark flex items-center gap-2">
                <Settings size={28} /> الإعدادات
            </h1>

            <div className="flex flex-col lg:flex-row gap-6">
                
                {/* القائمة الجانبية الداخلية (تم تعديل تصميمها) */}
                <div className="lg:w-1/4 flex-shrink-0 bg-white p-4 rounded-2xl shadow-xl h-fit border border-gray-100">
                    <nav className="space-y-1">
                        {navItems.map(item => (
                            <button
                                key={item.key}
                                onClick={() => setActiveSection(item.key)}
                                className={`
                                    w-full flex justify-between items-center p-3 rounded-xl text-right transition-colors duration-200
                                    ${activeSection === item.key 
                                        ? "bg-goldDark text-black font-bold shadow-md" 
                                        : "text-gray-700 hover:bg-gray-100"
                                    }
                                `}
                            >
                                <div className='flex items-center gap-3'>
                                    {item.icon}
                                    <span>{item.label}</span>
                                </div>
                                <ChevronLeft size={16} className={`transform ${activeSection === item.key ? 'text-black' : 'text-gray-400'}`} />

                            </button>
                        ))}
                    </nav>
                </div>

                {/* محتوى القسم النشط */}
                <div className="lg:w-3/4">
                    {renderSection()}
                </div>
            </div>
        </div>
    );
};

export default SettingsPage;