import React, { useState, useEffect, useMemo } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { citizenAPI } from "../../api/client";

const CATEGORIES = [
  { id: "roads", label: "Roads", icon: "edit_road" },
  { id: "water", label: "Water", icon: "water_drop" },
  { id: "electricity", label: "Electricity", icon: "electric_bolt" },
  { id: "sanitation", label: "Sanitation", icon: "recycling" },
  { id: "other", label: "Other", icon: "more_horiz" },
];

const DISTRICT_CENTERS = {
  1: { id: 1, name: "Pune", lat: 18.5204, lng: 73.8567, state: "Maharashtra" },
  2: { id: 2, name: "Varanasi", lat: 25.3176, lng: 82.9739, state: "Uttar Pradesh" },
  3: { id: 3, name: "Jaipur", lat: 26.9124, lng: 75.7873, state: "Rajasthan" },
};

// Custom SVG GIS Pin Icon
const createGisPin = () => {
  const svgHtml = `
    <div style="position: relative; width: 34px; height: 42px; display: flex; align-items: center; justify-content: center; cursor: pointer; filter: drop-shadow(0 3px 6px rgba(0,0,0,0.35));">
      <svg width="34" height="42" viewBox="0 0 34 42" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M17 0C7.61116 0 0 7.61116 0 17C0 27.5 14.5 40.5 16.2 41.8C16.7 42.1 17.3 42.1 17.8 41.8C19.5 40.5 34 27.5 34 17C34 7.61116 26.3888 0 17 0Z" fill="#E11D48" stroke="#FFFFFF" stroke-width="2"/>
        <circle cx="17" cy="17" r="10" fill="#FFFFFF"/>
      </svg>
      <span style="position: absolute; top: 7px; color: #E11D48; font-weight: 900; font-size: 14px; line-height: 1;">
        📍
      </span>
    </div>
  `;
  return L.divIcon({
    html: svgHtml,
    className: "custom-gis-pin",
    iconSize: [34, 42],
    iconAnchor: [17, 42],
    popupAnchor: [0, -42],
  });
};

// Interactive Leaflet Click-to-Pin Component
const LocationMarker = ({ position, onLocationChange }) => {
  const map = useMapEvents({
    click(e) {
      onLocationChange(
        parseFloat(e.latlng.lat.toFixed(6)),
        parseFloat(e.latlng.lng.toFixed(6))
      );
      map.flyTo(e.latlng, map.getZoom());
    },
  });

  const pinIcon = useMemo(() => createGisPin(), []);

  return position ? (
    <Marker
      position={position}
      draggable={true}
      eventHandlers={{
        dragend(e) {
          const marker = e.target;
          const pos = marker.getLatLng();
          onLocationChange(
            parseFloat(pos.lat.toFixed(6)),
            parseFloat(pos.lng.toFixed(6))
          );
        },
      }}
      icon={pinIcon}
    >
      <Popup>
        <div className="text-xs font-sans text-center">
          <strong>Incident GIS Location</strong>
          <br />
          {position[0].toFixed(5)}° N, {position[1].toFixed(5)}° E
          <br />
          <span className="text-[10px] text-slate-500 font-medium">
            (Drag marker or click map to adjust)
          </span>
        </div>
      </Popup>
    </Marker>
  ) : null;
};

// Smooth Map Re-Center Handler
const MapCenterController = ({ center, zoom = 13 }) => {
  const map = useMap();
  useEffect(() => {
    if (center && center[0] && center[1]) {
      map.flyTo(center, zoom, { duration: 1.0 });
    }
  }, [center, zoom, map]);
  return null;
};

