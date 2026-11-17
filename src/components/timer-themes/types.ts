export type TimerThemeProps = {
  clockText: string;
  modeLabel: string;
  mode: "focus" | "break";
  timerType: "pomodoro" | "normal";
  round: number;
  totalRounds: number;
  running: boolean;
  progress: number; // 0 to 100
  subject: string;
  subjects?: string[];
  onPickSubject?: (s: string) => void;
  onSaveSubjects?: (list: string[]) => void;
  focusTask?: { id?: string; title: string } | null;
  toggleRun: () => void;
  runLabel: string;
  endAndSave: () => void;
  skipBreak: () => void;
  onAdjustTime?: (deltaSeconds: number) => void; // e.g. +300 for +5m, -300 for -5m
  ambient?: { kind: string; play: (k: any) => void };
  alerts?: { enabled: boolean; toggle: () => void };
  togglePip?: () => void;
  isPipActive?: boolean;
  enterFocus?: () => void;
  isPendingSave?: boolean;
  idlePaused?: boolean;
  onResumeIdle?: () => void;
  onFinishIdle?: () => void;
  hint?: string;
  isOwnerPreview?: boolean;
  sessionSeconds?: number;
};
