import type { ReactElement } from 'react';
import type { MountOptions } from './index.js';
export type SavantPanelProps = Omit<MountOptions, 'container' | 'window'> & { className?: string };
export function SavantPanel(props: SavantPanelProps): ReactElement;
