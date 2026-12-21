"use client";

export function PrintButton({ label = "🖨 Imprimir planilla" }: { label?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="no-print" style={{ background: "#fff", color: "#3d0f30", border: "1px solid #cbd5e1", borderRadius: 10, padding: "0.5rem 0.9rem", fontWeight: 700, cursor: "pointer" }}>
      {label}
    </button>
  );
}
