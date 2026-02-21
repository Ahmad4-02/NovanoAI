import { useEffect, useState } from "react";
import { supabase } from "../supabase/supabaseClient";
import styles from "./module/Universities.module.css";
import toast from "react-hot-toast";
import { Search, Globe, School, ExternalLink } from "lucide-react";

interface University {
  key: string;
  name: string;
  country: string | null;
  website: string | null;
  logo: string | null;
  programs_count: number;
  currency_code: string | null;
}

export default function Universities() {
  const [universities, setUniversities] = useState<University[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCountry, setSelectedCountry] = useState("All");

  useEffect(() => {
    fetchUniversities();
  }, []);

  async function fetchUniversities() {
    setLoading(true);
    const { data, error } = await supabase
      .from("universities")
      .select("*")
      .order("name", { ascending: true });

    if (error) {
      toast.error("Failed to load universities");
    } else {
      setUniversities(data || []);
    }
    setLoading(false);
  }

  const filteredUnis = universities.filter(u => {
    const matchesSearch = u.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCountry = selectedCountry === "All" || u.country === selectedCountry;
    return matchesSearch && matchesCountry;
  });

  const countries = ["All", ...new Set(universities.map(u => u.country).filter(Boolean))];

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.titleSection}>
          <h1 className={styles.title}>Universities</h1>
          <p className={styles.subtitle}>{universities.length} Institutions</p>
        </div>

        <div className={styles.filterBar}>
          <div className={styles.searchWrapper}>
            <Search size={16} className={styles.searchIcon} />
            <input 
              className={styles.searchInput}
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <select 
            className={styles.selectFilter}
            value={selectedCountry}
            onChange={(e) => setSelectedCountry(e.target.value)}
          >
            {countries.map(c => <option key={c} value={c || ""}>{c}</option>)}
          </select>
        </div>
      </div>

      {loading ? (
        <div className={styles.center}>Loading...</div>
      ) : (
        <div className={styles.grid}>
          {filteredUnis.map((uni) => (
            <div key={uni.key} className={styles.card}>
              {/* شعار دائري في المنتصف يبرز للأعلى */}
              <div className={styles.circularLogoWrapper}>
                <div className={styles.logoCircle}>
                  <img src={uni.logo || "/placeholder-uni.png"} alt={uni.name} />
                </div>
              </div>
              
              <div className={styles.cardBody}>
                <h3 className={styles.uniName}>{uni.name}</h3>
                
                <div className={styles.infoGroup}>
                  <div className={styles.infoItem}>
                    <Globe size={12} />
                    <span>{uni.country || "Turkey"}</span>
                  </div>
                  <div className={styles.infoItem}>
                    <School size={12} />
                    <span>{uni.programs_count} Programs</span>
                  </div>
                </div>

                <div className={styles.cardFooter}>
                  <span className={styles.currency}>{uni.currency_code}</span>
                  <a href={uni.website || "#"} target="_blank" rel="noreferrer" className={styles.link}>
                    <ExternalLink size={14} />
                    Website
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}