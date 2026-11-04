export function shouldShowSummary(id: string | null, seconds: number, autoStart: boolean, mode: string) {
 return Boolean(id) && seconds >= 600 && !(autoStart && mode === 'pomodoro');
}
