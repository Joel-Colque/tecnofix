/**
 * server.js — Back-end TecnoFix
 * Framework: Express.js
 * Rutas: GET /api/productos, POST /api/contacto, POST /api/pedido
 */

const express = require('express');
const path    = require('path');
const fs      = require('fs').promises;
const fsSync  = require('fs');

const app  = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ──────────────────────────────────────────────────────────────
app.use(express.json());                        // Parsear JSON en el body
app.use(express.urlencoded({ extended: true })); // Parsear form-data
app.use(express.static(path.join(__dirname, 'public'))); // Archivos estáticos

// ─── Datos en memoria (simulan una base de datos) ────────────────────────────
const mensajes = [];  // Almacena mensajes del formulario de contacto
const pedidos  = [];  // Almacena pedidos realizados
let productos = [];  // Se cargará desde data/products.json

const DATA_DIR = path.join(__dirname, 'data');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');

async function ensureDataFile() {
    try {
        if (!fsSync.existsSync(DATA_DIR)) {
            fsSync.mkdirSync(DATA_DIR);
        }

        if (!fsSync.existsSync(PRODUCTS_FILE)) {
            await fs.writeFile(PRODUCTS_FILE, JSON.stringify([], null, 2), 'utf8');
        }
    } catch (err) {
        console.error('[DATA] Error asegurando directorio/archivo:', err);
    }
}

async function loadProducts() {
    try {
        const raw = await fs.readFile(PRODUCTS_FILE, 'utf8');
        productos = JSON.parse(raw || '[]');
    } catch (err) {
        console.error('[DATA] No se pudo cargar products.json, iniciando vacío.', err);
        productos = [];
    }
}

async function saveProducts() {
    try {
        // Hacer una copia de seguridad rápida del archivo previo
        try {
            if (fsSync.existsSync(PRODUCTS_FILE)) {
                const bakPath = PRODUCTS_FILE + '.bak';
                fsSync.copyFileSync(PRODUCTS_FILE, bakPath);
            }
        } catch (e) {
            console.warn('[DATA] No se pudo crear backup (continúa):', e);
        }

        await fs.writeFile(PRODUCTS_FILE, JSON.stringify(productos, null, 2), 'utf8');
    } catch (err) {
        console.error('[DATA] Error guardando products.json:', err);
    }
}

// ─── GET / — Página principal ─────────────────────────────────────────────────
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ─── GET /api/productos — Lista de categorías disponibles ────────────────────
app.get('/api/productos', (req, res) => {
    // Sólo retornar productos activos al público
    const activos = productos.filter(p => p.activo !== false);
    res.json({ ok: true, total: activos.length, data: activos });
});

// ─── POST /api/productos — Crear un nuevo producto (CRUD)
app.post('/api/productos', async (req, res) => {
    const { nombre, descripcion, precio = 0, categoria = '', imagen = '', url = '' } = req.body;

    if (!nombre || nombre.trim() === '') {
        return res.status(400).json({ ok: false, mensaje: 'El nombre es obligatorio.' });
    }

    const id = productos.length > 0 ? Math.max(...productos.map(p => p.id)) + 1 : 1;
    const nuevo = { id, nombre, descripcion, precio: Number(precio) || 0, categoria, imagen, url, activo: true };
    productos.push(nuevo);
    await saveProducts();

    console.log(`[PRODUCTOS] Creado: ${nombre} (id:${id})`);
    res.json({ ok: true, data: nuevo });
});

// ─── PUT /api/productos/:id — Actualizar producto
app.put('/api/productos/:id', async (req, res) => {
    const id = Number(req.params.id);
    const idx = productos.findIndex(p => p.id === id);
    if (idx === -1) return res.status(404).json({ ok: false, mensaje: 'Producto no encontrado.' });

    const { nombre, descripcion, precio, categoria, imagen, url, activo } = req.body;
    const actualizado = Object.assign(productos[idx], {
        nombre: nombre !== undefined ? nombre : productos[idx].nombre,
        descripcion: descripcion !== undefined ? descripcion : productos[idx].descripcion,
        precio: precio !== undefined ? Number(precio) : productos[idx].precio,
        categoria: categoria !== undefined ? categoria : productos[idx].categoria,
        imagen: imagen !== undefined ? imagen : productos[idx].imagen,
        url: url !== undefined ? url : productos[idx].url,
        activo: activo !== undefined ? !!activo : (productos[idx].activo !== false)
    });
    productos[idx] = actualizado;
    await saveProducts();

    console.log(`[PRODUCTOS] Actualizado: id:${id}`);
    res.json({ ok: true, data: actualizado });
});

