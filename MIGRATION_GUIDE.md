# Migrating from RxJS to signals

`super-ecs` now uses built-in signals and has no runtime or peer dependencies.
You can use signals directly or keep RxJS operators through an adapter in your
application.

## Use signals directly

| Previous API | Signal API |
| --- | --- |
| `entity.componentAdded$` | `entity.componentAdded` |
| `entity.componentRemoved$` | `entity.componentRemoved` |
| `world.entityAdded$(components)` | `world.entityAdded(components)` |
| `world.entityRemoved$(components)` | `world.entityRemoved(components)` |
| `observable.subscribe(listener)` | `signal.add(listener)` |
| `subscription.unsubscribe()` | Call the cleanup function returned by `add` |

```ts
const cleanup = world.entityAdded([Position]).add(entity => {
  console.log(entity.id);
});

// When your system is removed or no longer needs notifications:
cleanup();
```

Signals dispatch synchronously, do not replay events, and do not have completion
or error channels. Adding the same listener twice registers it twice.

## Keep RxJS operators with an application adapter

If your application still needs RxJS, install it in the application:

```sh
npm install rxjs
```

Add this adapter to your application, for example as `signal-to-observable.ts`:

```ts
import { Observable } from 'rxjs';
import type { Signal } from 'super-ecs';

export function toObservable<T>(signal: Signal<T>): Observable<T> {
  return new Observable<T>(subscriber => {
    const cleanup = signal.add(value => {
      if (!subscriber.closed) subscriber.next(value);
    });

    return () => {
      // https://developer.mozilla.org/en-US/docs/Web/API/Window/queueMicrotask
      queueMicrotask(cleanup);
    };
  });
}
```

Each subscription adds its own signal listener. Unsubscribing stops delivery to
that subscriber immediately; the adapter removes its listener in a microtask.
This delay matters because signals iterate a live array: removing a listener
during dispatch can shift indices and skip another listener. Operators such as
`take(1)` unsubscribe during dispatch, so returning `cleanup` directly would
introduce that problem. The adapter keeps event delivery synchronous and only
defers listener removal. It adds no dependency to `super-ecs` itself.

### Take one event

```ts
import { take } from 'rxjs';
import { toObservable } from './signal-to-observable.js';

toObservable(world.entityAdded([Position]))
  .pipe(take(1))
  .subscribe(entity => {
    console.log('First matching entity:', entity.id);
  });
```

### Filter, transform, and stop on teardown

```ts
import { Subject, filter, map, takeUntil } from 'rxjs';
import { toObservable } from './signal-to-observable.js';

const destroy$ = new Subject<void>();

toObservable(world.entityAdded([Position]))
  .pipe(
    filter(entity => entity.hasComponent(Velocity)),
    map(entity => entity.id),
    takeUntil(destroy$),
  )
  .subscribe(id => console.log('Moving entity:', id));

// When the system is removed:
destroy$.next();
destroy$.complete();
```

The examples assume `world`, `Position`, and `Velocity` are defined in your app,
with component names represented by symbols. Other RxJS operators work through
the same adapter. The source does not complete automatically when an entity or
system leaves a world; manage subscription lifetimes explicitly.

See the RxJS documentation for
[Observable](https://rxjs.dev/api/index/class/Observable) and
[take](https://rxjs.dev/api/operators/take).
