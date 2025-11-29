import React, { useState, useEffect } from "react";
import TradingPartnerForm from "../TradingPartnerForm";
import TradingPartnerViewModal from "./TradingPartnerViewModal";
import { fetchTradingPartners, fetchTradingPartnerById } from "../../utils/api";
import { useApp } from "../../context/AppContext";

const TradingPartnersScreen = ({
  tradingPartners,
  setTradingPartners,
  userPermissions,
  onPartnerAdded,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [selectedPartner, setSelectedPartner] = useState(null);
  const [editingPartner, setEditingPartner] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const { updatePartner } = useApp();

  useEffect(() => {
    const loadPartners = async () => {
      try {
        const data = await fetchTradingPartners();
        const formattedPartners = Array.isArray(data)
          ? data.map((p) => ({
              name:
                p.tradingPartnerName ||
                p.trading_partner_name ||
                p.name ||
                `Partner ${p.tradingPartnerId || p.id}`,
              id: p.tradingPartnerId || p.id || p.partner_id,
              isaId: p.tradingPartnerId || p.id,
              gsCode: p.gsCode || p.gs_code || "",
              transactions: p.transactionTypes?.split(",") || [],
              direction: p.communicationMode || "BIDIRECTIONAL",
              snip: p.snipLevels || "",
              status: p.isActive ? "Active" : "Inactive",
              tradingPartnerName:
                p.tradingPartnerName || p.trading_partner_name || p.name,
              tradingPartnerId: p.tradingPartnerId || p.id || p.partner_id,
            }))
          : [];
        setTradingPartners(formattedPartners);
      } catch (e) {
        console.log("Failed to load partners", e);
      }
    };

    loadPartners();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const transactionColors = {
    "837P": "bg-indigo-100 text-indigo-700",
    "837I": "bg-indigo-100 text-indigo-700",
    835: "bg-green-100 text-green-700",
    "270/271": "bg-blue-100 text-blue-700",
    "276/277": "bg-amber-100 text-amber-700",
    834: "bg-pink-100 text-pink-700",
  };

  const statusColors = {
    Active: "bg-green-100 text-green-700",
    Maintenance: "bg-amber-100 text-amber-700",
    Inactive: "bg-red-100 text-red-700",
  };

  const filteredPartners = tradingPartners.filter((partner) => {
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      return (
        (partner.name || "").toLowerCase().includes(searchLower) ||
        (partner.id || "").toString().toLowerCase().includes(searchLower) ||
        (partner.tradingPartnerName || "").toLowerCase().includes(searchLower)
      );
    }
    return true;
  });

  return (
    <>
      {!showForm ? (
        <div className="card-compact bg-white rounded-lg border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-3">
              <h2 className="text-sm font-bold text-slate-900">
                Trading Partners
              </h2>
              <span className="text-xs text-slate-500">
                {tradingPartners.length} active partners
              </span>
            </div>
            {userPermissions?.manageTradingPartners && (
              <button
                onClick={() => {
                  setEditingPartner(null);
                  setShowForm(true);
                }}
                className="btn-compact bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors font-medium"
              >
                + Add Partner
              </button>
            )}
          </div>

          <div className="flex items-center space-x-2 mb-3">
            <input
              type="text"
              placeholder="Search partners..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <select className="text-xs border border-slate-300 rounded-md px-2 py-1.5">
              <option>All Status</option>
              <option>Active</option>
              <option>Inactive</option>
              <option>Maintenance</option>
            </select>
            <select className="text-xs border border-slate-300 rounded-md px-2 py-1.5">
              <option>All Transactions</option>
              <option>837 - Claims</option>
              <option>835 - Payments</option>
              <option>270/271 - Eligibility</option>
            </select>
            <select className="text-xs border border-slate-300 rounded-md px-2 py-1.5">
              <option>SNIP: All</option>
              <option>Level 1-3</option>
              <option>Level 4-5</option>
              <option>Level 6-7</option>
            </select>
          </div>

          <div className="overflow-x-auto scrollbar-thin">
            <table className="table-compact w-full">
              <thead className="bg-slate-50 border-y border-slate-200">
                <tr className="text-left">
                  <th className="font-semibold text-slate-700">Partner Name</th>
                  <th className="font-semibold text-slate-700">Partner ID</th>
                  <th className="font-semibold text-slate-700">ISA ID</th>
                  <th className="font-semibold text-slate-700">GS Code</th>
                  <th className="font-semibold text-slate-700">Transactions</th>
                  <th className="font-semibold text-slate-700">Direction</th>
                  <th className="font-semibold text-slate-700">SNIP</th>
                  <th className="font-semibold text-slate-700">Status</th>
                  <th className="font-semibold text-slate-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPartners.length === 0 ? (
                  <tr>
                    <td
                      colSpan="9"
                      className="text-center py-8 text-slate-500 text-xs"
                    >
                      No trading partners found
                    </td>
                  </tr>
                ) : (
                  filteredPartners.map((partner, idx) => (
                    <tr key={partner.id || idx} className="hover:bg-slate-50">
                      <td className="font-medium text-slate-900">
                        {partner.name ||
                          partner.tradingPartnerName ||
                          partner.trading_partner_name ||
                          `Partner ${
                            partner.id || partner.tradingPartnerId || idx + 1
                          }`}
                      </td>
                      <td className="text-slate-600 font-mono text-xs">
                        {partner.id || partner.tradingPartnerId || "N/A"}
                      </td>
                      <td className="text-slate-600 font-mono text-xs">
                        {partner.isaId || "N/A"}
                      </td>
                      <td className="text-slate-600 font-mono text-xs">
                        {partner.gsCode || "—"}
                      </td>
                      <td>
                        <div className="flex flex-wrap gap-1">
                          {partner.transactions &&
                          partner.transactions.length > 0 ? (
                            partner.transactions.map((t) => (
                              <span
                                key={t}
                                className={`px-1.5 py-0.5 rounded text-xs font-medium ${
                                  transactionColors[t] ||
                                  "bg-slate-100 text-slate-700"
                                }`}
                              >
                                {t}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </div>
                      </td>
                      <td className="text-slate-600 text-xs">
                        {partner.direction || "BIDIRECTIONAL"}
                      </td>
                      <td>
                        <span className="px-1.5 py-0.5 bg-purple-100 text-purple-700 rounded text-xs font-medium">
                          {partner.snip || "L1"}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                            statusColors[partner.status] || statusColors.Active
                          }`}
                        >
                          {partner.status || "Active"}
                        </span>
                      </td>
                      <td>
                        <div className="flex space-x-1">
                          <button
                            onClick={async () => {
                              try {
                                const fullData = await fetchTradingPartnerById(
                                  partner.id
                                );
                                setSelectedPartner({
                                  ...partner,
                                  ...fullData,
                                });
                                setViewModalOpen(true);
                              } catch (error) {
                                console.error(
                                  "Failed to load partner details:",
                                  error
                                );
                                setSelectedPartner(partner);
                                setViewModalOpen(true);
                              }
                            }}
                            className="btn-compact bg-slate-600 text-white rounded hover:bg-slate-700"
                          >
                            View
                          </button>
                          {userPermissions?.manageTradingPartners && (
                            <button
                              onClick={async () => {
                                try {
                                  const fullData =
                                    await fetchTradingPartnerById(partner.id);
                                  setEditingPartner({
                                    ...partner,
                                    ...fullData,
                                  });
                                  setShowForm(true);
                                } catch (error) {
                                  console.error(
                                    "Failed to load partner for editing:",
                                    error
                                  );
                                  setEditingPartner(partner);
                                  setShowForm(true);
                                }
                              }}
                              className="btn-compact bg-indigo-600 text-white rounded hover:bg-indigo-700"
                            >
                              Edit
                            </button>
                          )}
                          <button
                            onClick={() => {
                              const partnerId =
                                partner.id || partner.tradingPartnerId;
                              if (partnerId) {
                                updatePartner(partnerId);
                              }
                            }}
                            className="btn-compact bg-green-600 text-white rounded hover:bg-green-700"
                          >
                            Select
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card-compact bg-white rounded-lg border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-slate-900">
              {editingPartner
                ? "Edit Trading Partner"
                : "Add New Trading Partner"}
            </h2>
            <button
              onClick={() => {
                setShowForm(false);
                setEditingPartner(null);
              }}
              className="btn-compact bg-slate-600 text-white rounded-md hover:bg-slate-700"
            >
              ← Back to List
            </button>
          </div>
          <TradingPartnerForm
            initialData={editingPartner}
            partnerId={editingPartner?.id}
            onSuccess={() => {
              setShowForm(false);
              setEditingPartner(null);
              if (onPartnerAdded) {
                onPartnerAdded();
              }
            }}
          />
        </div>
      )}

      {/* View Modal */}
      {viewModalOpen && selectedPartner && (
        <TradingPartnerViewModal
          partnerId={selectedPartner.id}
          partnerData={selectedPartner}
          onClose={() => {
            setViewModalOpen(false);
            setSelectedPartner(null);
          }}
        />
      )}
    </>
  );
};

export default TradingPartnersScreen;
