import React, { useEffect, useState } from "react";
import { X, UserPlus } from "lucide-react";
import styles from "./ConvertLeadModal.module.css";

type Props = {
  onClose: () => void;
  onConfirm: (passportNumber: string) => void;
};

export default function ConvertLeadModal({ onClose, onConfirm }: Props) {
  const [passport, setPassport] = useState("");
  const [error, setError] = useState("");

  const handleConfirm = () => {
    const v = passport.trim();
    if (!v) {
      setError("Passport number is required.");
      return;
    }
    onConfirm(v);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Enter") handleConfirm();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={styles.backdrop} onMouseDown={onClose} role="dialog" aria-modal="true">
      <div className={styles.modal} onMouseDown={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.title}>
            <UserPlus size={20} className={styles.titleIcon} />
            Convert to Student
          </div>

          <button onClick={onClose} className={styles.closeBtn} aria-label="Close">
            <X size={22} />
          </button>
        </div>

        {/* Content */}
        <div className={styles.content}>
          <div className={styles.field}>
            <label className={styles.label}>Passport Number</label>
            <input
              className={styles.input}
              value={passport}
              onChange={(e) => {
                setPassport(e.target.value);
                if (error) setError("");
              }}
              placeholder="Enter passport number"
              autoFocus
            />
            <div className={styles.hint}>Required to create the student record.</div>
          </div>

          {error ? <div className={styles.error}>{error}</div> : null}
        </div>

        {/* Footer */}
        <div className={styles.footer}>
          <button type="button" className={styles.secondaryBtn} onClick={onClose}>
            Cancel
          </button>

          <button type="button" className={styles.primaryBtn} onClick={handleConfirm}>
            <UserPlus size={18} /> Confirm
          </button>
        </div>
      </div>
    </div>
  );
}