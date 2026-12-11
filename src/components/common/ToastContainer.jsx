import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { useApp } from "../../context/appContextValue.js";

export default function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  return (
    <div
      className="pointer-events-none fixed right-4 bottom-4 z-[60] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon =
            toast.type === "success"
              ? CheckCircle2
              : toast.type === "error"
              ? AlertCircle
              : Info;
          const accent =
            toast.type === "success"
              ? "text-emerald-600 dark:text-emerald-400"
              : toast.type === "error"
              ? "text-red-600 dark:text-red-400"
              : "text-[#a65e3b] dark:text-[#c8764f]";

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.18 }}
              className="pointer-events-auto flex items-start gap-3 rounded-xl border border-[#eae6dd] bg-white p-3.5 shadow-lg dark:border-[#312e29] dark:bg-[#201e1b]"
            >
              <Icon size={18} className={`mt-0.5 shrink-0 ${accent}`} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[#26241f] dark:text-[#efeae2]">
                  {toast.title}
                </p>
                {toast.description && (
                  <p className="mt-0.5 text-xs text-[#68645c] dark:text-[#b5afa4]">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="rounded-md p-1 text-[#938e84] transition hover:bg-[#f3efe7] dark:hover:bg-[#292622]"
                aria-label="Dismiss notification"
              >
                <X size={15} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
