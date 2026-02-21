// frontend/src/pages/LeadsBoard.tsx

import React from "react";
import LeadDetailsModal from "../components/Leads/LeadDetailsModal";

import { useLeadsBoard } from "../components/Leads/useLeadsBoard";
import LeadsBoardUI from "../components/Leads/LeadsBoardUI";
import type { Lead } from "../components/Leads/types";

export default function LeadsBoard() {
  const {
    // data
    visibleColumns,
    totalVisible,

    // ui state
    loading,
    saving,
    error,
    uploadingFor: uploadingDocFor,


    // filters
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,

    // drag
    isDragDisabled,
    onDragEnd,

    // modal
    selectedLead,
    openLead,
    closeLead,

    // actions
    load,
    convert,
    uploadFile: uploadDocument,
  } = useLeadsBoard();

  return (
    <>
      <LeadsBoardUI
        visibleColumns={visibleColumns}
        totalVisible={totalVisible}
        loading={loading}
        saving={saving}
        error={error}
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        isDragDisabled={isDragDisabled}
        onDragEnd={onDragEnd}
        onOpenLead={openLead}
        onConvert={(lead: Lead, passportNumber: string) => convert(lead, passportNumber)}
      />

      {selectedLead && (
        <LeadDetailsModal
          lead={selectedLead}
          onClose={closeLead}
          onUpdate={() => {
            load();
            closeLead();
          }}
        />
      )}
    </>
  );
}