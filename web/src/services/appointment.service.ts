import { axiosClient } from '@/api/axiosClient';
import type { PageResponse } from '@/types/api.types';
import type {
  AppointmentCancelRequest,
  AppointmentCreateRequest,
  AppointmentDecisionRequest,
  AppointmentResponse,
  BookedSlotsResponse,
  DepositStatusResponse,
} from '@/types/booking.types';

export const appointmentService = {
  getBookedSlots: async (maPhongTro: string, date: string): Promise<BookedSlotsResponse> => {
    return axiosClient.get<unknown, BookedSlotsResponse>('/api/appointments/booked-slots', {
      params: { maPhongTro, date },
    });
  },

  getMyAppointments: async (): Promise<AppointmentResponse[]> => {
    return axiosClient.get<unknown, AppointmentResponse[]>('/api/appointments/my-appointments');
  },

  getMyAppointmentsPaged: async (page = 0, size = 12): Promise<PageResponse<AppointmentResponse>> => {
    return axiosClient.get<unknown, PageResponse<AppointmentResponse>>('/api/appointments/my-appointments/paged', {
      params: { page, size },
    });
  },

  getDepositStatus: async (maDatLich: string): Promise<DepositStatusResponse> => {
    return axiosClient.get<unknown, DepositStatusResponse>(
      `/api/appointments/${maDatLich}/deposit-status`,
    );
  },

  simulateDeposit: async (maDatLich: string): Promise<void> => {
    await axiosClient.post(`/api/appointments/${maDatLich}/test-deposit`);
  },

  createAppointment: async (request: AppointmentCreateRequest): Promise<AppointmentResponse> => {
    return axiosClient.post<unknown, AppointmentResponse>('/api/appointments', request);
  },

  payDeposit: async (maDatLich: string): Promise<string> => {
    return axiosClient.post<unknown, string>(`/api/appointments/${maDatLich}/pay-deposit`);
  },

  confirmReceivedDeposit: async (maDatLich: string): Promise<AppointmentResponse> => {
    return axiosClient.patch<unknown, AppointmentResponse>(
      `/api/appointments/${maDatLich}/confirm-received-deposit`,
    );
  },

  submitCustomerDecision: async (
    maDatLich: string,
    dongY: boolean,
    liDoTuChoi?: string,
  ): Promise<AppointmentResponse> => {
    const body: AppointmentDecisionRequest = { dongY, liDoTuChoi };
    return axiosClient.patch<unknown, AppointmentResponse>(
      `/api/appointments/${maDatLich}/decision`,
      body,
    );
  },

  cancelAppointment: async (
    maDatLich: string,
    liDoHuy: string,
    bankInfo?: { tenNganHang?: string; soTaiKhoan?: string; tenChuTaiKhoan?: string }
  ): Promise<string> => {
    const body: AppointmentCancelRequest = {
      liDoHuy,
      tenNganHang: bankInfo?.tenNganHang,
      soTaiKhoan: bankInfo?.soTaiKhoan,
      tenChuTaiKhoan: bankInfo?.tenChuTaiKhoan,
    };
    return axiosClient.patch<unknown, string>(`/api/appointments/${maDatLich}/cancel`, body);
  },

  reportLandlordNoShow: async (maDatLich: string): Promise<string> => {
    return axiosClient.post<unknown, string>(`/api/appointments/${maDatLich}/report-landlord-noshow`);
  },
};

export default appointmentService;
