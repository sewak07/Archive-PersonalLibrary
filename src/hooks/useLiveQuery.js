import { useEffect, useState } from "react";
import { liveQuery } from "dexie";

export function useLiveQuery(querier, deps = [], defaultValue = undefined) {
  const [state, setState] = useState({
    data: defaultValue,
    loading: true,
    error: null,
  });

  useEffect(() => {
    let active = true;
    const subscription = liveQuery(querier).subscribe({
      next(value) {
        if (active) {
          setState({ data: value, loading: false, error: null });
        }
      },
      error(err) {
        if (active) {
          setState((prev) => ({
            data: prev.data,
            loading: false,
            error: err,
          }));
        }
      },
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return state;
}
