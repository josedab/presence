/**
 * Options for debounce function
 */
export interface DebounceOptions {
  /**
   * Invoke on the leading edge (default: false)
   */
  leading?: boolean;

  /**
   * Invoke on the trailing edge (default: true)
   */
  trailing?: boolean;

  /**
   * Maximum time to wait before forced invocation
   */
  maxWait?: number;
}

/**
 * Debounced function interface
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface DebouncedFunction<T extends (...args: any[]) => any> {
  (...args: Parameters<T>): void;
  cancel: () => void;
  flush: () => void;
  pending: () => boolean;
}

/**
 * Creates a debounced function that delays invoking `fn` until after `wait` milliseconds
 * have elapsed since the last time the debounced function was invoked
 *
 * @param fn - The function to debounce
 * @param wait - The number of milliseconds to delay
 * @param options - Debounce options
 * @returns Debounced function with cancel, flush, and pending methods
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function debounce<T extends (...args: any[]) => any>(
  fn: T,
  wait: number,
  options: DebounceOptions = {}
): DebouncedFunction<T> {
  const { leading = false, trailing = true, maxWait } = options;

  let lastArgs: Parameters<T> | null = null;
  let lastCallTime: number | undefined;
  let timerId: ReturnType<typeof setTimeout> | undefined;
  let maxTimerId: ReturnType<typeof setTimeout> | undefined;

  const hasMaxWait = maxWait !== undefined;

  function invokeFunc(_time: number): void {
    const args = lastArgs!;
    lastArgs = null;
    fn(...args);
  }

  function startTimer(pendingFunc: () => void, wait: number): void {
    cancelTimer();
    timerId = setTimeout(pendingFunc, wait);
  }

  function cancelTimer(): void {
    if (timerId !== undefined) {
      clearTimeout(timerId);
      timerId = undefined;
    }
  }

  function cancelMaxTimer(): void {
    if (maxTimerId !== undefined) {
      clearTimeout(maxTimerId);
      maxTimerId = undefined;
    }
  }

  function remainingWait(time: number): number {
    const timeSinceLastCall = time - (lastCallTime ?? 0);
    return Math.max(0, wait - timeSinceLastCall);
  }

  function trailingEdge(time: number): void {
    timerId = undefined;
    cancelMaxTimer();

    if (trailing && lastArgs !== null) {
      invokeFunc(time);
    } else {
      lastArgs = null;
    }
  }

  function timerExpired(): void {
    const time = Date.now();
    trailingEdge(time);
  }

  function maxWaitExpired(): void {
    const time = Date.now();
    if (lastArgs !== null) {
      invokeFunc(time);
      cancelTimer();
      if (trailing) {
        startTimer(timerExpired, wait);
      }
    }
  }

  function leadingEdge(time: number): void {
    if (hasMaxWait) {
      cancelMaxTimer();
      maxTimerId = setTimeout(maxWaitExpired, maxWait);
    }

    if (leading) {
      invokeFunc(time);
    }
  }

  function debounced(...args: Parameters<T>): void {
    const time = Date.now();
    const isLeading = lastCallTime === undefined;

    lastArgs = args;
    lastCallTime = time;

    if (isLeading) {
      leadingEdge(time);
      if (!leading) {
        startTimer(timerExpired, wait);
      }
      return;
    }

    startTimer(timerExpired, remainingWait(time));
  }

  debounced.cancel = function cancel(): void {
    cancelTimer();
    cancelMaxTimer();
    lastArgs = null;
    lastCallTime = undefined;
  };

  debounced.flush = function flush(): void {
    if (timerId !== undefined || maxTimerId !== undefined) {
      trailingEdge(Date.now());
    }
  };

  debounced.pending = function pending(): boolean {
    return timerId !== undefined;
  };

  return debounced as DebouncedFunction<T>;
}
