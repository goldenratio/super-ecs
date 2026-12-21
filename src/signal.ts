export type SignalListener<T> = (value: T) => void;

export type SignalDisposeCallback = () => void;

export class Signal<T> {
  private readonly _listeners: SignalListener<T>[] = [];

  add(listener: SignalListener<T>): SignalDisposeCallback {
    this._listeners.push(listener);
    let disposed = false;
    return () => {
      if (!disposed) {
        disposed = true;
        this.remove(listener);
      }
    };
  }

  remove(listener: SignalListener<T>): boolean {
    const listeners = this._listeners;
    for (let i = 0, length = listeners.length; i < length; i++) {
      if (listeners[i] === listener) {
        listeners.splice(i, 1);
        return true;
      }
    }
    return false;
  }

  dispatch(value: T): void {
    const listeners = this._listeners;
    for (let i = 0, length = listeners.length; i < length; i++) {
      const listener = listeners[i];
      if (listener) {
        listener(value);
      }
    }
  }
}
