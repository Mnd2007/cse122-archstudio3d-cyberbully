// Quản lý vòng đời event listener + timer + observer, chống rò rỉ bộ nhớ.
// Mọi addEventListener mới trong dự án nên đi qua scope để tự dọn dẹp khi rời trang.

export function createScope(name = 'scope') {
  const controller = new AbortController();
  const disposers = [];
  let disposed = false;

  const guard = () => {
    if (disposed) throw new Error(`Scope "${name}" đã được dispose.`);
    return controller.signal;
  };

  const scope = {
    name,
    get signal() {
      return guard();
    },
    get disposed() {
      return disposed;
    },
    on(target, type, handler, options = {}) {
      target?.addEventListener(type, handler, { ...options, signal: guard() });
      return () => target?.removeEventListener(type, handler);
    },
    // Delegate ở cấp container: một listener duy nhất cho cả danh sách render lại.
    delegate(target, type, selector, handler) {
      return scope.on(target, type, (event) => {
        const match = event.target instanceof Element ? event.target.closest(selector) : null;
        if (match && target.contains(match)) handler(event, match);
      });
    },
    later(callback, delay) {
      const id = window.setTimeout(() => {
        timers.delete(id);
        if (!disposed) callback();
      }, delay);
      timers.add(id);
      return id;
    },
    every(callback, interval) {
      const id = window.setInterval(() => {
        if (!disposed) callback();
      }, interval);
      timers.add(id);
      return id;
    },
    clear(id) {
      window.clearTimeout(id);
      window.clearInterval(id);
      timers.delete(id);
    },
    frame(callback) {
      let handle = window.requestAnimationFrame((time) => {
        frames.delete(handle);
        if (!disposed) callback(time);
      });
      frames.add(handle);
      return () => {
        window.cancelAnimationFrame(handle);
        frames.delete(handle);
      };
    },
    /** rAF-throttle cho hot path (pointermove, resize): nhiều event chỉ vẽ 1 lần/frame. */
    throttleFrame(callback) {
      let queued = false;
      let lastArgs = null;
      return (...args) => {
        lastArgs = args;
        if (queued || disposed) return;
        queued = true;
        scope.frame(() => {
          queued = false;
          if (!disposed) callback(...(lastArgs || []));
        });
      };
    },
    observe(observer) {
      disposers.push(() => observer?.disconnect?.());
      return observer;
    },
    onDispose(fn) {
      disposers.push(fn);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      controller.abort();
      timers.forEach((id) => {
        window.clearTimeout(id);
        window.clearInterval(id);
      });
      timers.clear();
      frames.forEach((handle) => window.cancelAnimationFrame(handle));
      frames.clear();
      disposers.splice(0).forEach((fn) => {
        try {
          fn();
        } catch (error) {
          console.error(`[${name}] dispose error:`, error);
        }
      });
    }
  };

  const timers = new Set();
  const frames = new Set();

  return scope;
}

/** Scope tự hủy theo trang: dùng cho listener toàn window/document. */
export function createPageScope(name = 'page') {
  const scope = createScope(name);
  window.addEventListener('pagehide', () => scope.dispose(), { once: true });
  return scope;
}