// ─── DELETE /api/productos/:id — Eliminar producto
app.delete('/api/productos/:id', async (req, res) => {
    const id = Number(req.params.id);
    const idx = productos.findIndex(p => p.id === id);
    if (idx === -1) return res.status(404).json({ ok: false, mensaje: 'Producto no encontrado.' });

    // Soft-delete: marcar como inactivo
    productos[idx].activo = false;
    await saveProducts();

    console.log(`[PRODUCTOS] Marcado como inactivo: id:${id}`);
    res.json({ ok: true, data: productos[idx] });
});

// ─── GET /api/admin/productos — Devuelve todos los productos (incluidos inactivos)
app.get('/api/admin/productos', (req, res) => {
    res.json({ ok: true, total: productos.length, data: productos });
});

// ─── POST /api/contacto — Recibe y valida mensajes del formulario ─────────────
app.post('/api/contacto', (req, res) => {
    const { nombre, telefono, correo, mensaje, motivo } = req.body;

    // Validación de campos obligatorios
    if (!nombre || !telefono || !correo || !mensaje) {
        return res.status(400).json({ ok: false, mensaje: 'Todos los campos son obligatorios.' });
    }

    // Validación de formato de correo
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(correo)) {
        return res.status(400).json({ ok: false, mensaje: 'El correo electrónico no tiene un formato válido.' });
    }

    // Validación de teléfono (solo dígitos, 7-15 caracteres)
    const telRegex = /^[0-9]{7,15}$/;
    if (!telRegex.test(telefono.replace(/[\s\-+]/g, ''))) {
        return res.status(400).json({ ok: false, mensaje: 'El teléfono debe contener solo números (7-15 dígitos).' });
    }

    // Guardar y confirmar
    const registro = { id: mensajes.length + 1, nombre, telefono, correo, motivo, mensaje, fecha: new Date().toISOString() };
    mensajes.push(registro);

    console.log(`[CONTACTO] Nuevo mensaje de: ${nombre} | ${correo}`);

    res.json({ ok: true, mensaje: `¡Gracias ${nombre}! Tu mensaje fue recibido. Te contactaremos pronto.` });
});

// ─── POST /api/pedido — Registra un pedido del carrito ───────────────────────
app.post('/api/pedido', (req, res) => {
    const { items, total, cliente } = req.body;

    // Validar que el carrito no esté vacío
    if (!items || items.length === 0) {
        return res.status(400).json({ ok: false, mensaje: 'El carrito está vacío.' });
    }

    // Validar que el cliente tenga nombre
    if (!cliente || !cliente.nombre) {
        return res.status(400).json({ ok: false, mensaje: 'Debes indicar tu nombre para realizar el pedido.' });
    }

    // Generar número de pedido y guardar
    const numeroPedido = 'TF-' + Date.now();
    const pedido = { numeroPedido, items, total, cliente, fecha: new Date().toISOString() };
    pedidos.push(pedido);

    console.log(`[PEDIDO] ${numeroPedido} — ${items.length} productos — S/.${total} — Cliente: ${cliente.nombre}`);

    res.json({ ok: true, numeroPedido, mensaje: `¡Pedido ${numeroPedido} registrado! Nos comunicaremos a la brevedad.` });
});

// ─── GET /api/admin/mensajes — Ver mensajes recibidos (uso interno) ───────────
app.get('/api/admin/mensajes', (req, res) => {
    res.json({ ok: true, total: mensajes.length, data: mensajes });
});

// ─── GET /api/admin/pedidos — Ver pedidos registrados (uso interno) ───────────
app.get('/api/admin/pedidos', (req, res) => {
    res.json({ ok: true, total: pedidos.length, data: pedidos });
});

// ─── Inicio del servidor ─────────────────────────────────────────────────────
// ─── Inicializar datos y levantar servidor ──────────────────────────────────
(async () => {
    await ensureDataFile();
    await loadProducts();

    app.listen(PORT, () => {
        console.log(`✅ Servidor TecnoFix corriendo en http://localhost:${PORT}`);
        console.log(`   Endpoints disponibles:`);
        console.log(`   GET    /api/productos`);
        console.log(`   POST   /api/productos`);
        console.log(`   PUT    /api/productos/:id`);
        console.log(`   DELETE /api/productos/:id`);
        console.log(`   POST   /api/contacto`);
        console.log(`   POST   /api/pedido`);
    });
})();
