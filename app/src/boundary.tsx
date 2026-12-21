import { Component, type ReactNode } from "react";

/* Menangkap error tampilan supaya halaman tidak menjadi putih kosong.
   Error karena file lama setelah deploy baru (chunk hilang) dimuat ulang otomatis sekali. */
const CHUNK = /dynamically imported module|Importing a module script failed|ChunkLoadError|Loading chunk/i;

export class Boundary extends Component<{ children: ReactNode; resetKey?: string }, { err: Error | null }> {
  state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) {
    return { err };
  }
  componentDidCatch(err: Error) {
    if (CHUNK.test(err.message)) {
      try {
        if (sessionStorage.getItem("lk_reloaded") !== "1") {
          sessionStorage.setItem("lk_reloaded", "1");
          window.location.reload();
        }
      } catch {
        /* diabaikan */
      }
    }
  }
  componentDidUpdate(prev: { resetKey?: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.err) this.setState({ err: null });
  }
  render() {
    const { err } = this.state;
    if (!err) return this.props.children;
    return (
      <div className="panel" role="alert" style={{ gap: 12 }}>
        <div className="bracket">[ Terjadi kesalahan ]</div>
        <h3 className="display" style={{ fontSize: 24, margin: 0 }}>Halaman ini gagal dimuat</h3>
        <p style={{ margin: 0, color: "var(--text-2)" }}>Coba muat ulang. Kalau masih terjadi, kirim pesan di bawah ini ke pengembang.</p>
        <code className="code" style={{ fontSize: 12, wordBreak: "break-word" }}>{err.message}</code>
        <div><button className="btn sm" onClick={() => window.location.reload()}>Muat ulang</button></div>
      </div>
    );
  }
}
