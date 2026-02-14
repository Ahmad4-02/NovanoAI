import React, { useState, useMemo } from "react";
import { Bell, CheckCircle, DollarSign, Users, X, Clock } from "lucide-react";
import { TrendingUp } from 'lucide-react';


// --- 1. تعريف الواجهات (Interfaces) ---

type NotificationType = "admission" | "finance" | "marketing" | "general";

interface Notification {
  id: number;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  timestamp: string;
  actionLink?: string;
}

// --- 2. بيانات وهمية (Mock Data) ---
const mockNotifications: Notification[] = [
  {
    id: 1,
    type: "admission",
    title: "تم قبول طلب جديد",
    message: "الطالب أحمد علي (رقم 1234) جاهز للمراجعة النهائية.",
    isRead: false,
    timestamp: "2025-12-09T10:00:00Z",
    actionLink: "/students-board/1234",
  },
  {
    id: 2,
    type: "finance",
    title: "تم دفع رسوم البرنامج",
    message: "وصلت دفعة بقيمة 5000 ريال للطالبة سارة فهد.",
    isRead: true,
    timestamp: "2025-12-09T09:30:00Z",
  },
  {
    id: 3,
    type: "marketing",
    title: "حملة إعلانية جديدة",
    message: "تم إطلاق الحملة التسويقية لشهر يناير بنجاح.",
    isRead: false,
    timestamp: "2025-12-08T15:45:00Z",
  },
  {
    id: 4,
    type: "general",
    title: "صيانة النظام",
    message: "سيتم إجراء صيانة للنظام في الساعة 2 صباحاً.",
    isRead: false,
    timestamp: "2025-12-07T12:00:00Z",
  },
];

// --- 3. دالة مساعدة لتحديد الأيقونة واللون ---

const getNotificationIcon = (type: NotificationType) => {
  switch (type) {
    case "admission":
      return { icon: <Users size={20} />, color: "text-blue-400" };
    case "finance":
      return { icon: <DollarSign size={20} />, color: "text-green-400" };
    case "marketing":
      return { icon: <TrendingUp size={20} />, color: "text-red-400" }; // استخدام TrendingUp من Lucide
    case "general":
    default:
      return { icon: <Bell size={20} />, color: "text-yellow-400" };
  }
};


// --- 4. المكون الرئيسي للصفحة ---

const NotificationPage: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>(mockNotifications);
  const [activeTab, setActiveTab] = useState<"all" | "unread" | "archive">("all");

  // دالة لتمييز إشعار معين كمقروء
  const markAsRead = (id: number) => {
    setNotifications(prev => 
      prev.map(n => n.id === id ? { ...n, isRead: true } : n)
    );
  };

  // دالة لتمييز الكل كمقروء
  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  };

  // تصفية الإشعارات بناءً على علامة التبويب النشطة
  const filteredNotifications = useMemo(() => {
    if (activeTab === "unread") {
      return notifications.filter(n => !n.isRead);
    }
    // حالياً لا يوجد أرشيف فعلي، لكن في التطبيق الحقيقي سنقوم بتطبيقه
    return notifications; 
  }, [notifications, activeTab]);
  
  // وظيفة لتنسيق الوقت (للتطبيق الحقيقي يجب استخدام مكتبة مثل date-fns)
  const formatTime = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) + 
           ' ' + 
           date.toLocaleDateString('ar-EG');
  };

  return (
    <div className="p-6 bg-dark1 min-h-screen text-white">
      <h1 className="text-3xl font-bold mb-6 text-goldDark">🔔 الإشعارات</h1>
      
      {/* شريط الإجراءات وعلامات التبويب */}
      <div className="flex justify-between items-center mb-6 border-b border-dark2 pb-3">
        {/* علامات التبويب */}
        <div className="flex space-x-4 space-x-reverse">
          {[{ key: "all", label: "الكل" }, { key: "unread", label: "غير المقروءة" }]
           .map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as "all" | "unread" | "archive")}
              className={`
                px-4 py-2 text-sm font-medium transition-colors duration-200 
                ${activeTab === tab.key 
                  ? "border-b-2 border-goldDark text-goldDark" 
                  : "text-gray-400 hover:text-gray-200"
                }
              `}
            >
              {tab.label} ({tab.key === "unread" ? notifications.filter(n => !n.isRead).length : notifications.length})
            </button>
          ))}
        </div>
        
        {/* زر تمييز الكل كمقروء */}
        <button
          onClick={markAllAsRead}
          className="flex items-center gap-2 px-4 py-2 text-sm bg-dark2 text-gray-300 rounded-lg hover:bg-dark3 transition duration-150 disabled:opacity-50"
          disabled={notifications.every(n => n.isRead)}
        >
          <CheckCircle size={18} />
          تمييز الكل كمقروء
        </button>
      </div>

      {/* قائمة الإشعارات */}
      <div className="space-y-3">
        {filteredNotifications.length === 0 ? (
          <div className="text-center py-10 text-gray-400 bg-dark2 rounded-lg">
            لا توجد إشعارات في هذا التصنيف حاليًا.
          </div>
        ) : (
          filteredNotifications.map((notification) => {
            const { icon, color } = getNotificationIcon(notification.type);
            
            return (
              <div
                key={notification.id}
                className={`
                  flex items-start gap-4 p-4 rounded-lg shadow-md transition-all duration-300
                  ${notification.isRead ? "bg-dark2/50 hover:bg-dark2/70 text-gray-400" : "bg-dark2 hover:bg-dark3 text-white border-r-4 border-goldDark"}
                `}
              >
                {/* أيقونة نوع الإشعار */}
                <div className={`p-3 rounded-full ${color} bg-dark1/50 flex-shrink-0`}>
                  {icon}
                </div>

                {/* المحتوى */}
                <div className="flex-grow">
                  <h3 className={`text-lg font-semibold ${notification.isRead ? 'text-gray-300' : 'text-goldDark'}`}>
                    {notification.title}
                  </h3>
                  <p className="text-sm mt-1">{notification.message}</p>
                  
                  {/* الوقت */}
                  <div className="flex items-center mt-2 text-xs text-gray-500">
                    <Clock size={14} className="ml-1" />
                    <span>{formatTime(notification.timestamp)}</span>
                  </div>
                </div>

                {/* الإجراءات على اليمين */}
                <div className="flex flex-col items-end gap-2 flex-shrink-0">
                  {/* زر الإجراء (إذا كان موجوداً) */}
                  {notification.actionLink && (
                    <a 
                      href={notification.actionLink} 
                      className="text-sm font-medium bg-goldDark text-black px-3 py-1 rounded-md hover:bg-yellow-600 transition"
                    >
                      إذهب للمراجعة
                    </a>
                  )}

                  {/* زر تمييز كمقروء/غير مقروء */}
                  {!notification.isRead && (
                    <button
                      onClick={() => markAsRead(notification.id)}
                      className="text-xs text-blue-400 hover:text-blue-300"
                    >
                      <CheckCircle size={16} className="inline ml-1" />
                      تمييز كمقروء
                    </button>
                  )}
                  {notification.isRead && (
                    <button
                      onClick={() => console.log("Unread functionality here")}
                      className="text-xs text-red-400 hover:text-red-300"
                    >
                      <X size={16} className="inline ml-1" />
                      أرشفة
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default NotificationPage;