/**
 * script.js — TecnoFix
 * Módulos:
 *  1. Carrito de compras
 *  2. Buscador en tiempo real
 *  3. Filtros por categoría
 *  4. Slider de imágenes
 *  5. Selector de colores
 *  6. Validación y envío de formularios (fetch al back-end Express)
 *  7. Navbar efecto scroll
 *  8. Sistema de notificaciones (reemplaza alert())
 *  9. Pedido desde el carrito
 */

'use strict';

/* ══════════════════════════════════════════════════════════
1. CARRITO DE COMPRAS
   ══════════════════════════════════════════════════════════ */

/** Carga el carrito guardado en localStorage o inicia vacío */
let cart = JSON.parse(localStorage.getItem('cart')) || [];

/**
 * Actualiza el contador del carrito visible en la navbar.
 * Busca el elemento de forma segura (puede no existir en todas las páginas).
 */
function updateCartCount() {
    const contador = document.getElementById('cart-count');
    if (contador) {
        contador.textContent = cart.length;
        // Accesibilidad: actualiza el aria-label dinámicamente
        contador.setAttribute('aria-label', `${cart.length} productos en el carrito`);
    }
}

/**
 * Agrega un producto al carrito.
 * @param {string} nombre - Nombre del producto
 * @param {number} precio - Precio en soles
 */
function addToCart(nombre, precio) {
    cart.push({ nombre, precio });
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
    showToast(`"${nombre}" agregado al carrito 🛒`, 'success');
}

/**
 * Elimina un producto del carrito por su índice.
 * @param {number} index - Posición del producto en el array
 */
function removeFromCart(index) {
    const removed = cart[index];
    cart.splice(index, 1);
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
    renderCart();
    if (removed) showToast(`"${removed.nombre}" eliminado`, 'info');
}

/** Vacía el carrito completamente */
function clearCart() {
    cart = [];
    localStorage.removeItem('cart');
    updateCartCount();
    renderCart();
    showToast('Carrito vaciado', 'info');
}

/**
 * Abre o cierra el panel lateral del carrito.
 * Gestiona el atributo aria-hidden para accesibilidad.
 */
function toggleCart() {
    const panel = document.getElementById('cart-panel');
    if (!panel) return;

    const isOpen = panel.classList.contains('open');
    panel.classList.toggle('open');
    panel.setAttribute('aria-hidden', isOpen ? 'true' : 'false');

    if (!isOpen) renderCart();
}

/** Renderiza los ítems del carrito en el panel lateral */
function renderCart() {
    const container = document.getElementById('cart-items');
    if (!container) return;

    if (cart.length === 0) {
        container.innerHTML = '<p class="text-muted text-center py-3">El carrito está vacío</p>';
        return;
    }

    let html = '';
    let total = 0;

    cart.forEach((item, index) => {
        total += item.precio;
        html += `
            <div class="cart-item" role="listitem">
                <span class="cart-item-name">${escapeHTML(item.nombre)}</span>
                <span class="cart-item-price">S/.${item.precio.toLocaleString()}</span>
                <button class="btn btn-sm btn-outline-danger ms-1"
                        onclick="removeFromCart(${index})"
                        aria-label="Eliminar ${escapeHTML(item.nombre)} del carrito">
                    &times;
                </button>
            </div>
        `;
    });

    html += `<p class="cart-total">Total: S/.${total.toLocaleString()}</p>`;
    html += `
        <div class="d-flex flex-column gap-2 mt-2">
            <button class="btn btn-primary w-100" onclick="abrirModalPedido()">
                Realizar pedido
            </button>
            <button class="btn btn-outline-secondary w-100" onclick="clearCart()">
                Vaciar carrito
            </button>
        </div>
    `;

    container.innerHTML = html;
}

/* ══════════════════════════════════════════════════════════
2. BUSCADOR EN TIEMPO REAL
   ══════════════════════════════════════════════════════════ */

/**
 * Filtra las cards visibles según el texto del buscador.
 * Compara contra el texto interno de cada card (nombre, specs, marca).
 */
