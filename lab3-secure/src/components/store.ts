'use client';
import { create } from 'zustand';
interface UiState {
  productPickerOpen: boolean;
  setProductPickerOpen: (open: boolean) => void;
  notice: string;
  failed: boolean;
  sequence: number;
  announce: (notice: string, failed?: boolean) => void;
}
export const useCartUi = create<UiState>((set) => ({
  productPickerOpen: false,
  setProductPickerOpen: (productPickerOpen) => set({ productPickerOpen }),
  notice: '',
  failed: false,
  sequence: 0,
  announce: (notice, failed = false) =>
    set((state) => ({ notice, failed, sequence: state.sequence + 1 })),
}));
