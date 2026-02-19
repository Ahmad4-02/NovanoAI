import { useEffect, useState, useRef } from "react";
import { supabase } from "../supabase/supabaseClient";
import styles from "./Leads.module.css";
import { DragDropContext, Droppable, Draggable, type DropResult } from "@hello-pangea/dnd";
import LeadDetailsModal from "../components/LeadDetailsModal";
import { UserPlus, Mail, Phone, Share2, Loader2 } from "lucide-react"; // أيقونات إضافية للفخامة
import { toast } from "react-hot-toast";

interface Lead {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  source: string;
  stage: string;
  notes?: string;
  created_at?: string;
  external_user_id?: string;
  avatar_url?: string;
}

const STAGES = ["new", "contacted", "qualified", "proposal", "won", "lost"];
const LeadsBoard = () => {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [isConverting, setIsConverting] = useState<string | null>(null); // حالة للتحميل أثناء التحويل
  const scrollRef = useRef<HTMLDivElement>(null);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);

  useEffect(() => {
    fetchLeads();
  }, []);

  const fetchLeads = async () => {
    setLoading(true);
    const { data, error } = await supabase.from("leads").select("*").order("created_at", { ascending: false });
    if (error) {
      toast.error("Failed to load leads");
    } else {
      setLeads(data || []);
    }
    setLoading(false);
  };

  // 🔥 ميزة تحويل الـ Lead إلى طالب في بورد القبول
  const convertToStudent = async (lead: Lead) => {
    setIsConverting(lead.id);
    try {
      // 1. إضافة البيانات لجدول الطلاب
      const { error: insertError } = await supabase
        .from("StudentsTable")
        .insert([{
          FullName: lead.full_name,
          PhoneNumber: lead.phone,
          Email: lead.email,
          ApplicationStatus: "NewLead", // الحالة الافتراضية في AdmissionBoard
          createdat: new Date().toISOString()
        }]);

      if (insertError) throw insertError;

      // 2. تحديث حالة الـ Lead ليكون 'qualified'
      const { error: updateError } = await supabase
        .from("leads")
        .update({ stage: "qualified" })
        .eq("id", lead.id);

      if (updateError) throw updateError;

      toast.success(`${lead.full_name} converted to student!`);
      fetchLeads(); // تحديث البورد
    } catch (error: any) {
      toast.error("Conversion failed: " + error.message);
    } finally {
      setIsConverting(null);
    }
  };

  const onDragEnd = async (result: DropResult) => {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    const updatedLeads = leads.map(lead => 
      lead.id === draggableId ? { ...lead, stage: destination.droppableId } : lead
    );
    setLeads(updatedLeads);

    const { error } = await supabase
      .from("leads")
      .update({ stage: destination.droppableId })
      .eq("id", draggableId);

    if (error) {
      toast.error("Failed to move lead");
      fetchLeads();
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const container = scrollRef.current;
    if (!container) return;
    const { left, width } = container.getBoundingClientRect();
    const x = e.clientX - left;
    const edge = 150;
    const speed = 10;
    if (x < edge) container.scrollLeft -= speed;
    else if (x > width - edge) container.scrollLeft += speed;
  };

  return (
    <div className={styles.container}>
      <header className="flex justify-between items-center mb-8 px-2">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Share2 className="text-goldDark" /> Leads Board
          </h1>
          <p className="text-gray-400 text-sm mt-1">Manage incoming inquiries from all platforms.</p>
        </div>
        <div className="bg-goldDark text-black px-6 py-2 rounded-xl font-bold shadow-xl flex items-center gap-2">
          <UserPlus size={18} /> Total: {leads.length}
        </div>
      </header>

      <DragDropContext onDragEnd={onDragEnd}>
        <div ref={scrollRef} onMouseMove={handleMouseMove} className={styles.boardWrapper}>
          {STAGES.map((stage) => (
            <Droppable droppableId={stage} key={stage}>
              {(provided) => (
                <div {...provided.droppableProps} ref={provided.innerRef} className={styles.column}>
                  <div className={styles.columnHeader}>
                    <h2 className="capitalize font-bold text-goldDark tracking-wide">{stage}</h2>
                    <span className={styles.counter}>
                      {leads.filter((l) => l.stage === stage).length}
                    </span>
                  </div>

                  <div className="flex flex-col gap-4 min-h-[200px]">
                    {leads
                      .filter((l) => l.stage === stage)
                      .map((lead, index) => (
                        <Draggable key={lead.id} draggableId={lead.id} index={index}>
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              className={`${styles.card} ${snapshot.isDragging ? styles.dragging : ""}`}
                              onClick={() => setSelectedLead(lead)}
                            >
                              <div className="flex justify-between items-start mb-3">
                                <h3 className="font-bold text-white text-sm">{lead.full_name || "Unknown"}</h3>
                                <span className="text-[9px] bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded-full border border-blue-500/20 uppercase font-black">
                                  {lead.source}
                                </span>
                              </div>

                              <div className="space-y-1.5 mb-4">
                                <p className="text-[11px] text-gray-400 flex items-center gap-2"><Mail size={12} className="text-goldDark/50"/> {lead.email || "No Email"}</p>
                                <p className="text-[11px] text-gray-400 flex items-center gap-2"><Phone size={12} className="text-goldDark/50"/> {lead.phone || "No Phone"}</p>
                              </div>

                              {/* زر التحويل السريع للطالب */}
                              <button 
                                onClick={(e) => { 
                                  e.stopPropagation(); 
                                  convertToStudent(lead); 
                                }}
                                disabled={isConverting === lead.id}
                                className="w-full py-2 bg-goldDark/5 hover:bg-goldDark text-goldDark hover:text-black border border-goldDark/20 rounded-lg text-[10px] font-bold transition-all flex items-center justify-center gap-2"
                              >
                                {isConverting === lead.id ? <Loader2 size={12} className="animate-spin" /> : <UserPlus size={12} />}
                                CONVERT TO STUDENT
                              </button>
                            </div>
                          )}
                        </Draggable>
                      ))}
                    {provided.placeholder}
                  </div>
                </div>
              )}
            </Droppable>
          ))}
        </div>
      </DragDropContext>

      {selectedLead && (
        <LeadDetailsModal
          lead={selectedLead}
          onClose={() => setSelectedLead(null)}
          onUpdate={() => { fetchLeads(); setSelectedLead(null); }}
        />
      )}
    </div>
  );
};

export default LeadsBoard;