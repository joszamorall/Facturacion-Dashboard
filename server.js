const http = require('http');

const PORT = 3000;

// Catálogos de prueba para generar facturas ERP masivas
const CLIENTES_ERP = [
  { id: 117, nombre: 'C&W Construction S.A.', ruc: '1792458912001', email: 'facturas@cwconstruction.ec' },
  { id: 118, nombre: 'Corporación Favorita C.A.', ruc: '1790016919001', email: 'proveedores@favorita.ec' },
  { id: 119, nombre: 'TechSolutions Ecuador Ltda.', ruc: '0992837465001', email: 'contabilidad@techsolutions.ec' },
  { id: 120, nombre: 'Distribuidora del Pacífico', ruc: '0991234567001', email: 'pagos@pacifico.ec' },
  { id: 121, nombre: 'María Fernanda Gómez', ruc: '0928374651001', email: 'mfgomez@correo.com' }
];

const PRODUCTOS_ERP = [
  { id: 123, nombre: 'Licencia Software ERP Anual', precio: 250.00 },
  { id: 124, nombre: 'Servicio de Implementación Cloud', precio: 180.00 },
  { id: 125, nombre: 'Servidor Dedicado Mensual', precio: 120.00 },
  { id: 126, nombre: 'Soporte Técnico Especializado (Hora)', precio: 45.00 },
  { id: 127, nombre: 'Certificado Firma Electrónica', precio: 35.00 }
];

let docCounter = 100045;
let secuencialFactura = 45;
let pedidosDB = [];
const facturasEmitidas = [];

// Genera un documento idéntico a tu estructura JSON de ERP (c_invoice)
function crearDocumentoERP() {
  const cliente = CLIENTES_ERP[Math.floor(Math.random() * CLIENTES_ERP.length)];
  const numLineas = Math.floor(Math.random() * 3) + 1; // Entre 1 y 3 productos
  const lineasERP = [];
  let totalLines = 0;

  for (let i = 0; i < numLineas; i++) {
    const prod = PRODUCTOS_ERP[Math.floor(Math.random() * PRODUCTOS_ERP.length)];
    const qty = Math.floor(Math.random() * 4) + 1;
    const lineNetAmt = Number((qty * prod.precio).toFixed(2));
    totalLines += lineNetAmt;

    lineasERP.push({
      id: 1000400 + Math.floor(Math.random() * 9000),
      Line: (i + 1) * 10,
      M_Product_ID: { propertyLabel: 'Product', id: prod.id, identifier: prod.nombre, 'model-name': 'm_product' },
      QtyInvoiced: qty,
      PriceActual: prod.precio,
      LineNetAmt: lineNetAmt,
      'model-name': 'c_invoiceline'
    });
  }

  const grandTotal = Number((totalLines * 1.15).toFixed(2));
  const docNo = String(docCounter++);

  // Estructura original c_invoice
  const rawERP = {
    id: 1000000 + Number(docNo),
    uid: `3f2a9c1e-${docNo}-4b8a-9c1d-erp2026`,
    AD_Client_ID: { propertyLabel: 'Tenant', id: 11, identifier: 'GardenWorld', 'model-name': 'ad_client' },
    DocumentNo: docNo,
    DateInvoiced: new Date().toISOString().split('T')[0],
    IsSOTrx: true,
    C_BPartner_ID: { propertyLabel: 'Business Partner', id: cliente.id, identifier: cliente.nombre, 'model-name': 'c_bpartner' },
    DocStatus: { propertyLabel: 'Document Status', id: 'CO', identifier: 'Completed', 'model-name': 'ad_ref_list' },
    TotalLines: Number(totalLines.toFixed(2)),
    GrandTotal: grandTotal,
    IsPaid: false,
    'model-name': 'c_invoice',
    C_InvoiceLine: lineasERP
  };

  // Mapeo listo para tu interfaz manteniendo el JSON crudo adjunto
  return {
    id: `DOC-${docNo}`,
    plataforma: rawERP.AD_Client_ID.identifier,
    fecha: rawERP.DateInvoiced,
    cliente: { nombre: cliente.nombre, ruc: cliente.ruc, email: cliente.email },
    items: lineasERP.map(l => ({
      descripcion: l.M_Product_ID.identifier,
      cantidad: l.QtyInvoiced,
      precioUnitario: l.PriceActual
    })),
    facturado: false,
    rawERP // Guardamos el JSON original del ERP para inspección
  };
}

// Inicializar con 3 documentos ERP de ejemplo
for (let i = 0; i < 3; i++) pedidosDB.push(crearDocumentoERP());

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  // GET: Pedidos pendientes
  if (req.method === 'GET' && req.url === '/api/v1/pedidos-pendientes') {
    const pendientes = pedidosDB.filter(p => !p.facturado);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ ok: true, total: pendientes.length, data: pendientes }));
  }

  // POST: Generar lote masivo de documentos ERP
  if (req.method === 'POST' && req.url === '/api/v1/simular-lote') {
    let body = '';
    req.on('data', chunk => { body += chunk.toString(); });
    req.on('end', () => {
      const { cantidad = 10 } = body ? JSON.parse(body) : {};
      for (let i = 0; i < cantidad; i++) {
        pedidosDB.unshift(crearDocumentoERP());
      }
      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, generados: cantidad }));
    });
    return;
  }

  // GET: Historial de facturas emitidas
  if (req.method === 'GET' && req.url === '/api/v1/facturas') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ ok: true, total: facturasEmitidas.length, data: facturasEmitidas }));
  }

  // POST: Emitir factura
  if (req.method === 'POST' && req.url === '/api/v1/facturas') {
    let body = '';
    req.on('data', chunk => { body += chunk.toString(); });
    req.on('end', () => {
      try {
        const datos = JSON.parse(body);
        const pedido = pedidosDB.find(p => p.id === datos.pedidoId);

        if (!pedido) {
          res.writeHead(404, { 'Content-Type': 'application/json' });
          return res.end(JSON.stringify({ ok: false, error: 'Pedido no encontrado' }));
        }

        pedido.facturado = true;
        const subtotal = pedido.items.reduce((acc, it) => acc + it.cantidad * it.precioUnitario, 0);
        const iva = Number((subtotal * 0.15).toFixed(2));

        const nuevaFactura = {
          numeroFactura: `001-001-${String(secuencialFactura++).padStart(9, '0')}`,
          autorizacion: Array.from({ length: 49 }, () => Math.floor(Math.random() * 10)).join(''),
          fechaEmision: new Date().toISOString(),
          cliente: datos.cliente,
          items: pedido.items,
          subtotal: Number(subtotal.toFixed(2)),
          iva,
          total: Number((subtotal + iva).toFixed(2))
        };

        facturasEmitidas.unshift(nuevaFactura);

        res.writeHead(201, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, factura: nuevaFactura }));
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: 'JSON inválido' }));
      }
    });
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Endpoint no encontrado' }));
});

server.listen(PORT, () => {
  console.log(`Servidor API ERP activo en http://localhost:${PORT}`);
});