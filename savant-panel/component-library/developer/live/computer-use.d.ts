export interface ComputerUseView {
  start(label?: string): void;
  setActivity(label: string): void;
  move(point: { x: number; y: number; click?: boolean }): Promise<boolean>;
  stop(): void;
  dispose(): void;
}
export function mountComputerUse(options: { container: HTMLElement; onStop?: (event: { reason: string }) => void }): ComputerUseView;
export const computerUseMotion: Readonly<{ travel: 220; arrival: 180; dwell: 120; press: 100; feedback: 520 }>;
