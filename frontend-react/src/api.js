const API_BASE_URL = 'http://localhost:3000/api/v1';

export async function obtenerPedidosPendientes() {
  const respuesta = await fetch(`${API_BASE_URL}/pedidos-pendientes`);
  const resultado = await respuesta.json();
  if (!respuesta.ok) throw new Error(resultado.error || 'Error al obtener pedidos');
  return resultado;
}

export async function generarLoteERP(cantidad = 10) {
  const respuesta = await fetch(`${API_BASE_URL}/simular-lote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cantidad })
  });
  const resultado = await respuesta.json();
  if (!respuesta.ok) throw new Error(resultado.error || 'Error al generar lote ERP');
  return resultado;
}

export async function obtenerFacturasEmitidas() {
  const respuesta = await fetch(`${API_BASE_URL}/facturas`);
  const resultado = await respuesta.json();
  if (!respuesta.ok) throw new Error(resultado.error || 'Error al obtener facturas');
  return resultado;
}

export async function enviarFactura(payload) {
  const respuesta = await fetch(`${API_BASE_URL}/facturas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const resultado = await respuesta.json();
  if (!respuesta.ok) throw new Error(resultado.error || 'Error al emitir factura');
  return resultado;
}