function initBuscador() {
    const searchInput = document.querySelector('.buscador-input');
    if (!searchInput) return;

    searchInput.addEventListener('input', function () {
        const filtro = this.value.toLowerCase().trim();
        const cards  = document.querySelectorAll('.card');

        cards.forEach(card => {
            const texto = card.textContent.toLowerCase();
            const visible = filtro === '' || texto.includes(filtro);
            card.style.display = visible ? '' : 'none';
        });
    });
}

/* ══════════════════════════════════════════════════════════
3. FILTROS POR CATEGORÍA
   ══════════════════════════════════════════════════════════ */

/**
 * Filtra las cards por categoría usando data-category.
 * También actualiza aria-pressed en los botones de filtro.
 * @param {HTMLElement} btn    - Botón que fue clickeado
 * @param {string}      category - Categoría a mostrar ('all', 'gaming', etc.)
 */
function filterCards(btn, category) {
    // Actualizar estado activo de los botones
    document.querySelectorAll('.filter-btn').forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
    });
    btn.classList.add('active');
    btn.setAttribute('aria-pressed', 'true');

    // Mostrar/ocultar cards
    document.querySelectorAll('.card').forEach(card => {
        if (category === 'all') {
            card.style.display = '';
        } else if (category === 'oferta') {
            const badge = card.querySelector('.card-badge');
            card.style.display = (badge && badge.classList.contains('oferta')) ? '' : 'none';
        } else {
            card.style.display = card.dataset.category === category ? '' : 'none';
        }
    });
}

/* ══════════════════════════════════════════════════════════
4. SLIDER DE IMÁGENES
   ══════════════════════════════════════════════════════════ */

/**
 * Mueve el slider hacia adelante o atrás.
 * Funciona con el slider de periféricos y laptops (botones prev/next).
 * @param {HTMLElement} button    - Botón clickeado (prev o next)
 * @param {number}      direction - -1 (anterior) o +1 (siguiente)
 */
function moveSlide(button, direction) {
    const slider = button.closest('.slider');
    if (!slider) return;
    const images = slider.querySelectorAll('img');
    if (images.length === 0) return;

    let currentIndex = 0;
    images.forEach((img, i) => {
        if (img.classList.contains('active')) currentIndex = i;
    });

    images[currentIndex].classList.remove('active');

    let newIndex = (currentIndex + direction + images.length) % images.length;
    images[newIndex].classList.add('active');
}

/**
 * Avanza al siguiente slide (compatibilidad con laptops.html).
 * @param {HTMLElement} btn - Botón next
 */
function nextImage(btn) {
    moveSlide(btn, 1);
}

/**
 * Retrocede al slide anterior (compatibilidad con laptops.html).
 * @param {HTMLElement} btn - Botón prev
 */
function prevImage(btn) {
    moveSlide(btn, -1);
}

/* ══════════════════════════════════════════════════════════
5. SELECTOR DE COLORES
   ══════════════════════════════════════════════════════════ */

/**
 * Cambia la imagen activa según el color seleccionado.
 * @param {HTMLElement} btn   - Botón de color clickeado
 * @param {number}      index - Índice de la imagen a mostrar
 */
function changeImage(btn, index) {
    const card         = btn.closest('.card');
    if (!card) return;
    const slider       = card.querySelector('.slider');
    const images       = slider ? slider.querySelectorAll('img') : [];
    const colorButtons = card.querySelectorAll('.color-btn');

    images.forEach(img => img.classList.remove('active'));
    colorButtons.forEach(b  => b.classList.remove('active'));

    if (images[index]) images[index].classList.add('active');
    btn.classList.add('active');
}

/* ══════════════════════════════════════════════════════════
6. VALIDACIÓN Y ENVÍO DE FORMULARIOS (FETCH → BACK-END)
   ══════════════════════════════════════════════════════════ */

/**
 * Adjunta el listener de envío a un formulario por su ID.
 * Valida los campos y envía los datos al servidor Express via fetch.
 * @param {string} formId - ID del formulario en el HTML
 */
