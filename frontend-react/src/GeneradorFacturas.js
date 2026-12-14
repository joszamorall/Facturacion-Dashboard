const CLIENTES = [
  { id: 117, identifier: 'C&W Construction' },
  { id: 118, identifier: 'Corporación Favorita C.A.' },
  { id: 119, identifier: 'TechSolutions Ecuador Ltda.' },
  { id: 120, identifier: 'Distribuidora del Pacífico' },
  { id: 121, identifier: 'María Fernanda Gómez' }
];

const PRODUCTOS = [
  { id: 123, identifier: 'Licencia Software ERP Anual', precio: 250.00 },
  { id: 124, identifier: 'Servicio de Implementación Cloud', precio: 180.00 },
  { id: 125, identifier: 'Servidor Dedicado Mensual', precio: 120.00 },
  { id: 126, identifier: 'Soporte Técnico Especializado', precio: 45.00 },
  { id: 127, identifier: 'Certificado Firma Electrónica', precio: 35.00 }
];

const ESTADOS = [
  { id: 'CO', identifier: 'Completed' },
  { id: 'DR', identifier: 'Drafted' },
  { id: 'VO', identifier: 'Voided' }
];

export function generarFacturas(cantidad = 20) {
  const lista = [];

  for (let i = 0; i < cantidad; i++) {
    const cliente = CLIENTES[Math.floor(Math.random() * CLIENTES.length)];
    const estado = ESTADOS[Math.random() < 0.7 ? 0 : Math.floor(Math.random() * ESTADOS.length)];
    const numLineas = Math.floor(Math.random() * 3) + 1;
    const lineas = [];
    let totalLines = 0;

    for (let j = 0; j < numLineas; j++) {
      const prod = PRODUCTOS[Math.floor(Math.random() * PRODUCTOS.length)];
      const qty = Math.floor(Math.random() * 5) + 1;
      const net = Number((qty * prod.precio).toFixed(2));
      totalLines += net;

      lineas.push({
        id: 1000456 + i * 10 + j,
        Line: (j + 1) * 10,
        M_Product_ID: { propertyLabel: 'Product', id: prod.id, identifier: prod.identifier, 'model-name': 'm_product' },
        QtyInvoiced: qty,
        PriceActual: prod.precio,
        LineNetAmt: net,
        'model-name': 'c_invoiceline'
      });
    }

    const dia = String(Math.floor(Math.random() * 28) + 1).padStart(2, '0');
    lista.push({
      id: 1000123 + i,
      DocumentNo: String(100045 + i),
      DateInvoiced: `2026-12-${dia}`,
      C_BPartner_ID: { propertyLabel: 'Business Partner', ...cliente, 'model-name': 'c_bpartner' },
      DocStatus: { propertyLabel: 'Document Status', ...estado, 'model-name': 'ad_ref_list' },
      TotalLines: Number(totalLines.toFixed(2)),
      GrandTotal: Number((totalLines * 1.15).toFixed(2)),
      IsPaid: estado.id === 'CO' && Math.random() > 0.3,
      C_InvoiceLine: lineas
    });
  }

  return lista;
}