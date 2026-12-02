import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import {
  ArrowUpDown,
  Check,
  ChevronDown,
  Loader2,
  Search,
  X,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AppButton } from '@/components/common/AppButton';
import { EmptyState } from '@/components/common/EmptyState';
import { ReconnectErrorState } from '@/components/common/ReconnectErrorState';
import { SkeletonList } from '@/components/common/SkeletonList';
import { RoomCard } from '@/components/room/RoomCard';
import {
  matchesProvinceAddress,
  ROOM_SORT_OPTIONS,
  resolveRoomSortParams,
  sortRoomsByOption,
  VIETNAM_PROVINCES,
} from '@/components/room/searchHelpers';
import { SearchModeTabs } from '@/components/room/SearchModeTabs';
import { UtilityFilterPopover } from '@/components/room/UtilityFilterPopover';
import { useRoomImpressionTracking } from '@/hooks/useRoomImpressionTracking';
import { roomService } from '@/services/room.service';
import { useRoomFilterStore } from '@/store/useRoomFilterStore';

type ActivePopover =
  | 'price'
  | 'utility'
  | 'category'
  | 'area'
  | 'capacity'
  | 'province'
  | 'amenities'
  | 'sort'
  | null;

export const SearchPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const filterStore = useRoomFilterStore();

  const [manualKeyword, setManualKeyword] = useState(
    () => searchParams.get('keyword') || filterStore.keyword || '',
  );
  const [searchInputDraft, setSearchInputDraft] = useState<string | null>(null);
  const submittedKeyword = searchParams.get('keyword') ?? manualKeyword;
  const searchInput = searchInputDraft ?? submittedKeyword;
  const hasTextQuery = submittedKeyword.trim().length > 0;
  const isAreaSearch = searchParams.get('mode') === 'area';

  const {
    setListCurrentPage: setCurrentPage,
    listSortBy: sortBy,
    setListSortBy: setSortBy,
    setLastSearchMode,
  } = filterStore;
  const [activePopover, setActivePopover] = useState<ActivePopover>(null);

  useEffect(() => {
    setLastSearchMode('list');
  }, [setLastSearchMode]);

  const popoverBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (popoverBarRef.current && !popoverBarRef.current.contains(e.target as Node)) {
        setActivePopover(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const { data: roomTypes = [] } = useQuery({
    queryKey: ['categories', 'room-types'],
    queryFn: roomService.getRoomTypes,
  });

  const { data: amenities = [] } = useQuery({
    queryKey: ['categories', 'amenities'],
    queryFn: roomService.getAmenities,
  });

  const priceOptions = useMemo<Array<{ label: string; min?: number; max?: number }>>(
    () => [
      { label: 'Tất cả mức giá' },
      { label: 'Dưới 2 triệu', max: 2_000_000 },
      { label: '2 – 3,5 triệu', min: 2_000_000, max: 3_500_000 },
      { label: '3,5 – 5 triệu', min: 3_500_000, max: 5_000_000 },
      { label: '5 – 8 triệu', min: 5_000_000, max: 8_000_000 },
      { label: 'Từ 8 triệu trở lên', min: 8_000_000 },
    ],
    [],
  );

  const areaOptions = useMemo<Array<{ label: string; min?: number; max?: number }>>(
    () => [
      { label: 'Tất cả diện tích' },
      { label: 'Dưới 20 m²', max: 20 },
      { label: '20 – 30 m²', min: 20, max: 30 },
      { label: '30 – 45 m²', min: 30, max: 45 },
      { label: 'Từ 45 m² trở lên', min: 45 },
    ],
    [],
  );

  const capacityOptions = useMemo<Array<{ label: string; value?: number }>>(
    () => [
      { label: 'Tất cả sức chứa' },
      { label: '1 người', value: 1 },
      { label: '2 người', value: 2 },
      { label: '3 người', value: 3 },
      { label: '4 người trở lên', value: 4 },
    ],
    [],
  );
  const [provinceSearch, setProvinceSearch] = useState('');
  const filteredProvinces = useMemo(() => {
    const q = provinceSearch.trim().toLowerCase();
    if (!q) return VIETNAM_PROVINCES;
    return VIETNAM_PROVINCES.filter((p) => p.toLowerCase().includes(q));
  }, [provinceSearch]);

  const setFilterKeyword = filterStore.setKeyword;
  useEffect(() => {
    if (searchInputDraft === null) return;
    const timer = window.setTimeout(() => {
      const trimmed = searchInputDraft.trim();
      setFilterKeyword(trimmed);
      setManualKeyword(trimmed);
      setCurrentPage(0);
      setSearchParams(trimmed ? { keyword: trimmed } : {}, { replace: true });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInputDraft, setFilterKeyword, setCurrentPage, setSearchParams]);

  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const {
    data: infiniteData,
    isLoading,
    isFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    error,
    refetch,
  } = useInfiniteQuery({
    initialPageParam: 0,
    queryKey: [
      'rooms',
      'search-infinite',
      {
        keyword: submittedKeyword,
        isAreaSearch,
        minPrice: filterStore.minPrice,
        maxPrice: filterStore.maxPrice,
        minElectricityPrice: filterStore.minElectricityPrice,
        maxElectricityPrice: filterStore.maxElectricityPrice,
        minWaterPrice: filterStore.minWaterPrice,
        maxWaterPrice: filterStore.maxWaterPrice,
        waterByPerson: filterStore.waterByPerson,
        minArea: filterStore.minArea,
        maxArea: filterStore.maxArea,
        capacity: filterStore.capacity,
        province: filterStore.province,
        categoryId: filterStore.categoryId,
        selectedAmenities: filterStore.selectedAmenities,
        sortBy,
      },
    ],
    queryFn: async ({ pageParam }) => {
      const trimmed = submittedKeyword.trim();
      const { sortBy: sortField, sortDirection } = resolveRoomSortParams(sortBy);
      return roomService.searchRooms({
        keyword: isAreaSearch ? undefined : trimmed || undefined,
        area: filterStore.province || (isAreaSearch ? trimmed : undefined),
        minGia: filterStore.minPrice,
        maxGia: filterStore.maxPrice,
        minGiaDien: filterStore.minElectricityPrice,
        maxGiaDien: filterStore.maxElectricityPrice,
        minGiaNuoc: filterStore.minWaterPrice,
        maxGiaNuoc: filterStore.maxWaterPrice,
        nuocTheoNguoi: filterStore.waterByPerson,
        minDienTich: filterStore.minArea,
        maxDienTich: filterStore.maxArea,
        soNguoi: filterStore.capacity,
        maLpt: filterStore.categoryId,
        dsTienIch: filterStore.selectedAmenities,
        page: pageParam,
        size: 12,
        sortBy: sortField,
        sortDirection,
      });
    },
    getNextPageParam: (lastPage) => {
      if (lastPage.last) return undefined;
      const next = lastPage.number + 1;
      return next < lastPage.totalPages ? next : undefined;
    },
  });

  useEffect(() => {
    if (!hasNextPage || isFetchingNextPage || isLoading) return;
    const el = loadMoreRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void fetchNextPage();
        }
      },
      { rootMargin: '0px 0px 300px 0px', threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, isLoading, fetchNextPage]);

  const rooms = useMemo(() => {
    const seen = new Set<string>();
    const merged = (infiniteData?.pages ?? [])
      .flatMap((p) => p.content ?? [])
      .filter((r) => {
        if (seen.has(r.maPhongTro)) return false;
        seen.add(r.maPhongTro);
        return true;
      });
    const provinceFiltered = filterStore.province
      ? merged.filter((r) => matchesProvinceAddress(r.diaChi, filterStore.province!))
      : merged;
    return sortRoomsByOption(provinceFiltered, (r) => r, sortBy);
  }, [infiniteData?.pages, filterStore.province, sortBy]);
  const totalElements = infiniteData?.pages[0]?.totalElements ?? rooms.length;
  const visibleRoomKeys = useMemo(() => rooms.map((r) => r.maPhongTro).join(','), [rooms]);
  const { containerRef: searchGridRef, trackClick: trackSearchClick } = useRoomImpressionTracking({
    source: 'search_list',
    observeKey: visibleRoomKeys,
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    filterStore.setKeyword(trimmed);
    setManualKeyword(trimmed);
    setSearchInputDraft(null);
    setCurrentPage(0);
    setActivePopover(null);
    if (trimmed) {
      setSearchParams({ keyword: trimmed });
    } else {
      setSearchParams({});
    }
  };

  const handleResetFilters = () => {
    filterStore.resetFilter();
    setManualKeyword('');
    setSearchInputDraft('');
    setSearchParams({});
    setCurrentPage(0);
    setActivePopover(null);
  };

  const hasPriceFilter =
    filterStore.minPrice !== undefined || filterStore.maxPrice !== undefined;
  const priceLabel = hasPriceFilter
    ? `${filterStore.minPrice ? `${filterStore.minPrice / 1e6}tr` : '0'} – ${
        filterStore.maxPrice ? `${filterStore.maxPrice / 1e6}tr` : 'Max'
      }`
    : 'Giá';

  const selectedCategoryObj = roomTypes.find(
    (c) => (c.maLpt || c.maLoaiPhong) === filterStore.categoryId,
  );
  const categoryLabel =
    selectedCategoryObj?.tenLoaiPhongTro || selectedCategoryObj?.tenLoaiPhong || 'Loại phòng';

  const hasAreaFilter =
    filterStore.minArea !== undefined || filterStore.maxArea !== undefined;
  const areaLabel = hasAreaFilter
    ? `${filterStore.minArea ?? 0} – ${filterStore.maxArea ?? 'Max'} m²`
    : 'Diện tích';

  const provinceLabel = filterStore.province || 'Tỉnh / Thành';
  const capacityLabel = filterStore.capacity ? `Từ ${filterStore.capacity} người` : 'Số người';
  const amenityCount = filterStore.selectedAmenities.length;
  const showResetButton = filterStore.getActiveFilterCount() > 0 || hasTextQuery;

  return (
    <div className="flex-1 bg-slate-50 flex flex-col w-full">
      {/* THANH TÌM KIẾM NGÔN NGỮ TỰ NHIÊN, BỘ LỌC & CHUYỂN CHẾ ĐỘ */}
      <section
        ref={popoverBarRef}
        className="bg-surface border-b border-border shrink-0"
      >
        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 divide-y divide-slate-100">
          {/* Dòng 1: Tiêu đề ngữ cảnh + Chế độ Danh sách / Bản đồ */}
          <div className="py-2 flex flex-wrap items-center justify-between gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Search className="w-4 h-4 text-teal-700" />
              <span>Tìm kiếm phòng trọ</span>
            </span>
            <SearchModeTabs activeMode="list" />
          </div>

          {/* Dòng 2: Ô tìm kiếm ngôn ngữ tự nhiên + các bộ lọc popover + sắp xếp + xóa */}
          <div className="py-2.5 flex flex-col lg:flex-row lg:flex-nowrap lg:items-center gap-1.5 w-full">
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center w-full lg:flex-1 lg:min-w-[160px] lg:max-w-[300px]"
            >
              <div className="flex-1 relative flex items-center">
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInputDraft(e.target.value)}
                  placeholder="Mô tả phòng cần tìm"
                  className="w-full h-9 pl-3.5 pr-9 bg-slate-50 focus:bg-white text-xs sm:text-sm text-slate-900 rounded-xl border border-slate-200 focus:border-teal-600 outline-none focus-visible:ring-2 focus-visible:ring-teal-500/30 transition-colors placeholder:text-slate-500"
                />
                <button
                  type="submit"
                  aria-label="Tìm kiếm"
                  title="Tìm kiếm"
                  className="absolute right-1.5 w-7 h-7 rounded-lg text-slate-500 hover:text-teal-700 hover:bg-teal-50 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                </button>
              </div>
            </form>

            <div className="flex flex-wrap lg:flex-nowrap lg:shrink-0 items-center gap-1 xl:gap-1.5">
            {/* 1. Chip Giá */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setActivePopover((p) => (p === 'price' ? null : 'price'))}
                className={`inline-flex items-center gap-1 h-8 sm:h-9 px-2 xl:px-2.5 rounded-full text-[11px] sm:text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  hasPriceFilter || activePopover === 'price'
                    ? 'bg-teal-50 text-teal-800 border-teal-500'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span className="max-w-[92px] xl:max-w-[148px] truncate">{priceLabel}</span>
                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
              </button>

              {activePopover === 'price' && (
                <div className="animate-popover-in fixed inset-x-4 mt-2 sm:inset-x-auto sm:absolute sm:left-0 sm:w-72 bg-surface rounded-[var(--radius-card)] border border-border shadow-lg p-3 z-50 space-y-1">
                  {priceOptions.map((option) => {
                    const selected =
                      filterStore.minPrice === option.min && filterStore.maxPrice === option.max;
                    return (
                      <button
                        key={option.label}
                        type="button"
                        onClick={() => {
                          filterStore.setPriceRange(option.min, option.max);
                          setCurrentPage(0);
                          setActivePopover(null);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-medium cursor-pointer ${
                          selected
                            ? 'bg-teal-50 text-teal-800 font-semibold'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span className="truncate">{option.label}</span>
                        {selected && <Check className="w-4 h-4 text-teal-700 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 1b. Chip Điện / Nước */}
            <UtilityFilterPopover
              isOpen={activePopover === 'utility'}
              onToggle={() => setActivePopover((p) => (p === 'utility' ? null : 'utility'))}
              onClose={() => setActivePopover(null)}
              value={{
                minElectricityPrice: filterStore.minElectricityPrice,
                maxElectricityPrice: filterStore.maxElectricityPrice,
                minWaterPrice: filterStore.minWaterPrice,
                maxWaterPrice: filterStore.maxWaterPrice,
                waterByPerson: filterStore.waterByPerson,
              }}
              onApply={(next) => {
                filterStore.setElectricityRange(next.minElectricityPrice, next.maxElectricityPrice);
                filterStore.setWaterFilter(
                  next.minWaterPrice,
                  next.maxWaterPrice,
                  next.waterByPerson,
                );
                setCurrentPage(0);
              }}
              buttonPaddingClass="px-2 xl:px-2.5"
            />

            {/* 2. Chip Loại phòng */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setActivePopover((p) => (p === 'category' ? null : 'category'))}
                className={`inline-flex items-center gap-1 h-8 sm:h-9 px-2 xl:px-2.5 rounded-full text-[11px] sm:text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  filterStore.categoryId || activePopover === 'category'
                    ? 'bg-teal-50 text-teal-800 border-teal-500'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span className="max-w-[92px] xl:max-w-[148px] truncate">{categoryLabel}</span>
                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
              </button>

              {activePopover === 'category' && (
                <div className="animate-popover-in fixed inset-x-4 mt-2 sm:inset-x-auto sm:absolute sm:left-0 sm:w-64 bg-surface rounded-[var(--radius-card)] border border-border shadow-lg p-3 z-50 space-y-1 max-h-72 overflow-y-auto">
                  <button
                    type="button"
                    onClick={() => {
                      filterStore.setCategoryId(undefined);
                      setCurrentPage(0);
                      setActivePopover(null);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium cursor-pointer ${
                      !filterStore.categoryId
                        ? 'bg-teal-50 text-teal-800 font-semibold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>Tất cả loại phòng</span>
                    {!filterStore.categoryId && <Check className="w-4 h-4 text-teal-700" />}
                  </button>
                  {roomTypes.map((c) => {
                    const code = c.maLpt || c.maLoaiPhong || '';
                    const label = c.tenLoaiPhongTro || c.tenLoaiPhong || code;
                    const selected = filterStore.categoryId === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => {
                          filterStore.setCategoryId(code);
                          setCurrentPage(0);
                          setActivePopover(null);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium cursor-pointer text-left ${
                          selected
                            ? 'bg-teal-50 text-teal-800 font-semibold'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span>{label}</span>
                        {selected && <Check className="w-4 h-4 text-teal-700 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 3. Chip Diện tích */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setActivePopover((p) => (p === 'area' ? null : 'area'))}
                className={`inline-flex items-center gap-1 h-8 sm:h-9 px-2 xl:px-2.5 rounded-full text-[11px] sm:text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  hasAreaFilter || activePopover === 'area'
                    ? 'bg-teal-50 text-teal-800 border-teal-500'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span className="max-w-[88px] xl:max-w-[136px] truncate">{areaLabel}</span>
                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
              </button>

              {activePopover === 'area' && (
                <div className="animate-popover-in fixed inset-x-4 mt-2 sm:inset-x-auto sm:absolute sm:left-0 sm:w-68 bg-surface rounded-[var(--radius-card)] border border-border shadow-lg p-3 z-50 space-y-1">
                  {areaOptions.map((option) => {
                    const selected =
                      filterStore.minArea === option.min && filterStore.maxArea === option.max;
                    return (
                      <button
                        key={option.label}
                        type="button"
                        onClick={() => {
                          filterStore.setAreaRange(option.min, option.max);
                          setCurrentPage(0);
                          setActivePopover(null);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-medium cursor-pointer ${
                          selected
                            ? 'bg-teal-50 text-teal-800 font-semibold'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span className="truncate">{option.label}</span>
                        {selected && <Check className="w-4 h-4 text-teal-700 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 4. Chip Số người */}
            {capacityOptions.length > 1 && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setActivePopover((p) => (p === 'capacity' ? null : 'capacity'))}
                  className={`inline-flex items-center gap-1 h-8 sm:h-9 px-2 xl:px-2.5 rounded-full text-[11px] sm:text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    filterStore.capacity !== undefined || activePopover === 'capacity'
                      ? 'bg-teal-50 text-teal-800 border-teal-500'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span className="max-w-[84px] xl:max-w-[128px] truncate">{capacityLabel}</span>
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                </button>

                {activePopover === 'capacity' && (
                  <div className="animate-popover-in fixed inset-x-4 mt-2 sm:inset-x-auto sm:absolute sm:left-0 sm:w-60 bg-surface rounded-[var(--radius-card)] border border-border shadow-lg p-3 z-50 space-y-1">
                    {capacityOptions.map((option) => {
                      const selected = filterStore.capacity === option.value;
                      return (
                        <button
                          key={option.label}
                          type="button"
                          onClick={() => {
                            filterStore.setCapacity(option.value);
                            setCurrentPage(0);
                            setActivePopover(null);
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-medium cursor-pointer ${
                            selected
                              ? 'bg-teal-50 text-teal-800 font-semibold'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <span className="truncate">{option.label}</span>
                          {selected && <Check className="w-4 h-4 text-teal-700 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 5. Chip Tiện ích */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setActivePopover((p) => (p === 'amenities' ? null : 'amenities'))}
                className={`inline-flex items-center gap-1 h-8 sm:h-9 px-2 xl:px-2.5 rounded-full text-[11px] sm:text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  amenityCount > 0 || activePopover === 'amenities'
                    ? 'bg-teal-50 text-teal-800 border-teal-500'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span>{amenityCount > 0 ? `Tiện ích (${amenityCount})` : 'Tiện ích'}</span>
                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
              </button>

              {activePopover === 'amenities' && (
                <div className="animate-popover-in fixed inset-x-4 mt-2 sm:inset-x-auto sm:absolute sm:left-0 sm:w-72 bg-surface rounded-[var(--radius-card)] border border-border shadow-lg p-3 z-50 space-y-2">
                  <div className="max-h-60 overflow-y-auto space-y-1">
                    {amenities.map((am) => {
                      const active = filterStore.selectedAmenities.includes(am.maTienIch);
                      return (
                        <button
                          key={am.maTienIch}
                          type="button"
                          onClick={() => {
                            const next = active
                              ? filterStore.selectedAmenities.filter((id) => id !== am.maTienIch)
                              : [...filterStore.selectedAmenities, am.maTienIch];
                            filterStore.setSelectedAmenities(next);
                            setCurrentPage(0);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm cursor-pointer text-left ${
                            active
                              ? 'bg-teal-50 text-teal-800 font-semibold'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <span>{am.tenTienIch}</span>
                          {active && <Check className="w-4 h-4 text-teal-700 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                  {amenityCount > 0 && (
                    <div className="pt-2 border-t border-slate-100 flex justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          filterStore.setSelectedAmenities([]);
                          setCurrentPage(0);
                        }}
                        className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        Bỏ chọn
                      </button>
                      <button
                        type="button"
                        onClick={() => setActivePopover(null)}
                        className="text-xs font-bold text-teal-700 hover:text-teal-800 cursor-pointer"
                      >
                        Xong
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 6. Chip Tỉnh / Thành phố (đặt cuối trước Sắp xếp) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProvinceSearch('');
                  setActivePopover((p) => (p === 'province' ? null : 'province'));
                }}
                className={`inline-flex items-center gap-1 h-8 sm:h-9 px-2 xl:px-2.5 rounded-full text-[11px] sm:text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  filterStore.province || activePopover === 'province'
                    ? 'bg-teal-50 text-teal-800 border-teal-500'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span className="max-w-[92px] xl:max-w-[148px] truncate">{provinceLabel}</span>
                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
              </button>

              {activePopover === 'province' && (
                <div className="animate-popover-in fixed inset-x-4 mt-2 sm:inset-x-auto sm:absolute sm:left-0 sm:w-64 bg-surface rounded-[var(--radius-card)] border border-border shadow-lg p-3 z-50 space-y-2">
                  <input
                    type="text"
                    value={provinceSearch}
                    onChange={(e) => setProvinceSearch(e.target.value)}
                    placeholder="Tìm tỉnh, thành phố…"
                    className="w-full h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 outline-none focus-visible:ring-2 focus-visible:ring-teal-500/30 focus:border-teal-500"
                  />
                  <div className="max-h-60 overflow-y-auto space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        filterStore.setProvince(undefined);
                        setProvinceSearch('');
                        setCurrentPage(0);
                        setActivePopover(null);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium cursor-pointer ${
                        !filterStore.province
                          ? 'bg-teal-50 text-teal-800 font-semibold'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span>Tất cả tỉnh / thành</span>
                      {!filterStore.province && <Check className="w-4 h-4 text-teal-700 shrink-0" />}
                    </button>
                    {filteredProvinces.map((province) => {
                      const selected = filterStore.province === province;
                      return (
                        <button
                          key={province}
                          type="button"
                          onClick={() => {
                            filterStore.setProvince(province);
                            setProvinceSearch('');
                            setCurrentPage(0);
                            setActivePopover(null);
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-medium cursor-pointer text-left ${
                            selected
                              ? 'bg-teal-50 text-teal-800 font-semibold'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <span className="truncate">{province}</span>
                          {selected && <Check className="w-4 h-4 text-teal-700 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* 5. Nút Sắp xếp */}
            <div className="relative">
              {(() => {
                const currentSortLabel =
                  ROOM_SORT_OPTIONS.find((opt) => opt.value === sortBy)?.label ?? 'Mới nhất';
                return (
                  <button
                    type="button"
                    aria-label={`Sắp xếp: ${currentSortLabel}`}
                    title={`Sắp xếp: ${currentSortLabel}`}
                    aria-expanded={activePopover === 'sort'}
                    onClick={() => setActivePopover((p) => (p === 'sort' ? null : 'sort'))}
                    className={`inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full border transition-colors cursor-pointer shrink-0 ${
                      sortBy !== 'NEWEST' || activePopover === 'sort'
                        ? 'bg-teal-50 text-teal-800 border-teal-500'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <ArrowUpDown className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </button>
                );
              })()}

              {activePopover === 'sort' && (
                <div className="animate-popover-in fixed inset-x-4 mt-2 sm:inset-x-auto sm:absolute sm:left-0 sm:w-56 bg-surface rounded-[var(--radius-card)] border border-border shadow-lg p-2 z-50 space-y-1">
                  {ROOM_SORT_OPTIONS.map((option) => {
                    const selected = sortBy === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => {
                          setSortBy(option.value);
                          setCurrentPage(0);
                          setActivePopover(null);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium cursor-pointer ${
                          selected
                            ? 'bg-teal-50 text-teal-800 font-semibold'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span>{option.label}</span>
                        {selected && <Check className="w-4 h-4 text-teal-700 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {showResetButton && (
              <button
                type="button"
                onClick={handleResetFilters}
                title="Xóa bộ lọc"
                aria-label="Xóa bộ lọc"
                className="inline-flex items-center gap-1 h-8 sm:h-9 px-2 rounded-full text-[11px] sm:text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer whitespace-nowrap shrink-0"
              >
                <X className="w-3.5 h-3.5" />
                <span>Xóa</span>
              </button>
            )}
            </div>
          </div>
        </div>
      </section>

      {/* DANH SÁCH KẾT QUẢ TOÀN CHIỀU RỘNG */}
      <div className="max-w-[1440px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 flex-1 flex flex-col gap-5">

        {error ? (
          <ReconnectErrorState
            error={error}
            title="Không thể tải danh sách phòng trọ"
            onRetry={() => void refetch()}
          />
        ) : isLoading ? (
          <SkeletonList
            variant="cards"
            count={8}
            columnsClassName="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
          />
        ) : rooms.length > 0 ? (
          <div
            ref={searchGridRef}
            className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 transition-opacity duration-200 ${
              isFetching && !isFetchingNextPage ? 'opacity-70' : 'opacity-100'
            }`}
          >
            {rooms.map((room) => (
              <div key={room.maPhongTro} data-track-room-id={room.maPhongTro}>
                <RoomCard
                  room={room}
                  layout="vertical"
                  onSelect={(r) => trackSearchClick(r.maPhongTro)}
                />
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="Không tìm thấy phòng phù hợp"
            description="Hãy thử xóa bớt tiêu chí lọc hoặc chuyển sang chế độ bản đồ để quét phòng quanh khu vực bạn muốn."
            action={
              <>
                <AppButton variant="primary" size="md" onClick={handleResetFilters}>
                  Xóa bộ lọc
                </AppButton>
                <AppButton
                  variant="secondary"
                  size="md"
                  onClick={() => navigate('/search/map')}
                >
                  Tìm trên bản đồ
                </AppButton>
              </>
            }
          />
        )}

        {/* Cuộn liên tục (Infinite Scroll) — chỉ tải thêm khi cuộn gần cuối */}
        {rooms.length > 0 && (
          <div ref={loadMoreRef} className="pt-4 pb-2 flex flex-col items-center justify-center gap-2">
            {isFetchingNextPage ? (
              <div className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 py-2">
                <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
                <span>Đang tải thêm phòng…</span>
              </div>
            ) : hasNextPage ? (
              <button
                type="button"
                onClick={() => void fetchNextPage()}
                className="px-4 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer transition-colors"
              >
                Tải thêm phòng ({rooms.length} / {totalElements})
              </button>
            ) : (
              <span className="text-xs text-slate-400">
                Đã hiển thị tất cả {totalElements} phòng phù hợp
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
