import { useState } from "react";
import { generarFacturas } from "./GeneradorFacturas";

const $ = (n) => `$${Number(n || 0).toFixed(2)}`;

export default function Dashboard() {
  const [cantidad, setCantidad] = useState(25);
  const [facturas, setFacturas] = useState(() => generarFacturas(25));
  const [texto, setTexto] = useState("");
  const [estado, setEstado] = useState("");
  const [idElegido, setIdElegido] = useState(null);

  // Filtrado general
  const visibles = facturas.filter(
    (f) =>
      `${f.DocumentNo} ${f.C_BPartner_ID.identifier} ${f.DateInvoiced}`
        .toLowerCase()
        .includes(texto.toLowerCase()) &&
      (!estado || f.DocStatus.id === estado)
  );

  const elegida = facturas.find((f) => f.id === idElegido);

  // Métricas sobre facturas completadas (CO) visibles
  const completas = visibles.filter((f) => f.DocStatus.id === "CO");
  const totalVendido = completas.reduce((s, f) => s + f.GrandTotal, 0);
  const ticketPromedio = completas.length > 0 ? totalVendido / completas.length : 0;
  const porCobrar = completas
    .filter((f) => !f.IsPaid)
    .reduce((s, f) => s + f.GrandTotal, 0);

  // Datos para Gráfica 1: Ventas por Fecha (completadas)
  const ventasPorFechaMap = {};
  completas.forEach((f) => {
    ventasPorFechaMap[f.DateInvoiced] = (ventasPorFechaMap[f.DateInvoiced] || 0) + f.GrandTotal;
  });
  const serieFechas = Object.entries(ventasPorFechaMap).sort((a, b) => a[0].localeCompare(b[0]));
  const maxVentaDia = Math.max(...serieFechas.map(([, v]) => v), 1);

  // Datos para Gráfica 2: Distribución por Estado (todas las visibles)
  const conteoEstados = {
    CO: { label: "Completadas", count: 0, color: "#059669" },
    DR: { label: "Borrador", count: 0, color: "#d97706" },
    VO: { label: "Anuladas", count: 0, color: "#dc2626" },
  };
  visibles.forEach((f) => {
    if (conteoEstados[f.DocStatus.id]) conteoEstados[f.DocStatus.id].count += 1;
  });
  const totalEstados = visibles.length || 1;

  // Datos para Gráfica 3: Ranking de Productos (completadas)
  const productos = {};
  completas.forEach((f) =>
    f.C_InvoiceLine.forEach((l) => {
      const nombre = l.M_Product_ID.identifier;
      productos[nombre] ??= { qty: 0, total: 0 };
      productos[nombre].qty += l.QtyInvoiced;
      productos[nombre].total += l.LineNetAmt;
    })
  );
  const ranking = Object.entries(productos).sort((a, b) => b[1].total - a[1].total);
  const maxProductoTotal = ranking.length > 0 ? ranking[0][1].total : 1;

  const generar = () => {
    setFacturas(generarFacturas(Math.min(500, Math.max(1, Number(cantidad) || 1))));
    setIdElegido(null);
  };

  // Cálculo de arcos para el gráfico de anillo (Donut SVG)
  const radio = 54;
  const circunferencia = 2 * Math.PI * radio;
  let acumuladoPct = 0;

  return (
    <div style={{ maxWidth: 1280, margin: "0 auto", display: "flex", flexDirection: "column", gap: 20 }}>
      {/* BARRA DE CONTROLES Y FILTROS */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2>Dashboard Analítico ERP (c_invoice)</h2>
            <span className="muted small">Indicadores comerciales, evolución diaria y ranking de productos</span>
          </div>

          <div className="btn-group" style={{ alignItems: "center" }}>
            <input
              type="number"
              min="1"
              max="500"
              value={cantidad}
              aria-label="Cantidad"
              onChange={(e) => setCantidad(e.target.value)}
              style={{ width: 85 }}
            />
            <button className="btn-primary" onClick={generar}>
              Generar Lote
            </button>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <input
            style={{ flex: 1, minWidth: 240 }}
            placeholder="Buscar por número de factura, cliente o fecha (2026-12-...)..."
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
          <select
            value={estado}
            onChange={(e) => setEstado(e.target.value)}
            aria-label="Estado"
            style={{
              padding: "8px 12px",
              borderRadius: 6,
              border: "1px solid var(--border)",
              background: "#fff",
              color: "var(--text)",
              fontSize: "0.9rem",
            }}
          >
            <option value="">Todos los estados ({facturas.length})</option>
            <option value="CO">Completadas (CO)</option>
            <option value="DR">Borrador (DR)</option>
            <option value="VO">Anuladas (VO)</option>
          </select>
        </div>
      </section>

      {/* TARJETAS KPI */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 16,
        }}
      >
        <div className="card" style={{ gap: 6 }}>
          <span className="muted small">VENDIDO (COMPLETADAS + IVA)</span>
          <strong style={{ fontSize: "1.65rem", color: "#059669" }}>{$(totalVendido)}</strong>
          <span className="muted small">{completas.length} facturas completadas</span>
        </div>

        <div className="card" style={{ gap: 6 }}>
          <span className="muted small">TICKET PROMEDIO</span>
          <strong style={{ fontSize: "1.65rem", color: "#2563eb" }}>{$(ticketPromedio)}</strong>
          <span className="muted small">Por factura autorizada</span>
        </div>

        <div className="card" style={{ gap: 6 }}>
          <span className="muted small">SALDO PENDIENTE DE COBRO</span>
          <strong style={{ fontSize: "1.65rem", color: "#d97706" }}>{$(porCobrar)}</strong>
          <span className="muted small">Facturas CO sin pagar</span>
        </div>

        <div className="card" style={{ gap: 6 }}>
          <span className="muted small">DOCUMENTOS FILTRADOS</span>
          <strong style={{ fontSize: "1.65rem", color: "#0f172a" }}>{visibles.length}</strong>
          <span className="muted small">De {facturas.length} registros en lote</span>
        </div>
      </div>

      {/* FILA DE GRÁFICAS: BARRAS DIARIAS + DONUT DE ESTADOS */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: 20,
        }}
      >
        {/* GRÁFICA 1: EVOLUCIÓN DIARIA DE VENTAS */}
        <section className="card">
          <div className="card-header">
            <h2>Ventas Diarias (Facturas Completadas)</h2>
            <span className="muted small">{serieFechas.length} días con actividad</span>
          </div>

          {serieFechas.length === 0 ? (
            <p className="center muted" style={{ padding: 30 }}>No hay ventas completadas para graficar.</p>
          ) : (
            <div
              style={{
                display: "flex",
                alignItems: "flex-end",
                gap: 8,
                height: 210,
                paddingTop: 24,
                paddingBottom: 8,
                overflowX: "auto",
                borderBottom: "1px solid var(--border)",
              }}
            >
              {serieFechas.map(([fecha, monto]) => {
                const alturaPct = Math.max(8, Math.round((monto / maxVentaDia) * 100));
                return (
                  <div
                    key={fecha}
                    title={`${fecha}: ${$(monto)}`}
                    style={{
                      flex: "1 0 36px",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      height: "100%",
                      justifyContent: "flex-end",
                      gap: 6,
                    }}
                  >
                    <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "#1e40af" }}>
                      ${Math.round(monto)}
                    </span>
                    <div
                      style={{
                        width: "75%",
                        maxWidth: 34,
                        height: `${alturaPct}%`,
                        background: "linear-gradient(180deg, #3b82f6 0%, #1d4ed8 100%)",
                        borderRadius: "6px 6px 0 0",
                        transition: "height 0.25s ease",
                      }}
                    />
                    <span className="muted" style={{ fontSize: "0.72rem" }}>
                      {fecha.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* GRÁFICA 2: DISTRIBUCIÓN POR ESTADO (DONUT CHART) */}
        <section className="card">
          <div className="card-header">
            <h2>Distribución por Estado</h2>
            <span className="muted small">Total: {visibles.length} docs</span>
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-around", flexWrap: "wrap", gap: 20, flex: 1 }}>
            <svg width="150" height="150" viewBox="0 0 150 150">
              <circle cx="75" cy="75" r={radio} fill="none" stroke="#e2e8f0" strokeWidth="18" />
              {Object.entries(conteoEstados).map(([key, info]) => {
                const pct = info.count / totalEstados;
                const dash = pct * circunferencia;
                const offset = -acumuladoPct * circunferencia;
                acumuladoPct += pct;
                if (info.count === 0) return null;
                return (
                  <circle
                    key={key}
                    cx="75"
                    cy="75"
                    r={radio}
                    fill="none"
                    stroke={info.color}
                    strokeWidth="18"
                    strokeDasharray={`${dash} ${circunferencia}`}
                    strokeDashoffset={offset}
                    transform="rotate(-90 75 75)"
                  />
                );
              })}
              <text x="75" y="72" textAnchor="middle" fontSize="18" fontWeight="700" fill="#0f172a">
                {visibles.length}
              </text>
              <text x="75" y="89" textAnchor="middle" fontSize="10" fill="#64748b">
                FACTURAS
              </text>
            </svg>

            <div style={{ display: "flex", flexDirection: "column", gap: 10, minWidth: 170 }}>
              {Object.entries(conteoEstados).map(([key, info]) => {
                const pct = Math.round((info.count / totalEstados) * 100);
                return (
                  <div key={key} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                    <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.88rem" }}>
                      <span
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: "50%",
                          background: info.color,
                          display: "inline-block",
                        }}
                      />
                      {info.label}
                    </span>
                    <strong style={{ fontSize: "0.88rem" }}>
                      {info.count} ({pct}%)
                    </strong>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* GRÁFICA 3: RANKING DE PRODUCTOS MÁS VENDIDOS (BARRAS HORIZONTALES) */}
      <section className="card">
        <div className="card-header">
          <h2>Top Productos Más Vendidos (Importe sin IVA)</h2>
          <span className="muted small">Basado en facturas completadas</span>
        </div>

        {ranking.length === 0 ? (
          <p className="center muted">Sin productos vendidos en el filtro actual.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {ranking.map(([nombre, p]) => {
              const anchoPct = Math.max(4, Math.round((p.total / maxProductoTotal) * 100));
              return (
                <div key={nombre} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.88rem" }}>
                    <strong>{nombre}</strong>
                    <span>
                      <span className="muted">{p.qty} unid. &nbsp;|&nbsp; </span>
                      <strong style={{ color: "#059669" }}>{$(p.total)}</strong>
                    </span>
                  </div>
                  <div style={{ width: "100%", height: 12, background: "#e2e8f0", borderRadius: 999, overflow: "hidden" }}>
                    <div
                      style={{
                        width: `${anchoPct}%`,
                        height: "100%",
                        background: "linear-gradient(90deg, #059669 0%, #10b981 100%)",
                        borderRadius: 999,
                        transition: "width 0.3s ease",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* DETALLE DE FACTURA SELECCIONADA */}
      {elegida && (
        <section className="card" style={{ border: "2px solid var(--primary)" }}>
          <div className="card-header">
            <h2>Detalle de Factura #{elegida.DocumentNo}</h2>
            <button className="btn-outline" onClick={() => setIdElegido(null)}>
              Cerrar detalle
            </button>
          </div>
          <p className="small">
            <strong>Cliente:</strong> {elegida.C_BPartner_ID.identifier} &nbsp;|&nbsp;
            <strong>Fecha:</strong> {elegida.DateInvoiced} &nbsp;|&nbsp;
            <strong>Estado:</strong> {elegida.DocStatus.identifier} &nbsp;|&nbsp;
            <strong>Pago:</strong> {elegida.IsPaid ? "Pagada" : "Pendiente"}
          </p>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Línea</th>
                  <th>Producto</th>
                  <th>Cantidad</th>
                  <th>Precio Unit.</th>
                  <th>Importe</th>
                </tr>
              </thead>
              <tbody>
                {elegida.C_InvoiceLine.map((l) => (
                  <tr key={l.id}>
                    <td>{l.Line}</td>
                    <td>{l.M_Product_ID.identifier}</td>
                    <td>{l.QtyInvoiced}</td>
                    <td>{$(l.PriceActual)}</td>
                    <td><strong>{$(l.LineNetAmt)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="totales">
            <div><span>Subtotal:</span> <span>{$(elegida.TotalLines)}</span></div>
            <div><span>IVA (15%):</span> <span>{$(elegida.GrandTotal - elegida.TotalLines)}</span></div>
            <div className="total-final"><span>TOTAL:</span> <span>{$(elegida.GrandTotal)}</span></div>
          </div>
        </section>
      )}

      {/* TABLA DE FACTURAS */}
      <section className="card">
        <div className="card-header">
          <h2>Listado de Facturas ({visibles.length})</h2>
          <span className="muted small">Haz clic en el número de documento para ver sus líneas</span>
        </div>

        <div className="table-wrapper" style={{ maxHeight: 380, overflowY: "auto" }}>
          <table>
            <thead>
              <tr>
                <th>Número</th>
                <th>Fecha</th>
                <th>Cliente</th>
                <th>Estado</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((f) => (
                <tr key={f.id}>
                  <td>
                    <button className="btn-outline" onClick={() => setIdElegido(f.id)}>
                      {f.DocumentNo}
                    </button>
                  </td>
                  <td>{f.DateInvoiced}</td>
                  <td>{f.C_BPartner_ID.identifier}</td>
                  <td>
                    <span
                      className={`status ${
                        f.DocStatus.id === "CO" ? "facturado" : "pendiente"
                      }`}
                    >
                      {f.DocStatus.identifier}
                    </span>
                  </td>
                  <td><strong>{$(f.GrandTotal)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}