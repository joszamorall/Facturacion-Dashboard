# Sistema de Recepción API y Facturación Electrónica (ERP c_invoice)

Simulador web de integración ERP y facturación electrónica desarrollado con **Node.js** en el backend y **React + Vite** en el frontend.

## Funcionalidades principales

* **Recepción ERP (`c_invoice`):** Sincronización de órdenes pendientes, generación de lotes de prueba, visor de estructura JSON y filtro multicriterio (código, cliente, RUC, fecha y tenant).
* **Emisión de Factura y Comprobante RIDE:** Edición de datos del receptor, cálculo automático de subtotal e IVA (15%), emisión electrónica y vista previa lista para impresión en formato A4.
* **Historial de Facturas:** Consulta de comprobantes autorizados con filtro por fecha de emisión y reimpresión.
* **Dashboard Analítico:** Panel independiente con KPIs comerciales, gráfica de ventas diarias, distribución por estado (`CO`, `DR`, `VO`) y ranking de productos más vendidos.

## Requisitos previos

* [Node.js](https://nodejs.org/) (v18 o superior)

## Instalación y ejecución local

1. **Clonar el repositorio:**
   ```bash
   git clone [https://github.com/joszamorall/simulador-facturacion.git](https://github.com/joszamorall/simulador-facturacion.git)
   cd simulador-facturacion