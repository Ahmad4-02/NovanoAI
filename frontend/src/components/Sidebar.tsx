import React, { useState, useRef, useEffect } from "react";
import { supabase } from "../supabase/supabaseClient";
import { NavLink, useNavigate } from "react-router-dom";
import styles from "./Sidebar.module.css";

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
  Award,
  ChevronLeft,
  ChevronRight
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
  { label: "Commissions", path: "/commissions", icon: <Award size={20} />, allowedRoles: ["admin"] },
  { label: "Notification", path: "/notification", icon: <Bell size={20} /> },
  { label: "Connect", path: "/connect", icon: <Bell size={20} /> , allowedRoles: ["admin"]},
];

export default function Sidebar() {
  const [open, setOpen] = useState(true);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [userName, setUserName] = useState("User");
  const [userRole, setUserRole] = useState("");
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

      const { data } = await supabase
        .from("UsersTable")
        .select("FullName, Photo, Role")
        .eq("user_id", user.id)
        .single();

      if (data) {
        setUserName(data.FullName || "User");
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
    <aside className={`${styles.sidebar} ${open ? styles.open : styles.closed}`}>
      
      <div className={styles.toggleWrapper}>
        <button className={styles.toggleButton} onClick={() => setOpen(!open)}>
          {open ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
        </button>
      </div>

      <nav className={styles.nav}>
        {menuItems
          .filter(item => !item.allowedRoles || item.allowedRoles.includes(userRole))
          .map((item, index) => (
            <NavLink
              key={index}
              to={item.path}
              className={({ isActive }) =>
                `${styles.menuItem} ${isActive ? styles.active : ""}`
              }
            >
              {item.icon}
              {open && <span>{item.label}</span>}
            </NavLink>
          ))}
      </nav>

      <div className={styles.userSection}>
        <div className={styles.avatar} onClick={() => setShowUserMenu(!showUserMenu)}>
          {avatarUrl ? (
            <img src={avatarUrl} alt="User" />
          ) : (
            <span>{userName.charAt(0).toUpperCase()}</span>
          )}
        </div>

        {open && (
          <div className={styles.userInfo}>
            <div className={styles.userName}>{userName}</div>
            <div className={styles.userRole}>{userRole}</div>
          </div>
        )}

        {showUserMenu && (
          <div ref={userMenuRef} className={styles.userMenu}>
            <div className={styles.userMenuItem} onClick={() => navigate("/settings")}>
              <Settings size={14} /> Settings
            </div>
            <div className={styles.userMenuItem} onClick={handleLogout}>
              Logout
            </div>
          </div>
        )}
      </div>

    </aside>
  );
}