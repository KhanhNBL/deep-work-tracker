import { create } from 'zustand';
import type { RunningSession } from '@/features/focus/models/FocusSession';

type FocusState = {
  activeSession: RunningSession | null;
  setActiveSession: (s: RunningSession | null) => void;
};

export const useFocusStore = create<FocusState>()((set) => ({
  activeSession: null,
  setActiveSession: (activeSession) => set({ activeSession }),
}));
