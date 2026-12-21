// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { DataTable } from "../table";

const rows = Array.from({ length: 23 }, (_, i) => ({ id: i + 1, nama: `Rute ${i + 1}`, tahun: 2022 + (i % 3) }));
const cols = [{ key: "nama", label: "Nama" }];

describe("DataTable", () => {
  it("menampilkan 10 baris per halaman dan bisa pindah halaman", () => {
    render(<DataTable rows={rows} cols={cols} rowKey={(r) => r.id} search={(r) => r.nama} pageSize={10} />);
    expect(screen.getByText("1–10 dari 23")).toBeTruthy();
    expect(screen.queryByText("Rute 11")).toBeNull();
    fireEvent.click(screen.getByLabelText("Halaman berikutnya"));
    expect(screen.getByText("11–20 dari 23")).toBeTruthy();
    expect(screen.getByText("Rute 11")).toBeTruthy();
    // pencarian mengembalikan ke halaman pertama dan menyembunyikan navigasi bila cukup satu halaman
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Rute 2" } });
    expect(screen.queryByLabelText("Halaman berikutnya")).toBeNull();
  });

  it("baris total mengikuti filter", () => {
    render(
      <DataTable rows={rows} cols={cols} rowKey={(r) => r.id}
        filters={[{ label: "Tahun", options: [{ value: "2022", label: "2022" }, { value: "2023", label: "2023" }], test: (r, v) => String(r.tahun) === v }]}
        foot={(rs, all) => <tr><td>{all ? "Total" : "Total terpilih"} {rs.length}</td></tr>} />,
    );
    expect(screen.getByText("Total 23")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Tahun"), { target: { value: "2022" } });
    expect(screen.getByText("Total terpilih 8")).toBeTruthy();
  });
});
