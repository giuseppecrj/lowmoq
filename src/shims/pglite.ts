export class PGlite {
  query(): Promise<{ rows: unknown[] }> {
    return Promise.reject(new Error("PGlite is not available in the Worker. Use the D1 binding DB."));
  }
  exec(): Promise<unknown> {
    return Promise.reject(new Error("PGlite is not available in the Worker. Use the D1 binding DB."));
  }
  transaction(): Promise<unknown> {
    return Promise.reject(new Error("PGlite is not available in the Worker. Use the D1 binding DB."));
  }
  close(): Promise<void> {
    return Promise.resolve();
  }
}
