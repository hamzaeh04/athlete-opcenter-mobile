/**
 * Makes a gate that runs one task at a time: a call made while a task is running
 * gets that run's promise instead of starting another. The sync loop uses it.
 *
 * The task is registered as running BEFORE it can finish, and cleared by a
 * promise callback, never inline. An async function runs synchronously up to
 * its first await, so a task with nothing to do (an empty queue) finishes
 * before any inline "clear" would run: clearing first and registering second
 * leaves it marked as running forever and every later call returns the stale
 * promise. That bug stopped a fresh account's workouts from ever syncing.
 */
export function singleFlight<T>(): (task: () => Promise<T>) => Promise<T> {
  let running: Promise<T> | null = null;
  return (task) => {
    if (running) return running;
    const run = (async () => task())();
    running = run;
    const clear = () => {
      if (running === run) running = null;
    };
    run.then(clear, clear);
    return run;
  };
}
