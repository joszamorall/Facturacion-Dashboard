import { useState, useEffect } from 'react';
import { obtenerPedidosPendientes, generarLoteERP, obtenerFacturasEmitidas, enviarFactura } from './api';
import Dashboard from './Dashboard';
import './App.css';

const TASA_IVA = 0.15;

export default function App() {
  const [vista, setVista] = useState('facturacion');
  const [pedidos, setPedidos] = useState([]);
  const [filtroRecepcion, setFiltroRecepcion] = useState('');
  const [facturas, setFacturas] = useState([]);
  const [fechaFiltro, setFechaFiltro] = useState('');
  const [payloadJson, setPayloadJson] = useState('');
  const [mostrarJson, setMostrarJson] = useState(false);
  const [pedidoActual, setPedidoActual] = useState(null);
  const [clienteForm, setClienteForm] = useState({ nombre: '', ruc: '', email: '' });
  const [facturaEmitida, setFacturaEmitida] = useState(null);
  const [cargando, setCargando] = useState(false);

  const calcularTotales = (items = []) => {
    const subtotal = items.reduce((acc, item) => acc + item.cantidad * item.precioUnitario, 0);
    const iva = subtotal * TASA_IVA;
    return { subtotal, iva, total: subtotal + iva };
  };

  const obtenerFechaLocalISO = (isoString) => {
    const d = new Date(isoString);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const cargarDatos = async () => {
    setCargando(true);
    try {
      const [resPedidos, resFacturas] = await Promise.all([
        obtenerPedidosPendientes(),
        obtenerFacturasEmitidas()
      ]);
      setPedidos(resPedidos.data);
      const ejemploERP = resPedidos.data.length > 0 ? resPedidos.data[0].rawERP : resPedidos;
      setPayloadJson(JSON.stringify(ejemploERP, null, 2));
      setFacturas(resFacturas.data);
    } catch (err) {
      console.error('Error al sincronizar datos:', err.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const handleGenerarLote = async () => {
    setCargando(true);
    try {
      await generarLoteERP(10);
      await cargarDatos();
    } catch (err) {
      alert(err.message);
    } finally {
      setCargando(false);
    }
  };

  const seleccionarPedido = (pedido) => {
    setPedidoActual(pedido);
    setFacturaEmitida(null);
    setPayloadJson(JSON.stringify(pedido.rawERP, null, 2));
    setClienteForm({
      nombre: pedido.cliente.nombre,
      ruc: pedido.cliente.ruc,
      email: pedido.cliente.email
    });
  };

  const handleFacturar = async () => {
    if (!pedidoActual) return;
    setCargando(true);
    const { total } = calcularTotales(pedidoActual.items);

    try {
      const { factura } = await enviarFactura({
        pedidoId: pedidoActual.id,
        cliente: clienteForm,
        total: Number(total.toFixed(2))
      });

      setFacturaEmitida(factura);
      setPedidoActual(null);
      await cargarDatos();
    } catch (err) {
      alert(`No se pudo facturar: ${err.message}`);
    } finally {
      setCargando(false);
    }
  };

  const pedidosFiltrados = pedidos.filter(pedido => {
    const termino = filtroRecepcion.trim().toLowerCase();
    if (!termino) return true;
    return (
      pedido.id.toLowerCase().includes(termino) ||
      pedido.cliente.nombre.toLowerCase().includes(termino) ||
      pedido.cliente.ruc.toLowerCase().includes(termino) ||
      pedido.fecha.toLowerCase().includes(termino) ||
      pedido.plataforma.toLowerCase().includes(termino)
    );
  });

  const facturasFiltradas = fechaFiltro
    ? facturas.filter(f => obtenerFechaLocalISO(f.fechaEmision) === fechaFiltro)
    : facturas;

  const { subtotal, iva, total } = calcularTotales(pedidoActual?.items);

  return (
    <div>
      <header>
        <div>
          <h1>Sistema de Recepción API y Facturación</h1>
          <span className="subtitle">Integración ERP (c_invoice) + Facturación Electrónica</span>
        </div>

        <div className="btn-group">
          <button
            className={vista === 'facturacion' ? 'btn-primary' : 'btn-outline'}
            onClick={() => setVista('facturacion')}
          >
            Emisión y RIDE
          </button>
          <button
            className={vista === 'dashboard' ? 'btn-primary' : 'btn-outline'}
            onClick={() => setVista('dashboard')}
          >
            Dashboard Analítico
          </button>
          <span className="badge-api">API: http://localhost:3000/api/v1</span>
        </div>
      </header>

      {vista === 'facturacion' ? (
        <>
          <main className="grid">
            {/* PANEL 1: RECEPCIÓN DE PEDIDOS */}
            <section className="card panel-recepcion">
              <div className="card-header">
                <h2>1. Recepción ERP ({pedidosFiltrados.length})</h2>
                <div className="btn-group">
                  <button className="btn-outline" onClick={() => setMostrarJson(!mostrarJson)}>
                    {mostrarJson ? 'Ocultar JSON' : 'Ver JSON c_invoice'}
                  </button>
                  <button className="btn-outline" onClick={handleGenerarLote} disabled={cargando}>
                    + Generar 10 ERP
                  </button>
                  <button className="btn-primary" onClick={cargarDatos} disabled={cargando}>
                    Sincronizar
                  </button>
                </div>
              </div>

              <div className="search-bar">
                <input
                  type="text"
                  placeholder="Filtrar por código (DOC-...), cliente, RUC, fecha o tenant..."
                  value={filtroRecepcion}
                  onChange={e => setFiltroRecepcion(e.target.value)}
                />
                {filtroRecepcion && (
                  <button className="btn-outline" onClick={() => setFiltroRecepcion('')}>
                    Limpiar
                  </button>
                )}
              </div>

              {mostrarJson && <pre className="json-box">{payloadJson}</pre>}

              <div className="table-wrapper stretch-table">
                <table>
                  <thead>
                    <tr>
                      <th>Documento</th>
                      <th>Tenant</th>
                      <th>Cliente / RUC</th>
                      <th>Total</th>
                      <th>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pedidosFiltrados.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="center muted">
                          {filtroRecepcion
                            ? 'No hay documentos que coincidan con la búsqueda.'
                            : 'No hay documentos pendientes.'}
                        </td>
                      </tr>
                    ) : (
                      pedidosFiltrados.map(pedido => (
                        <tr
                          key={pedido.id}
                          className={`selectable ${pedidoActual?.id === pedido.id ? 'selected' : ''}`}
                          onClick={() => seleccionarPedido(pedido)}
                        >
                          <td><strong>{pedido.id}</strong><br /><span className="muted small">{pedido.fecha}</span></td>
                          <td>{pedido.plataforma}</td>
                          <td>{pedido.cliente.nombre}<br /><span className="muted small">{pedido.cliente.ruc}</span></td>
                          <td><strong>${calcularTotales(pedido.items).total.toFixed(2)}</strong></td>
                          <td><span className="status pendiente">Pendiente</span></td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* PANEL 2: EMISIÓN Y COMPROBANTE EMPRESARIAL */}
            <section className="card">
              <div className="card-header">
                <h2>2. Emisión de Factura</h2>
                <span className="muted small">
                  {pedidoActual ? `Orden activa: ${pedidoActual.id}` : 'Ninguna orden seleccionada'}
                </span>
              </div>

              <div className="form-grid">
                <div className="form-group full">
                  <label>Razón Social / Nombre del Cliente</label>
                  <input
                    type="text"
                    disabled={!pedidoActual}
                    value={clienteForm.nombre}
                    onChange={e => setClienteForm({ ...clienteForm, nombre: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>RUC / Cédula</label>
                  <input
                    type="text"
                    disabled={!pedidoActual}
                    value={clienteForm.ruc}
                    onChange={e => setClienteForm({ ...clienteForm, ruc: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Correo Electrónico</label>
                  <input
                    type="email"
                    disabled={!pedidoActual}
                    value={clienteForm.email}
                    onChange={e => setClienteForm({ ...clienteForm, email: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="block-label">Detalle de Ítems</label>
                <table>
                  <thead>
                    <tr><th>Cant.</th><th>Descripción</th><th>P. Unit</th><th>Subtotal</th></tr>
                  </thead>
                  <tbody>
                    {!pedidoActual ? (
                      <tr><td colSpan="4" className="center muted">Sin ítems cargados</td></tr>
                    ) : (
                      pedidoActual.items.map((item, idx) => (
                        <tr key={idx}>
                          <td>{item.cantidad}</td>
                          <td>{item.descripcion}</td>
                          <td>${item.precioUnitario.toFixed(2)}</td>
                          <td>${(item.cantidad * item.precioUnitario).toFixed(2)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="totales">
                <div><span>Subtotal:</span> <span>${subtotal.toFixed(2)}</span></div>
                <div><span>IVA (15%):</span> <span>${iva.toFixed(2)}</span></div>
                <div className="total-final"><span>TOTAL A FACTURAR:</span> <span>${total.toFixed(2)}</span></div>
              </div>

              <button className="btn-success" onClick={handleFacturar} disabled={!pedidoActual || cargando}>
                Generar y Emitir Factura Electrónica
              </button>

              {facturaEmitida && (
                <div id="facturaBox" className="ride-container">
                  <div className="ride-toolbar no-print">
                    <span className="success-title">Comprobante listo para impresión</span>
                    <button className="btn-primary" onClick={() => window.print()}>Imprimir Factura</button>
                  </div>

                  <div className="ride-document">
                    <div className="ride-header">
                      <div className="ride-emisor">
                        <h3>GARDENWORLD SOLUCIONES S.A.</h3>
                        <p><strong>Dir. Matriz:</strong> Av. Francisco de Orellana, Edif. Centrum, Guayaquil</p>
                        <p><strong>Dir. Sucursal:</strong> Av. Amazonas y Naciones Unidas, Quito</p>
                        <p><strong>Obligado a llevar contabilidad:</strong> SÍ</p>
                        <p><strong>Contribuyente Régimen General</strong></p>
                      </div>

                      <div className="ride-fiscal-box">
                        <p><strong>R.U.C.:</strong> 0993456789001</p>
                        <div className="ride-doc-title">FACTURA</div>
                        <p><strong>No.:</strong> {facturaEmitida.numeroFactura}</p>
                        <p className="ride-label">NÚMERO DE AUTORIZACIÓN</p>
                        <p className="ride-auth">{facturaEmitida.autorizacion}</p>
                        <p><strong>FECHA AUTORIZACIÓN:</strong> {new Date(facturaEmitida.fechaEmision).toLocaleString()}</p>
                        <p><strong>AMBIENTE:</strong> PRUEBAS &nbsp;|&nbsp; <strong>EMISIÓN:</strong> NORMAL</p>
                      </div>
                    </div>

                    <div className="ride-cliente">
                      <div><strong>Razón Social / Nombres:</strong> {facturaEmitida.cliente.nombre}</div>
                      <div><strong>Identificación (RUC/CI):</strong> {facturaEmitida.cliente.ruc}</div>
                      <div><strong>Fecha Emisión:</strong> {new Date(facturaEmitida.fechaEmision).toLocaleDateString()}</div>
                      <div><strong>Correo:</strong> {facturaEmitida.cliente.email}</div>
                    </div>

                    <table className="ride-table">
                      <thead>
                        <tr>
                          <th>Cod.</th>
                          <th>Cant.</th>
                          <th>Descripción</th>
                          <th className="num">Precio Unit.</th>
                          <th className="num">Descuento</th>
                          <th className="num">Precio Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(facturaEmitida.items || []).map((it, i) => (
                          <tr key={i}>
                            <td>PRD-{100 + i}</td>
                            <td>{it.cantidad}</td>
                            <td>{it.descripcion}</td>
                            <td className="num">${Number(it.precioUnitario).toFixed(2)}</td>
                            <td className="num">$0.00</td>
                            <td className="num">${(it.cantidad * it.precioUnitario).toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    <div className="ride-footer">
                      <div className="ride-info-adicional">
                        <div className="ride-box-title">Información Adicional</div>
                        <p><strong>Email:</strong> {facturaEmitida.cliente.email}</p>
                        <p><strong>Origen:</strong> Integración API ERP GardenWorld</p>
                        <table className="ride-pago-table">
                          <thead>
                            <tr><th>Forma de Pago</th><th className="num">Valor</th></tr>
                          </thead>
                          <tbody>
                            <tr>
                              <td>20 - OTROS CON UTILIZACIÓN DEL SISTEMA FINANCIERO</td>
                              <td className="num">${Number(facturaEmitida.total).toFixed(2)}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>

                      <table className="ride-totales-table">
                        <tbody>
                          <tr>
                            <td>SUBTOTAL 15%</td>
                            <td className="num">${Number(facturaEmitida.subtotal || (facturaEmitida.total / 1.15)).toFixed(2)}</td>
                          </tr>
                          <tr>
                            <td>SUBTOTAL 0%</td>
                            <td className="num">$0.00</td>
                          </tr>
                          <tr>
                            <td>DESCUENTO</td>
                            <td className="num">$0.00</td>
                          </tr>
                          <tr>
                            <td>IVA 15%</td>
                            <td className="num">${Number(facturaEmitida.iva || (facturaEmitida.total - facturaEmitida.total / 1.15)).toFixed(2)}</td>
                          </tr>
                          <tr className="ride-grand-total">
                            <td>VALOR TOTAL</td>
                            <td className="num">${Number(facturaEmitida.total).toFixed(2)}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </section>
          </main>

          {/* HISTORIAL DE FACTURAS EMITIDAS */}
          <section className="card history-card">
            <div className="card-header">
              <h2>Historial de Facturas Emitidas ({facturasFiltradas.length})</h2>
              <div className="filter-group">
                <label htmlFor="filtroFecha">Filtrar por fecha emitida:</label>
                <input
                  id="filtroFecha"
                  type="date"
                  value={fechaFiltro}
                  onChange={e => setFechaFiltro(e.target.value)}
                />
                {fechaFiltro && (
                  <button className="btn-outline" onClick={() => setFechaFiltro('')}>Mostrar todas</button>
                )}
              </div>
            </div>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>N° Factura</th>
                    <th>Fecha y Hora Emitida</th>
                    <th>Cliente / RUC</th>
                    <th>Total</th>
                    <th>Estado</th>
                    <th>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {facturasFiltradas.length === 0 ? (
                    <tr><td colSpan="6" className="center muted">No hay facturas emitidas para mostrar.</td></tr>
                  ) : (
                    facturasFiltradas.map(factura => (
                      <tr key={factura.numeroFactura}>
                        <td><strong>{factura.numeroFactura}</strong></td>
                        <td>{new Date(factura.fechaEmision).toLocaleString()}</td>
                        <td>{factura.cliente.nombre}<br /><span className="muted small">{factura.cliente.ruc}</span></td>
                        <td><strong>${Number(factura.total).toFixed(2)}</strong></td>
                        <td><span className="status facturado">Autorizada</span></td>
                        <td>
                          <button
                            className="btn-outline"
                            onClick={() => {
                              setPedidoActual(null);
                              setFacturaEmitida(factura);
                            }}
                          >
                            Ver / Imprimir
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        <Dashboard />
      )}
    </div>
  );
}