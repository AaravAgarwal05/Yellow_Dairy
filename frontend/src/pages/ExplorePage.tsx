import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import {
  Crosshair,
  List,
  Map as MapIcon,
  RotateCcw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { aiApi, categoriesApi, metaApi, providersApi } from "../services/endpoints";
import type { AvailabilityStatus, IssueTriageResponse, Provider } from "../types";
import { DEFAULT_MP_CENTER } from "../utils/constants";
import {
  Button,
  Card,
  EmptyState,
  Input,
  ProviderCardSkeleton,
  Select,
} from "../components/common/UI";
import {
  MATERIAL_EASE,
  MotionPage,
  MotionStaggerGrid,
  MotionStaggerItem,
} from "../components/common/Motion";
import { ProviderCard } from "../components/providers/ProviderCard";
import { ProviderMap, type MapBounds } from "../components/maps/ProviderMap";

export function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [q, setQ] = useState(searchParams.get("q") || "");
  const [categoryId, setCategoryId] = useState(searchParams.get("category_id") || "");
  const [selectedState, setSelectedState] = useState(searchParams.get("state") || "");
  const [city, setCity] = useState(searchParams.get("city") || "");
  const [minRating, setMinRating] = useState(searchParams.get("min_rating") || "");
  const [verifiedOnly, setVerifiedOnly] = useState(
    searchParams.get("verified_only") === "true"
  );
  const [availability, setAvailability] = useState(
    searchParams.get("availability") || ""
  );
  const [maxCharge, setMaxCharge] = useState(searchParams.get("max_charge") || "");
  const [radiusKm, setRadiusKm] = useState(searchParams.get("radius_km") || "");
  const [sortBy, setSortBy] = useState<
    "highest_rated" | "lowest_charge" | "verified_first" | "nearest"
  >((searchParams.get("sort_by") as "highest_rated") || "highest_rated");
  const [page, setPage] = useState(Number(searchParams.get("page") || 1));

  const viewMode: "list" | "map" = searchParams.get("view") === "map" ? "map" : "list";

  const setViewMode = (mode: "list" | "map") => {
    const next = new URLSearchParams(searchParams);
    if (mode === "map") next.set("view", "map");
    else next.delete("view");
    setSearchParams(next, { replace: true });
  };
  const [userCoords, setUserCoords] = useState<[number, number] | null>(null);
  const [locating, setLocating] = useState(false);
  const [pendingBounds, setPendingBounds] = useState<MapBounds | null>(null);
  const [boundsProviders, setBoundsProviders] = useState<Provider[] | null>(null);
  const [searchingBounds, setSearchingBounds] = useState(false);
  const [aiQuery, setAiQuery] = useState("");
  const [aiParsing, setAiParsing] = useState(false);
  const [triageResult, setTriageResult] = useState<IssueTriageResponse | null>(null);
  const [triageLoading, setTriageLoading] = useState(false);

  const handleSmartAiExplore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (aiQuery.trim().length < 3) {
      toast.error("Please enter a service description.");
      return;
    }
    setAiParsing(true);
    try {
      const [parseRes, triageRes] = await Promise.allSettled([
        aiApi.parseSearch(aiQuery.trim()),
        aiApi.triageIssue(aiQuery.trim()),
      ]);
      if (parseRes.status === "fulfilled") {
        const parsed = parseRes.value;
        setCategoryId(parsed.category_id ? String(parsed.category_id) : "");
        setSelectedState(parsed.state || "");
        setCity(parsed.city || "");
        setMaxCharge(
          parsed.max_charge !== undefined && parsed.max_charge !== null
            ? String(parsed.max_charge)
            : ""
        );
        setVerifiedOnly(Boolean(parsed.verified_only));
        setQ(!parsed.category_id && parsed.keywords ? parsed.keywords : "");
        setBoundsProviders(null);
        setPage(1);
        toast.success(
          `AI applied filters: ${parsed.category_name || "Any Category"}${
            parsed.city ? ` • ${parsed.city}` : ""
          }`
        );
      } else {
        toast.error("Could not parse your query.");
      }
      if (triageRes.status === "fulfilled") {
        setTriageResult(triageRes.value);
      }
    } finally {
      setAiParsing(false);
    }
  };

  const handleSafetyTriage = async () => {
    if (aiQuery.trim().length < 3) {
      toast.error("Describe your issue first (at least 3 characters).");
      return;
    }
    setTriageLoading(true);
    try {
      const res = await aiApi.triageIssue(aiQuery.trim());
      setTriageResult(res);
      toast.success("Pre-visit safety tips ready.");
    } catch {
      toast.error("Could not generate safety tips right now.");
    } finally {
      setTriageLoading(false);
    }
  };

  // Sync URL params when filters change
  useEffect(() => {
    const next = new URLSearchParams();
    if (q.trim()) next.set("q", q.trim());
    if (categoryId) next.set("category_id", categoryId);
    if (selectedState) next.set("state", selectedState);
    if (city) next.set("city", city);
    if (minRating) next.set("min_rating", minRating);
    if (verifiedOnly) next.set("verified_only", "true");
    if (availability) next.set("availability", availability);
    if (maxCharge) next.set("max_charge", maxCharge);
    if (sortBy !== "highest_rated") next.set("sort_by", sortBy);
    if (viewMode === "map") next.set("view", "map");
    if (page > 1) next.set("page", String(page));
    setSearchParams(next, { replace: true });
  }, [
    q,
    categoryId,
    selectedState,
    city,
    minRating,
    verifiedOnly,
    availability,
    maxCharge,
    sortBy,
    viewMode,
    page,
    setSearchParams,
  ]);

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: categoriesApi.list,
  });

  const { data: states } = useQuery({
    queryKey: ["india-states"],
    queryFn: metaApi.states,
  });

  const { data: cities } = useQuery({
    queryKey: ["india-cities", selectedState],
    queryFn: () => metaApi.cities(selectedState),
    enabled: Boolean(selectedState),
  });

  const selectedCityObj = selectedState
    ? cities?.find((c) => c.name.toLowerCase() === city.toLowerCase())
    : undefined;
  const effectiveLat =
    userCoords?.[0] ?? (radiusKm && selectedCityObj ? selectedCityObj.latitude : undefined);
  const effectiveLon =
    userCoords?.[1] ?? (radiusKm && selectedCityObj ? selectedCityObj.longitude : undefined);

  const {
    data: providersData,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: [
      "providers",
      q,
      categoryId,
      selectedState,
      city,
      minRating,
      verifiedOnly,
      availability,
      maxCharge,
      radiusKm,
      sortBy,
      page,
      viewMode,
      effectiveLat,
      effectiveLon,
    ],
    queryFn: () =>
      providersApi.search({
        q: q.trim() || undefined,
        category_id: categoryId ? Number(categoryId) : undefined,
        state: selectedState || undefined,
        city: radiusKm && selectedCityObj ? undefined : city || undefined,
        min_rating: minRating ? Number(minRating) : undefined,
        verified_only: verifiedOnly || undefined,
        availability: (availability as AvailabilityStatus) || undefined,
        max_charge: maxCharge ? Number(maxCharge) : undefined,
        latitude: effectiveLat,
        longitude: effectiveLon,
        radius_km: radiusKm && effectiveLat !== undefined ? Number(radiusKm) : undefined,
        sort_by: sortBy,
        page,
        limit: 9,
      }),
    enabled: viewMode === "list",
  });

  const { data: mapHierarchyProviders, isLoading: isLoadingMap } = useQuery({
    queryKey: [
      "map-hierarchy",
      q,
      selectedState,
      city,
      categoryId,
      minRating,
      verifiedOnly,
      availability,
      maxCharge,
    ],
    queryFn: () => {
      setBoundsProviders(null);
      return providersApi.mapHierarchy({
        q: q.trim() || undefined,
        state: selectedState || undefined,
        city: city || undefined,
        category_id: categoryId ? Number(categoryId) : undefined,
        min_rating: minRating ? Number(minRating) : undefined,
        verified_only: verifiedOnly || undefined,
        availability: (availability as AvailabilityStatus) || undefined,
        max_charge: maxCharge ? Number(maxCharge) : undefined,
      });
    },
    enabled: viewMode === "map",
  });

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser. Please select a city manually.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setUserCoords(coords);
        setSortBy("nearest");
        setPage(1);
        setLocating(false);
        toast.success("Location detected! Sorting by nearest providers.");
      },
      () => {
        setLocating(false);
        toast.error(
          "Location access denied. Please select a state and city from the dropdown."
        );
      },
      { timeout: 10000 }
    );
  };

  const clearFilters = () => {
    setQ("");
    setCategoryId("");
    setSelectedState("");
    setCity("");
    setMinRating("");
    setVerifiedOnly(false);
    setAvailability("");
    setMaxCharge("");
    setRadiusKm("");
    setBoundsProviders(null);
    setPendingBounds(null);
    setSortBy("highest_rated");
    setPage(1);
  };

  const handleSearchThisArea = async () => {
    if (!pendingBounds) return;
    setSearchingBounds(true);
    try {
      const items = await providersApi.bounds({
        ...pendingBounds,
        category_id: categoryId ? Number(categoryId) : undefined,
        verified_only: verifiedOnly || undefined,
      });
      setBoundsProviders(items);
      setPendingBounds(null);
      toast.success(`Found ${items.length} providers in this map area.`);
    } catch {
      toast.error("Could not search this map area.");
    } finally {
      setSearchingBounds(false);
    }
  };

  // Determine map center & hierarchy bounds
  const statePoints: [number, number][] | null =
    selectedState && cities && cities.length > 0
      ? cities.map((c) => [c.latitude, c.longitude])
      : null;
  const cityCenter: [number, number] | null = selectedCityObj
    ? [selectedCityObj.latitude, selectedCityObj.longitude]
    : null;
  const mapCenter: [number, number] = userCoords
    ? userCoords
    : cityCenter
    ? cityCenter
    : [22.5, 79.0];
  const mapZoom = userCoords || cityCenter ? 12 : 5;
  const activeMapProviders = boundsProviders ?? mapHierarchyProviders ?? [];

  return (
    <MotionPage className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header + View Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-charcoal dark:text-white">
            Explore Local Services
          </h1>
          <p className="text-sm text-muted dark:text-gray-400 mt-1">
            Search and filter service providers across India.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleUseMyLocation}
            disabled={locating}
          >
            <Crosshair className="w-4 h-4" />
            {locating ? "Locating..." : "Use My Location"}
          </Button>
          <div className="inline-flex rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-[#1c1d21] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                viewMode === "list"
                  ? "bg-charcoal dark:bg-primary text-white dark:text-charcoal"
                  : "text-gray-600 dark:text-gray-300 hover:text-charcoal dark:hover:text-white"
              }`}
            >
              <List className="w-3.5 h-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode("map")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                viewMode === "map"
                  ? "bg-charcoal dark:bg-primary text-white dark:text-charcoal"
                  : "text-gray-600 dark:text-gray-300 hover:text-charcoal dark:hover:text-white"
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              Map
            </button>
          </div>
        </div>
      </div>

      {/* Smart AI Search Bar */}
      <form
        onSubmit={handleSmartAiExplore}
        className="mb-4 bg-white dark:bg-[#1c1d21] rounded-xl p-2.5 border border-primary/40 shadow-sm flex flex-col sm:flex-row gap-2"
      >
        <div className="relative flex-1 flex items-center">
          <Sparkles className="w-4 h-4 text-primary absolute left-3 pointer-events-none" />
          <Input
            value={aiQuery}
            onChange={(e) => setAiQuery(e.target.value)}
            placeholder='Smart AI Search: e.g. "Verified plumber in Bhopal under ₹250"'
            className="pl-9 border-0 bg-transparent focus:ring-0"
          />
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleSafetyTriage}
            disabled={triageLoading || aiParsing}
          >
            <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
            {triageLoading ? "Checking..." : "Safety Tips"}
          </Button>
          <Button type="submit" variant="primary" size="sm" disabled={aiParsing}>
            <Sparkles className="w-3.5 h-3.5" />
            {aiParsing ? "Parsing..." : "Ask AI"}
          </Button>
        </div>
      </form>

      {/* Pre-Visit Issue Triage & Safety Tips Card */}
      <AnimatePresence>
      {triageResult && (
        <motion.div
          initial={{ opacity: 0, y: -8, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.99 }}
          transition={{ duration: 0.22, ease: MATERIAL_EASE }}
          data-testid="safety-triage-card"
          className="mb-4 rounded-2xl border border-amber-300 dark:border-amber-700/60 bg-amber-50/90 dark:bg-amber-950/30 p-4 space-y-2.5 shadow-sm"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <h2 className="text-sm font-bold text-charcoal dark:text-white">
                Pre-Visit Safety & Issue Triage
              </h2>
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                  triageResult.urgency === "HIGH"
                    ? "bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300"
                    : triageResult.urgency === "MEDIUM"
                    ? "bg-amber-200/80 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200"
                    : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300"
                }`}
              >
                {triageResult.urgency} URGENCY
              </span>
              {triageResult.recommended_category_name && (
                <button
                  type="button"
                  onClick={() => {
                    if (triageResult.recommended_category_id) {
                      setCategoryId(String(triageResult.recommended_category_id));
                      setPage(1);
                    }
                  }}
                  className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-primary/25 text-charcoal dark:text-primary hover:bg-primary/40 transition"
                >
                  Recommended: {triageResult.recommended_category_name}
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setTriageResult(null)}
              aria-label="Dismiss safety tips"
              className="text-gray-500 hover:text-charcoal dark:text-gray-400 dark:hover:text-white p-0.5"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-200">
            {triageResult.summary}
          </p>
          <ul className="space-y-1 text-xs sm:text-sm text-gray-700 dark:text-gray-200 list-disc list-inside">
            {triageResult.safety_tips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
          <p className="text-[11px] text-gray-500 dark:text-gray-400">
            {triageResult.disclaimer}
          </p>
        </motion.div>
      )}
      </AnimatePresence>

      {/* Filters Card */}
      <Card className="p-4 mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2 relative flex items-center">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 pointer-events-none" />
            <Input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, locality, service..."
              className="pl-9"
            />
          </div>

          <Select
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by category"
          >
            <option value="">All Categories</option>
            {categories?.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </Select>

          <Select
            value={selectedState}
            onChange={(e) => {
              setSelectedState(e.target.value);
              setCity("");
              setBoundsProviders(null);
              setPage(1);
            }}
            aria-label="Filter by state"
          >
            <option value="">All Indian States</option>
            {states?.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name} ({s.code})
              </option>
            ))}
          </Select>

          <Select
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              setBoundsProviders(null);
              setPage(1);
            }}
            disabled={!selectedState}
            className="disabled:opacity-60"
            aria-label="Filter by city"
          >
            <option value="">
              {selectedState ? "All Cities in State" : "Select State First"}
            </option>
            {selectedState &&
              cities?.map((c) => (
                <option key={`${c.state_code}-${c.name}`} value={c.name}>
                  {c.name}
                </option>
              ))}
          </Select>

          <Select
            value={minRating}
            onChange={(e) => {
              setMinRating(e.target.value);
              setPage(1);
            }}
            aria-label="Minimum rating"
          >
            <option value="">Any Rating</option>
            <option value="4.5">4.5★ & above</option>
            <option value="4">4.0★ & above</option>
            <option value="3">3.0★ & above</option>
          </Select>

          <Select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as typeof sortBy);
              setPage(1);
            }}
            aria-label="Sort results"
          >
            <option value="highest_rated">Sort: Highest Rated</option>
            <option value="verified_first">Sort: Verified First</option>
            <option value="lowest_charge">Sort: Lowest Charge</option>
            <option value="nearest" disabled={!userCoords}>
              Sort: Nearest First {!userCoords ? "(Enable Location)" : ""}
            </option>
          </Select>
        </div>

        {/* Secondary Filter Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 mt-3 pt-3 border-t border-gray-100 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-charcoal dark:text-gray-200 cursor-pointer">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => {
                  setVerifiedOnly(e.target.checked);
                  setPage(1);
                }}
                className="rounded border-gray-300 text-charcoal focus:ring-primary"
              />
              Verified Providers Only
            </label>

            <div className="flex items-center gap-2">
              <span className="text-xs text-muted dark:text-gray-400">Availability:</span>
              <select
                value={availability}
                onChange={(e) => {
                  setAvailability(e.target.value);
                  setPage(1);
                }}
                className="text-xs border border-gray-300 dark:border-white/15 rounded-md px-2 py-1 bg-white dark:bg-[#141518] dark:text-gray-100"
              >
                <option value="">Any</option>
                <option value="AVAILABLE">Available</option>
                <option value="BUSY">Busy</option>
                <option value="ON_LEAVE">On Leave</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-muted dark:text-gray-400">Radius:</span>
              <select
                value={radiusKm}
                onChange={(e) => {
                  setRadiusKm(e.target.value);
                  setPage(1);
                }}
                disabled={!userCoords && !selectedCityObj}
                className="text-xs border border-gray-300 dark:border-white/15 rounded-md px-2 py-1 bg-white dark:bg-[#141518] dark:text-gray-100 disabled:opacity-50"
              >
                <option value="">Any Distance</option>
                <option value="2">Within 2 km</option>
                <option value="5">Within 5 km</option>
                <option value="10">Within 10 km</option>
                <option value="25">Within 25 km</option>
                <option value="50">Within 50 km</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-muted dark:text-gray-400">Max Charge (₹):</span>
              <input
                type="number"
                min={0}
                placeholder="e.g. 300"
                value={maxCharge}
                onChange={(e) => {
                  setMaxCharge(e.target.value);
                  setPage(1);
                }}
                className="w-24 text-xs border border-gray-300 dark:border-white/15 rounded-md px-2 py-1 bg-white dark:bg-[#141518] dark:text-gray-100"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            {providersData && (
              <span className="text-xs text-muted dark:text-gray-400">
                Showing <strong className="text-charcoal dark:text-white">{providersData.items.length}</strong> of{" "}
                <strong className="text-charcoal dark:text-white">{providersData.total}</strong> providers
              </span>
            )}
            <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
              <RotateCcw className="w-3.5 h-3.5" />
              Clear Filters
            </Button>
          </div>
        </div>
      </Card>

      {/* Results Area */}
      {(viewMode === "list" ? isLoading : isLoadingMap) ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <ProviderCardSkeleton key={i} />
          ))}
        </div>
      ) : viewMode === "list" && isError ? (
        <EmptyState
          icon={SlidersHorizontal}
          title="Unable to load service providers"
          description="There was a problem connecting to the directory server. Please try again."
          action={
            <Button variant="primary" onClick={() => refetch()}>
              Retry
            </Button>
          }
        />
      ) : viewMode === "map" ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted dark:text-gray-300 bg-white dark:bg-[#1c1d21] px-4 py-2.5 rounded-lg border border-gray-200 dark:border-white/10">
            <div className="flex flex-wrap items-center gap-3">
              <span className="px-2.5 py-0.5 rounded-full bg-primary/20 text-charcoal dark:text-primary font-bold">
                {city
                  ? `City View (${city}): Top ${activeMapProviders.length} providers`
                  : selectedState
                  ? `State View (${selectedState}): Top verified provider per major city (${activeMapProviders.length})`
                  : `India View: Top-rated provider per state (${activeMapProviders.length} states)`}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-success inline-block border border-primary" />
                Verified
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-secondary-dark inline-block border border-gray-300" />
                Unverified / Pending
              </span>
            </div>
            <div className="flex items-center gap-2">
              {pendingBounds && (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={handleSearchThisArea}
                  disabled={searchingBounds}
                >
                  {searchingBounds ? "Searching..." : "Search This Area"}
                </Button>
              )}
              <span>Click any marker to view details</span>
            </div>
          </div>
          <ProviderMap
            providers={activeMapProviders}
            center={mapCenter}
            zoom={mapZoom}
            userLocation={userCoords}
            heightClass="h-[560px]"
            onBoundsMoved={(b) => setPendingBounds(b)}
            focusState={selectedState || undefined}
            focusCity={city || undefined}
            statePoints={statePoints}
            cityCenter={cityCenter}
          />
        </div>
      ) : !providersData || providersData.items.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching service providers found"
          description="Try broadening your search keywords, changing the city, or clearing some filters."
          action={
            <Button variant="primary" onClick={clearFilters}>
              Clear All Filters
            </Button>
          }
        />
      ) : (
        <>
          <MotionStaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {providersData.items.map((provider) => (
              <MotionStaggerItem key={provider.id}>
                <ProviderCard provider={provider} />
              </MotionStaggerItem>
            ))}
          </MotionStaggerGrid>

          {/* Pagination */}
          {providersData.pages > 1 && (
            <div className="flex items-center justify-center gap-3 mt-8">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <span className="text-sm text-muted">
                Page <strong className="text-charcoal">{providersData.page}</strong> of{" "}
                <strong className="text-charcoal">{providersData.pages}</strong>
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= providersData.pages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </MotionPage>
  );
}
