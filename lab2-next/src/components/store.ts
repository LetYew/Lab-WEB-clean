'use client';
import { create } from 'zustand';
interface UiState {
  productPickerOpen: boolean;
  setProductPickerOpen: (open: boolean) => void;
  notice: string;
  announce: (notice: string) => void;
}
export const useCartUi = create<UiState>((set) => ({
  productPickerOpen: false,
  setProductPickerOpen: (productPickerOpen) => set({ productPickerOpen }),
  notice: '',
  announce: (notice) => set({ notice }),
}));
