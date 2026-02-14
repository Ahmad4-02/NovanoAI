import { useEffect, useState, useRef } from "react";
import { supabase } from "../supabase/supabaseClient";
import styles from "./Leads.module.css";
import { DragDropContext, Droppable, Draggable, type DropResult } from "@hello-pangea/dnd";
import LeadDetailsModal from "../components/LeadDetailsModal";
import type { DroppableProvided } from "@hello-pangea/dnd";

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

const STAGES = ["new", "contacted", "qualified", "lost"];

const LeadsBoard = () => {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  
  // Modal state control
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);

  useEffect(() => {
    fetchLeads();
  }, []);

  const fetchLeads = async () => {
    const { data } = await supabase.from("leads").select("*");
    if (data) setLeads(data);
    setLoading(false);
  };

  // Drag and Drop functionality
  const onDragEnd = async (result: DropResult) => {
    const { destination, source, draggableId } = result;

    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    // Optimistic Update
    const updatedLeads = leads.map(lead => 
      lead.id === draggableId ? { ...lead, stage: destination.droppableId } : lead
    );
    setLeads(updatedLeads);

    // Update Supabase database
    const { error } = await supabase
      .from("leads")
      .update({ stage: destination.droppableId })
      .eq("id", draggableId);

    if (error) {
      console.error("Error updating stage:", error);
      fetchLeads(); // Refetch if update fails
    }
  };

  // Auto-scroll on edges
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
        <h1 className="text-3xl font-bold text-white">Leads Board</h1>
        <div className="bg-[#d4a373] text-black px-5 py-1.5 rounded-full font-bold shadow-lg">
          Total Leads: {leads.length}
        </div>
      </header>

      <DragDropContext onDragEnd={onDragEnd}>
        <div
          ref={scrollRef}
          onMouseMove={handleMouseMove}
          className={styles.boardWrapper}
        >
          {STAGES.map((stage) => (
            <Droppable droppableId={stage} key={stage}>
              {(provided: DroppableProvided) => (
                <div
                  {...provided.droppableProps}
                  ref={provided.innerRef}
                  className={styles.column}
                >
                  <div className={styles.columnHeader}>
                    <h2 className="capitalize font-bold text-[#60a5fa]">{stage}</h2>
                    <span className={styles.counter}>
                      {leads.filter((l) => l.stage === stage).length}
                    </span>
                  </div>

                  <div className="flex flex-col gap-3 min-h-[200px]">
                    {leads
                      .filter((l) => l.stage === stage)
                      .map((lead, index) => (
                        <Draggable key={lead.id} draggableId={lead.id} index={index}>
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              // Click to open modal
                              onClick={() => setSelectedLead(lead)}
                              className={`${styles.card} ${snapshot.isDragging ? styles.dragging : ""}`}
                            >
                              <h3 className="font-bold text-white mb-2">{lead.full_name || "Unknown Name"}</h3>
                              <div className="text-xs text-gray-400 space-y-2">
                                <p>📧 {lead.email || "N/A"}</p>
                                <p>📞 {lead.phone || "N/A"}</p>
                                <div className={styles.cardFooter}>Source: {lead.source}</div>
                              </div>
                            </div>
                          )}
                        </Draggable>
                      ))}
                    {provided.placeholder}
                    {!loading && leads.filter((l) => l.stage === stage).length === 0 && (
                      <div className={styles.emptyState}>No leads found here</div>
                    )}
                  </div>
                </div>
              )}
            </Droppable>
          ))}
        </div>
      </DragDropContext>

      {/* Show details modal when a lead is selected */}
      {selectedLead && (
        <LeadDetailsModal
          lead={selectedLead}
          onClose={() => setSelectedLead(null)}
          onUpdate={() => {
            fetchLeads(); // Refresh list after update
            setSelectedLead(null);
          }}
        />
      )}
    </div>
  );
};

export default LeadsBoard;