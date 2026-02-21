/* */
import React, { useState, useEffect } from "react";
import { supabase } from "../supabase/supabaseClient";
import toast from "react-hot-toast";
import styles from "./module/UserManagement.module.css";
import { UserPlus, Shield, Mail, Phone, Trash2, UserCheck, Edit, X, Lock } from "lucide-react";

interface TeamMember {
  id: number;
  FullName: string;
  Email: string;
  Role: string;
  PhoneNumber: string;
  user_id: string;
}

const UserManagement: React.FC = () => {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false); 
  const [selectedId, setSelectedId] = useState<number | null>(null); 
  const [loading, setLoading] = useState(true);
  const [currentUserRole, setCurrentUserRole] = useState<string>(""); 
  const [currentUserId, setCurrentUserId] = useState<string | null>(null); // ✨ لمعرفة ID المستخدم الحالي
  
  const [formData, setFormData] = useState({
    FullName: "",
    Email: "",
    Password: "",
    Role: "callcenter", 
    PhoneNumber: ""
  });

  const fetchMembers = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (user) setCurrentUserId(user.id);
    
    const { data, error } = await supabase
      .from("UsersTable")
      .select("*")
      .order("id", { ascending: true }); 
  
    if (!error && data) {
      setMembers(data);
      const current = data.find(m => m.user_id === user?.id);
      if (current) setCurrentUserRole(current.Role.toLowerCase());
    }
    setLoading(false);
  };

  useEffect(() => { fetchMembers(); }, []);

  const getRoleStyle = (role: string) => {
    if (!role) return "";
    switch(role.toLowerCase()) {
      case 'admin': return styles.roleAdmin;
      case 'supervisor': return styles.roleSupervisor;
      case 'callcenter': return styles.roleCallcenter;
      case 'admission': return styles.roleAdmission;
      default: return "";
    }
  };

  const openEditModal = (member: TeamMember) => {
    setFormData({
      FullName: member.FullName,
      Email: member.Email,
      Password: "", 
      Role: member.Role,
      PhoneNumber: member.PhoneNumber || ""
    });
    setSelectedId(member.id);
    setIsEditing(true);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // ✨ السماح بالتعديل إذا كان المستخدم أدمن أو يعدل بياناته الشخصية فقط
    const targetMember = members.find(m => m.id === selectedId);
    const isSelfEditing = targetMember?.user_id === currentUserId;

    if (!isEditing && currentUserRole !== "admin") {
      toast.error("Only Admins can add new members");
      return;
    }

    setLoading(true);
    
    if (isEditing && selectedId) {
        // --- 1. تحديث كلمة المرور في Auth ---
        // تعمل فقط إذا كان المستخدم يغير باسورد نفسه أو باستخدام Admin API (هنا تعمل للمستخدم نفسه)
        if (formData.Password) {
            const { error: authError } = await supabase.auth.updateUser({
                password: formData.Password
            });
            if (authError) {
                toast.error("Auth: " + authError.message);
            } else {
                toast.success("Password updated successfully!");
            }
        }

        // --- 2. تحديث البيانات في الجدول (للمسؤول فقط أو للمستخدم نفسه في حقول معينة) ---
        const updateData: any = {
            FullName: formData.FullName,
            PhoneNumber: formData.PhoneNumber
        };
        
        // الأدمن فقط يمكنه تغيير "الدور الوظيفي"
        if (currentUserRole === "admin") {
            updateData.Role = formData.Role;
        }

        const { error: dbError } = await supabase
            .from("UsersTable")
            .update(updateData)
            .eq("id", selectedId);

        if (dbError) {
            toast.error("Update failed: " + dbError.message);
        } else {
            toast.success("Profile updated!");
            closeModal();
            fetchMembers();
        }
    } else {
        // --- 🆕 إضافة عضو جديد (للمسؤول فقط) ---
        const { data: authData, error: authError } = await supabase.auth.signUp({
            email: formData.Email,
            password: formData.Password,
        });

        if (authError) {
            toast.error("Error: " + authError.message);
        } else if (authData.user) {
            const { error: dbError } = await supabase
                .from("UsersTable")
                .insert([{
                    FullName: formData.FullName,
                    Email: formData.Email,
                    Role: formData.Role,
                    PhoneNumber: formData.PhoneNumber,
                    user_id: authData.user.id
                }]);

            if (dbError) {
                toast.error("Database error. Check Policies.");
            } else {
                if (formData.Role.toLowerCase() === "supervisor") {
                    await supabase.from("Supervisors").insert([{
                        Name: formData.FullName,
                        Phone: formData.PhoneNumber,
                        CommissionType: "Percentage",
                        CommissionValue: 0
                    }]);
                }
                toast.success("Member added successfully!");
                closeModal();
                fetchMembers();
            }
        }
    }
    setLoading(false);
  };

  const closeModal = () => {
    setShowModal(false);
    setIsEditing(false);
    setSelectedId(null);
    setFormData({ FullName: "", Email: "", Password: "", Role: "callcenter", PhoneNumber: "" });
  };

  const handleDeleteMember = async (id: number) => {
    if (currentUserRole !== "admin") {
      toast.error("Only Admins can delete members");
      return;
    }
    if (!window.confirm("Are you sure?")) return;
    const { error } = await supabase.from("UsersTable").delete().eq("id", id);
    if (!error) {
      toast.success("Member deleted");
      fetchMembers();
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>Team Management</h1>
        {currentUserRole === "admin" && (
          <button onClick={() => setShowModal(true)} className={styles.addButton}>
            <span className="flex items-center gap-2"><UserPlus size={18}/> Add Member</span>
          </button>
        )}
      </div>

      <div className={styles.tableContainer}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>ID</th>
              <th>Full Name</th>
              <th>Role</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="text-center py-10">Processing...</td></tr>
            ) : (
              members.map((member) => (
                <tr key={member.id} className={member.user_id === currentUserId ? "bg-blue-900/10" : ""}>
                  <td className="text-gray-500 text-xs">#{member.id}</td>
                  <td className="font-bold flex items-center gap-2">
                    <UserCheck size={16} className={member.user_id === currentUserId ? "text-green-400" : "text-blue-400"}/> 
                    {member.FullName} {member.user_id === currentUserId && <span className="text-[10px] bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full">YOU</span>}
                  </td>
                  <td>
                    <span className={`${styles.rolePill} ${getRoleStyle(member.Role)}`}>
                      {(member.Role || "N/A").toUpperCase()}
                    </span>
                  </td>
                  <td><div className="flex items-center gap-2 text-gray-400"><Mail size={14}/> {member.Email}</div></td>
                  <td><div className="flex items-center gap-2 text-gray-400"><Phone size={14}/> {member.PhoneNumber || "-"}</div></td>
                  <td>
                    <div className="flex gap-2">
                      {/* ✨ زر التعديل يظهر للأدمن للجميع، وللموظف لنفسه فقط */}
                      {(currentUserRole === "admin" || member.user_id === currentUserId) && (
                        <button onClick={() => openEditModal(member)} className="text-blue-500 hover:text-blue-400 p-2" title="Edit Profile/Password">
                          <Edit size={16}/>
                        </button>
                      )}
                      {/* زر الحذف للأدمن فقط */}
                      {currentUserRole === "admin" && (
                        <button onClick={() => handleDeleteMember(member.id)} className="text-red-500 hover:text-red-400 p-2">
                          <Trash2 size={16}/>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className={styles.modalOverlay}>
          <form className={styles.modal} onSubmit={handleSubmit}>
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold flex items-center gap-2">
                    {isEditing ? <Lock className="text-green-500"/> : <Shield className="text-blue-500"/>}
                    {isEditing ? "Update Your Profile" : "Add New Member"}
                </h2>
                <button type="button" onClick={closeModal} className="text-gray-400 hover:text-white"><X size={20}/></button>
            </div>
            
            <div className={styles.formGroup}>
              <label className={styles.label}>Full Name</label>
              <input type="text" value={formData.FullName} className={styles.input} required onChange={e => setFormData({...formData, FullName: e.target.value})} />
            </div>

            <div className={styles.formGroup}>
                <label className={styles.label}>{isEditing ? "New Password (Leave blank to keep current)" : "Login Password"}</label>
                <input 
                    type="password" 
                    value={formData.Password} 
                    className={styles.input} 
                    required={!isEditing}
                    onChange={e => setFormData({...formData, Password: e.target.value})} 
                />
            </div>

            {!isEditing && ( 
                <div className={styles.formGroup}>
                    <label className={styles.label}>Official Email</label>
                    <input type="email" value={formData.Email} className={styles.input} required onChange={e => setFormData({...formData, Email: e.target.value})} />
                </div>
            )}

            <div className={styles.formGroup}>
              <label className={styles.label}>Role</label>
              <select 
                className={styles.input} 
                value={formData.Role} 
                disabled={currentUserRole !== "admin"} // ✨ الموظف لا يمكنه تغيير رتبته بنفسه
                onChange={e => setFormData({...formData, Role: e.target.value})}
              >
                <option value="admin">Admin</option>
                <option value="supervisor">Supervisor</option>
                <option value="callcenter">Call Center</option>
                <option value="admission">Admission</option>
              </select>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>Phone Number</label>
              <input type="text" value={formData.PhoneNumber} className={styles.input} onChange={e => setFormData({...formData, PhoneNumber: e.target.value})} />
            </div>

            <div className="flex gap-4 mt-8">
              <button type="button" onClick={closeModal} className="flex-1 px-4 py-2 border border-gray-700 rounded-xl">Cancel</button>
              <button type="submit" disabled={loading} className="flex-1 px-4 py-2 bg-blue-600 rounded-xl font-bold">
                {loading ? "Processing..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default UserManagement;