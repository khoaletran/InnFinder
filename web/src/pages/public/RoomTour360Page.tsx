import React from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import { MapJourneyLoader } from '@/components/common/MapJourneyLoader';
import { VirtualTour360Viewer } from '@/components/tour360/VirtualTour360Viewer';
import { tour360Service } from '@/services/tour360.service';

export const RoomTour360Page: React.FC = () => {
  const { tourId } = useParams<{ tourId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const apiBase = searchParams.get('apiBase') || undefined;

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  const {
    data: tour,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['tour-360', 'public', tourId, apiBase],
    queryFn: () => tour360Service.getTourById(tourId || '', apiBase),
    enabled: Boolean(tourId),
    retry: 1,
  });

  if (isLoading) {
    return (
      <div className="h-screen w-screen bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="rounded-3xl bg-white/95 border border-slate-200 shadow-2xl px-6 py-5">
          <MapJourneyLoader message="Đang tải không gian Tour 360°…" />
        </div>
      </div>
    );
  }

  if (isError || !tour || tour.nodes.length === 0) {
    const errText =
      error instanceof Error ? error.message : 'Không tìm thấy Tour 360° hợp lệ';
    return (
      <div className="h-screen w-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center gap-3">
        <AlertCircle className="w-10 h-10 text-amber-400" />
        <p className="text-sm font-semibold max-w-md">{errText}</p>
        <button
          type="button"
          onClick={handleBack}
          className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Quay lại</span>
        </button>
      </div>
    );
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-950">
      <button
        type="button"
        onClick={handleBack}
        className="absolute top-4 left-4 z-50 inline-flex items-center gap-1.5 rounded-full bg-slate-900/80 hover:bg-slate-900 border border-white/15 backdrop-blur-md px-3.5 py-2 text-xs font-semibold text-white shadow-lg transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Quay lại</span>
      </button>
      <VirtualTour360Viewer nodes={tour.nodes} startNodeId={tour.startNodeId} />
    </div>
  );
};
