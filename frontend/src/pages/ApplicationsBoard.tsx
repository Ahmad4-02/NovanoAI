import { useEffect, useState } from "react";
import { supabase } from "../supabase/supabaseClient";
import type { Application } from "../components/application";
import styles from "./module/ApplicationsBoard.module.css";

const ApplicationsBoard = () => {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchApplications = async () => {
      const { data } = await supabase
        .from("applicationsTable")
        .select("*")
        .order("created_at", { ascending: false });

      if (data) setApplications(data);
      setLoading(false);
    };

    fetchApplications();
  }, []);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>Applications</h1>
      </div>

      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr className={styles.theadRow}>
              <th className={styles.th}>Student Name</th>
              <th className={styles.th}>University</th>
              <th className={styles.th}>Department</th>
              <th className={styles.th}>Degree</th>
              <th className={styles.th}>Language</th>
              <th className={styles.th}>Intake</th>
              <th className={styles.th}>Admission Status</th>
              <th className={styles.th}>User</th>
              <th className={styles.th}>Role</th>
              <th className={styles.th}>Created By</th>
              <th className={styles.th}>Created On</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={11} className={styles.center}>
                  Loading...
                </td>
              </tr>
            ) : applications.length === 0 ? (
              <tr>
                <td colSpan={11} className={styles.center}>
                  No applications found
                </td>
              </tr>
            ) : (
              applications.map((app) => (
                <tr key={app.id} className={styles.row}>
                  <td className={`${styles.td} ${styles.bold}`}>
                    {app.student_name}
                  </td>
                  <td className={styles.td}>{app.university}</td>
                  <td className={styles.td}>{app.department}</td>
                  <td className={styles.td}>{app.degree}</td>
                  <td className={styles.td}>{app.language}</td>
                  <td className={styles.td}>{app.intake}</td>
                  <td className={styles.td}>{app.admission_status}</td>
                  <td className={styles.td}>{app.user_name}</td>
                  <td className={styles.td}>{app.role}</td>
                  <td className={styles.td}>{app.created_by}</td>
                  <td className={styles.td}>
                    {new Date(app.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ApplicationsBoard;
