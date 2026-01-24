/**
 * Options for throttle function
 */
export interface ThrottleOptions {
  /**
   * Invoke on the leading edge (default: true)
   */
  leading?: boolean;

  /**
   * Invoke on the trailing edge (default: true)
   */
  trailing?: boolean;
}

/**
 * Throttled function interface
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface ThrottledFunction<T extends (...args: any[]) => any> {
  (...args: Parameters<T>): void;
  cancel: () => void;
  flush: () => void;
}

/**
 * Creates a throttled function that only invokes `fn` at most once per `wait` milliseconds
 *
 * @param fn - The function to throttle
 * @param wait - The number of milliseconds to wait between invocations
 * @param options - Throttle options
 * @returns Throttled function with cancel and flush methods
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function throttle<T extends (...args: any[]) => any>(
  fn: T,
  wait: number,
  options: ThrottleOptions = {}
): ThrottledFunction<T> {
  const { leading = true, trailing = true } = options;

  let lastArgs: Parameters<T> | null = null;
  let lastCallTime: number | undefined;
  let lastInvokeTime = 0;
  let timerId: ReturnType<typeof setTimeout> | undefined;

  function invokeFunc(time: number): void {
    const args = lastArgs!;
    lastArgs = null;
    lastInvokeTime = time;
    fn(...args);
  }

  function startTimer(pendingFunc: () => void, wait: number): void {
    timerId = setTimeout(pendingFunc, wait);
  }

  function cancelTimer(): void {
    if (timerId !== undefined) {
      clearTimeout(timerId);
      timerId = undefined;
    }
  }

  function remainingWait(time: number): number {
    const timeSinceLastCall = time - (lastCallTime ?? 0);
    const timeSinceLastInvoke = time - lastInvokeTime;
    const timeWaiting = wait - timeSinceLastCall;

    return Math.max(0, Math.min(timeWaiting, wait - timeSinceLastInvoke));
  }

  function shouldInvoke(time: number): boolean {
    const timeSinceLastCall = time - (lastCallTime ?? 0);
    const timeSinceLastInvoke = time - lastInvokeTime;

    return (
      lastCallTime === undefined ||
      timeSinceLastCall >= wait ||
      timeSinceLastCall < 0 ||
      timeSinceLastInvoke >= wait
    );
  }

  function trailingEdge(time: number): void {
    timerId = undefined;

    if (trailing && lastArgs !== null) {
      invokeFunc(time);
    } else {
      lastArgs = null;
    }
  }

  function timerExpired(): void {
    const time = Date.now();
    if (shouldInvoke(time)) {
      trailingEdge(time);
    } else {
      startTimer(timerExpired, remainingWait(time));
    }
  }

  function leadingEdge(time: number): void {
    lastInvokeTime = time;
    startTimer(timerExpired, wait);

    if (leading) {
      invokeFunc(time);
    }
  }

  function throttled(...args: Parameters<T>): void {
    const time = Date.now();
    const isInvoking = shouldInvoke(time);

    lastArgs = args;
    lastCallTime = time;

    if (isInvoking) {
      if (timerId === undefined) {
        leadingEdge(time);
        return;
      }
      if (trailing) {
        return;
      }
    }
    if (timerId === undefined) {
      startTimer(timerExpired, remainingWait(time));
    }
  }

  throttled.cancel = function cancel(): void {
    cancelTimer();
    lastInvokeTime = 0;
    lastArgs = null;
    lastCallTime = undefined;
  };

  throttled.flush = function flush(): void {
    if (timerId !== undefined) {
      trailingEdge(Date.now());
    }
  };

  return throttled as ThrottledFunction<T>;
}
