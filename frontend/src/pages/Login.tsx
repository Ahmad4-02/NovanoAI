import { useState } from "react";
import { supabase } from "../supabase/supabaseClient";
import { useNavigate } from "react-router-dom";
import styles from "./module/Login.module.css";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
  e.preventDefault();
  setError("");

  const cleanEmail = email.trim();

  const { data: authData, error: loginError } =
    await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

  if (loginError || !authData.user) {
    console.error("LOGIN ERROR:", loginError);
    setError(loginError?.message || "تعذر تسجيل الدخول");
    return;
  }

  const user = authData.user;

  const { data: profile, error: profileError } = await supabase
    .from("UsersTable")
    .select("*")
    .eq("user_id", user.id)
    .single();

  if (profileError || !profile) {
    console.error("PROFILE ERROR:", profileError);
    setError(profileError?.message || "لا يوجد ملف بيانات مرتبط بهذا الحساب");
    return;
  }

  // 3) التوجيه حسب الدور من Role
  if (profile.Role === "Admin") {
    navigate("/dashboard");
  } else if (profile.Role === "Employee") {
    navigate("/dashboard");
  } else {
    navigate("/dashboard");
  }

};
  return (
    <div className={styles.page}>
      
      <div className={styles.card}>
        
        {/* ---------- HEADER ---------- */}
        <div className={styles.cardHeader}>
          <h2 className={styles.cardTitle}>Login</h2>
          <span className={styles.Text}>NovaEdu</span>
        </div>

        {/* ---------- FORM BODY ---------- */}
        <form onSubmit={handleLogin} className={styles.form}>

          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={styles.input}
            required
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={styles.input}
            required
          />

          <button type="submit" className={styles.button}>
            Login
          </button>

          {error && <p className={styles.error}>{error}</p>}
        </form>

      </div>
    </div>
  );
};

export default Login;