function attachFormValidation(formId) {
    const form = document.getElementById(formId);
    if (!form) return;

    form.addEventListener('submit', async function (e) {
        e.preventDefault();

        // Validación con la API nativa de Bootstrap + HTML5
        if (!form.checkValidity()) {
            form.classList.add('was-validated');
            showToast('Por favor completa todos los campos correctamente ❌', 'danger');
            return;
        }

        form.classList.add('was-validated');

        // Deshabilitar botón mientras se procesa
        const submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Enviando...';
        }

        // Recoger datos del formulario
        const datos = Object.fromEntries(new FormData(form).entries());

        try {
            // POST al servidor Express
            const response = await fetch('/api/contacto', {
                method:  'POST',
                headers: { 'Content-Type': 'application/json' },
                body:    JSON.stringify(datos)
            });

            const resultado = await response.json();

            if (resultado.ok) {
                showToast(resultado.mensaje, 'success');
                form.reset();
                form.classList.remove('was-validated');
            } else {
                showToast(resultado.mensaje || 'Error al enviar. Intenta de nuevo.', 'danger');
            }
        } catch (error) {
            // Si no hay servidor corriendo, muestra mensaje de éxito de demostración
            console.warn('[TecnoFix] Servidor no disponible. Modo demo.', error);
            showToast(`Mensaje enviado correctamente ✅ (modo demo)`, 'success');
            form.reset();
            form.classList.remove('was-validated');
        } finally {
            // Re-habilitar botón
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = '<i class="bi bi-send-fill me-2"></i>Enviar mensaje';
            }
        }
    });
}

/* ══════════════════════════════════════════════════════════
7. PEDIDO DESDE EL CARRITO (POST /api/pedido)
   ══════════════════════════════════════════════════════════ */

/** Muestra un modal simple para capturar el nombre del cliente y confirmar pedido */
function abrirModalPedido() {
    if (cart.length === 0) {
        showToast('Tu carrito está vacío.', 'danger');
        return;
    }

    const nombre = prompt('Para confirmar tu pedido, ingresa tu nombre completo:');
    if (!nombre || nombre.trim() === '') {
        showToast('Necesitas ingresar tu nombre para continuar.', 'danger');
        return;
    }

    enviarPedido(nombre.trim());
}

/**
 * Envía el pedido al servidor Express (POST /api/pedido).
 * @param {string} nombreCliente - Nombre del cliente
 */
async function enviarPedido(nombreCliente) {
    const total = cart.reduce((sum, item) => sum + item.precio, 0);

    const payload = {
        cliente: { nombre: nombreCliente },
        items:   [...cart],
        total
    };

    try {
        const response = await fetch('/api/pedido', {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify(payload)
        });

        const resultado = await response.json();

        if (resultado.ok) {
            showToast(`✅ ${resultado.mensaje}`, 'success');
            clearCart();
            toggleCart();
        } else {
            showToast(resultado.mensaje || 'Error al procesar pedido.', 'danger');
        }
    } catch (error) {
        console.warn('[TecnoFix] Servidor no disponible. Modo demo.', error);
        const numDemo = 'TF-DEMO-' + Date.now();
        showToast(`✅ Pedido ${numDemo} registrado (modo demo)`, 'success');
        clearCart();
        toggleCart();
    }
}

/* ══════════════════════════════════════════════════════════
8. NAVBAR EFECTO SCROLL
   ══════════════════════════════════════════════════════════ */

/** Oscurece la navbar al hacer scroll hacia abajo */
function initNavbarScroll() {
    const navbar = document.querySelector('.navbar-tecnofix');
    if (!navbar) return;

    window.addEventListener('scroll', () => {
        if (window.scrollY > 60) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    }, { passive: true });
}

/* ══════════════════════════════════════════════════════════
9. SISTEMA DE NOTIFICACIONES TOAST
(reemplaza los alert() del navegador)
   ══════════════════════════════════════════════════════════ */

/**
 * Muestra una notificación tipo toast en pantalla.
 * @param {string} mensaje  - Texto a mostrar
 * @param {string} tipo     - 'success' | 'danger' | 'info'
 * @param {number} duracion - Duración en ms (por defecto 3000)
 */
