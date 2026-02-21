import React, { useEffect, useState } from "react";
import { supabase } from "../supabase/supabaseClient";
import styles from "./module/Programs.module.css";
import toast from "react-hot-toast";

// تحديث الـ Interface ليتوافق مع أنواع البيانات في قاعدة البيانات (text)
interface ProgramData {
  id: string;
  program_name_en: string;
  program_name_ar: string;
  university_name: string;
  degree: string;
  language: string;
  before_discount: string | null; // استخدامه كـ string لأن هذا نوعه في الداتا
  cost: string | null;
  cash_price: string | null;     // تغيير لـ any
  university_logo: string;
  university_city: string;
  university_country: string;
  active: boolean;
}

export default function Programs() {
  const [programs, setPrograms] = useState<ProgramData[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const emptyForm = {
    program_name_en: "",
    university_name: "",
    university_city: "",
    university_country: "Turkey",
    degree: "",
    language: "",
    before_discount: "",
    cost: "",
    cash_price: "",
    university_logo: "",
    active: true,
  };

  const [formData, setFormData] = useState<any>(emptyForm);

  useEffect(() => {
    loadPrograms();
  }, []);

  async function loadPrograms() {
    setLoading(true);
    const { data, error } = await supabase
      .from("universities_programs")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      toast.error("Failed to load programs");
    } else {
      setPrograms((data || []) as ProgramData[]);
    }
    setLoading(false);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const { name, value } = e.target;
    setFormData((p: any) => ({ ...p, [name]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    
    // إرسال البيانات كما هي (كـ نصوص) لتتوافق مع جدولك
    const payload = {
      ...formData,
      before_discount: String(formData.before_discount),
      cost: String(formData.cost),
      cash_price: String(formData.cash_price),
    };

    if (editingId) {
      const { error } = await supabase.from("universities_programs").update(payload).eq("id", editingId);
      if (error) return toast.error("Update failed");
      toast.success("Updated successfully");
    } else {
      const { error } = await supabase.from("universities_programs").insert([payload]);
      if (error) return toast.error("Add failed");
      toast.success("Added successfully");
    }
    setShowForm(false);
    loadPrograms();
  }

  async function deleteProgram(id: string) {
    if (!window.confirm("Are you sure?")) return;
    const { error } = await supabase.from("universities_programs").delete().eq("id", id);
    if (error) return toast.error("Delete failed");
    toast.success("Deleted");
    loadPrograms();
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>Programs</h1>
        <button className={styles.addButton} onClick={() => { setFormData(emptyForm); setEditingId(null); setShowForm(true); }}>
          + Add Program
        </button>
      </div>

      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr className={styles.theadRow}>
              <th>Logo</th>
              <th>University</th>
              <th>Program Details</th>
              <th>Information</th>
              <th>Location</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className={styles.center}>Loading...</td></tr>
            ) : (
              programs.map((p) => (
                <tr key={p.id} className={styles.row}>
                  <td>
                    <div className={styles.logoContainer}>
                      <img src={p.university_logo} alt="Logo" className={styles.uniLogo} />
                    </div>
                  </td>
                  <td className={styles.uniNameAr}>{p.university_name}</td>
                  <td>
                    <div className={styles.programColumn}>
                      <div className={styles.programTitle}>{p.program_name_en}</div>
                      <div className={styles.tuitionInfo}>
                        <p className={styles.tuitionLabel}>Tuition Details:</p>
                        {/* عرض البيانات مباشرة كـ نصوص مع إضافة علامة $ */}
                        <span>- Before: <span className={styles.oldPrice}>${p.before_discount || '0'}</span></span>
                        <span>- Cost: <span className={styles.currentPrice}>${p.cost || '0'}</span></span>
                        <span>- Cash Price: <span className={styles.newPrice}>${p.cash_price || '0'}</span></span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className={styles.pillsContainer}>
                      <span className={styles.pillBlue}>Language: {p.language}</span>
                      <span className={styles.pillBlue}>Degree: {p.degree}</span>
                    </div>
                  </td>
                  <td className={styles.locationCell}>
                    {p.university_country}, {p.university_city}
                  </td>
                  <td>
                    <span className={p.active ? styles.statusAvailable : styles.statusFull}>
                      {p.active ? "Available" : "Full"}
                    </span>
                  </td>
                  <td className={styles.actions}>
                    <button className={styles.btnEdit} onClick={() => { setEditingId(p.id); setFormData(p); setShowForm(true); }}>Edit</button>
                    <button className={styles.btnDelete} onClick={() => deleteProgram(p.id)}>Delete</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showForm && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <h2 className="text-white mb-4">{editingId ? "Edit" : "Add"} Program</h2>
            <form onSubmit={handleSubmit} className={styles.form}>
              <input name="program_name_en" placeholder="Program Name" value={formData.program_name_en} onChange={handleChange} required />
              <input name="university_name" placeholder="University" value={formData.university_name} onChange={handleChange} required />
              <input name="university_city" placeholder="City" value={formData.university_city} onChange={handleChange} />
              <input name="before_discount" type="text" placeholder="Original Price" value={formData.before_discount} onChange={handleChange} />
              <input name="cost" type="text" placeholder="Cost" value={formData.cost} onChange={handleChange} />
              <input name="cash_price" type="text" placeholder="Cash Price" value={formData.cash_price} onChange={handleChange} />
              <div className={styles.formActions}>
                <button type="button" className={styles.btnCancel} onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className={styles.btnSave}>Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}