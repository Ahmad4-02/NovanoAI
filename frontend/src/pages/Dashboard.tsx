// src/pages/Dashboard.tsx
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import styles from "./module/Dashboard.module.css";
import { supabase } from "../supabase/supabaseClient";
import { Zap, Activity, AlertTriangle, Clock } from 'lucide-react'; 

export default function Dashboard() {
  const [students, setStudents] = useState<any[]>([]);
  const [activities, setActivities] = useState<any[]>([]);
  const [stuckFiles, setStuckFiles] = useState<any[]>([]); // حالة جديدة للملفات العالقة
  const [isLoading, setIsLoading] = useState(true);

  const allStages = [
    { id: "New", title: "New Students" },
    { id: "MissingDocs", title: "Missing Docs" },
    { id: "Submitted", title: "Submitted" },
    { id: "AwaitingPreApproval", title: "Awaiting Approval" },
    { id: "PreApproved", title: "Pre-Approved" },
    { id: "AwaitingPayment", title: "Awaiting Payment" },
    { id: "Paid", title: "Paid" },
    { id: "AwaitingFinalApproval", title: "Awaiting Final Approval" },
    { id: "Completed", title: "Completed" },
    { id: "Cancelled", title: "Cancelled" },
  ];

  const loadData = async () => {
    // 1. جلب بيانات الطلاب وحساب الملفات العالقة
    const { data: studentsData } = await supabase
      .from("StudentsTable")
      .select("*");

    if (studentsData) {
      setStudents(studentsData);
      
      // تحليل الملفات العالقة (مثلاً: ملفات في مرحلة الدفع لأكثر من 3 أيام)
      const threeDaysAgo = new Date();
      threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
      
      const stuck = studentsData.filter(s => 
        (s.ApplicationStatus === "AwaitingPayment" || s.ApplicationStatus === "MissingDocs") &&
        new Date(s.updated_at || s.createdat) < threeDaysAgo
      );
      setStuckFiles(stuck);
    }
    
    // 2. جلب آخر النشاطات
    const { data: activitiesData } = await supabase
        .from("ActivityLog") 
        .select("*")
        .order("created_at", { ascending: false })
        .limit(5);

    if (activitiesData) setActivities(activitiesData);
    setIsLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const count = (stage: string) => students.filter((s) => s.ApplicationStatus === stage).length;

  return (
    <div className={styles.page}>
      
      {/* 🚀 قسم التنبيهات الذكية الجديد */}
      {stuckFiles.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-red-900/20 border border-red-500/50 p-4 rounded-2xl mb-6 flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="bg-red-500 p-2 rounded-lg text-white">
              <AlertTriangle size={20} />
            </div>
            <div>
              <h4 className="font-bold text-red-400">Attention Required!</h4>
              <p className="text-sm text-gray-400">You have {stuckFiles.length} applications stuck in the same stage for over 3 days.</p>
            </div>
          </div>
          <button className="text-xs bg-red-500/20 hover:bg-red-500/30 text-red-400 px-4 py-2 rounded-xl font-bold transition">
            View Stuck Files
          </button>
        </motion.div>
      )}

      {/* 📊 شبكة الإحصائيات الـ 11 */}
      <div className={styles.stagesGrid}> 
        {allStages.map((s) => (
          <div key={s.id} className={styles.stageCard}>
            <p className={styles.stageCardTitle}>{s.title}</p>
            <h2 className={styles.stageCardCount}>{count(s.id)}</h2>
          </div>
        ))}
      </div>

      <div className={styles.sectionGrid}>
        {/* ملخص الأداء مع أيقونات محسنة */}
        <div className={styles.performanceCard}>
          <h3 className={styles.performanceTitle}><Zap size={18} /> Performance Summary</h3>
          <div className="mt-6 flex flex-col items-center">
            <div className="relative w-32 h-32 flex items-center justify-center border-4 border-goldDark rounded-full">
               <span className="text-3xl font-black text-goldDark">
                {students.length > 0 ? ((count("Completed") / students.length) * 100).toFixed(0) : 0}%
               </span>
            </div>
            <p className="mt-4 text-gray-400 text-sm">Overall Success Rate</p>
          </div>
        </div>

        {/* سجل النشاطات */}
        <div className={styles.activityCard}>
          <h3 className={styles.activityTitle}><Activity size={18} /> Live Activity Feed</h3>
          <div className="mt-4 space-y-3">
            {activities.map((act) => (
              <div key={act.id} className="flex gap-3 items-start p-3 bg-white/5 rounded-xl border border-white/5">
                <div className="mt-1 w-2 h-2 rounded-full bg-goldDark"></div>
                <div>
                  <p className="text-sm text-gray-200">{act.description}</p>
                  <p className="text-[10px] text-gray-500 uppercase mt-1">
                    <Clock size={10} className="inline mr-1"/>
                    {new Date(act.created_at).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>  
  );
}