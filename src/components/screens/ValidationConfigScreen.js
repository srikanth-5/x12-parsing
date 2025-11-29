import React, { useState, useEffect } from "react";
import { fetchTradingPartners, fetchValidationConfig, updateValidationConfig } from "../../utils/api";

const ValidationConfigScreen = ({ validationLevel, setValidationLevel, tradingPartners = [] }) => {
  const [selectedPartnerId, setSelectedPartnerId] = useState("");
  const [loading, setLoading] = useState(false);
  const [config, setConfig] = useState(null);
  const [snipLevel, setSnipLevel] = useState(validationLevel);
  const [hipaaRules, setHipaaRules] = useState({
    hipaa5010: true,
    envelopeStructure: true,
    segmentOrder: true,
    requiredSegments: true,
    dataElementTypes: true,
  });
  const [businessRules, setBusinessRules] = useState({
    duplicateDetection: true,
    balanceChecking: true,
    npiValidation: true,
    codeSetValidation: true,
    referentialIntegrity: true,
  });

  useEffect(() => {
    if (selectedPartnerId && tradingPartners.length > 0) {
      loadValidationConfig();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPartnerId]);

  useEffect(() => {
    if (tradingPartners.length > 0 && !selectedPartnerId) {
      setSelectedPartnerId(tradingPartners[0].id);
    }
  }, [tradingPartners]);

  const loadValidationConfig = async () => {
    if (!selectedPartnerId) return;
    
    setLoading(true);
    try {
      const data = await fetchValidationConfig(selectedPartnerId);
      setConfig(data);
      // Update form state from API data
      if (data.snipLevel) setSnipLevel(data.snipLevel);
      if (data.hipaaRules) setHipaaRules(data.hipaaRules);
      if (data.businessRules) setBusinessRules(data.businessRules);
    } catch (error) {
      console.error("Failed to load validation config:", error);
      // Use partner's SNIP level from trading partners list
      const partner = tradingPartners.find(p => p.id === selectedPartnerId);
      if (partner?.snip) {
        const level = parseInt(partner.snip.replace("L", "")) || 5;
        setSnipLevel(level);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!selectedPartnerId) return;
    
    setLoading(true);
    try {
      await updateValidationConfig(selectedPartnerId, {
        snipLevel,
        hipaaRules,
        businessRules,
      });
      alert("Validation configuration saved successfully!");
    } catch (error) {
      alert("Failed to save validation configuration: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleHipaaRule = (rule) => {
    setHipaaRules(prev => ({ ...prev, [rule]: !prev[rule] }));
  };

  const toggleBusinessRule = (rule) => {
    setBusinessRules(prev => ({ ...prev, [rule]: !prev[rule] }));
  };

  const selectedPartner = tradingPartners.find(p => p.id === selectedPartnerId);

  return (
    <>
      <div className="card-compact bg-white rounded-lg border border-slate-200 mb-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            Validation Rules Configuration
          </h2>
          <select
            value={selectedPartnerId}
            onChange={(e) => setSelectedPartnerId(e.target.value)}
            className="text-xs border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">Select Trading Partner</option>
            {tradingPartners.map((partner) => (
              <option key={partner.id} value={partner.id}>
                {partner.name}
              </option>
            ))}
          </select>
          {selectedPartnerId && (
            <button
              onClick={handleSave}
              disabled={loading}
              className="btn-compact bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50 ml-2"
            >
              {loading ? "Saving..." : "Save"}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="card-compact bg-white rounded-lg border border-slate-200">
          <h3 className="text-sm font-bold text-slate-900 mb-3">
            HIPAA Validation
          </h3>
          <div className="space-y-2">
            {[
              { key: "hipaa5010", label: "HIPAA 5010 Standards" },
              { key: "envelopeStructure", label: "Envelope Structure" },
              { key: "segmentOrder", label: "Segment Order" },
              { key: "requiredSegments", label: "Required Segments" },
              { key: "dataElementTypes", label: "Data Element Types" },
            ].map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between py-2 border-b border-slate-100"
              >
                <span className="text-xs text-slate-700">{item.label}</span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hipaaRules[item.key] || false}
                    onChange={() => toggleHipaaRule(item.key)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-indigo-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-green-500"></div>
                </label>
              </div>
            ))}
          </div>
        </div>

        <div className="card-compact bg-white rounded-lg border border-slate-200">
          <h3 className="text-sm font-bold text-slate-900 mb-3">
            SNIP Level Configuration
          </h3>
          <select
            className="w-full text-xs border border-slate-300 rounded-md px-3 py-2 mb-3"
            value={snipLevel}
            onChange={(e) => {
              const level = Number(e.target.value);
              setSnipLevel(level);
              setValidationLevel(level);
            }}
            disabled={!selectedPartnerId}
          >
            <option value={1}>Level 1 - Basic Syntax</option>
            <option value={2}>Level 2 - Element Requirements</option>
            <option value={3}>Level 3 - Segment Structure</option>
            <option value={4}>Level 4 - Loop Validation</option>
            <option value={5}>Level 5 - Business Rules</option>
            <option value={6}>Level 6 - Situational Rules</option>
            <option value={7}>Level 7 - Comprehensive</option>
          </select>
          <div className="bg-indigo-50 border border-indigo-200 rounded-md p-3">
            <div className="text-xs font-semibold text-indigo-900 mb-2">
              Level {snipLevel} Includes:
            </div>
            <ul className="text-xs text-indigo-800 space-y-1">
              <li>
                ✓ All Level {Math.max(1, snipLevel - 1)} validations
              </li>
              <li>✓ Additional validation rules</li>
              <li>✓ Code set validation</li>
            </ul>
          </div>
        </div>

        <div className="card-compact bg-white rounded-lg border border-slate-200">
          <h3 className="text-sm font-bold text-slate-900 mb-3">
            Business Rules
          </h3>
          <div className="space-y-2">
            {[
              { key: "duplicateDetection", label: "Duplicate Detection" },
              { key: "balanceChecking", label: "Balance Checking" },
              { key: "npiValidation", label: "NPI Validation" },
              { key: "codeSetValidation", label: "Code Set Validation" },
              { key: "referentialIntegrity", label: "Referential Integrity" },
            ].map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between py-2 border-b border-slate-100"
              >
                <span className="text-xs text-slate-700">{item.label}</span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={businessRules[item.key] || false}
                    onChange={() => toggleBusinessRule(item.key)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-indigo-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-green-500"></div>
                </label>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
};

export default ValidationConfigScreen;

