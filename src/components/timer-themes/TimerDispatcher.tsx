import React from "react";
import { TimerThemeProps } from "./types";
import { TimerThemeId, useTimerTheme } from "@/lib/timer-themes";
import { CosmicHaloTimer } from "./CosmicHaloTimer";
import { SparkCoreTimer } from "./SparkCoreTimer";
import { ZenMonolithTimer } from "./ZenMonolithTimer";
import { TactileCockpitTimer } from "./TactileCockpitTimer";
import { ClassicSparkTimer } from "./ClassicSparkTimer";

export interface TimerDispatcherProps extends TimerThemeProps {
  themeOverride?: TimerThemeId;
}

export function TimerDispatcher(props: TimerDispatcherProps) {
  const { themeOverride, ...rest } = props;
  const { activeThemeId } = useTimerTheme();

  const currentTheme = themeOverride || activeThemeId;

  switch (currentTheme) {
    case "cosmic-halo":
      return <CosmicHaloTimer {...rest} />;
    case "spark-core":
      return <SparkCoreTimer {...rest} />;
    case "zen-monolith":
      return <ZenMonolithTimer {...rest} />;
    case "tactile-cockpit":
      return <TactileCockpitTimer {...rest} />;
    case "classic":
    default:
      return <ClassicSparkTimer {...rest} />;
  }
}
