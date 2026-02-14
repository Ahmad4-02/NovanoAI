import { useEffect, useState } from 'react';
import { supabase } from '../supabase/supabaseClient'; 
import { AlertTriangle, CheckCircle, Wallet, ArrowDownCircle } from 'lucide-react';

// --- 1. تعريف الواجهات ---

// البيانات المالية التي سيتم جلبها مباشرة
type FinanceRecord = {
    id: number;
    student_id: number; // المفتاح الأجنبي كقيمة عددية
    TotalFee: number;
    PaidAmount: number;
    Currency: string;
};

// البيانات التي سيتم دمجها وعرضها
type FinancialStudent = {
    id: number; // ID السجل المالي
    fullName: string;
    totalFee: number;
    paidAmount: number;
    currency: string;
    stage: string; 
};

// --------------------------------------------------------

export default function FinancePage() {
    const [students, setStudents] = useState<FinancialStudent[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // دالة جلب البيانات بخطوتين (لتجاوز مشاكل الربط)
    const fetchFinancialData = async () => {
        setIsLoading(true);
        setError(null);
        
        // 1. الاستعلام الأول: جلب جميع السجلات المالية بما في ذلك student_id
        const { data: financeData, error: financeError } = await supabase
            .from('StudentsFinance')
            .select('*'); // نطلب كل شيء بما في ذلك student_id كقيمة خام

        if (financeError) {
            console.error('Error fetching finance data:', financeError);
            setError('فشل في جلب البيانات المالية الأساسية. (تحقق من RLS وأذونات SELECT على StudentsFinance)');
            setIsLoading(false);
            return;
        }

        if (!financeData || financeData.length === 0) {
            setStudents([]);
            setIsLoading(false);
            return;
        }
        
        // جمع كل student_id الفريدة في مصفوفة
        const studentIds = financeData.map((row: any) => row.student_id);
        
        // 2. الاستعلام الثاني: جلب بيانات الطلاب المرتبطة دفعة واحدة
        const { data: studentsData, error: studentsError } = await supabase
            .from('StudentsTable')
            .select('id, FullName, ApplicationStatus')
            .in('id', studentIds); // استخدم قائمة الـ IDs للبحث

        if (studentsError) {
            console.error('Error fetching student data:', studentsError);
            setError('فشل في جلب بيانات الطلاب المرتبطة. (تحقق من RLS وأذونات SELECT على StudentsTable)');
            // نكمل لنعرض البيانات المالية حتى لو لم تظهر الأسماء
        }

        // 3. دمج البيانات: تحويل بيانات الطلاب إلى كائن للبحث السريع
        const studentMap = new Map(
            (studentsData || []).map((s: any) => [s.id, { fullName: s.FullName, stage: s.ApplicationStatus }])
        );

        // 4. بناء المصفوفة النهائية
        const finalData: FinancialStudent[] = financeData.map((financeRow: FinanceRecord) => {
            const studentInfo = studentMap.get(financeRow.student_id);
            
            return {
                id: financeRow.id,
                fullName: studentInfo?.fullName ?? `طالب #${financeRow.student_id} (غير موجود)`,
                stage: studentInfo?.stage ?? 'غير معروف',
                totalFee: financeRow.TotalFee ?? 0,
                paidAmount: financeRow.PaidAmount ?? 0,
                currency: financeRow.Currency ?? 'SAR',
            };
        });

        setStudents(finalData);
        setIsLoading(false);
    };

    useEffect(() => {
        fetchFinancialData();
    }, []);

    // ... (بقية دوال calculateRemaining و getPaymentStatus هي نفسها) ...
    const calculateRemaining = (total: number, paid: number) => {
        const remaining = total - paid;
        return remaining > 0 ? remaining : 0;
    };

    const getPaymentStatus = (total: number, paid: number) => {
        const remaining = calculateRemaining(total, paid);
        if (total === 0) return { text: 'غير محدد', icon: <AlertTriangle size={16} className="text-gray-500" /> };
        if (remaining === 0) return { text: 'تم الدفع بالكامل', icon: <CheckCircle size={16} className="text-emerald-500" /> };
        if (paid === 0) return { text: 'لم يتم الدفع بعد', icon: <AlertTriangle size={16} className="text-red-500" /> };
        return { text: 'دفع جزئي', icon: <AlertTriangle size={16} className="text-yellow-500" /> };
    };

    // ... (جزء العرض هو نفسه) ...
    if (isLoading) {
        return (
            <div className="p-6 bg-dark1 min-h-screen text-white text-center">
                <p className="text-xl mt-10">جاري تحميل البيانات المالية...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="p-6 bg-dark1 min-h-screen text-white text-center">
                <p className="text-xl mt-10 text-red-500">{error}</p>
            </div>
        );
    }
    
    return (
        <div className="p-6 bg-dark1 min-h-screen text-white">
            <h1 className="text-3xl font-bold mb-8 text-goldDark flex items-center gap-2">
                <Wallet size={28} /> الإدارة المالية والرسوم
            </h1>

            <div className="bg-dark2 rounded-xl shadow-xl overflow-hidden">
                <table className="min-w-full divide-y divide-gray-700">
                    <thead className="bg-dark3">
                        <tr>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-400 uppercase tracking-wider">
                                اسم الطالب
                            </th>
                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-400 uppercase tracking-wider">
                                الدفعة الكاملة
                            </th>
                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-400 uppercase tracking-wider">
                                المبلغ المدفوع
                            </th>
                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-400 uppercase tracking-wider">
                                المبلغ المتبقي
                            </th>
                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-400 uppercase tracking-wider">
                                حالة الدفع
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700">
                        {students.map((student) => {
                            // نستخدم ID السجل المالي كـ Key
                            const keyId = student.id; 
                            const remaining = calculateRemaining(student.totalFee, student.paidAmount);
                            const status = getPaymentStatus(student.totalFee, student.paidAmount);

                            return (
                                <tr key={keyId} className="hover:bg-dark3 transition duration-150">
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-white">
                                        {student.fullName}
                                        <p className="text-xs text-gray-500 mt-1">المرحلة: {student.stage}</p>
                                    </td>
                                    
                                    {/* المبلغ الكلي */}
                                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-goldDark font-semibold">
                                        {student.totalFee.toLocaleString()} {student.currency}
                                    </td>
                                    
                                    {/* المبلغ المدفوع */}
                                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-emerald-400 font-semibold">
                                        {student.paidAmount.toLocaleString()} {student.currency}
                                    </td>
                                    
                                    {/* المبلغ المتبقي */}
                                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-semibold">
                                        <div className={`flex items-center justify-center gap-1 ${remaining > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                                            <ArrowDownCircle size={16} />
                                            {remaining.toLocaleString()} {student.currency}
                                        </div>
                                    </td>
                                    
                                    {/* حالة الدفع */}
                                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-300">
                                        <span className='flex items-center justify-center gap-2'>
                                            {status.icon}
                                            {status.text}
                                        </span>
                                    </td>
                                </tr>
                            );
                        })}
                        {students.length === 0 && (
                             <tr>
                                <td colSpan={5} className="text-center py-8 text-gray-400">
                                    لا يوجد بيانات طلاب متاحة لعرضها.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}