import React, { useState } from 'react';
import { supabase } from '../supabase/supabaseClient';
import { X, Save, Edit2 } from 'lucide-react';
import toast from 'react-hot-toast';

interface LeadDetailsModalProps {
  lead: any;
  onClose: () => void;
  onUpdate: () => void;
}

const LeadDetailsModal: React.FC<LeadDetailsModalProps> = ({ lead, onClose, onUpdate }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({ ...lead });
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    const { error } = await supabase
      .from('leads')
      .update({
        full_name: formData.full_name,
        email: formData.email,
        phone: formData.phone,
        notes: formData.notes,
        stage: formData.stage,
        source: formData.source,
        updated_at: new Date().toISOString(),
      })
      .eq('id', lead.id);

    if (error) {
      toast.error("Update failed: " + error.message);
    } else {
      toast.success("Lead updated successfully");
      setIsEditing(false);
      onUpdate();
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
      <div className="bg-[#0f172a] border border-[#1e293b] w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-[#1e293b] bg-[#0b1120]">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Edit2 size={20} className="text-blue-400" />
            Lead Details
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition">
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
          <div className="space-y-2">
            <label className="text-sm text-gray-400">Full Name</label>
            <input
              disabled={!isEditing}
              className="w-full bg-[#1e293b] border border-[#334155] rounded-lg p-3 text-white disabled:opacity-60"
              value={formData.full_name || ""}
              onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-gray-400">Email Address</label>
            <input
              disabled={!isEditing}
              className="w-full bg-[#1e293b] border border-[#334155] rounded-lg p-3 text-white disabled:opacity-60"
              value={formData.email || ""}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-gray-400">Phone Number</label>
            <input
              disabled={!isEditing}
              className="w-full bg-[#1e293b] border border-[#334155] rounded-lg p-3 text-white disabled:opacity-60"
              value={formData.phone || ""}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-gray-400">Stage</label>
            <select
              disabled={!isEditing}
              className="w-full bg-[#1e293b] border border-[#334155] rounded-lg p-3 text-white disabled:opacity-60"
              value={formData.stage}
              onChange={(e) => setFormData({ ...formData, stage: e.target.value })}
            >
              <option value="new">New</option>
              <option value="contacted">Contacted</option>
              <option value="qualified">Qualified</option>
              <option value="lost">Lost</option>
            </select>
          </div>
          <div className="col-span-full space-y-2">
            <label className="text-sm text-gray-400">Notes</label>
            <textarea
              disabled={!isEditing}
              rows={3}
              className="w-full bg-[#1e293b] border border-[#334155] rounded-lg p-3 text-white disabled:opacity-60 resize-none"
              value={formData.notes || ""}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            />
          </div>
          
          {/* Metadata */}
          <div className="col-span-full grid grid-cols-2 gap-4 pt-4 border-t border-[#1e293b] text-xs text-gray-500">
            <p>Source: <span className="text-blue-400">{formData.source}</span></p>
            <p>Created on: {new Date(formData.created_at).toLocaleString()}</p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 bg-[#0b1120] border-t border-[#1e293b] flex justify-end gap-3">
          {!isEditing ? (
            <button
              onClick={() => setIsEditing(true)}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-bold transition"
            >
              <Edit2 size={18} /> Edit Data
            </button>
          ) : (
            <>
              <button
                onClick={() => setIsEditing(false)}
                className="px-6 py-2 rounded-lg text-gray-400 hover:bg-[#1e293b] transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={loading}
                className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg font-bold transition disabled:opacity-50"
              >
                <Save size={18} /> {loading ? "Saving..." : "Save Changes"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default LeadDetailsModal;