function showToast(mensaje, tipo = 'info', duracion = 3000) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast-notif toast-${tipo}`;
    toast.textContent = mensaje;
    toast.setAttribute('role', 'alert');

    container.appendChild(toast);

    // Forzar reflow para que la transición funcione
    requestAnimationFrame(() => {
        requestAnimationFrame(() => toast.classList.add('show'));
    });

    // Auto-eliminar después de la duración
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 350);
    }, duracion);
}

/* ══════════════════════════════════════════════════════════
10. LOGIN (BOTÓN USUARIO)
   ══════════════════════════════════════════════════════════ */

/**
 * Login con modal de Bootstrap.
 * Valida nombre y correo, muestra bienvenida y guarda el nombre en sessionStorage.
 */
function initUserBtn() {
    const userBtn = document.querySelector('.user-btn');
    if (!userBtn) return;

    // Abre el modal al hacer clic en el botón de usuario
    userBtn.addEventListener('click', () => {
        const modal = new bootstrap.Modal(document.getElementById('modalLogin'));
        modal.show();
    });

    // Maneja el envío del formulario del modal
    const formLogin = document.getElementById('formLogin');
    if (!formLogin) return;

    formLogin.addEventListener('submit', function (e) {
        e.preventDefault();

        if (!formLogin.checkValidity()) {
            formLogin.classList.add('was-validated');
            return;
        }

        const nombre = document.getElementById('loginNombre').value.trim();

        // Guarda la sesión mientras el navegador esté abierto
        sessionStorage.setItem('usuarioNombre', nombre);

        // Cierra el modal
        bootstrap.Modal.getInstance(
            document.getElementById('modalLogin')
        ).hide();

        // Muestra bienvenida y actualiza el botón
        showToast(`¡Bienvenido, ${nombre}! 👋`, 'success');
        actualizarBtnUsuario(nombre);

        formLogin.reset();
        formLogin.classList.remove('was-validated');
    });

    // Si ya había una sesión activa, restaura el nombre
    const nombreGuardado = sessionStorage.getItem('usuarioNombre');
    if (nombreGuardado) actualizarBtnUsuario(nombreGuardado);
}

/**
 * Muestra el nombre del usuario en el botón de la navbar.
 * @param {string} nombre - Nombre del usuario logueado
 */
function actualizarBtnUsuario(nombre) {
    const userBtn = document.querySelector('.user-btn');
    if (!userBtn) return;

    const nombreCorto = nombre.split(' ')[0]; // Solo el primer nombre
    userBtn.innerHTML = `<i class="bi bi-person-check-fill" aria-hidden="true"></i> ${nombreCorto}`;
    userBtn.setAttribute('aria-label', `Sesión iniciada como ${nombre}`);
    userBtn.classList.replace('btn-outline-light', 'btn-outline-warning');
}

/* ══════════════════════════════════════════════════════════
11. CRUD DE PRODUCTOS (ADMIN + RENDER DINÁMICO)
   ══════════════════════════════════════════════════════════ */

// Flag que indica si el backend está disponible
let backendAvailable = false;
const LOCAL_PRODUCTS_KEY = 'local_products';

function getLocalProducts() {
    try {
        return JSON.parse(localStorage.getItem(LOCAL_PRODUCTS_KEY) || '[]');
    } catch (e) {
        return [];
    }
}

function saveLocalProducts(arr) {
    localStorage.setItem(LOCAL_PRODUCTS_KEY, JSON.stringify(arr || []));
}

/** Devuelve productos combinando el archivo estático con overrides locales */
async function getMergedProducts() {
    let staticProducts = [];
    try {
        const res = await fetch('/data/products.json');
        if (res.ok) {
            const json = await res.json();
            staticProducts = Array.isArray(json) ? json : (json.data || json);
        }
    } catch (e) {
        // ignore
    }

    // Si no hay datos del fetch, usar fallback del HTML (window.DEFAULT_PRODUCTS)
    if (!staticProducts || staticProducts.length === 0) {
        staticProducts = window.DEFAULT_PRODUCTS || [];
    }

    const local = getLocalProducts();

    // Crear mapa por id con overrides locales
    const map = new Map();
    staticProducts.forEach(p => map.set(p.id, Object.assign({}, p)));
    local.forEach(p => map.set(p.id, Object.assign(map.get(p.id) || {}, p)));

    return Array.from(map.values());
}

/** Obtiene productos desde el servidor o modo local/offline */
async function fetchProducts() {
    try {
        // Intentar endpoint API primero (modo servidor con Node)
        let res = await fetch('/api/productos', { signal: AbortSignal.timeout(3000) });
        let contentType = res.headers.get('content-type') || '';

        if (res.ok && contentType.includes('application/json')) {
            // Éxito: backend disponible
            backendAvailable = true;
            const json = await res.json();
            const items = Array.isArray(json) ? json : (json.data || json);
            renderProducts(items);
            return;
        }
    } catch (err) {
        // API no disponible: modo local
        console.warn('[PRODUCTOS] API no disponible, usando modo local/offline.', err);
    }

    // Fallback: cargar merged (static + localStorage)
    try {
        const merged = await getMergedProducts();
        if (merged && merged.length > 0) {
            renderProducts(merged);
        } else {
            const container = document.getElementById('product-list');
            if (container) container.innerHTML = '<p class="text-muted">No hay productos disponibles.</p>';
        }
    } catch (err) {
        console.error('[PRODUCTOS] Error en modo local:', err);
        const container = document.getElementById('product-list');
        if (container) container.innerHTML = '<p class="text-muted">Error al cargar productos. Recarga la página.</p>';
    }
}

/** Renderiza cards de productos en #product-list */
function renderProducts(items) {
    const container = document.getElementById('product-list');
    if (!container) return;

    if (!items || items.length === 0) {
        container.innerHTML = '<p class="text-muted">No hay productos disponibles.</p>';
        return;
    }

    container.innerHTML = items.map(p => {
        const precio = Number(p.precio || 0).toLocaleString();
        const img = p.imagen || 'img/Celulares.webp';
        return `
        <div class="col">
            <article class="card h-100 text-center card-hover" aria-label="Producto ${escapeHTML(p.nombre)}">
                <img src="${escapeHTML(img)}" class="card-img-top img-fluid" alt="${escapeHTML(p.nombre)}" loading="lazy">
                <div class="card-body">
                    <h3 class="card-title h5">${escapeHTML(p.nombre)}</h3>
                    <p class="card-text text-muted small">${escapeHTML(p.descripcion || '')}</p>
                    <p class="fw-semibold">S/.${precio}</p>
                </div>
                <div class="card-footer bg-transparent border-0 pb-3">
                    <button class="btn btn-sm btn-outline-primary w-100" onclick="addToCart('${escapeHTML(p.nombre)}', ${Number(p.precio || 0)})">Agregar al carrito</button>
                </div>
            </article>
        </div>
        `;
    }).join('');
}

/** Renderiza el dashboard de productos si la página lo solicita */
async function loadDashboard() {
    const summary = document.getElementById('dashboard-summary');
    if (!summary) return;

    try {
        const products = await getMergedProducts();
        renderDashboardStats(products);
        renderDashboardTable(products);
    } catch (err) {
        console.error('Error cargando dashboard:', err);
        summary.innerHTML = '<p class="text-muted">No se pudo cargar la información del dashboard.</p>';
    }
}

function renderDashboardStats(products) {
    const summary = document.getElementById('dashboard-summary');
    if (!summary) return;

    const total = products.length;
    const active = products.filter(p => p.activo !== false).length;
    const inactive = products.filter(p => p.activo === false).length;
    const categories = new Set(products.map(p => (p.categoria || 'Sin categoría').trim())).size;
    const totalValue = products.reduce((sum, prod) => sum + Number(prod.precio || 0), 0);

    summary.innerHTML = `
        <div class="row g-3">
            <div class="col-12 col-md-3">
                <article class="card shadow-sm p-3 h-100">
                    <h3 class="h6 text-uppercase text-secondary">Productos totales</h3>
                    <p class="display-6 mb-0">${total}</p>
                </article>
            </div>
            <div class="col-12 col-md-3">
                <article class="card shadow-sm p-3 h-100">
                    <h3 class="h6 text-uppercase text-secondary">Activos</h3>
                    <p class="display-6 mb-0">${active}</p>
                </article>
            </div>
            <div class="col-12 col-md-3">
                <article class="card shadow-sm p-3 h-100">
                    <h3 class="h6 text-uppercase text-secondary">Inactivos</h3>
                    <p class="display-6 mb-0">${inactive}</p>
                </article>
            </div>
            <div class="col-12 col-md-3">
                <article class="card shadow-sm p-3 h-100">
                    <h3 class="h6 text-uppercase text-secondary">Categorías</h3>
                    <p class="display-6 mb-0">${categories}</p>
                </article>
            </div>
        </div>
        <div class="row g-3 mt-3">
            <div class="col-12 col-md-6">
                <article class="card bg-light p-3 h-100">
                    <h3 class="h6 text-uppercase text-secondary">Valor total de inventario</h3>
                    <p class="display-6 mb-0">S/.${Number(totalValue).toLocaleString()}</p>
                </article>
            </div>
        </div>
    `;
}

function renderDashboardTable(products) {
    const container = document.getElementById('dashboard-products');
    if (!container) return;

    if (!products || products.length === 0) {
        container.innerHTML = '<p class="text-muted">No hay productos para mostrar.</p>';
        return;
    }

    const rows = products.map(p => {
        const precio = Number(p.precio || 0).toLocaleString();
        return `
            <tr>
                <td>${escapeHTML(p.nombre)}</td>
                <td>S/.${precio}</td>
                <td>${escapeHTML(p.categoria || 'Sin categoría')}</td>
                <td>${p.activo === false ? '<span class="badge bg-secondary">Inactivo</span>' : '<span class="badge bg-success">Activo</span>'}</td>
            </tr>
        `;
    }).join('');

    container.innerHTML = `
        <div class="table-responsive">
            <table class="table table-striped align-middle">
                <thead>
                    <tr>
                        <th>Producto</th>
                        <th>Precio</th>
                        <th>Categoría</th>
                        <th>Estado</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        </div>
    `;
}

/** Inicializa el botón admin que abre el modal de gestión */
function initAdminBtn() {
    const btn = document.getElementById('adminBtn');
    if (!btn) return;

    btn.addEventListener('click', async () => {
        const modalEl = document.getElementById('modalAdminProducts');
        if (!modalEl) {
            showToast('Modal de administración no disponible en esta página.', 'danger');
            return;
        }

        try {
            await loadAdminProducts();
            if (!backendAvailable) showToast('Modo local: cambios guardados en este navegador', 'info');
            const modal = new bootstrap.Modal(modalEl);
            modal.show();
        } catch (e) {
            console.error('Error abriendo modal admin:', e);
            showToast('No se pudo abrir el panel admin. Revisa la consola.', 'danger');
        }
    });

    // Formulario de producto
    const form = document.getElementById('formProducto');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const id = document.getElementById('productoId').value;
            const payload = {
                nombre: document.getElementById('productoNombre').value.trim(),
                descripcion: document.getElementById('productoDescripcion').value.trim(),
                precio: Number(document.getElementById('productoPrecio').value) || 0,
                categoria: document.getElementById('productoCategoria').value.trim(),
                imagen: document.getElementById('productoImagen').value.trim(),
                url: document.getElementById('productoUrl').value.trim()
            };

            try {
                if (backendAvailable) {
                    if (id) {
                        // actualizar en backend
                        const res = await fetch('/api/productos/' + id, {
                            method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
                        });
                        const json = await res.json();
                        if (json.ok) showToast('Producto actualizado', 'success');
                        else showToast(json.mensaje || 'Error', 'danger');
                    } else {
                        // crear en backend
                        const res = await fetch('/api/productos', {
                            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
                        });
                        const json = await res.json();
                        if (json.ok) showToast('Producto creado', 'success');
                        else showToast(json.mensaje || 'Error', 'danger');
                    }
                } else {
                    // Modo local: almacenar en localStorage
                    const local = getLocalProducts();
                    if (id) {
                        const idx = local.findIndex(p => String(p.id) === String(id));
                        if (idx !== -1) {
                            local[idx] = Object.assign({}, local[idx], payload, { id: Number(id), activo: local[idx].activo !== false });
                        } else {
                            // actualizar un producto que viene del static: crear override
                            local.push(Object.assign({ id: Number(id), activo: true }, payload));
                        }
                        showToast('Producto actualizado (local)', 'success');
                    } else {
                        // asignar nuevo id
                        const merged = await getMergedProducts();
                        const maxId = merged.reduce((m, x) => Math.max(m, Number(x.id || 0)), 0);
                        const newId = maxId + 1;
                        local.push(Object.assign({ id: newId, activo: true }, payload));
                        showToast('Producto creado (local)', 'success');
                    }
                    saveLocalProducts(local);
                }

                // refrescar listas
                await loadAdminProducts();
                await fetchProducts();
                clearProductForm();
            } catch (err) {
                console.error(err);
                showToast('Error de conexión con el servidor', 'danger');
            }
        });

        const limpiarBtn = document.getElementById('limpiarProductoBtn');
        if (limpiarBtn) limpiarBtn.addEventListener('click', clearProductForm);
    }
}

/** Carga la lista de productos en el panel admin */
async function loadAdminProducts() {
    const list = document.getElementById('admin-product-list');
    if (!list) return;

    list.innerHTML = '<div class="text-muted">Cargando...</div>';

    try {
        // Si backend disponible, usar API; si no, usar merged (static + local)
        let data;

        if (backendAvailable) {
            try {
                const res = await fetch('/api/admin/productos', { signal: AbortSignal.timeout(3000) });
                if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
                    const json = await res.json();
                    data = Array.isArray(json) ? json : (json.data || json);
                }
            } catch (e) {
                console.warn('API admin timeout/error, fallback a merged:', e);
                data = await getMergedProducts();
            }
        } else {
            data = await getMergedProducts();
        }

        if (!data || data.length === 0) {
            list.innerHTML = '<div class="text-muted">No hay productos.</div>';
            return;
        }

        list.innerHTML = data.map(p => {
            const inactive = p.activo === false;
            return `
            <div class="list-group-item d-flex justify-content-between align-items-start">
                <div>
                    <div class="fw-semibold">${escapeHTML(p.nombre)} ${inactive ? '<span class="badge bg-secondary ms-2">inactivo</span>' : ''} <span class="text-muted small">S/.${Number(p.precio || 0).toLocaleString()}</span></div>
                    <div class="small text-muted">${escapeHTML(p.descripcion || '')}</div>
                </div>
                <div class="btn-group btn-group-sm">
                    <button class="btn btn-outline-primary" onclick="editProduct(${p.id})">Editar</button>
                    ${inactive ? `<button class="btn btn-outline-success" onclick="restoreProduct(${p.id})">Restaurar</button>` : `<button class="btn btn-outline-danger" onclick="deleteProduct(${p.id})">Eliminar</button>`}
                </div>
            </div>
            `;
        }).join('');
    } catch (err) {
        console.error('Error en loadAdminProducts:', err);
        list.innerHTML = '<div class="text-muted">Error cargando productos.</div>';
    }
}

/** Llena el formulario con los datos de un producto para editar */
function editProduct(id) {
    (async () => {
        try {
            if (backendAvailable) {
                const r = await fetch('/api/admin/productos');
                const json = await r.json();
                const p = (json.data || []).find(x => Number(x.id) === Number(id));
                if (!p) return showToast('Producto no encontrado', 'danger');

                document.getElementById('productoId').value = p.id;
                document.getElementById('productoNombre').value = p.nombre || '';
                document.getElementById('productoDescripcion').value = p.descripcion || '';
                document.getElementById('productoPrecio').value = p.precio || 0;
                document.getElementById('productoCategoria').value = p.categoria || '';
                document.getElementById('productoImagen').value = p.imagen || '';
                document.getElementById('productoUrl').value = p.url || '';
                return;
            }

            const merged = await getMergedProducts();
            const p = merged.find(x => Number(x.id) === Number(id));
            if (!p) return showToast('Producto no encontrado', 'danger');
            document.getElementById('productoId').value = p.id;
            document.getElementById('productoNombre').value = p.nombre || '';
            document.getElementById('productoDescripcion').value = p.descripcion || '';
            document.getElementById('productoPrecio').value = p.precio || 0;
            document.getElementById('productoCategoria').value = p.categoria || '';
            document.getElementById('productoImagen').value = p.imagen || '';
            document.getElementById('productoUrl').value = p.url || '';
        } catch (err) {
            console.error(err);
            showToast('Error al obtener datos del producto', 'danger');
        }
    })();
}

/** Elimina un producto vía API */
async function deleteProduct(id) {
    if (!confirm('¿Eliminar este producto?')) return;
    try {
        if (backendAvailable) {
            const res = await fetch('/api/productos/' + id, { method: 'DELETE' });
            const json = await res.json();
            if (json.ok) {
                showToast('Producto eliminado', 'info');
                await loadAdminProducts();
                await fetchProducts();
            } else showToast(json.mensaje || 'Error', 'danger');
        } else {
            // Modo local: marcar como inactivo en localStorage
            const local = getLocalProducts();
            const idx = local.findIndex(p => Number(p.id) === Number(id));
            if (idx !== -1) {
                local[idx].activo = false;
            } else {
                // crear override inactivo
                local.push({ id: Number(id), activo: false });
            }
            saveLocalProducts(local);
            showToast('Producto marcado como inactivo (local)', 'info');
            await loadAdminProducts();
            await fetchProducts();
        }
    } catch (err) {
        console.error(err);
        showToast('Error de conexión', 'danger');
    }
}

/** Restaura un producto marcándolo como activo */
async function restoreProduct(id) {
    try {
        if (backendAvailable) {
            const res = await fetch('/api/productos/' + id, {
                method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ activo: true })
            });
            const json = await res.json();
            if (json.ok) {
                showToast('Producto restaurado', 'success');
                await loadAdminProducts();
                await fetchProducts();
            } else showToast(json.mensaje || 'Error', 'danger');
        } else {
            const local = getLocalProducts();
            const idx = local.findIndex(p => Number(p.id) === Number(id));
            if (idx !== -1) {
                local[idx].activo = true;
            } else {
                local.push({ id: Number(id), activo: true });
            }
            saveLocalProducts(local);
            showToast('Producto restaurado (local)', 'success');
            await loadAdminProducts();
            await fetchProducts();
        }
    } catch (err) {
        console.error(err);
        showToast('Error de conexión', 'danger');
    }
}

/** Limpia el formulario de producto */
function clearProductForm() {
    document.getElementById('productoId').value = '';
    document.getElementById('productoNombre').value = '';
    document.getElementById('productoDescripcion').value = '';
    document.getElementById('productoPrecio').value = '';
    document.getElementById('productoCategoria').value = '';
    document.getElementById('productoImagen').value = '';
    document.getElementById('productoUrl').value = '';
}

/* ══════════════════════════════════════════════════════════
UTILIDADES
   ══════════════════════════════════════════════════════════ */

/**
 * Escapa caracteres HTML para evitar XSS al insertar texto dinámico.
 * @param {string} str - Texto a escapar
 * @returns {string}
 */
function escapeHTML(str) {
    const div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
}

/* ══════════════════════════════════════════════════════════
INICIALIZACIÓN — Se ejecuta cuando el DOM está listo
   ══════════════════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', () => {
    updateCartCount();
    initBuscador();
    initNavbarScroll();
    initUserBtn();
    initAdminBtn();
    fetchProducts();
    loadDashboard();

    // Adjunta validación a todos los formularios del sitio
    attachFormValidation('formContacto');   // avanzado.html
    attachFormValidation('formContacto1'); // index.html
});
