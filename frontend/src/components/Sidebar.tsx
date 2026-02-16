import React, { useState, useRef, useEffect } from "react"; 
import { supabase } from "../supabase/supabaseClient";
import { NavLink, useNavigate } from "react-router-dom";

import {
  Home,
  GraduationCap,
  BookOpen,
  Users,
  MessageCircle,
  TrendingUp,
  Wallet,
  Bell,
  Building2,
  UserPlus,
  Shield,
  Settings,
  Award // أيقونة العمولات
} from "lucide-react";

interface MenuItem {
  label: string;
  path: string;
  icon: React.ReactNode; 
  allowedRoles?: string[];
}

const menuItems: MenuItem[] = [
  { label: "Dashboard", path: "/dashboard", icon: <Home size={20} /> },
  { label: "Team", path: "/team", icon: <Shield size={20} />, allowedRoles: ["admin"] },
  { label: "Leads", path: "/leads", icon: <UserPlus size={20} /> },
  { label: "Admission", path: "/admission-board", icon: <GraduationCap size={20} /> },
  { label: "Programs", path: "/programs", icon: <BookOpen size={20} /> },
  { label: "Universities", path: "/universities", icon: <Building2 size={20} /> },
  { label: "Student", path: "/students-board", icon: <Users size={20} /> },
  { label: "Applications", path: "/Applications-board", icon: <Users size={20} /> },
  { label: "Chat", path: "/chat", icon: <MessageCircle size={20} /> },
  { label: "Marketing", path: "/marketing", icon: <TrendingUp size={20} /> },
  { label: "Finance", path: "/finance", icon: <Wallet size={20} /> },
  { label: "Commissions", path: "/commissions", icon: <Award size={20} />, allowedRoles: ["admin"] }, // ✨ تمت إضافة قسم العمولات للمسؤول فقط
  { label: "Notification", path: "/notification", icon: <Bell size={20} /> },
  { label: "Connect", path: "/connect", icon: <Bell size={20} /> },
];

export default function Sidebar() {
  const [open, setOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [userName, setUserName] = useState<string>("User");
  const [, setUserEmail] = useState<string>("");
  const [userRole, setUserRole] = useState<string>(""); 
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const userMenuRef = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const fetchUserData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("UsersTable")
        .select("FullName, Email, Photo, Role") 
        .eq("user_id", user.id)
        .single();

      if (!error && data) {
        setUserName(data.FullName || "User");
        setUserEmail(data.Email || user.email || "");
        setAvatarUrl(data.Photo || null);
        setUserRole(data.Role?.toLowerCase() || ""); 
      }
    };
    fetchUserData();
  }, []);

  const handleLogout = async () => {
    setShowUserMenu(false);
    await supabase.auth.signOut();
    navigate("/login");
  };

  return (
    <aside
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      className={`h-full flex flex-col bg-[#111827] text-white shadow-xl transition-all duration-300 border-r border-[#374151] ${open ? "w-64" : "w-20"}`}
    >
      <nav className="flex-1 px-3 mt-4 overflow-y-auto no-scrollbar">
        <ul className="space-y-1">
          {menuItems
            .filter(item => !item.allowedRoles || item.allowedRoles.includes(userRole))
            .map((item, index) => (
            <li key={index}>
              <NavLink
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 p-3 rounded-lg transition-all text-sm font-medium
                  ${isActive ? "bg-goldDark text-black font-semibold" : "text-gray-300 hover:bg-dark2"}`
                }
              >
                {item.icon}
                {open && <span className="whitespace-nowrap">{item.label}</span>}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="border-t border-dark2 p-4 flex flex-col items-center relative">
        <div onClick={() => setShowUserMenu(!showUserMenu)} className="w-12 h-12 rounded-full bg-dark2 flex items-center justify-center cursor-pointer overflow-hidden hover:bg-dark1 transition">
          {avatarUrl ? (
            <img src={avatarUrl} alt="User" className="w-full h-full object-cover" />
          ) : (
            <span className="text-lg font-bold">{userName.charAt(0).toUpperCase()}</span>
          )}
        </div>
        {open && (
          <div className="text-center mt-2">
            <p className="text-sm font-semibold">{userName}</p>
            <p className="text-[10px] text-goldDark uppercase font-bold tracking-wider">{userRole}</p>
          </div>
        )}
        {showUserMenu && (
          <div ref={userMenuRef} className="absolute bottom-16 bg-dark2 border border-dark1 rounded-lg shadow-xl w-40 py-2 z-50">
            <NavLink to="/settings" className="block px-4 py-2 text-sm text-gray-200 hover:bg-dark1 transition" onClick={() => setShowUserMenu(false)}>
              <div className="flex items-center gap-2"><Settings size={14}/> Settings</div>
            </NavLink>
            <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-sm text-gray-200 hover:bg-dark1 transition border-t border-gray-700 mt-1">
              Logout
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}