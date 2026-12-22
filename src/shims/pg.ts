class Pool {
  query(): Promise<{ rows: unknown[] }> {
    return Promise.reject(new Error("Postgres is not available in the Worker. Use the D1 binding DB."));
  }
}

const pg = { Pool };
export default pg;
