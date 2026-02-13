// src/pages/Dashboard.tsx
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import styles from "./Dashboard.module.css";
import { supabase } from "../supabase/supabaseClient";
import { Zap, Activity } from 'lucide-react'; 


// --- 1. Define Data Interfaces (TypeScript) ---

type ActivityItem = { 
  id: number;
  description: string;
  timestamp: string; 
};

type Student = {
  id: number;
  full_name: string;
  stage: string; // Represents ApplicationStatus
};

// --------------------------------------------------------

export default function Dashboard() {
  const [students, setStudents] = useState<Student[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

// ----------------------------------------------------
// Define the 11 Admission Stages in the required order (Left to Right)
// ----------------------------------------------------
  const allStages = [
    { id: "NewLead", title: "New Leads" },             // (1)
    { id: "New", title: "New Students" },              // (2)
    { id: "MissingDocs", title: "Missing Docs" },      // (3)
    { id: "Submitted", title: "Submitted" },           // (4)
    { id: "AwaitingPreApproval", title: "Awaiting Pre-Approval" }, // (5)
    { id: "PreApproved", title: "Pre-Approved" },      // (6)
    { id: "AwaitingPayment", title: "Awaiting Payment" },     // (7)
    { id: "Paid", title: "Paid" },                     // (8)
    { id: "AwaitingFinalApproval", title: "Awaiting Final Approval" }, // (9)
    { id: "Completed", title: "Completed" },                   // (10)
    { id: "Cancelled", title: "Cancelled" },              // (11)
  ];
// ----------------------------------------------------


  // Function to load student and activity data
  const loadData = async () => {
    // 1. Fetch Student Data (Stats)
    const { data: studentsData } = await supabase
      .from("StudentsTable")
      .select("id, FullName, ApplicationStatus");

    if (studentsData) {
      const cleaned = studentsData.map((row: any) => ({
        id: row.id,
        full_name: row.FullName ?? "",
        stage: row.ApplicationStatus ?? "New",
      }));
      setStudents(cleaned);
    }
    
    // 2. Fetch recent activities from ActivityLog
    const { data: activitiesData, error } = await supabase
        .from("ActivityLog") 
        .select("id, description, created_at")
        .order("created_at", { ascending: false })
        .limit(6);

    if (error) {
        console.error("Error fetching activity log:", error.message);
    }

    if (activitiesData) {
        const cleanedActivities: ActivityItem[] = activitiesData.map((row: any) => ({
            id: row.id,
            description: row.description,
            timestamp: row.created_at,
        }));
        setActivities(cleanedActivities);
    }

    setIsLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  // Function to count students by stage
  const count = (stage: string) =>
    students.filter((s) => s.stage === stage).length;

  // Function to format time (for production, a library is better)
  const formatTime = (isoString: string) => {
    const date = new Date(isoString);
    // Display time in local format (e.g., 02:30 AM)
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  // ----------------------------------------------------
  // Calculate Performance Indicators
  const completedCount = count("Completed");
  const totalStudents = students.length;
  const acceptanceRate = totalStudents > 0 
    ? ((completedCount / totalStudents) * 100).toFixed(1) 
    : 0;
  // ----------------------------------------------------


  if (isLoading) {
    return (
      <div className={styles.page}>
        <div className="text-xl text-gray-400">Loading Dashboard...</div>
      </div>
    );
  }
  
  return (
    <div className={styles.page}>

      {/* ------------- ALL 11 STATUS CARDS (Merged Grid) ------------- */}
      {/* Displays the 11 stages in the new order */}
      <div className={styles.stagesGrid}> 
        {allStages.map((s) => (
          <motion.div
            key={s.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            // Use a unified class (stageCard) for consistent styling
            className={styles.stageCard} 
          >
            <p className={styles.stageCardTitle}>{s.title}</p>
            <h2 className={styles.stageCardCount}>{count(s.id)}</h2>
          </motion.div>
        ))}
      </div>

      {/* ------------- PERFORMANCE + ACTIVITIES ------------- */}
      <div className={styles.sectionGrid}>
        
        {/* 1. PERFORMANCE SUMMARY */}
        <div className={styles.performanceCard}>
          <h3 className={styles.performanceTitle}>
             <Zap size={20} className="text-goldDark inline-block mr-2" /> Performance Summary
          </h3>
          <div className="mt-4 text-center p-4">
              <p className="text-gray-500 text-sm mb-2">File Completion Rate</p>
              <p className="text-6xl font-extrabold text-goldDark">{acceptanceRate}%</p>
              
              <div className="mt-6 border-t border-gray-700/50 pt-4">
                   <p className="text-lg font-semibold text-white">
                      {completedCount} Files Completed
                   </p>
                   <p className="text-sm text-gray-400">Out of {totalStudents} Total Applicants</p>
              </div>
          </div>
        </div>

        {/* 2. RECENT ACTIVITY */}
        <div className={styles.activityCard}>
          <h3 className={styles.activityTitle}>
             <Activity size={20} className="text-goldDark inline-block mr-2" /> Recent Activity
          </h3>
          <div className="mt-4 space-y-3">
            {activities.length > 0 ? (
                activities.map((activity) => (
                    <div key={activity.id} className={styles.activityItem}>
                        <p className={styles.activityAction}>{activity.description}</p>
                        <p className={styles.activityTime}>{formatTime(activity.timestamp)}</p>
                    </div>
                ))
            ) : (
                <p className={styles.noActivity}>No recent activity yet. (Ensure logs are entered in ActivityLog)</p>
            )}
          </div>
        </div>
      </div>
    </div>  
  );
}
