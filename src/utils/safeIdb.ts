import {
  deleteDB,
  openDB as rawOpenDB,
  unwrap,
  wrap as rawWrap,
} from 'idb/build/index.js';

function silenceUnhandledTxDone<T>(tx: T): T {
  const maybeTx = tx as { done?: Promise<unknown> } | null | undefined;
  if (maybeTx && typeof maybeTx.done?.catch === 'function') {
    // Attach a no-op rejection handler on the cached `tx.done` promise.
    // Callers that explicitly `await tx.done` still observe the rejection,
    // while aborted Safari/WebKit IndexedDB transactions whose request rejects
    // before `await tx.done` is reached will not emit an unhandled rejection.
    maybeTx.done.catch(() => {});
  }
  return tx;
}

function wrapDbTransactions<T extends object>(db: T): T {
  return new Proxy(db, {
    get(target, prop, receiver) {
      const value = Reflect.get(target, prop, receiver);
      if (prop === 'transaction' && typeof value === 'function') {
        return function (this: unknown, ...args: unknown[]) {
          const tx = value.apply(target, args);
          return silenceUnhandledTxDone(tx);
        };
      }
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}

export function wrap<T>(value: T): unknown {
  const wrapped = rawWrap(value as never);
  return silenceUnhandledTxDone(wrapped);
}

export function openDB(
  name: string,
  version?: number,
  callbacks?: {
    upgrade?: (
      database: unknown,
      oldVersion: number,
      newVersion: number | null,
      transaction: unknown,
      event: IDBVersionChangeEvent,
    ) => void;
    blocked?: (
      currentVersion: number,
      blockedVersion: number | null,
      event: IDBVersionChangeEvent,
    ) => void;
    blocking?: (
      currentVersion: number,
      blockedVersion: number | null,
      event: IDBVersionChangeEvent,
    ) => void;
    terminated?: () => void;
  },
) {
  const safeCallbacks = callbacks
    ? {
        ...callbacks,
        upgrade: callbacks.upgrade
          ? (
              database: unknown,
              oldVersion: number,
              newVersion: number | null,
              transaction: unknown,
              event: IDBVersionChangeEvent,
            ) => {
              silenceUnhandledTxDone(transaction);
              return callbacks.upgrade!(
                database,
                oldVersion,
                newVersion,
                transaction,
                event,
              );
            }
          : undefined,
      }
    : undefined;

  return rawOpenDB(name, version, safeCallbacks as never).then((db) =>
    db && typeof db === 'object' ? wrapDbTransactions(db) : db,
  );
}

export { deleteDB, unwrap };