export const ComplaintForm = ({
  preselectedProjectId = null,
  onTrackComplaint,
  onBackHome,
}) => {
  const [submitted, setSubmitted] = useState(false);
  const [category, setCategory] = useState("roads");
  const [description, setDescription] = useState("");
  const [projectId, setProjectId] = useState(preselectedProjectId || "");
  const [projects, setProjects] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [selectedDistrictId, setSelectedDistrictId] = useState("1");
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [locationText, setLocationText] = useState("");
  const [latitude, setLatitude] = useState(18.5204);
  const [longitude, setLongitude] = useState(73.8567);
  const [mapCenter, setMapCenter] = useState([18.5204, 73.8567]);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [trackingId, setTrackingId] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    // 1. Fetch projects
    citizenAPI
      .getProjects()
      .then((res) => {
        const projs = res.data || [];
        setProjects(projs);
        if (preselectedProjectId) {
          const matched = projs.find((p) => p.id === parseInt(preselectedProjectId));
          if (matched && matched.district_id) {
            setSelectedDistrictId(matched.district_id.toString());
            if (matched.latitude && matched.longitude) {
              setLatitude(matched.latitude);
              setLongitude(matched.longitude);
              setMapCenter([matched.latitude, matched.longitude]);
              setLocationText(`Near ${matched.title} (${matched.ward || "Ward"})`);
            }
          }
        }
      })
      .catch((err) => console.error("Error fetching projects for form:", err));

    // 2. Fetch districts
    citizenAPI
      .getDistricts()
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          setDistricts(res.data);
        }
      })
      .catch((err) => console.error("Error fetching districts:", err));

    // 3. Attempt initial auto-geolocation
    if (navigator.geolocation && !preselectedProjectId) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = parseFloat(pos.coords.latitude.toFixed(6));
          const lng = parseFloat(pos.coords.longitude.toFixed(6));
          setLatitude(lat);
          setLongitude(lng);
          setMapCenter([lat, lng]);
          setLocationText(`GPS Location (${lat}° N, ${lng}° E)`);
        },
        (err) => {
          console.warn("Geolocation prompt skipped or denied:", err);
          setLocationText("Pune Municipal Jurisdiction (Click map to pin incident)");
        },
        { timeout: 6000 }
      );
    } else if (!preselectedProjectId) {
      setLocationText("Pune Municipal Jurisdiction (Click map to pin incident)");
    }
  }, [preselectedProjectId]);

  const handleDistrictChange = (distId) => {
    setSelectedDistrictId(distId);
    const distInfo =
      DISTRICT_CENTERS[distId] ||
      districts.find((d) => d.id === parseInt(distId));

    if (distInfo) {
      const lat = distInfo.lat || (distInfo.id === 2 ? 25.3176 : distInfo.id === 3 ? 26.9124 : 18.5204);
      const lng = distInfo.lng || (distInfo.id === 2 ? 82.9739 : distInfo.id === 3 ? 75.7873 : 73.8567);
      setLatitude(lat);
      setLongitude(lng);
      setMapCenter([lat, lng]);
      setLocationText(`${distInfo.name} District (Click map to pinpoint location)`);
    }
  };

  const handleDetectGPS = () => {
    setGpsLoading(true);
    if (!navigator.geolocation) {
      setErrorMsg("Geolocation is not supported by your browser. Please click on the map to set location.");
      setGpsLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = parseFloat(pos.coords.latitude.toFixed(6));
        const lng = parseFloat(pos.coords.longitude.toFixed(6));
        setLatitude(lat);
        setLongitude(lng);
        setMapCenter([lat, lng]);
        setLocationText(`📍 Live GPS Locked: ${lat}° N, ${lng}° E`);
        setErrorMsg("");
        setGpsLoading(false);
      },
      (err) => {
        console.warn("GPS error:", err);
        setErrorMsg(
          "Location access was not granted. We've centered on the district map — please click anywhere on the map to place your pin."
        );
        const distInfo = DISTRICT_CENTERS[selectedDistrictId] || DISTRICT_CENTERS[1];
        setLatitude(distInfo.lat);
        setLongitude(distInfo.lng);
        setMapCenter([distInfo.lat, distInfo.lng]);
        setGpsLoading(false);
      },
      { timeout: 8000, enableHighAccuracy: true }
    );
  };

  const handleMapLocationChange = (lat, lng) => {
    setLatitude(lat);
    setLongitude(lng);
    setLocationText(`Selected Spot (${lat}° N, ${lng}° E)`);
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate size <= 5MB
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg("Photo file size exceeds 5MB limit. Please choose a smaller image.");
      return;
    }

    setErrorMsg("");
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleCopyCode = () => {
    if (trackingId) {
      navigator.clipboard.writeText(trackingId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!description.trim()) {
      setErrorMsg("Please provide a description of the issue.");
      return;
    }

    setSubmitting(true);
    setErrorMsg("");

    try {
      const formData = new FormData();
      formData.append("category", category);
      formData.append("description", description.trim());
      if (projectId) formData.append("project_id", projectId);
      if (selectedDistrictId) formData.append("district_id", selectedDistrictId);
      if (latitude) formData.append("latitude", latitude.toString());
      if (longitude) formData.append("longitude", longitude.toString());
      if (photoFile) formData.append("photo", photoFile);

      const res = await citizenAPI.submitComplaint(formData);
      const data = res.data;

      setTrackingId(data.tracking_id);
      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      console.error("Complaint submission error:", err);
      setErrorMsg(
        err.response?.data?.detail ||
          "Failed to submit grievance. Please check input and try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmitted(false);
    setDescription("");
    setPhotoFile(null);
    setPhotoPreview(null);
    setTrackingId("");
    setErrorMsg("");
  };

  return (
    <div className="w-full max-w-[1280px] mx-auto py-md md:py-lg relative overflow-hidden">
      {/* Screen 1: Form */}
      <div
        className={`view-transition flex flex-col gap-md max-w-2xl mx-auto w-full ${
          !submitted ? "view-visible" : "view-hidden"
        }`}
      >
        <div className="flex flex-col gap-xs mb-base">
          <h2 className="font-headline-lg-mobile md:font-headline-lg text-primary font-bold">
            Report an Issue
          </h2>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Please provide details to help us resolve the problem quickly. 100% anonymous, no account required.
          </p>
        </div>

        {errorMsg && (
          <div className="p-sm rounded-lg bg-error-container text-on-error-container text-body-md flex items-center gap-xs">
            <span className="material-symbols-outlined text-error text-xl">error</span>
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-md">
          {/* Optional Project linkage */}
          {projects.length > 0 && (
            <div className="flex flex-col gap-base">
              <label className="font-label-md text-label-md text-primary font-semibold">
                Link to Civic Project (Optional)
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-sm font-body-md text-body-md text-on-surface focus:outline-none focus:border-secondary focus:ring-2 focus:ring-secondary-fixed transition-shadow"
              >
                <option value="">-- General Area Grievance --</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    PRJ-{p.id.toString().padStart(3, "0")}: {p.title} ({p.district_name || "Civic Ward"})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Category Grid */}
          <div className="flex flex-col gap-base">
            <span className="font-label-md text-label-md text-primary font-semibold">
              Category
            </span>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-base">
              {CATEGORIES.map((cat) => {
                const isActive = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`category-btn flex flex-col items-center justify-center p-base rounded-lg h-24 transition-all focus:outline-none ${
                      isActive
                        ? "border-2 border-secondary bg-surface-container-low ring-2 ring-secondary-fixed shadow-sm"
                        : "bg-surface-container-lowest border border-outline-variant hover:border-secondary"
                    }`}
                  >
                    <span
                      className={`material-symbols-outlined text-3xl mb-xs transition-colors ${
                        isActive ? "text-secondary font-bold" : "text-outline"
                      }`}
                    >
                      {cat.icon}
                    </span>
                    <span
                      className={`font-label-sm text-label-sm transition-colors ${
                        isActive ? "text-secondary font-bold" : "text-on-surface"
                      }`}
                    >
                      {cat.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Description */}
          <div className="flex flex-col gap-base">
            <label
              className="font-label-md text-label-md text-primary font-semibold"
              htmlFor="description"
            >
              Description
            </label>
            <textarea
              id="description"
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the issue in detail (potholes, water pipeline leak, streetlights, landmarks)..."
              className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-sm font-body-md text-body-md text-on-surface focus:outline-none focus:border-secondary focus:ring-2 focus:ring-secondary-fixed transition-shadow resize-none"
            />
          </div>

          {/* Photo Upload */}
          <div className="flex flex-col gap-base">
            <span className="font-label-md text-label-md text-primary font-semibold">
              Photos
            </span>
            {photoPreview ? (
              <div className="relative w-full p-sm bg-surface-container-lowest border border-outline-variant rounded-lg flex items-center gap-sm">
                <img
                  src={photoPreview}
                  alt="Upload preview"
                  className="w-20 h-16 object-cover rounded-md border border-outline-variant"
                />
                <div className="flex-1 truncate">
                  <span className="font-label-sm text-label-sm text-primary block truncate font-medium">
                    {photoFile?.name}
                  </span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant">
                    {(photoFile?.size / (1024 * 1024)).toFixed(2)} MB
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPhotoFile(null);
                    setPhotoPreview(null);
                  }}
                  className="p-1 rounded-full text-on-surface-variant hover:bg-surface-container-high hover:text-error transition-colors"
                  title="Remove photo"
                >
                  <span className="material-symbols-outlined text-xl">close</span>
                </button>
              </div>
            ) : (
              <label className="w-full border-2 border-dashed border-outline-variant rounded-lg p-md flex flex-col items-center justify-center gap-xs bg-surface-container-lowest hover:bg-surface-container-low transition-colors cursor-pointer group focus-within:ring-2 focus-within:ring-secondary">
                <span className="material-symbols-outlined text-outline group-hover:text-secondary text-4xl transition-colors">
                  add_a_photo
                </span>
                <span className="font-label-md text-label-md text-on-surface-variant group-hover:text-secondary transition-colors font-medium">
                  Add photo (JPG, PNG, WebP ≤5MB)
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {/* Interactive Location & GIS Coordinates Section */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="font-label-md text-label-md text-primary font-semibold">
                Location & GIS Coordinates
              </span>
              <button
                type="button"
                onClick={handleDetectGPS}
                disabled={gpsLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95 disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-[16px] text-teal-600">
                  {gpsLoading ? "progress_activity" : "my_location"}
                </span>
                <span>{gpsLoading ? "Locating..." : "Detect Live GPS"}</span>
              </button>
            </div>

            {/* District Selector & Landmark input */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="sm:col-span-1">
                <select
                  value={selectedDistrictId}
                  onChange={(e) => handleDistrictChange(e.target.value)}
                  className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-2.5 font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-secondary cursor-pointer font-semibold"
                >
                  {districts.length > 0 ? (
                    districts.map((d) => (
                      <option key={d.id} value={d.id}>
                        📍 {d.name} ({d.state})
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="1">📍 Pune (Maharashtra)</option>
                      <option value="2">📍 Varanasi (Uttar Pradesh)</option>
                      <option value="3">📍 Jaipur (Rajasthan)</option>
                    </>
                  )}
                </select>
              </div>

              <div className="sm:col-span-2">
                <input
                  type="text"
                  value={locationText}
                  onChange={(e) => setLocationText(e.target.value)}
                  placeholder="Street / Landmark / Ward (e.g. Near Datta Mandir, Ward 4)"
                  className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-2.5 font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-secondary"
                />
              </div>
            </div>

            {/* Interactive Leaflet Map for Pinning Exact Incident Spot */}
            <div className="w-full h-56 rounded-xl overflow-hidden border border-outline-variant relative shadow-inner bg-slate-100 z-10">
              <MapContainer
                center={mapCenter}
                zoom={13}
                scrollWheelZoom={true}
                className="w-full h-full"
                style={{ height: "100%", width: "100%" }}
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                />
                <MapCenterController center={mapCenter} zoom={13} />
                <LocationMarker
                  position={latitude && longitude ? [latitude, longitude] : mapCenter}
                  onLocationChange={handleMapLocationChange}
                />
              </MapContainer>

              {/* Coordinates Indicator Overlay */}
              <div className="absolute bottom-2 left-2 right-2 z-[400] bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-slate-200 text-xs flex items-center justify-between shadow-sm pointer-events-none">
                <span className="font-mono text-[11px] text-slate-800 font-bold flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse inline-block"></span>
                  GIS: {latitude ? latitude.toFixed(6) : "18.520400"}° N, {longitude ? longitude.toFixed(6) : "73.856700"}° E
                </span>
                <span className="text-[10px] text-slate-500 font-medium hidden sm:inline">
                  Click map or drag pin to adjust
                </span>
              </div>
            </div>
          </div>

          {/* Submit Action */}
          <div className="mt-md">
            <button
              type="submit"
              disabled={submitting}
              className="w-full h-12 bg-secondary hover:bg-secondary-fixed-dim text-on-secondary hover:text-on-secondary-fixed-variant font-label-md text-label-md rounded-lg flex items-center justify-center gap-xs transition-colors shadow-sm active:scale-95 duration-150 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-secondary disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <span className="material-symbols-outlined animate-spin text-sm">
                    progress_activity
                  </span>
                  <span>Submitting report...</span>
                </>
              ) : (
                <>
                  <span className="font-bold">Submit report</span>
                  <span className="material-symbols-outlined text-sm">send</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Screen 2: Confirmation */}
      <div
        className={`view-transition flex flex-col items-center justify-center gap-lg max-w-md mx-auto w-full min-h-[530px] text-center ${
          submitted ? "view-visible" : "view-hidden"
        }`}
      >
        <div className="flex flex-col items-center gap-md">
          <div className="w-24 h-24 bg-success/10 rounded-full flex items-center justify-center filled-icon mb-base">
            <span className="material-symbols-outlined text-success text-5xl fill-1">
              check_circle
            </span>
          </div>
          <div className="flex flex-col gap-xs">
            <h2 className="font-headline-lg-mobile md:font-headline-lg text-primary font-bold">
              Report Submitted
            </h2>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Thank you for helping improve the community.
            </p>
          </div>
        </div>

        {/* Tracking Card */}
        <div className="w-full bg-surface-container-lowest border border-outline-variant rounded-xl p-md flex flex-col items-center gap-sm shadow-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-secondary"></div>
          <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider font-semibold">
            Tracking Code
          </span>
          <div className="flex items-center gap-sm bg-surface-container-low px-md py-sm rounded-lg border border-outline-variant/50">
            <span className="font-headline-md text-headline-md font-bold text-primary tracking-widest">
              {trackingId || "SG-4821"}
            </span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="text-outline hover:text-secondary transition-colors focus:outline-none p-1 rounded hover:bg-surface-container-high"
              title="Copy code"
            >
              <span className="material-symbols-outlined text-xl">
                {copied ? "check" : "content_copy"}
              </span>
            </button>
          </div>
          {copied && (
            <span className="font-label-sm text-label-sm text-success font-bold">
              Copied to clipboard!
            </span>
          )}
          <p className="font-body-sm text-body-sm text-on-surface-variant text-center max-w-[250px] mt-xs">
            Save this code to track your report status.
          </p>
        </div>

        {/* Secondary Actions */}
        <div className="flex flex-col w-full gap-sm mt-base">
          <button
            type="button"
            onClick={() => {
              if (onTrackComplaint) {
                onTrackComplaint(trackingId);
              } else {
                handleReset();
              }
            }}
            className="w-full h-12 bg-surface-container-lowest border border-outline-variant text-primary font-label-md text-label-md rounded-lg flex items-center justify-center hover:bg-surface-container-low transition-colors focus:outline-none focus:ring-2 focus:ring-secondary font-bold"
          >
            Track this complaint
          </button>
          <button
            type="button"
            onClick={onBackHome || handleReset}
            className="w-full h-12 text-primary font-label-md text-label-md rounded-lg flex items-center justify-center hover:bg-surface-container-high transition-colors focus:outline-none focus:ring-2 focus:ring-secondary"
          >
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );
};

export default ComplaintForm;
