import { jsx } from "react/jsx-runtime";
import { useEffect, useRef } from "react";
import { mountSavant } from "./index.js";
function SavantPanel({ provider, panelUrl, context, theme = "light", title, onEvent, onError, onReady, className }) {
  const container = useRef(null), mounted = useRef(null);
  const callbacks = useRef({ onEvent, onError, onReady });
  callbacks.current = { onEvent, onError, onReady };
  useEffect(() => {
    if (!container.current) return;
    const instance = mountSavant({
      container: container.current,
      provider,
      panelUrl,
      context,
      theme,
      title,
      onEvent: (event) => callbacks.current.onEvent?.(event),
      onError: (error) => callbacks.current.onError?.(error),
      onReady: () => callbacks.current.onReady?.()
    });
    mounted.current = instance;
    return () => {
      instance.dispose();
      if (mounted.current === instance) mounted.current = null;
    };
  }, [provider, panelUrl]);
  useEffect(() => {
    mounted.current?.setContext(context);
  }, [context]);
  useEffect(() => {
    mounted.current?.setTheme(theme);
  }, [theme]);
  return /* @__PURE__ */ jsx("div", { ref: container, className, style: { width: "100%", height: "100%", minWidth: 0 } });
}
export {
  SavantPanel
};
