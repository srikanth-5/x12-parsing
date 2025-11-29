import React, { useState } from "react";
import "./TradingPartnerForm.css";

const TRANSACTION_TYPES = [
  { key: "institutional", label: "Institutional (I)" },
  { key: "professional", label: "Professional (P)" },
  { key: "dental", label: "Dental (D)" },
];

const HIPAA_EDIT_LEVELS = [
  { value: "basic", label: "Basic" },
  { value: "advanced", label: "Advanced" },
];

const SNIP_LEVELS = [1, 2, 3, 4, 5, 6, 7];

const COMMUNICATION_MODES = [{ value: "direct", label: "Direct Upload" }];

const createDefaultFormState = () => ({
  name: "",
  partnerId: "",
  primaryContactName: "",
  primaryContactEmail: "",
  primaryContactPhone: "",
  transactionTypes: {
    institutional: false,
    professional: false,
    dental: false,
  },
  hipaaEditLevel: HIPAA_EDIT_LEVELS[0].value,
  snipLevels: SNIP_LEVELS.reduce(
    (acc, level) => ({
      ...acc,
      [level]: false,
    }),
    {}
  ),
  communicationMode: COMMUNICATION_MODES[0].value,
  isActive: true,
});

const TradingPartnerForm = (props = {}) => {
  const { initialData, partnerId } = props;
  const [formState, setFormState] = useState(() => {
    if (initialData) {
      // Map API data to form state
      const transactionTypes = {
        institutional: false,
        professional: false,
        dental: false,
      };
      
      const transactions = initialData.transactionTypes 
        ? initialData.transactionTypes.split(",").map(t => t.trim().toLowerCase())
        : initialData.transactions || [];
      
      transactions.forEach(t => {
        if (t.includes("institutional") || t === "i") transactionTypes.institutional = true;
        if (t.includes("professional") || t === "p") transactionTypes.professional = true;
        if (t.includes("dental") || t === "d") transactionTypes.dental = true;
      });

      const snipLevels = {};
      SNIP_LEVELS.forEach(level => {
        snipLevels[level] = false;
      });
      
      if (initialData.snipLevels) {
        const levels = initialData.snipLevels.split(",").map(l => parseInt(l.trim()));
        levels.forEach(level => {
          if (snipLevels.hasOwnProperty(level)) {
            snipLevels[level] = true;
          }
        });
      }

      return {
        name: initialData.tradingPartnerName || initialData.name || "",
        partnerId: initialData.tradingPartnerId || initialData.id || "",
        primaryContactName: initialData.contactName || initialData.primaryContactName || "",
        primaryContactEmail: initialData.contactEmail || initialData.primaryContactEmail || "",
        primaryContactPhone: initialData.contactPhone || initialData.primaryContactPhone || "",
        transactionTypes,
        hipaaEditLevel: initialData.hipaaEditLevel || HIPAA_EDIT_LEVELS[0].value,
        snipLevels,
        communicationMode: initialData.communicationMode || COMMUNICATION_MODES[0].value,
        isActive: initialData.isActive !== undefined ? initialData.isActive : (initialData.status !== "Inactive"),
      };
    }
    return createDefaultFormState();
  });
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);
  
  const isEditMode = !!initialData && !!partnerId;

  const updateField = (field, value) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
  };

  const toggleTransactionType = (key) => {
    setFormState((prev) => ({
      ...prev,
      transactionTypes: {
        ...prev.transactionTypes,
        [key]: !prev.transactionTypes[key],
      },
    }));
  };

  const toggleSnipLevel = (level) => {
    setFormState((prev) => ({
      ...prev,
      snipLevels: {
        ...prev.snipLevels,
        [level]: !prev.snipLevels[level],
      },
    }));
  };

  const resetForm = () => {
    setFormState(createDefaultFormState());
  };

  const buildPayload = () => {
    const allowedTypes = TRANSACTION_TYPES.filter(
      ({ key }) => formState.transactionTypes[key]
    ).map(({ key }) => key.toUpperCase());

    const selectedSnipLevels = SNIP_LEVELS.filter(
      (level) => formState.snipLevels[level]
    );

    return {
      tradingPartnerName: formState.name.trim(),
      tradingPartnerId: formState.partnerId.trim(),
      contactName: formState.primaryContactName.trim(),
      contactEmail: formState.primaryContactEmail.trim(),
      contactPhone: formState.primaryContactPhone.trim(),
      transactionTypes: allowedTypes.join(","),
      hipaaEditLevel: formState.hipaaEditLevel,
      snipLevels: selectedSnipLevels.join(","),
      communicationMode: formState.communicationMode,
      isActive: formState.isActive,
    };
  };

  const validate = () => {
    if (!formState.name.trim()) {
      setFeedback({
        type: "error",
        message: "Trading partner name is required.",
      });
      return false;
    }
    if (!formState.partnerId.trim()) {
      setFeedback({
        type: "error",
        message: "Trading partner ID is required.",
      });
      return false;
    }
    if (!formState.primaryContactName.trim()) {
      setFeedback({
        type: "error",
        message: "Primary contact name is required.",
      });
      return false;
    }
    if (!formState.primaryContactEmail.trim()) {
      setFeedback({
        type: "error",
        message: "Primary contact email is required.",
      });
      return false;
    }
    const email = formState.primaryContactEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFeedback({
        type: "error",
        message: "Enter a valid primary contact email address.",
      });
      return false;
    }
    if (!formState.primaryContactPhone.trim()) {
      setFeedback({
        type: "error",
        message: "Primary contact phone is required.",
      });
      return false;
    }
    const phone = formState.primaryContactPhone.trim();
    if (!/^[0-9()+\-\s]{7,20}$/.test(phone)) {
      setFeedback({
        type: "error",
        message: "Enter a valid primary contact phone number.",
      });
      return false;
    }
    if (!Object.values(formState.transactionTypes).some(Boolean)) {
      setFeedback({
        type: "error",
        message: "Select at least one 837 transaction type.",
      });
      return false;
    }
    if (!Object.values(formState.snipLevels).some(Boolean)) {
      setFeedback({
        type: "error",
        message: "Select at least one SNIP level.",
      });
      return false;
    }
    return true;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) {
      return;
    }

    setLoading(true);
    setFeedback(null);

    try {
      const payload = buildPayload();

      if (process.env.NODE_ENV !== "production") {
        // eslint-disable-next-line no-console
        console.log("Trading Partner Payload", payload);
      }

      const url = isEditMode
        ? `http://localhost:8080/api/trading-partners/${partnerId}`
        : "http://localhost:8080/api/trading-partners";
      
      const method = isEditMode ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        throw new Error(
          errorBody.message || 
          (isEditMode 
            ? "Failed to update trading partner." 
            : "Failed to onboard trading partner.")
        );
      }

      setFeedback({
        type: "success",
        message: isEditMode
          ? "Trading partner updated successfully."
          : "Trading partner onboarded successfully.",
      });
      
      // Only reset form if creating new partner, not editing
      if (!isEditMode) {
        resetForm();
      }

      // Call onSuccess callback if provided
      if (props.onSuccess) {
        setTimeout(() => {
          props.onSuccess();
        }, 1000);
      }
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="trading-partner-form-container">
      <header className="form-header">
        <h2>{isEditMode ? "Edit Trading Partner" : "Onboard Trading Partner"}</h2>
        <p>Capture trading partner configuration and compliance settings.</p>
      </header>

      <form className="trading-partner-form" onSubmit={handleSubmit}>
        <div className="form-grid">
          <label className="form-field">
            <span>Trading Partner Name</span>
            <input
              type="text"
              value={formState.name}
              onChange={(e) => updateField("name", e.target.value)}
              placeholder="e.g., Acme Health"
              required
            />
          </label>

          <label className="form-field">
            <span>Trading Partner ID</span>
            <input
              type="text"
              value={formState.partnerId}
              onChange={(e) => updateField("partnerId", e.target.value)}
              placeholder="e.g., TP12345"
              required
            />
          </label>

          <label className="form-field">
            <span>Primary Contact Name</span>
            <input
              type="text"
              value={formState.primaryContactName}
              onChange={(e) =>
                updateField("primaryContactName", e.target.value)
              }
              placeholder="e.g., Jane Doe"
              required
            />
          </label>
          <label className="form-field">
            <span>Email</span>
            <input
              type="email"
              value={formState.primaryContactEmail}
              onChange={(e) =>
                updateField("primaryContactEmail", e.target.value)
              }
              placeholder="e.g., jane.doe@acmehealth.com"
              required
            />
          </label>
          <label className="form-field">
            <span>Phone</span>
            <input
              type="tel"
              value={formState.primaryContactPhone}
              onChange={(e) =>
                updateField("primaryContactPhone", e.target.value)
              }
              placeholder="e.g., (949) 555-0123"
              required
            />
          </label>

          <fieldset className="form-field">
            <legend>Allowed 837 Transaction Types</legend>
            <div className="checkbox-group">
              {TRANSACTION_TYPES.map(({ key, label }) => (
                <label key={key} className="checkbox-item">
                  <input
                    type="checkbox"
                    checked={formState.transactionTypes[key]}
                    onChange={() => toggleTransactionType(key)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <label className="form-field">
            <span>HIPAA Edit Level</span>
            <select
              value={formState.hipaaEditLevel}
              onChange={(e) => updateField("hipaaEditLevel", e.target.value)}
            >
              {HIPAA_EDIT_LEVELS.map((level) => (
                <option key={level.value} value={level.value}>
                  {level.label}
                </option>
              ))}
            </select>
          </label>

          <fieldset className="form-field">
            <legend>SNIP Level Edits</legend>
            <div className="checkbox-group">
              {SNIP_LEVELS.map((level) => (
                <label key={level} className="checkbox-item">
                  <input
                    type="checkbox"
                    checked={formState.snipLevels[level]}
                    onChange={() => toggleSnipLevel(level)}
                  />
                  <span>Level {level}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <label className="form-field">
            <span>Communication Mode</span>
            <select
              value={formState.communicationMode}
              onChange={(e) => updateField("communicationMode", e.target.value)}
            >
              {COMMUNICATION_MODES.map((mode) => (
                <option key={mode.value} value={mode.value}>
                  {mode.label}
                </option>
              ))}
            </select>
          </label>

          <label className="form-field toggle-field">
            <span>Active Trading Partner</span>
            <div className="toggle-control">
              <input
                id="is-active"
                type="checkbox"
                checked={formState.isActive}
                onChange={(e) => updateField("isActive", e.target.checked)}
              />
              <label htmlFor="is-active">
                {formState.isActive ? "Active" : "Inactive"}
              </label>
            </div>
          </label>
        </div>

        {feedback && (
          <div className={`form-feedback ${feedback.type}`}>
            {feedback.message}
          </div>
        )}

        <div className="form-actions">
          <button
            type="button"
            className="secondary-btn"
            onClick={resetForm}
            disabled={loading}
          >
            Clear
          </button>
          <button type="submit" className="primary-btn" disabled={loading}>
            {loading ? "Saving..." : "Save Trading Partner"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default TradingPartnerForm;
