import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { ApiError, isRetryable } from '../api/client';
import { readJson, writeJson } from './storage';
import { singleFlight } from './singleFlight';

type Op<T> = { kind: 'put'; item: T } | { kind: 'delete'; id: string };

export interface SyncedList<T extends { id: string }> {
  items: T[];
  /** Changes not sent yet (offline). */
  pending: number;
  /** The first load from the server (or the phone) hasn't finished. */
  loading: boolean;
  /** The server couldn't be reached on the last try. */
  offline: boolean;
  /** The server refused a change (it was not saved): its reason, until dismissed. */
  rejected: string | null;
  clearRejected: () => void;
  upsert: (item: T) => void;
  upsertMany: (items: T[]) => void;
  remove: (id: string) => void;
  /** Reloads from the server (after sending what's queued). */
  refresh: () => Promise<void>;
}

/**
 * A list the athlete owns (calendar events, sport metrics): kept on the phone
 * per account, changed at once on screen, and sent to the server in order —
 * later if offline. The server's copy replaces the list after each refresh.
 * The ids are made on the phone, so a save sent twice is the same item.
 */
export function useSyncedList<T extends { id: string }>({
  name,
  userId,
  ready,
  fetchAll,
  put,
  remove: removeOne,
  sort,
}: {
  /** Storage key prefix, e.g. "calendar". */
  name: string;
  userId: string | null;
  /** Signed in and onboarded: the API can be called. */
  ready: boolean;
  fetchAll: () => Promise<T[]>;
  put: (item: T) => Promise<unknown>;
  remove: (id: string) => Promise<unknown>;
  sort?: (a: T, b: T) => number;
}): SyncedList<T> {
  const [items, setItems] = useState<T[]>([]);
  const [pending, setPending] = useState(0);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [rejected, setRejected] = useState<string | null>(null);
  const itemsRef = useRef<T[]>([]);
  const outbox = useRef<Op<T>[]>([]);
  const owner = useRef<string | null>(null);
  const [gate] = useState(() => singleFlight<void>());
  // The latest callbacks, without re-subscribing effects on every render.
  const api = useRef({ fetchAll, put, removeOne });
  useEffect(() => {
    api.current = { fetchAll, put, removeOne };
  });

  // Another account (or signed out): clear the previous athlete's list from the screen.
  const shown = ready ? userId : null;
  const [shownFor, setShownFor] = useState(shown);
  if (shownFor !== shown) {
    setShownFor(shown);
    setItems([]);
    setPending(0);
    setLoading(true);
  }

  const keys = useCallback((user: string) => ({ items: `${name}.items.${user}`, outbox: `${name}.outbox.${user}` }), [name]);

  const apply = useCallback(
    (next: T[]) => {
      const sorted = sort ? [...next].sort(sort) : next;
      itemsRef.current = sorted;
      setItems(sorted);
    },
    [sort],
  );

  const persist = useCallback(() => {
    const user = owner.current;
    if (!user) return Promise.resolve();
    const k = keys(user);
    setPending(outbox.current.length);
    return Promise.all([writeJson(k.items, itemsRef.current), writeJson(k.outbox, outbox.current)]).then(() => undefined);
  }, [keys]);

  /** Sends queued changes in order; stops at the first one the server can't take yet. */
  const send = useCallback(async () => {
    while (outbox.current.length && owner.current) {
      const op = outbox.current[0];
      try {
        if (op.kind === 'put') await api.current.put(op.item);
        else await api.current.removeOne(op.id);
      } catch (error) {
        // No connection, signed out, busy or a server error: keep it for later.
        if (isRetryable(error)) {
          setOffline(error instanceof ApiError && error.status === 0);
          throw error;
        }
        // The server refused it: drop it (it would block the queue), and say so.
        const refused = error as ApiError;
        setRejected(`${refused.message} (${refused.status})`);
      }
      outbox.current = outbox.current.slice(1);
      await persist();
    }
    setOffline(false);
  }, [persist]);

  const refresh = useCallback(
    () =>
      gate(async () => {
        if (!owner.current) return;
        const user = owner.current;
        try {
          await send();
          const fresh = await api.current.fetchAll();
          if (owner.current !== user) return;
          // Anything changed meanwhile is still queued: show it on top of the server's list.
          let merged = fresh;
          for (const op of outbox.current) {
            merged =
              op.kind === 'put'
                ? [...merged.filter((i) => i.id !== op.item.id), op.item]
                : merged.filter((i) => i.id !== op.id);
          }
          apply(merged);
          setOffline(false);
          await persist();
          // Changed while this ran: send that too (a change made now waits for this run to finish).
          if (outbox.current.length) await send();
        } catch {
          // Offline: keep showing what's on the phone.
        } finally {
          setLoading(false);
        }
      }),
    [gate, send, apply, persist],
  );

  // Another account (or signed out): load that athlete's list from the phone, then the server.
  useEffect(() => {
    let active = true;
    owner.current = ready ? userId : null;
    outbox.current = [];
    itemsRef.current = [];
    if (!ready || !userId) return;
    const k = keys(userId);
    (async () => {
      const [saved, queued] = await Promise.all([readJson<T[]>(k.items, []), readJson<Op<T>[]>(k.outbox, [])]);
      if (!active) return;
      outbox.current = queued;
      setPending(queued.length);
      apply(saved);
      if (saved.length) setLoading(false);
      await refresh();
    })();
    return () => {
      active = false;
    };
  }, [ready, userId, keys, apply, refresh]);

  // Back in the app: send what's queued and pick up changes from other devices.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => state === 'active' && refresh());
    return () => sub.remove();
  }, [refresh]);

  const queue = useCallback(
    (ops: Op<T>[], next: T[]) => {
      apply(next);
      outbox.current = [...outbox.current, ...ops];
      persist().then(() => gate(send).catch(() => undefined));
    },
    [apply, persist, gate, send],
  );

  const upsert = useCallback(
    (item: T) => queue([{ kind: 'put', item }], [...itemsRef.current.filter((i) => i.id !== item.id), item]),
    [queue],
  );
  const upsertMany = useCallback(
    (list: T[]) => {
      const ids = new Set(list.map((i) => i.id));
      queue(
        list.map((item) => ({ kind: 'put', item })),
        [...itemsRef.current.filter((i) => !ids.has(i.id)), ...list],
      );
    },
    [queue],
  );
  const remove = useCallback(
    (id: string) => queue([{ kind: 'delete', id }], itemsRef.current.filter((i) => i.id !== id)),
    [queue],
  );

  const clearRejected = useCallback(() => setRejected(null), []);

  return { items, pending, loading, offline, rejected, clearRejected, upsert, upsertMany, remove, refresh };
}

/** An id made on the phone, accepted by the API (6–64 letters, digits, - or _). */
export function newItemId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
