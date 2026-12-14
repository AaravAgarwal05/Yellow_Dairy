import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Crosshair,
  List,
  Map as MapIcon,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { categoriesApi, providersApi } from "../services/endpoints";
import type { AvailabilityStatus } from "../types";
import { DEFAULT_MP_CENTER, MP_CITIES } from "../utils/constants";
import {
  Button,
  Card,
  EmptyState,
  Input,
  Select,
  Skeleton,
} from "../components/common/UI";
import { ProviderCard } from "../components/providers/ProviderCard";
import { ProviderMap } from "../components/maps/ProviderMap";

export function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [q, setQ] = useState(searchParams.get("q") || "");
  const [categoryId, setCategoryId] = useState(searchParams.get("category_id") || "");
  const [city, setCity] = useState(searchParams.get("city") || "");
  const [minRating, setMinRating] = useState(searchParams.get("min_rating") || "");
  const [verifiedOnly, setVerifiedOnly] = useState(
    searchParams.get("verified_only") === "true"
  );
  const [availability, setAvailability] = useState(
    searchParams.get("availability") || ""
  );
  const [maxCharge, setMaxCharge] = useState(searchParams.get("max_charge") || "");
  const [sortBy, setSortBy] = useState<
    "highest_rated" | "lowest_charge" | "verified_first" | "nearest"
  >((searchParams.get("sort_by") as "highest_rated") || "highest_rated");
  const [page, setPage] = useState(Number(searchParams.get("page") || 1));

  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const [userCoords, setUserCoords] = useState<[number, number] | null>(null);
  const [locating, setLocating] = useState(false);

  // Sync URL params when filters change
  useEffect(() => {
    const next = new URLSearchParams();
    if (q.trim()) next.set("q", q.trim());
    if (categoryId) next.set("category_id", categoryId);
    if (city) next.set("city", city);
    if (minRating) next.set("min_rating", minRating);
    if (verifiedOnly) next.set("verified_only", "true");
    if (availability) next.set("availability", availability);
    if (maxCharge) next.set("max_charge", maxCharge);
    if (sortBy !== "highest_rated") next.set("sort_by", sortBy);
    if (page > 1) next.set("page", String(page));
    setSearchParams(next, { replace: true });
  }, [
    q,
    categoryId,
    city,
    minRating,
    verifiedOnly,
    availability,
    maxCharge,
    sortBy,
    page,
    setSearchParams,
  ]);

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: categoriesApi.list,
  });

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
      city,
      minRating,
      verifiedOnly,
      availability,
      maxCharge,
      sortBy,
      page,
      viewMode,
      userCoords,
    ],
    queryFn: () =>
      providersApi.search({
        q: q.trim() || undefined,
        category_id: categoryId ? Number(categoryId) : undefined,
        city: city || undefined,
        min_rating: minRating ? Number(minRating) : undefined,
        verified_only: verifiedOnly || undefined,
        availability: (availability as AvailabilityStatus) || undefined,
        max_charge: maxCharge ? Number(maxCharge) : undefined,
        latitude: userCoords?.[0],
        longitude: userCoords?.[1],
        sort_by: sortBy,
        page: viewMode === "map" ? 1 : page,
        limit: viewMode === "map" ? 50 : 9,
      }),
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
          "Location access denied. Please select a Madhya Pradesh city from the dropdown."
        );
      },
      { timeout: 10000 }
    );
  };

  const clearFilters = () => {
    setQ("");
    setCategoryId("");
    setCity("");
    setMinRating("");
    setVerifiedOnly(false);
    setAvailability("");
    setMaxCharge("");
    setSortBy("highest_rated");
    setPage(1);
  };

  // Determine map center
  const selectedCityObj = MP_CITIES.find(
    (c) => c.name.toLowerCase() === city.toLowerCase()
  );
  const mapCenter: [number, number] = userCoords
    ? userCoords
    : selectedCityObj
    ? [selectedCityObj.latitude, selectedCityObj.longitude]
    : providersData?.items[0]
    ? [providersData.items[0].latitude, providersData.items[0].longitude]
    : DEFAULT_MP_CENTER;
  const mapZoom = userCoords || selectedCityObj ? 12 : 7;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header + View Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-charcoal">
            Explore Local Services
          </h1>
          <p className="text-sm text-muted mt-1">
            Search and filter service providers across Madhya Pradesh.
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
          <div className="inline-flex rounded-lg border border-gray-300 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                viewMode === "list"
                  ? "bg-charcoal text-white"
                  : "text-gray-600 hover:text-charcoal"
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
                  ? "bg-charcoal text-white"
                  : "text-gray-600 hover:text-charcoal"
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              Map
            </button>
          </div>
        </div>
      </div>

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
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by city"
          >
            <option value="">All MP Cities</option>
            {MP_CITIES.map((c) => (
              <option key={c.name} value={c.name}>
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
        <div className="flex flex-wrap items-center justify-between gap-3 mt-3 pt-3 border-t border-gray-100">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-charcoal cursor-pointer">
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
              <span className="text-xs text-muted">Availability:</span>
              <select
                value={availability}
                onChange={(e) => {
                  setAvailability(e.target.value);
                  setPage(1);
                }}
                className="text-xs border border-gray-300 rounded-md px-2 py-1 bg-white"
              >
                <option value="">Any</option>
                <option value="AVAILABLE">Available</option>
                <option value="BUSY">Busy</option>
                <option value="ON_LEAVE">On Leave</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-muted">Max Charge (₹):</span>
              <input
                type="number"
                min={0}
                placeholder="e.g. 300"
                value={maxCharge}
                onChange={(e) => {
                  setMaxCharge(e.target.value);
                  setPage(1);
                }}
                className="w-24 text-xs border border-gray-300 rounded-md px-2 py-1 bg-white"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            {providersData && (
              <span className="text-xs text-muted">
                Showing <strong className="text-charcoal">{providersData.items.length}</strong> of{" "}
                <strong className="text-charcoal">{providersData.total}</strong> providers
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
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-64" />
          ))}
        </div>
      ) : isError ? (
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
      ) : viewMode === "map" ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted bg-white px-4 py-2.5 rounded-lg border border-gray-200">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-success inline-block border border-primary" />
                Verified Provider
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-secondary-dark inline-block border border-gray-300" />
                Unverified / Pending
              </span>
            </div>
            <span>Click any marker to view details and open profile</span>
          </div>
          <ProviderMap
            providers={providersData.items}
            center={mapCenter}
            zoom={mapZoom}
            userLocation={userCoords}
            heightClass="h-[540px]"
          />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {providersData.items.map((provider) => (
              <ProviderCard key={provider.id} provider={provider} />
            ))}
          </div>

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
    </div>
  );
}
