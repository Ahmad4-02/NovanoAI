/* */
import React, { useEffect, useState, useMemo } from 'react';
import { supabase } from '../supabase/supabaseClient'; 
import { 
    AlertTriangle, CheckCircle, Wallet, TrendingUp, X, Save, 
    Printer, MessageCircle, FileSpreadsheet, Search 
} from 'lucide-react';
import styles from './module/Finance.module.css';
import { toast } from 'react-hot-toast';
import * as XLSX from 'xlsx';

type FinancialStudent = {
    id: number;
    fullName: string;
    totalFee: number;
    paidAmount: number;
    currency: string;
    stage: string; 
    supervisorName: string;
};

export default function FinancePage() {
    const [students, setStudents] = useState<FinancialStudent[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [editingStudent, setEditingStudent] = useState<FinancialStudent | null>(null);
    const [newPaidAmount, setNewPaidAmount] = useState<number>(0);
    const [newTotalFee, setNewTotalFee] = useState<number>(0);
    const [isSaving, setIsSaving] = useState(false);

    const [searchTerm, setSearchTerm] = useState("");
    const [filterStatus, setFilterStatus] = useState<"all" | "debt" | "paid">("all");

    const fetchFinancialData = async () => {
        setIsLoading(true);
        
        // 1. جلب بيانات المالية (استخدام عمود student بدلاً من student_id)
        const { data: financeData, error: financeError } = await supabase
            .from('StudentsFinance')
            .select('*');

        if (financeError || !financeData || financeData.length === 0) { 
            setStudents([]);
            setIsLoading(false); 
            return; 
        }
        
        // استخراج مصفوفة الـ IDs للطلاب لربطهم
        const studentIds = financeData.map((row: any) => row.student).filter(id => id !== null); 

        // 2. جلب بيانات الطلاب مع ربط جدول المشرفين
        const { data: studentsData } = await supabase
            .from('StudentsTable')
            .select(`
                id, 
                FullName, 
                ApplicationStatus,
                Supervisors ( Name )
            `)
            .in('id', studentIds);

        // إنشاء خريطة (Map) لربط ID الطالب ببياناته
        const studentMap = new Map((studentsData || []).map((s: any) => [
            s.id, 
            { 
                fullName: s.FullName, 
                stage: s.ApplicationStatus,
                supervisorName: s.Supervisors?.Name || "Direct / NovaEdu"
            }
        ]));

        // 3. بناء البيانات النهائية بالربط الصحيح (استخدام row.student)
        const finalData = financeData.map((row: any) => {
            const studentInfo = studentMap.get(row.student);
            return {
                id: row.id,
                fullName: studentInfo?.fullName ?? `Student #${row.student}`,
                stage: studentInfo?.stage ?? 'Unknown',
                supervisorName: studentInfo?.supervisorName ?? 'None',
                totalFee: row.TotalFee ?? 0,
                paidAmount: row.PaidAmount ?? 0,
                currency: row.Currency ?? 'USD',
            };
        });

        setStudents(finalData);
        setIsLoading(false);
    };

    useEffect(() => { fetchFinancialData(); }, []);

    const calculateRemaining = (total: number, paid: number) => Math.max(total - paid, 0);

    const filteredStudents = useMemo(() => {
        return students.filter(student => {
            const matchesSearch = student.fullName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                                 student.supervisorName.toLowerCase().includes(searchTerm.toLowerCase());
            const remaining = calculateRemaining(student.totalFee, student.paidAmount);
            if (filterStatus === "paid") return matchesSearch && remaining === 0;
            if (filterStatus === "debt") return matchesSearch && remaining > 0;
            return matchesSearch;
        });
    }, [students, searchTerm, filterStatus]);

    const totalRevenue = useMemo(() => students.reduce((acc, s) => acc + s.totalFee, 0), [students]);
    const totalCollected = useMemo(() => students.reduce((acc, s) => acc + s.paidAmount, 0), [students]);
    const totalOutstanding = totalRevenue - totalCollected;

    const exportToExcel = () => {
        const dataToExport = filteredStudents.map(s => ({
            "Student Name": s.fullName,
            "Supervisor": s.supervisorName,
            "Total Fee": s.totalFee,
            "Paid Amount": s.paidAmount,
            "Remaining Balance": calculateRemaining(s.totalFee, s.paidAmount),
            "Stage": s.stage,
            "Currency": s.currency
        }));
        const worksheet = XLSX.utils.json_to_sheet(dataToExport);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "NovaEdu Finance");
        XLSX.writeFile(workbook, `NovaEdu_Finance_${new Date().toLocaleDateString()}.xlsx`);
        toast.success("Excel report exported!");
    };

    const handleWhatsAppReminder = (student: FinancialStudent) => {
        const remaining = calculateRemaining(student.totalFee, student.paidAmount);
        const message = `Dear ${student.fullName},%0a%0aThis is a reminder from *NovaEdu* regarding your remaining balance of *${remaining.toLocaleString()} ${student.currency}*.%0a%0aPlease process the payment at your earliest convenience.%0a%0aThank you!`;
        window.open(`https://wa.me/?text=${message}`, '_blank');
    };

    const handlePrintReceipt = (student: FinancialStudent) => {
        const printWindow = window.open('', '_blank');
        if (!printWindow) return;
        const remaining = calculateRemaining(newTotalFee, newPaidAmount);
        printWindow.document.write(`
            <html>
                <head>
                    <title>Receipt - NovaEdu</title>
                    <style>
                        body { font-family: sans-serif; padding: 40px; color: #1e293b; }
                        .receipt-card { border: 2px solid #d4a373; padding: 30px; border-radius: 20px; max-width: 500px; margin: auto; }
                        .brand { text-align: center; border-bottom: 2px solid #f1f5f9; padding-bottom: 15px; margin-bottom: 20px; }
                        .brand h1 { margin: 0; color: #020617; font-size: 28px; }
                        .brand p { color: #d4a373; font-weight: bold; margin: 5px 0; text-transform: uppercase; letter-spacing: 1px; }
                        .row { display: flex; justify-content: space-between; margin: 15px 0; border-bottom: 1px dashed #e2e8f0; padding-bottom: 5px; }
                        .total-box { background: #f8fafc; padding: 15px; border-radius: 12px; margin-top: 20px; border: 1px solid #e2e8f0; }
                        .footer { margin-top: 30px; text-align: center; font-size: 11px; color: #94a3b8; }
                    </style>
                </head>
                <body>
                    <div class="receipt-card">
                        <div class="brand"><h1>NovaEdu</h1><p>Academic Excellence</p></div>
                        <h2 style="text-align:center; font-size: 18px; color: #64748b;">PAYMENT RECEIPT</h2>
                        <div class="row"><span>Student Name:</span> <strong>${student.fullName}</strong></div>
                        <div class="row"><span>Supervisor:</span> <strong>${student.supervisorName}</strong></div>
                        <div class="row"><span>Date:</span> <strong>${new Date().toLocaleDateString()}</strong></div>
                        <div class="total-box">
                            <div class="row"><span>Paid Amount:</span> <strong>${newPaidAmount.toLocaleString()} ${student.currency}</strong></div>
                            <div class="row" style="color:#ef4444; border:none;"><span>Remaining Balance:</span> <strong>${remaining.toLocaleString()} ${student.currency}</strong></div>
                        </div>
                        <p class="footer">Thank you for choosing NovaEdu. Issued on ${new Date().toLocaleString()}</p>
                    </div>
                    <script>window.print(); setTimeout(()=>window.close(), 500);</script>
                </body>
            </html>
        `);
        printWindow.document.close();
    };

    const handleUpdatePayment = async () => {
        if (!editingStudent) return;
        if (newPaidAmount < 0 || newTotalFee < 0) { toast.error("Negative values not allowed"); return; }
        setIsSaving(true);
        const { error } = await supabase.from('StudentsFinance').update({ PaidAmount: newPaidAmount, TotalFee: newTotalFee }).eq('id', editingStudent.id);
        if (error) { toast.error("Update failed"); } 
        else { toast.success("Records updated"); setEditingStudent(null); fetchFinancialData(); }
        setIsSaving(false);
    };

    if (isLoading) return <div className={styles.loading}>Loading NovaEdu Finance...</div>;
    
    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <div className={styles.headerTitleGroup}>
                    <h1 className={styles.title}><Wallet size={32} /> NovaEdu Finance</h1>
                    <button onClick={exportToExcel} className={styles.exportBtn}>
                        <FileSpreadsheet size={18} /> Export Excel
                    </button>
                </div>
            </header>

            <div className={styles.statsGrid}>
                <div className={styles.statCard}><TrendingUp size={20} className={styles.statIcon} /><p>Total Revenue</p><h3>{totalRevenue.toLocaleString()}</h3></div>
                <div className={styles.statCard}><CheckCircle size={20} className={styles.iconGreen} /><p>Total Collected</p><h3 className={styles.textGreen}>{totalCollected.toLocaleString()}</h3></div>
                <div className={styles.statCard}><AlertTriangle size={20} className={styles.iconRed} /><p>Total Outstanding</p><h3 className={styles.textRed}>{totalOutstanding.toLocaleString()}</h3></div>
            </div>

            <div className={styles.controlsSection}>
                <div className={styles.searchBox}>
                    <Search size={18} className={styles.searchIcon} />
                    <input 
                        type="text" 
                        placeholder="Search students or supervisors..." 
                        value={searchTerm} 
                        onChange={(e) => setSearchTerm(e.target.value)} 
                        className={styles.searchInput} 
                    />
                </div>
                <div className={styles.filterGroup}>
                    <button onClick={() => setFilterStatus("all")} className={filterStatus === "all" ? styles.activeFilter : styles.filterBtn}>All</button>
                    <button onClick={() => setFilterStatus("debt")} className={filterStatus === "debt" ? styles.activeFilter : styles.filterBtn}>Debt</button>
                    <button onClick={() => setFilterStatus("paid")} className={filterStatus === "paid" ? styles.activeFilter : styles.filterBtn}>Paid</button>
                </div>
            </div>

            <div className={styles.tableWrapper}>
                <table className={styles.table}>
                    <thead>
                        <tr>
                            <th>Student Details</th>
                            <th>Supervisor</th>
                            <th>Total Fee</th>
                            <th>Paid Amount</th>
                            <th>Remaining</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredStudents.map((student) => {
                            const remaining = calculateRemaining(student.totalFee, student.paidAmount);
                            return (
                                <tr key={student.id} onClick={() => { 
                                    setEditingStudent(student); 
                                    setNewPaidAmount(student.paidAmount);
                                    setNewTotalFee(student.totalFee);
                                }} className={styles.clickableRow}>
                                    <td>
                                        <p className={styles.studentName}>{student.fullName}</p>
                                        <small className={styles.studentStage}>{student.stage}</small>
                                    </td>
                                    <td><span className={styles.supervisorBadge}>{student.supervisorName}</span></td>
                                    <td className={styles.amountBold}>{student.totalFee.toLocaleString()}</td>
                                    <td className={styles.textGreen}>{student.paidAmount.toLocaleString()}</td>
                                    <td className={remaining > 0 ? styles.textRed : styles.textGreen}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                            {remaining.toLocaleString()}
                                            {remaining > 0 && (
                                                <button 
                                                    onClick={(e) => { e.stopPropagation(); handleWhatsAppReminder(student); }} 
                                                    className={styles.whatsappBtn}
                                                    title="Send WhatsApp Reminder"
                                                >
                                                    <MessageCircle size={14} />
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {editingStudent && (
                <div className={styles.modalOverlay}>
                    <div className={styles.modalContent}>
                        <div className={styles.modalHeader}>
                            <div className={styles.studentInfoTitle}>
                                <h3>NovaEdu | {editingStudent.fullName}</h3>
                                <span className={styles.stageBadge}>{editingStudent.stage}</span>
                            </div>
                            <button onClick={() => setEditingStudent(null)} className={styles.closeBtn}><X size={20}/></button>
                        </div>
                        
                        <div className={styles.modalBody}>
                            <div className={styles.highlightCard}>
                                <span className={styles.labelMuted}>Current Balance Due</span>
                                <h2 className={styles.textRed}>
                                    {calculateRemaining(newTotalFee, newPaidAmount).toLocaleString()} {editingStudent.currency}
                                </h2>
                            </div>

                            <div className={styles.editSection}>
                                <div className={styles.inputWrapper}>
                                    <label className={styles.editLabel}>Total Assigned Fee:</label>
                                    <input type="number" className={styles.amountInputSmall} value={newTotalFee} onChange={(e) => setNewTotalFee(Number(e.target.value))} />
                                </div>
                                <div className={styles.inputWrapper}>
                                    <label className={styles.editLabel}>Update Payment Amount:</label>
                                    <input type="number" className={styles.amountInput} value={newPaidAmount} onChange={(e) => setNewPaidAmount(Number(e.target.value))} onFocus={(e) => e.target.select()} autoFocus />
                                </div>
                            </div>
                        </div>

                        <div className={styles.modalFooter}>
                            <button onClick={handleUpdatePayment} disabled={isSaving} className={styles.saveBtn}>
                                {isSaving ? "Saving..." : <><Save size={18}/> Update Records</>}
                            </button>
                            <button onClick={() => handlePrintReceipt(editingStudent)} className={styles.printBtn} type="button">
                                <Printer size={18} /> Print Receipt
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}