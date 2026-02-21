// src/pages/Commissions.tsx

import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase/supabaseClient';
import { Users, DollarSign, Award, CreditCard, CheckCircle } from 'lucide-react';
import styles from './module/Finance.module.css'; 
import { toast } from 'react-hot-toast';

export default function CommissionsPage() {
    const [data, setData] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchCommissions = async () => {
        setLoading(true);
        // جلب المشرفين مع المبالغ المدفوعة لهم سابقاً PaidToSupervisor
        const { data: res } = await supabase
            .from('Supervisors')
            .select(`
                id, Name, CommissionType, CommissionValue, PaidToSupervisor,
                StudentsTable (
                    id,
                    StudentsFinance ( PaidAmount )
                )
            `);
        if (res) setData(res);
        setLoading(false);
    };

    useEffect(() => { fetchCommissions(); }, []);

    const calculateCommission = (sup: any) => {
        const studentCount = sup.StudentsTable?.length || 0;
        const totalPaidByStudents = sup.StudentsTable?.reduce((acc: number, std: any) => {
            return acc + (std.StudentsFinance?.[0]?.PaidAmount || 0);
        }, 0) || 0;

        let totalEarned = 0;
        if (sup.CommissionType === 'Percentage') {
            totalEarned = (totalPaidByStudents * (sup.CommissionValue / 100));
        } else {
            totalEarned = studentCount * sup.CommissionValue;
        }

        const balanceDue = totalEarned - (sup.PaidToSupervisor || 0);
        return { studentCount, totalPaidByStudents, totalEarned, balanceDue };
    };

    // ✨ دالة الدفع للمشرف
    const handlePaySupervisor = async (sup: any, amount: number) => {
        if (amount <= 0) return;
        const newPaidTotal = (sup.PaidToSupervisor || 0) + amount;
        
        const { error } = await supabase
            .from('Supervisors')
            .update({ PaidToSupervisor: newPaidTotal })
            .eq('id', sup.id);

        if (!error) {
            toast.success(`تم تسجيل دفع ${amount}$ للمشرف ${sup.Name}`);
            fetchCommissions();
        } else {
            toast.error("فشلت عملية التسجيل");
        }
    };

    if (loading) return <div className={styles.loading}>Calculating Commissions...</div>;

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <h1 className={styles.title}><Award size={32} /> NovaEdu Commissions</h1>
            </header>

            <div className={styles.statsGrid}>
                <div className={styles.statCard}>
                    <Users size={20} className={styles.statIcon} />
                    <p>Total Supervisors</p>
                    <h3>{data.length}</h3>
                </div>
                <div className={styles.statCard}>
                    <DollarSign size={20} className={styles.textGreen} />
                    <p>Total Paid to Supervisors</p>
                    <h3 className={styles.textGreen}>
                        {data.reduce((acc, sup) => acc + (sup.PaidToSupervisor || 0), 0).toLocaleString()} $
                    </h3>
                </div>
            </div>

            <div className={styles.tableWrapper}>
                <table className={styles.table}>
                    <thead>
                        <tr>
                            <th>Supervisor Name</th>
                            <th>Agreement</th>
                            <th>Students</th>
                            <th>Total Earned</th>
                            <th>Paid Already</th>
                            <th>Balance Due</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.map((sup) => {
                            const stats = calculateCommission(sup);
                            return (
                                <tr key={sup.id}>
                                    <td><strong className={styles.studentName}>{sup.Name}</strong></td>
                                    <td>
                                        <span className={styles.supervisorBadge}>
                                            {sup.CommissionType === 'Percentage' ? `${sup.CommissionValue}%` : `${sup.CommissionValue}$/Std`}
                                        </span>
                                    </td>
                                    <td>{stats.studentCount}</td>
                                    <td>{stats.totalEarned.toLocaleString()} $</td>
                                    <td className={styles.textGreen}>{sup.PaidToSupervisor || 0} $</td>
                                    <td className={stats.balanceDue > 0 ? styles.textRed : styles.textGreen} style={{fontWeight: '800'}}>
                                        {stats.balanceDue.toLocaleString()} $
                                    </td>
                                    <td>
                                        {stats.balanceDue > 0 ? (
                                            <button 
                                                onClick={() => {
                                                    const val = prompt(`كم تريد أن تدفع لـ ${sup.Name}؟`, stats.balanceDue.toString());
                                                    if (val) handlePaySupervisor(sup, parseFloat(val));
                                                }}
                                                className={styles.exportBtn}
                                                style={{padding: '5px 12px', fontSize: '12px'}}
                                            >
                                                <CreditCard size={14} /> Pay
                                            </button>
                                        ) : (
                                            <CheckCircle size={20} className={styles.textGreen} />
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}