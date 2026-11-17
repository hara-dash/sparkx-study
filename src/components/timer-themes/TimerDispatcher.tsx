import React from "react";
import { TimerThemeProps } from "./types";
import { TimerThemeId, useTimerTheme } from "@/lib/timer-themes";
import { NeonEclipseTimer } from "./NeonEclipseTimer";
import { CleanChronoTimer } from "./CleanChronoTimer";
import { FrostedAuraTimer } from "./FrostedAuraTimer";
import { ClassicSparkTimer } from "./ClassicSparkTimer";

export interface TimerDispatcherProps extends TimerThemeProps {
  themeOverride?: TimerThemeId;
}

export function TimerDispatcher(props: TimerDispatcherProps) {
  const { themeOverride, ...rest } = props;
  const { activeThemeId } = useTimerTheme();

  const currentTheme = themeOverride || activeThemeId;

  switch (currentTheme) {
    case "neon-eclipse":
      return <NeonEclipseTimer {...rest} />;
    case "clean-chrono":
      return <CleanChronoTimer {...rest} />;
    case "frosted-aura":
      return <FrostedAuraTimer {...rest} />;
    case "classic":
    default:
      return <ClassicSparkTimer {...rest} />;
  }
}
