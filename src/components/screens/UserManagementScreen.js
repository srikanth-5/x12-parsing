import React, { useState } from "react";

const UserManagementScreen = ({
  users,
  setUsers,
  currentUser,
  setCurrentUser,
  ROLE_PERMISSIONS,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    role: "Business User",
    status: "Active",
    password: "",
  });
  const [customPermissions, setCustomPermissions] = useState({});

  const availableRoles = Object.keys(ROLE_PERMISSIONS);
  const colorOptions = [
    "indigo",
    "green",
    "orange",
    "purple",
    "blue",
    "red",
    "amber",
    "pink",
  ];

  const colorClasses = {
    indigo: "bg-indigo-600",
    green: "bg-green-600",
    orange: "bg-orange-600",
    purple: "bg-purple-600",
    blue: "bg-blue-600",
    red: "bg-red-600",
    amber: "bg-amber-600",
    pink: "bg-pink-600",
  };

  const roleColors = {
    "EDI Admin": "bg-red-100 text-red-700",
    "Business User": "bg-blue-100 text-blue-700",
    "Support / Ops": "bg-amber-100 text-amber-700",
  };

  const formatLastLogin = (lastLogin) => {
    if (!lastLogin) return "Never";
    if (typeof lastLogin === "number") {
      const seconds = Math.floor((Date.now() - lastLogin) / 1000);
      if (seconds < 60) return "Active (now)";
      const minutes = Math.floor(seconds / 60);
      if (minutes < 60) return `${minutes}m ago`;
      const hours = Math.floor(minutes / 60);
      if (hours < 24) return `${hours}h ago`;
      return `${Math.floor(hours / 24)}d ago`;
    }
    return lastLogin;
  };

  const getInitials = (name) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const getRandomColor = () => {
    return colorOptions[Math.floor(Math.random() * colorOptions.length)];
  };

  const resetForm = () => {
    setFormData({
      name: "",
      email: "",
      role: "Business User",
      status: "Active",
      password: "",
    });
    setCustomPermissions({});
    setEditingUser(null);
    setShowForm(false);
  };

  const handleEdit = (user) => {
    setEditingUser(user);
    setFormData({
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      password: "",
    });
    // Initialize custom permissions from user's customPermissions or use role defaults
    if (user.customPermissions) {
      setCustomPermissions({ ...user.customPermissions });
    } else if (user.role !== "EDI Admin") {
      setCustomPermissions({ ...(ROLE_PERMISSIONS[user.role] || {}) });
    } else {
      setCustomPermissions({});
    }
    setShowForm(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email) {
      alert("Please fill in all required fields");
      return;
    }

    if (editingUser) {
      // Update existing user
      const updatedUser = {
        ...editingUser,
        name: formData.name,
        email: formData.email,
        role: formData.role,
        status: formData.status,
        initials: getInitials(formData.name),
        // Save custom permissions only for non-admin roles
        ...(formData.role !== "EDI Admin" && {
          customPermissions: customPermissions,
        }),
      };
      // Remove customPermissions if role is admin
      if (formData.role === "EDI Admin") {
        delete updatedUser.customPermissions;
      }

      setUsers((prevUsers) =>
        prevUsers.map((u) => (u.id === editingUser.id ? updatedUser : u))
      );
      // If editing current user, update current user state
      if (currentUser.id === editingUser.id) {
        setCurrentUser(updatedUser);
      }
    } else {
      // Add new user
      const newUser = {
        id: Date.now(),
        name: formData.name,
        email: formData.email,
        role: formData.role,
        status: formData.status,
        lastLogin: null,
        initials: getInitials(formData.name),
        color: getRandomColor(),
        // Save custom permissions only for non-admin roles
        ...(formData.role !== "EDI Admin" && {
          customPermissions: customPermissions,
        }),
      };
      setUsers((prevUsers) => [...prevUsers, newUser]);
    }

    resetForm();
  };

  const handleToggleStatus = (user) => {
    if (user.id === currentUser.id) {
      alert("You cannot disable your own account");
      return;
    }
    setUsers((prevUsers) =>
      prevUsers.map((u) =>
        u.id === user.id
          ? { ...u, status: u.status === "Active" ? "Inactive" : "Active" }
          : u
      )
    );
  };

  const handleDelete = (user) => {
    if (user.id === currentUser.id) {
      alert("You cannot delete your own account");
      return;
    }
    if (window.confirm(`Are you sure you want to delete ${user.name}?`)) {
      setUsers((prevUsers) => prevUsers.filter((u) => u.id !== user.id));
    }
  };

  if (showForm) {
    return (
      <div className="card-compact bg-white rounded-lg border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-bold text-slate-900">
            {editingUser ? "Edit User" : "Add New User"}
          </h2>
          <button
            onClick={resetForm}
            className="btn-compact bg-slate-600 text-white rounded-md hover:bg-slate-700"
          >
            ← Back
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Email Address *
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Role / Designation *
              </label>
              <select
                value={formData.role}
                onChange={(e) => {
                  const newRole = e.target.value;
                  setFormData({ ...formData, role: newRole });
                  // Initialize permissions based on role
                  if (newRole !== "EDI Admin") {
                    setCustomPermissions({
                      ...(ROLE_PERMISSIONS[newRole] || {}),
                    });
                  } else {
                    setCustomPermissions({});
                  }
                }}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              >
                {availableRoles.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Status *
              </label>
              <select
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value })
                }
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            {!editingUser && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Password *
                </label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required={!editingUser}
                  placeholder="Enter password"
                />
              </div>
            )}
          </div>

          {formData.role && formData.role !== "EDI Admin" && (
            <div className="bg-indigo-50 border border-indigo-200 rounded-md p-3">
              <div className="text-xs font-semibold text-indigo-900 mb-3">
                Custom Permissions:
              </div>
              <div className="space-y-2">
                {[
                  { key: "viewDashboard", label: "View Dashboard" },
                  {
                    key: "manageTradingPartners",
                    label: "Manage Trading Partners",
                  },
                  { key: "viewFiles", label: "View Files" },
                  { key: "uploadFiles", label: "Upload Files" },
                  { key: "reprocessFiles", label: "Reprocess Files" },
                  { key: "manageUsers", label: "Manage Users" },
                  { key: "viewLog", label: "View Log" },
                  { key: "viewRuntimeMonitor", label: "View Runtime Monitor" },
                  { key: "viewErrorQueue", label: "View Error Queue" },
                ].map((perm) => {
                  const currentValue =
                    customPermissions[perm.key] !== undefined
                      ? customPermissions[perm.key]
                      : ROLE_PERMISSIONS[formData.role]?.[perm.key] || false;
                  return (
                    <div
                      key={perm.key}
                      className="flex items-center justify-between py-2 border-b border-indigo-100"
                    >
                      <span className="text-xs text-slate-700">
                        {perm.label}
                      </span>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={currentValue}
                          onChange={(e) => {
                            setCustomPermissions({
                              ...customPermissions,
                              [perm.key]: e.target.checked,
                            });
                          }}
                          className="sr-only peer"
                        />
                        <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-indigo-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-green-500"></div>
                      </label>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {formData.role === "EDI Admin" && (
            <div className="bg-red-50 border border-red-200 rounded-md p-3">
              <div className="text-xs font-semibold text-red-900 mb-2">
                Admin users have all permissions enabled.
              </div>
            </div>
          )}

          <div className="flex justify-end space-x-2 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={resetForm}
              className="btn-compact bg-slate-600 text-white rounded-md hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-compact bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
            >
              {editingUser ? "Update User" : "Add User"}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <>
      <div className="card-compact bg-white rounded-lg border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-slate-900">User Management</h2>
          <button
            onClick={() => {
              setShowForm(true);
              setFormData({
                name: "",
                email: "",
                role: "Business User",
                status: "Active",
                password: "",
              });
              setCustomPermissions({
                ...(ROLE_PERMISSIONS["Business User"] || {}),
              });
            }}
            className="btn-compact bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
          >
            + Add User
          </button>
        </div>

        <div className="overflow-x-auto scrollbar-thin">
          <table className="table-compact w-full">
            <thead className="bg-slate-50 border-y border-slate-200">
              <tr className="text-left">
                <th className="font-semibold text-slate-700">User</th>
                <th className="font-semibold text-slate-700">Email</th>
                <th className="font-semibold text-slate-700">Role</th>
                <th className="font-semibold text-slate-700">Last Login</th>
                <th className="font-semibold text-slate-700">Status</th>
                <th className="font-semibold text-slate-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50">
                  <td>
                    <div className="flex items-center space-x-2">
                      <div
                        className={`w-7 h-7 ${
                          colorClasses[user.color] || colorClasses.indigo
                        } rounded-lg flex items-center justify-center text-white text-xs font-bold`}
                      >
                        {user.initials}
                      </div>
                      <span className="font-medium text-slate-900">
                        {user.name}
                      </span>
                      {user.id === currentUser?.id && (
                        <span className="text-xs text-indigo-600 font-medium">
                          (You)
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="text-slate-600">{user.email}</td>
                  <td>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                        roleColors[user.role] || "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {user.role}
                    </span>
                  </td>
                  <td className="text-slate-600">
                    {formatLastLogin(user.lastLogin)}
                  </td>
                  <td>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                        user.status === "Active"
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {user.status}
                    </span>
                  </td>
                  <td>
                    {user.role !== "EDI Admin" ? (
                      <div className="flex space-x-1">
                        <button
                          onClick={() => handleEdit(user)}
                          className="btn-compact bg-slate-600 text-white rounded hover:bg-slate-700"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleToggleStatus(user)}
                          className={`btn-compact rounded ${
                            user.status === "Active"
                              ? "bg-amber-600 text-white hover:bg-amber-700"
                              : "bg-green-600 text-white hover:bg-green-700"
                          }`}
                        >
                          {user.status === "Active" ? "Disable" : "Enable"}
                        </button>
                        <button
                          onClick={() => handleDelete(user)}
                          className="btn-compact bg-red-600 text-white rounded hover:bg-red-700"
                        >
                          Delete
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">Protected</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

export default UserManagementScreen;
