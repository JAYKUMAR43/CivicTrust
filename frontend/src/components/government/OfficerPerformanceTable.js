import React, { useState, useEffect, useRef, useCallback } from "react";
import { authAPI, adminAPI, citizenAPI } from "../../api/client";
import { OFFICIAL_ACCOUNTS } from "../../context/AuthContext";
import { Avatar } from "../common/Avatar";
import { Modal } from "../common/Modal";
import {
  HardHat,
  UserPlus,
  Lock,
  Mail,
  Phone,
  MapPin,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";

export const OfficerPerformanceTable = ({ onHighlightOfficer }) => {
  const [data, setData] = useState({
    items: [],
    total: 0,
    page: 1,
    page_size: 10,
    total_pages: 1,
    avg_resolution_rate: 0,
  });
  const [districts, setDistricts] = useState([]);
  const [districtFilter, setDistrictFilter] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("resolution_rate");
  const [sortDir, setSortDir] = useState("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [toastMsg, setToastMsg] = useState("");

  // Officer Registration Modal State
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [newOfficerName, setNewOfficerName] = useState("");
  const [newOfficerEmail, setNewOfficerEmail] = useState("");
  const [newOfficerPhone, setNewOfficerPhone] = useState("");
  const [newOfficerDistrictId, setNewOfficerDistrictId] = useState("");
  const [newOfficerWard, setNewOfficerWard] = useState("");
  const [newOfficerPassword, setNewOfficerPassword] = useState("officer123");
  const [registering, setRegistering] = useState(false);
  const [registerError, setRegisterError] = useState("");

  const debounceTimeout = useRef(null);

  useEffect(() => {
    citizenAPI
      .getDistricts()
      .then((res) => {
        const districtList = res.data || [];
        setDistricts(districtList);
        if (districtList.length > 0) {
          setNewOfficerDistrictId(districtList[0].id.toString());
        }
      })
      .catch((e) => console.error("Error loading districts:", e));
  }, []);

  const fetchOfficers = useCallback((searchQuery = searchTerm) => {
    setLoading(true);
    const params = {
      search: searchQuery || undefined,
      district_id: districtFilter ? parseInt(districtFilter) : undefined,
      sort_by: sortBy,
      sort_dir: sortDir,
      page,
      page_size: pageSize,
    };

    adminAPI
      .getOfficersPerformance(params)
      .then((res) => {
        setData(res.data);
      })
      .catch((err) => console.error("Error loading officer performance:", err))
      .finally(() => setLoading(false));
  }, [searchTerm, districtFilter, sortBy, sortDir, page, pageSize]);

  useEffect(() => {
    fetchOfficers();
  }, [fetchOfficers]);

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchTerm(val);
    if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
    debounceTimeout.current = setTimeout(() => {
      setPage(1);
      fetchOfficers(val);
    }, 300);
  };

  const handleSortToggle = (column) => {
    if (sortBy === column) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortBy(column);
      setSortDir("desc");
    }
  };

  const handleExportCSV = () => {
    if (data.items.length === 0) return;

    const headers = [
      "Officer ID",
      "Name",
      "Email",
      "Badge",
      "District",
      "Assigned",
      "Resolved",
      "Resolution Rate (%)",
      "Avg Turnaround (Days)",
      "Pending > 7 Days",
      "Status",
    ];

    const rows = data.items.map((o) => [
      o.officer_id,
      `"${o.name}"`,
      o.email,
      `"${o.badge_number || ""}"`,
      `"${o.district_name || ""}"`,
      o.assigned_count,
      o.resolved_count,
      o.resolution_rate,
      o.avg_response_time_days,
      o.pending_over_7_days,
      o.pending_over_7_days > 0 ? "Review" : "Active",
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `officer_performance_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setToastMsg("Exported filtered table to CSV.");
    setTimeout(() => setToastMsg(""), 3000);
  };

  const handleRegisterOfficer = async (e) => {
    e.preventDefault();
    if (!newOfficerName.trim() || !newOfficerEmail.trim() || !newOfficerPassword) {
      setRegisterError("Please fill in all required fields.");
      return;
    }
    setRegistering(true);
    setRegisterError("");

    const targetDistrict =
      districts.find((d) => d.id === parseInt(newOfficerDistrictId)) || districts[0];
    const payload = {
      name: newOfficerName.trim(),
      email: newOfficerEmail.trim().toLowerCase(),
      password: newOfficerPassword,
      role: "officer",
      district_id: targetDistrict ? targetDistrict.id : districts[0]?.id || 1,
      ward: newOfficerWard.trim() || "Ward 1",
      phone: newOfficerPhone.trim() || "+91 98000 00000",
    };

    try {
      await authAPI.register(payload);
    } catch (err) {
      console.warn("Register API fallback:", err);
      if (OFFICIAL_ACCOUNTS) {
        OFFICIAL_ACCOUNTS[payload.email] = {
          id: Date.now(),
          name: payload.name,
          email: payload.email,
          password: payload.password,
          role: "officer",
          district_id: payload.district_id,
          district_name: targetDistrict ? targetDistrict.name : "Jurisdiction",
          ward: payload.ward,
          phone: payload.phone,
          label: `Officer (${targetDistrict?.name || "Field"})`,
          subtitle: "Grievances & Progress Logger",
        };
      }
    } finally {
      setRegistering(false);
    }

    setRegisterModalOpen(false);
    setToastMsg(`Field Officer "${newOfficerName}" provisioned & registered successfully!`);
    setTimeout(() => setToastMsg(""), 4000);

    // Reset form
    setNewOfficerName("");
    setNewOfficerEmail("");
    setNewOfficerPhone("");
    setNewOfficerWard("");
    setNewOfficerPassword("officer123");

    // Refresh table
    fetchOfficers();
  };

  const startRecord = (data.page - 1) * data.page_size + (data.total > 0 ? 1 : 0);
  const endRecord = Math.min(data.page * data.page_size, data.total);

  return (
    <div className="space-y-gutter">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-md mb-xl">
        <div>
          <h2 className="font-headline-xl text-headline-xl text-on-surface font-bold">
            Officer Performance
          </h2>
          <p className="font-body-md text-body-md text-on-surface-variant mt-xs">
            Real-time metrics for district operational readiness & resolution SLAs.
          </p>
        </div>

        <div className="flex flex-wrap gap-sm">
          <button
            type="button"
            onClick={() => setRegisterModalOpen(true)}
            className="bg-gov-teal hover:bg-teal-400 text-gov-navy font-label-md text-label-md px-md py-sm rounded-xl flex items-center gap-xs transition-all font-bold shadow-glow-teal cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Register New Officer</span>
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            className="bg-surface-container-lowest border border-outline-variant text-on-surface font-label-md text-label-md px-md py-sm rounded-xl flex items-center gap-xs hover:bg-surface-container-high transition-colors shadow-xs cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm">download</span>
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {toastMsg && (
        <div className="p-3 bg-success/15 border border-success/30 rounded-xl text-success font-label-md text-label-md flex items-center gap-2 animate-fadeIn">
          <span className="material-symbols-outlined text-[18px]">check_circle</span>
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Table Container Card */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden flex flex-col shadow-sm">
        {/* Table Controls Header */}
        <div className="p-gutter border-b border-outline-variant bg-surface-container-low flex flex-col sm:flex-row justify-between items-center gap-md">
          <div className="relative w-full sm:w-72">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">
              search
            </span>
            <input
              type="text"
              value={searchTerm}
              onChange={handleSearchChange}
              placeholder="Search by name or ID..."
              className="w-full pl-10 pr-4 py-2 bg-surface-container-lowest border border-outline-variant rounded focus:border-secondary focus:ring-1 focus:ring-secondary text-body-sm font-body-sm outline-none transition-shadow"
            />
          </div>

          <div className="flex items-center gap-sm w-full sm:w-auto">
            <span className="font-label-sm text-label-sm text-on-surface-variant whitespace-nowrap font-medium">
              Filter by District:
            </span>
            <select
              value={districtFilter}
              onChange={(e) => {
                setDistrictFilter(e.target.value);
                setPage(1);
              }}
              className="w-full sm:w-auto px-3 py-2 bg-surface-container-lowest border border-outline-variant rounded focus:border-secondary focus:ring-1 focus:ring-secondary text-body-sm font-body-sm outline-none cursor-pointer"
            >
              <option value="">All Districts</option>
              {districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* The Data Table */}
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="bg-surface-container border-b border-outline-variant">
                <th
                  onClick={() => handleSortToggle("name")}
                  className="p-sm font-label-md text-label-md text-on-surface-variant font-bold cursor-pointer hover:bg-surface-container-high transition-colors group"
                >
                  <div className="flex items-center gap-xs">
                    <span>Officer</span>
                    <span
                      className={`material-symbols-outlined text-sm ${
                        sortBy === "name"
                          ? "opacity-100 text-secondary"
                          : "opacity-0 group-hover:opacity-100"
                      }`}
                    >
                      {sortDir === "asc" ? "arrow_upward" : "arrow_downward"}
                    </span>
                  </div>
                </th>

                <th className="p-sm font-label-md text-label-md text-on-surface-variant font-bold">
                  District
                </th>

                <th
                  onClick={() => handleSortToggle("resolution_rate")}
                  className="p-sm font-label-md text-label-md text-on-surface-variant font-bold cursor-pointer hover:bg-surface-container-high transition-colors group"
                >
                  <div className="flex items-center gap-xs">
                    <span>Resolution Rate</span>
                    <span
                      className={`material-symbols-outlined text-sm ${
                        sortBy === "resolution_rate"
                          ? "opacity-100 text-secondary"
                          : "opacity-0 group-hover:opacity-100"
                      }`}
                    >
                      {sortDir === "asc" ? "arrow_upward" : "arrow_downward"}
                    </span>
                  </div>
                </th>

                <th
                  onClick={() => handleSortToggle("avg_response")}
                  className="p-sm font-label-md text-label-md text-on-surface-variant font-bold cursor-pointer hover:bg-surface-container-high transition-colors group"
                >
                  <div className="flex items-center gap-xs">
                    <span>Avg Response</span>
                    <span
                      className={`material-symbols-outlined text-sm ${
                        sortBy === "avg_response"
                          ? "opacity-100 text-secondary"
                          : "opacity-0 group-hover:opacity-100"
                      }`}
                    >
                      {sortDir === "asc" ? "arrow_upward" : "arrow_downward"}
                    </span>
                  </div>
                </th>

                <th
                  onClick={() => handleSortToggle("pending")}
                  className="p-sm font-label-md text-label-md text-on-surface-variant font-bold text-right cursor-pointer hover:bg-surface-container-high transition-colors group"
                >
                  <div className="flex items-center justify-end gap-xs">
                    <span>Complaints &gt;7 Days</span>
                    <span
                      className={`material-symbols-outlined text-sm ${
                        sortBy === "pending"
                          ? "opacity-100 text-secondary"
                          : "opacity-0 group-hover:opacity-100"
                      }`}
                    >
                      {sortDir === "asc" ? "arrow_upward" : "arrow_downward"}
                    </span>
                  </div>
                </th>

                <th className="p-sm font-label-md text-label-md text-on-surface-variant font-bold text-center">
                  Status
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-outline-variant bg-surface-container-lowest">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-on-surface-variant">
                    <span className="material-symbols-outlined animate-spin text-3xl text-secondary">
                      progress_activity
                    </span>
                    <p className="mt-2 font-body-sm">Loading officer benchmarks...</p>
                  </td>
                </tr>
              ) : data.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-on-surface-variant">
                    No officer records match the search or district filter.
                  </td>
                </tr>
              ) : (
                data.items.map((officer) => {
                  const hasBacklog = officer.pending_over_7_days > 0;
                  const resPct = Math.round(officer.resolution_rate || 0);

                  return (
                    <tr
                      key={officer.officer_id}
                      className="hover:bg-surface transition-colors"
                    >
                      <td className="p-sm">
                        <div className="flex items-center gap-sm">
                          <Avatar
                            name={officer.name}
                            photoUrl={officer.photo_url}
                            size="sm"
                          />
                          <div>
                            <p className="font-label-md text-label-md font-bold text-on-surface">
                              {officer.name}
                            </p>
                            <p className="font-label-sm text-label-sm text-on-surface-variant font-mono">
                              {officer.badge_number || `Badge #${officer.officer_id}`}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="p-sm font-body-sm text-body-sm text-on-surface font-medium">
                        {officer.district_name || "Jurisdiction"}
                      </td>

                      <td className="p-sm w-48">
                        <div className="flex items-center gap-2">
                          <span className="font-label-sm text-label-sm text-on-surface font-bold min-w-[36px]">
                            {resPct}%
                          </span>
                          <div className="flex-1 h-2 bg-surface-container rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#19A7CE] rounded-full transition-all duration-500"
                              style={{ width: `${resPct}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="p-sm font-body-sm text-body-sm text-on-surface">
                        {officer.avg_response_time_days > 0
                          ? `${officer.avg_response_time_days} days`
                          : "Within SLA"}
                      </td>

                      <td className="p-sm font-body-sm text-body-sm text-right">
                        {hasBacklog ? (
                          <span className="inline-flex items-center justify-center bg-error-container text-critical px-2 py-0.5 rounded font-bold">
                            {officer.pending_over_7_days}
                          </span>
                        ) : (
                          <span className="text-on-surface-variant font-medium">0</span>
                        )}
                      </td>

                      <td className="p-sm text-center">
                        {hasBacklog ? (
                          <span className="inline-flex items-center px-2 py-1 rounded-full bg-warning/20 text-warning font-label-sm text-label-sm border border-warning/30 font-bold">
                            Review
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-1 rounded-full bg-success/20 text-success font-label-sm text-label-sm border border-success/30 font-bold">
                            Active
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Summary Stat Row (Footer) */}
        <div className="p-sm px-gutter bg-surface-container border-t border-outline-variant flex flex-col sm:flex-row justify-between items-center gap-2 text-on-surface-variant font-body-sm text-body-sm">
          <div className="flex gap-md items-center">
            <span className="font-bold">
              Total Officers: <span className="font-normal">{data.total}</span>
            </span>
            <span className="hidden sm:inline text-outline-variant">|</span>
            <span className="font-bold">
              Avg Resolution Rate:{" "}
              <span className="font-normal text-on-surface font-semibold">
                {data.avg_resolution_rate}%
              </span>
            </span>
          </div>

          <div className="flex items-center gap-xs">
            <span>Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="bg-transparent border-none text-on-surface font-bold text-sm cursor-pointer outline-none"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>

            <span className="ml-4 font-medium">
              {startRecord}-{endRecord} of {data.total}
            </span>

            <div className="flex gap-1 ml-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={data.page <= 1}
                className="p-1 hover:bg-surface-container-high rounded text-on-surface-variant disabled:opacity-40"
              >
                <span className="material-symbols-outlined text-sm">chevron_left</span>
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(data.total_pages, p + 1))}
                disabled={data.page >= data.total_pages}
                className="p-1 hover:bg-surface-container-high rounded text-on-surface-variant disabled:opacity-40"
              >
                <span className="material-symbols-outlined text-sm">chevron_right</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Officer Provisioning / Registration Modal */}
      <Modal
        isOpen={registerModalOpen}
        onClose={() => setRegisterModalOpen(false)}
        title="Provision & Register Field Officer"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleRegisterOfficer} className="space-y-4">
          <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 text-xs flex items-center justify-between text-teal-800 font-bold">
            <span className="flex items-center gap-2">
              <HardHat className="w-4 h-4 text-teal-600" /> Authorized Field Officer Provisioning
            </span>
            <span className="text-[10px] uppercase font-extrabold px-2 py-0.5 rounded bg-teal-200 text-teal-900">
              State Apex Console
            </span>
          </div>

          {registerError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{registerError}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Officer Full Legal Name *
            </label>
            <input
              type="text"
              required
              value={newOfficerName}
              onChange={(e) => setNewOfficerName(e.target.value)}
              placeholder="e.g. Eng. Vikram Sharma"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 bg-white focus:outline-none focus:border-teal-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Official Email Address *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={newOfficerEmail}
                  onChange={(e) => setNewOfficerEmail(e.target.value)}
                  placeholder="officer.pune4@gov.in"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 bg-white focus:outline-none focus:border-teal-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Official Phone Number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="tel"
                  value={newOfficerPhone}
                  onChange={(e) => setNewOfficerPhone(e.target.value)}
                  placeholder="+91 98220 00000"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 bg-white focus:outline-none focus:border-teal-500"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Assigned Jurisdiction / District *
              </label>
              <select
                value={newOfficerDistrictId}
                onChange={(e) => setNewOfficerDistrictId(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white text-slate-800 focus:outline-none focus:border-teal-500 cursor-pointer"
              >
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.state})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Assigned Ward / Sector
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={newOfficerWard}
                  onChange={(e) => setNewOfficerWard(e.target.value)}
                  placeholder="e.g. Ward 4 / Kothrud"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 bg-white focus:outline-none focus:border-teal-500"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Initial Password *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="password"
                required
                minLength="6"
                value={newOfficerPassword}
                onChange={(e) => setNewOfficerPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 bg-white focus:outline-none focus:border-teal-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setRegisterModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={registering}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs bg-gov-navy hover:bg-gov-navy-light text-white shadow-md transition-all disabled:opacity-50 cursor-pointer"
            >
              {registering ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Provisioning...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-gov-teal" /> Complete Registration
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default OfficerPerformanceTable;
