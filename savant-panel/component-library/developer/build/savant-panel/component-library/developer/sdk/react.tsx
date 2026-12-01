import { useEffect, useRef } from 'react';
import { mountSavant, type MountOptions, type SavantMount } from './index.js';
export type SavantPanelProps = Omit<MountOptions, 'container' | 'window'> & { className?: string };
/** Keep provider stable (module scope or useMemo). Changing it remounts the UI. */
export function SavantPanel({ provider, panelUrl, context, theme = 'light', title, onEvent, onError, onReady, className }: SavantPanelProps) {
  const container = useRef<HTMLDivElement>(null), mounted = useRef<SavantMount | null>(null);
  const callbacks = useRef({onEvent, onError, onReady}); callbacks.current = {onEvent, onError, onReady};
  useEffect(() => {
    if (!container.current) return;
    const instance = mountSavant({container: container.current, provider, panelUrl, context, theme, title,
      onEvent: event => callbacks.current.onEvent?.(event), onError: error => callbacks.current.onError?.(error), onReady: () => callbacks.current.onReady?.()});
    mounted.current = instance;
    return () => { instance.dispose(); if (mounted.current === instance) mounted.current = null; };
    // Context/theme updates below must not remount a conversation.
  }, [provider, panelUrl]);
  useEffect(() => { mounted.current?.setContext(context); }, [context]);
  useEffect(() => { mounted.current?.setTheme(theme); }, [theme]);
  return <div ref={container} className={className} style={{width:'100%',height:'100%',minWidth:0}} />;
}
