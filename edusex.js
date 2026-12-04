const SUPABASE_URL = "https://plyjdahdnfssonegljoj.supabase.co/rest/v1/";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_iwnEfFen-fvy4C1C6luEww_wiq65DOB";

const supabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

console.log("EDUSEX conectado a Supabase");

const ADMIN_CORREO = "admin@edusex.com";
const ADMIN_PASSWORD = "admin123";

const obtener = (clave, defecto = []) => {
    try {
        const datos = JSON.parse(localStorage.getItem(clave));
        return datos ?? defecto;
    } catch {
        return defecto;
    }
};

const guardar = (clave, datos) => {
    try {
        localStorage.setItem(clave, JSON.stringify(datos));
    } catch (error) {
        console.error("Error al guardar:", error);
        alert("No se pudo guardar la información.");
    }
};

let usuarios = obtener("edusex_usuarios");
let recursos = obtener("edusex_recursos");
let comentarios = obtener("edusex_comentarios");
let usuarioActual = null;

if (!Array.isArray(usuarios)) usuarios = [];
if (!Array.isArray(recursos)) recursos = [];
if (!Array.isArray(comentarios)) comentarios = [];

// =============================================
// 2. SEGURIDAD DE TEXTO
// =============================================

function seguro(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caracter]);
}

// =============================================
// 3. NAVEGACIÓN
// =============================================

function inicio() {
    document.getElementById("menu")?.classList.remove("abierto");
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function menu() {
    document.getElementById("menu")?.classList.toggle("abierto");
}

function mostrarAcceso() {
    document.getElementById("acceso")?.scrollIntoView({
        behavior: "smooth"
    });
}

function cerrarModal() {
    document.getElementById("modal")?.classList.remove("activo");
}

function mostrarFormulario(tipo) {
    const modal = document.getElementById("modal");
    if (!modal) return;

    modal.classList.add("activo");

    document.querySelectorAll(".formulario").forEach(formulario => {
        formulario.classList.add("oculto");
    });

    document.getElementById("form-" + tipo)?.classList.remove("oculto");
}

function mostrarRegistro() {
    mostrarFormulario("registro");
}

function ocultarPaneles() {
    document.getElementById("espacio-usuario")?.classList.add("oculto");
    document.getElementById("panel-admin")?.classList.add("oculto");

    document.querySelector("main")?.classList.remove("oculto");
    document.querySelector(".navbar")?.classList.remove("oculto");
    document.querySelector("footer")?.classList.remove("oculto");
}

// =============================================
// REGISTRO DE USUARIOS 
// =============================================

async function registrarUsuario() {
    const nombre = document.getElementById("registro-nombre")?.value.trim();
    const correo = document.getElementById("registro-correo")?.value.trim().toLowerCase();
    const password = document.getElementById("registro-password")?.value;
    const confirmar = document.getElementById("registro-confirmar")?.value;
    const mensaje = document.getElementById("registro-mensaje");

    if (!mensaje) return;

    mensaje.style.color = "red";
    mensaje.textContent = "";

    if (!nombre || !correo || !password || !confirmar) {
        mensaje.textContent = "Completa todos los campos.";
        return;
    }

    if (password.length < 6) {
        mensaje.textContent = "La contraseña debe tener al menos 6 caracteres.";
        return;
    }

    if (password !== confirmar) {
        mensaje.textContent = "Las contraseñas no coinciden.";
        return;
    }

    mensaje.textContent = "Creando cuenta...";

    const { data, error } = await supabase.auth.signUp({
        email: correo,
        password: password,
        options: {
            data: {
                nombre: nombre
            }
        }
    });

    if (error) {
        mensaje.textContent = error.message;
        return;
    }

    mensaje.style.color = "green";

    if (data.session) {
        mensaje.textContent = "¡Cuenta creada! Ya puedes entrar.";
    } else {
        mensaje.textContent =
            "Cuenta creada. Revisa tu correo para confirmar el registro.";
    }

    document.getElementById("registro-nombre").value = "";
    document.getElementById("registro-correo").value = "";
    document.getElementById("registro-password").value = "";
    document.getElementById("registro-confirmar").value = "";
}

// =============================================
// INICIO DE SESIÓN DE USUARIO
// =============================================

async function loginUsuario() {
    const correo = document.getElementById("usuario-nombre")?.value.trim().toLowerCase();
    const password = document.getElementById("usuario-password")?.value;
    const mensaje = document.getElementById("usuario-mensaje");

    if (!mensaje) return;

    mensaje.style.color = "red";

    if (!correo || !password) {
        mensaje.textContent = "Escribe tu correo y contraseña.";
        return;
    }

    mensaje.textContent = "Iniciando sesión...";

    const { data, error } = await supabase.auth.signInWithPassword({
        email: correo,
        password: password
    });

    if (error) {
        mensaje.textContent = "Correo o contraseña incorrectos.";
        return;
    }

    const { data: perfil, error: errorPerfil } = await supabase
        .from("perfiles")
        .select("nombre, correo, rol")
        .eq("id", data.user.id)
        .single();

    if (errorPerfil || !perfil || perfil.rol !== "usuario") {
        await supabase.auth.signOut();
        mensaje.textContent = "No se pudo verificar tu cuenta de usuario.";
        return;
    }

    usuarioActual = {
        id: data.user.id,
        nombre: perfil.nombre,
        correo: perfil.correo
    };

    mensaje.textContent = "";
    cerrarModal();
    mostrarUsuario();
}

// =============================================
// INICIO DE SESIÓN DE ADMINISTRADOR
// =============================================

async function loginAdmin() {
    const correo = document.getElementById("admin-correo")?.value.trim().toLowerCase();
    const password = document.getElementById("admin-password")?.value;
    const mensaje = document.getElementById("admin-mensaje");

    if (!mensaje) return;

    mensaje.style.color = "red";

    if (!correo || !password) {
        mensaje.textContent = "Completa el correo y la contraseña.";
        return;
    }

    mensaje.textContent = "Verificando acceso...";

    const { data, error } = await supabase.auth.signInWithPassword({
        email: correo,
        password: password
    });

    if (error) {
        mensaje.textContent = "Correo o contraseña incorrectos.";
        return;
    }

    const { data: perfil, error: errorPerfil } = await supabase
        .from("perfiles")
        .select("nombre, correo, rol")
        .eq("id", data.user.id)
        .single();

    if (errorPerfil || !perfil || perfil.rol !== "admin") {
        await supabase.auth.signOut();
        mensaje.textContent = "Esta cuenta no tiene permisos de administrador.";
        return;
    }

    usuarioActual = {
        id: data.user.id,
        nombre: perfil.nombre,
        correo: perfil.correo
    };

    mensaje.textContent = "";
    cerrarModal();
    mostrarAdmin();
}

function recuperarAdmin() {
    alert("Solicita al responsable de la plataforma la recuperación de tus datos de acceso.");
}
// =============================================
// 7. MOSTRAR ESPACIOS
// =============================================

function mostrarUsuario() {
    if (!usuarioActual) return;

    document.querySelectorAll(
        ".hero, #nosotros, #temas, #acceso"
    ).forEach(e => e.classList.add("oculto"));

    document.querySelector(".navbar")?.classList.add("oculto");
    document.querySelector("footer")?.classList.add("oculto");

    document.getElementById("espacio-usuario")?.classList.remove("oculto");
    document.getElementById("panel-admin")?.classList.add("oculto");

    document.getElementById("nombre-bienvenida").textContent =
        usuarioActual.nombre;

    document.getElementById("perfil-nombre").textContent =
        usuarioActual.nombre;

    document.getElementById("perfil-correo").textContent =
        usuarioActual.correo;

    volverDashboard();
    mostrarComentarios();

    window.scrollTo(0, 0);
}

// =============================================
// MOSTRAR PANEL ADMINISTRADOR
// =============================================

function mostrarAdmin() {

    document.querySelectorAll(
        ".hero, #nosotros, #temas, #acceso"
    ).forEach(e => e.classList.add("oculto"));

    document.querySelector(".navbar")?.classList.add("oculto");
    document.querySelector("footer")?.classList.add("oculto");

    document.getElementById("espacio-usuario")?.classList.add("oculto");
    document.getElementById("panel-admin")?.classList.remove("oculto");

    mostrarRecursosAdmin();
    mostrarComentariosAdmin();
    mostrarUsuariosAdmin();
    actualizarEstadisticas();

    window.scrollTo(0, 0);
}

// =============================================
// CERRAR SESIÓN
// =============================================

function cerrarSesion() {

    usuarioActual = null;

    document.getElementById("espacio-usuario")?.classList.add("oculto");
    document.getElementById("panel-admin")?.classList.add("oculto");

    document.querySelectorAll(
        ".hero, #nosotros, #temas, #acceso"
    ).forEach(e => e.classList.remove("oculto"));

    document.querySelector(".navbar")?.classList.remove("oculto");
    document.querySelector("footer")?.classList.remove("oculto");

    document.getElementById("usuario-password").value = "";
    document.getElementById("admin-password").value = "";

    cerrarModal();

    window.scrollTo(0, 0);
}

function mostrarAdmin() {
    document.querySelector("main")?.classList.add("oculto");
    document.querySelector(".navbar")?.classList.add("oculto");
    document.querySelector("footer")?.classList.add("oculto");

    document.getElementById("espacio-usuario")?.classList.add("oculto");
    document.getElementById("panel-admin")?.classList.remove("oculto");

    mostrarRecursosAdmin();
    mostrarComentariosAdmin();
    actualizarEstadisticas();

    window.scrollTo(0, 0);
}

function cerrarSesion() {
    usuarioActual = null;

    document.querySelector("main")?.classList.remove("oculto");
    document.querySelector(".navbar")?.classList.remove("oculto");
    document.querySelector("footer")?.classList.remove("oculto");

    document.getElementById("espacio-usuario")?.classList.add("oculto");
    document.getElementById("panel-admin")?.classList.add("oculto");

    const usuarioPassword = document.getElementById("usuario-password");
    const adminPassword = document.getElementById("admin-password");

    if (usuarioPassword) usuarioPassword.value = "";
    if (adminPassword) adminPassword.value = "";

    window.scrollTo(0, 0);
}

// =============================================
// 8. INFORMACIÓN EDUCATIVA
// =============================================

const contenidos = {

    general: {
        titulo: "Información general",
        texto: `
            <h2>Salud sexual y reproductiva</h2>
            <p>La salud sexual y reproductiva forma parte del bienestar integral de las personas. Incluye aspectos físicos, emocionales y sociales.</p>
            <h3>¿Por qué es importante?</h3>
            <ul>
                <li>Permite conocer el propio cuerpo.</li>
                <li>Favorece el autocuidado.</li>
                <li>Promueve el respeto y el consentimiento.</li>
                <li>Ayuda a tomar decisiones informadas.</li>
                <li>Facilita el acceso a orientación profesional.</li>
            </ul>
            <h3>Recuerda</h3>
            <p>La información confiable es una herramienta para cuidar tu bienestar.</p>
        `
    },

    metodos: {
        titulo: "Métodos anticonceptivos",
        texto: `
            <h2>Conoce los métodos anticonceptivos</h2>
            <p>Son herramientas que ayudan a prevenir embarazos.</p>
            <h3>Principales tipos</h3>
            <ul>
                <li><strong>De barrera:</strong> condón externo e interno.</li>
                <li><strong>Hormonales:</strong> pastillas, implantes e inyecciones.</li>
                <li><strong>Intrauterinos:</strong> DIU de cobre y hormonal.</li>
                <li><strong>De emergencia:</strong> opciones para después de una relación sexual sin protección.</li>
            </ul>
            <h3>¿Cuál es el adecuado?</h3>
            <p>La elección depende de las necesidades y condiciones de cada persona. Se recomienda orientación profesional.</p>
            <p>El condón también ayuda a reducir el riesgo de ITS.</p>
        `
    },

    centros: {
        titulo: "Centros de apoyo",
        texto: `
            <h2>Instituciones de orientación</h2>
            <p>Si necesitas información o atención, puedes acudir a instituciones de salud.</p>
            <ul>
                <li>Centro de Salud de tu localidad.</li>
                <li>Servicios de salud del IMSS.</li>
                <li>Servicios de salud del ISSSTE.</li>
                <li>Servicios de orientación para adolescentes.</li>
            </ul>
            <p><a href="https://www.gob.mx/salud" target="_blank" rel="noopener">Secretaría de Salud</a></p>
            <p><a href="https://www.imss.gob.mx/" target="_blank" rel="noopener">IMSS</a></p>
        `
    },

    preguntas: {
        titulo: "Preguntas frecuentes",
        texto: `
            <h2>Dudas frecuentes</h2>
            <h3>¿Qué es la salud sexual?</h3>
            <p>Es un estado de bienestar físico, emocional y social relacionado con la sexualidad.</p>
            <h3>¿Qué son las ITS?</h3>
            <p>Son infecciones que pueden transmitirse mediante contacto sexual.</p>
            <h3>¿Todos los métodos anticonceptivos protegen contra las ITS?</h3>
            <p>No. El condón ayuda a reducir el riesgo de transmisión de ITS.</p>
            <h3>¿Dónde puedo recibir orientación?</h3>
            <p>En centros de salud y servicios especializados.</p>
            <h3>¿Por qué es importante el consentimiento?</h3>
            <p>Porque toda decisión relacionada con el cuerpo debe ser libre, informada y respetada.</p>
        `
    },

    material: {
        titulo: "Material informativo",
        texto: `
            <h2>Material educativo</h2>
            <p>Consulta recursos para comprender los temas de EDUSEX.</p>
            <ul>
                <li>Folletos de prevención.</li>
                <li>Trípticos educativos.</li>
                <li>Carteles informativos.</li>
                <li>Guías de salud sexual.</li>
                <li>Material de autocuidado.</li>
            </ul>
            <div id="recursos-publicados"></div>
        `
    },

    campanas: {
        titulo: "Campañas",
        texto: `
            <h2>Campañas educativas</h2>
            <p>Las campañas de EDUSEX buscan fomentar el aprendizaje y la prevención.</p>
            <ul>
                <li>Prevención del embarazo adolescente.</li>
                <li>Información sobre ITS.</li>
                <li>Autocuidado y bienestar.</li>
                <li>Consentimiento y respeto.</li>
                <li>Decisiones responsables.</li>
            </ul>
        `
    },

    chatbot: {
        titulo: "Chatbot EDUSEX",
        texto: `
            <h2>Asistente educativo EDUSEX 🤖</h2>
            <p>Escribe una pregunta sobre los temas de nuestra plataforma.</p>
            <div id="chat-mensajes" class="chat-mensajes">
                <div class="chat-burbuja chat-bot">¡Hola! Soy el asistente educativo de EDUSEX. ¿Sobre qué tema quieres aprender?</div>
            </div>
            <div class="chat-entrada">
                <input type="text" id="chat-pregunta" placeholder="Escribe tu pregunta..." onkeydown="if(event.key==='Enter') enviarChat()">
                <button class="btn-enviar" onclick="enviarChat()">Enviar</button>
            </div>
            <p>Este chatbot ofrece información educativa general y no sustituye la orientación profesional.</p>
        `
    },

    sep: {
        titulo: "Información oficial SEP",
        texto: `
            <h2>Fuentes institucionales</h2>
            <p>Consulta información de instituciones oficiales.</p>
            <ul>
                <li><a href="https://www.gob.mx/sep" target="_blank" rel="noopener">Secretaría de Educación Pública</a></li>
                <li><a href="https://www.gob.mx/salud" target="_blank" rel="noopener">Secretaría de Salud</a></li>
                <li><a href="https://www.gob.mx/inmujeres" target="_blank" rel="noopener">Instituto Nacional de las Mujeres</a></li>
            </ul>
        `
    },

    proyecto: {
        titulo: "Conoce nuestro proyecto",
        texto: `
            <h2>Proyecto EDUSEX</h2>
            <p>EDUSEX es un proyecto educativo desarrollado para el CECyTEM Villa Victoria.</p>
            <h3>Objetivo general</h3>
            <p>Ofrecer un espacio digital de información y orientación sobre salud sexual y reproductiva, promoviendo la prevención y el bienestar de los adolescentes.</p>
            <h3>Objetivos específicos</h3>
            <ul>
                <li>Compartir información educativa.</li>
                <li>Promover la prevención.</li>
                <li>Facilitar la consulta de materiales.</li>
                <li>Fomentar el autocuidado y el respeto.</li>
            </ul>
            <h3>Institución</h3>
            <p>CECyTEM Plantel Villa Victoria, Estado de México.</p>
        `
    }
};

// =============================================
// 9. ABRIR Y CERRAR SECCIONES
// =============================================

function abrirSeccion(nombre) {
    const contenido = contenidos[nombre];
    if (!contenido) return;

    document.querySelectorAll(".contenido-dashboard > article").forEach(elemento => {
        elemento.classList.add("oculto");
    });

    document.querySelector(".contenido-dashboard > .titulo-seccion")?.classList.add("oculto");
    document.querySelector(".contenido-dashboard > .subtitulo")?.classList.add("oculto");
    document.querySelector(".contenido-dashboard > .temas-grid")?.classList.add("oculto");

    const seccion = document.getElementById("contenido-seccion");
    const dinamico = document.getElementById("contenido-dinamico");

    if (!seccion || !dinamico) return;

    seccion.classList.remove("oculto");

    dinamico.innerHTML = `
        <h2>${seguro(contenido.titulo)}</h2>
        ${contenido.texto}
    `;

    if (nombre === "material") {
        mostrarRecursosUsuario();
    }

    seccion.scrollIntoView({ behavior: "smooth" });
}

function volverDashboard() {
    document.getElementById("contenido-seccion")?.classList.add("oculto");

    document.querySelectorAll(".contenido-dashboard > article").forEach(elemento => {
        if (elemento.id !== "contenido-seccion") {
            elemento.classList.remove("oculto");
        }
    });

    document.querySelector(".contenido-dashboard > .titulo-seccion")?.classList.remove("oculto");
    document.querySelector(".contenido-dashboard > .subtitulo")?.classList.remove("oculto");
    document.querySelector(".contenido-dashboard > .temas-grid")?.classList.remove("oculto");
}

// =============================================
// 10. CHATBOT EDUSEX
// =============================================

function respuestaChat(pregunta) {
    const texto = pregunta.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

    if (texto.includes("embarazo")) {
        return "El embarazo adolescente puede prevenirse mediante información, orientación profesional y acceso a métodos anticonceptivos.";
    }

    if (texto.includes("condon") || texto.includes("preservativo")) {
        return "El condón es un método de barrera que ayuda a prevenir embarazos y reducir el riesgo de ITS cuando se utiliza correctamente.";
    }

    if (texto.includes("anticonceptivo") || texto.includes("metodo")) {
        return "Existen métodos de barrera, hormonales, intrauterinos y de emergencia. Un profesional de salud puede orientarte.";
    }

    if (texto.includes("its") || texto.includes("infeccion")) {
        return "Las ITS son infecciones que pueden transmitirse mediante contacto sexual. Las pruebas y la atención médica son importantes.";
    }

    if (texto.includes("salud")) {
        return "La salud sexual y reproductiva incluye el bienestar físico, emocional y social.";
    }

    if (texto.includes("consentimiento") || texto.includes("respeto")) {
        return "El consentimiento debe ser libre, informado y claro. Puede retirarse en cualquier momento.";
    }

    if (texto.includes("ayuda") || texto.includes("centro")) {
        return "Puedes acudir a un Centro de Salud de tu localidad o consultar la sección Centros de apoyo.";
    }

    if (texto.includes("hola")) {
        return "¡Hola! Bienvenido al chatbot EDUSEX. Estoy aquí para ayudarte con información educativa.";
    }

    return "Gracias por tu pregunta. No tengo información suficiente para responder con precisión. Consulta las preguntas frecuentes o acude a personal de salud.";
}

function enviarChat() {
    const entrada = document.getElementById("chat-pregunta");
    const mensajes = document.getElementById("chat-mensajes");

    if (!entrada || !mensajes) return;

    const pregunta = entrada.value.trim();
    if (!pregunta) return;

    const burbujaPregunta = document.createElement("div");
    burbujaPregunta.className = "chat-burbuja chat-persona";
    burbujaPregunta.textContent = pregunta;

    const burbujaRespuesta = document.createElement("div");
    burbujaRespuesta.className = "chat-burbuja chat-bot";
    burbujaRespuesta.textContent = respuestaChat(pregunta);

    mensajes.appendChild(burbujaPregunta);
    mensajes.appendChild(burbujaRespuesta);

    entrada.value = "";
    mensajes.scrollTop = mensajes.scrollHeight;
}

// =============================================
// 11. COMENTARIOS
// =============================================

function publicarComentario() {
    if (!usuarioActual) {
        alert("Debes iniciar sesión para comentar.");
        return;
    }

    const entrada = document.getElementById("nuevo-comentario");
    if (!entrada) return;

    const texto = entrada.value.trim();

    if (!texto) {
        alert("Escribe un comentario antes de publicar.");
        return;
    }

    comentarios = obtener("edusex_comentarios");

    if (!Array.isArray(comentarios)) comentarios = [];

    comentarios.unshift({
        id: Date.now(),
        nombre: usuarioActual.nombre,
        usuarioId: usuarioActual.id,
        texto,
        fecha: new Date().toLocaleString("es-MX")
    });

    guardar("edusex_comentarios", comentarios);

    entrada.value = "";
    mostrarComentarios();
}

function mostrarComentarios() {
    const lista = document.getElementById("lista-comentarios");
    if (!lista) return;

    comentarios = obtener("edusex_comentarios");

    if (!Array.isArray(comentarios)) comentarios = [];

    if (comentarios.length === 0) {
        lista.innerHTML = "<p>Aún no hay comentarios. ¡Sé el primero en participar!</p>";
        return;
    }

    lista.innerHTML = comentarios.map(c => `
        <div class="comentario">
            <div class="comentario-cabecera">
                <strong>${seguro(c.nombre)}</strong>
                <small>${seguro(c.fecha)}</small>
            </div>
            <p>${seguro(c.texto)}</p>
        </div>
    `).join("");
}
function mostrarComentariosAdmin() {
    const lista = document.getElementById("comentarios-admin");
    if (!lista) return;

    comentarios = obtener("edusex_comentarios");

    if (!Array.isArray(comentarios)) comentarios = [];

    if (comentarios.length === 0) {
        lista.innerHTML = "<p>No hay comentarios publicados.</p>";
        return;
    }

    lista.innerHTML = comentarios.map(c => `
        <div class="comentario">
            <strong>${seguro(c.nombre)}</strong>
            <small>${seguro(c.fecha)}</small>
            <p>${seguro(c.texto)}</p>

            <button class="btn-eliminar"
                onclick="eliminarComentario(${Number(c.id)})">
                Eliminar comentario
            </button>
        </div>
    `).join("");
}


function eliminarComentario(id) {
    if (!confirm("¿Deseas eliminar este comentario?")) return;

    comentarios = obtener("edusex_comentarios");

    comentarios = comentarios.filter(c => c.id !== id);

    guardar("edusex_comentarios", comentarios);

    mostrarComentariosAdmin();
    mostrarComentarios();
}

// =============================================
// 12. RECURSOS DEL ADMINISTRADOR
// =============================================

function publicarRecurso() {
    const titulo = document.getElementById("recurso-titulo")?.value.trim();
    const descripcion = document.getElementById("recurso-descripcion")?.value.trim();
    const enlace = document.getElementById("recurso-enlace")?.value.trim();
    const categoria = document.getElementById("recurso-categoria")?.value || "Material informativo";
    const mensaje = document.getElementById("recurso-mensaje");

    if (!titulo || !descripcion) {
        if (mensaje) {
            mensaje.textContent = "Completa el título y la descripción.";
            mensaje.style.color = "red";
        }
        return;
    }

    if (enlace) {
        try {
            const url = new URL(enlace);
            if (url.protocol !== "https:" && url.protocol !== "http:") {
                throw new Error("Enlace no permitido");
            }
        } catch {
            if (mensaje) {
                mensaje.textContent = "Escribe un enlace válido.";
                mensaje.style.color = "red";
            }
            return;
        }
    }

    recursos = obtener("edusex_recursos");

    if (!Array.isArray(recursos)) recursos = [];

    recursos.unshift({
        id: Date.now(),
        titulo,
        descripcion,
        enlace,
        categoria,
        fecha: new Date().toLocaleDateString("es-MX")
    });

    guardar("edusex_recursos", recursos);

    if (mensaje) {
        mensaje.textContent = "¡Recurso publicado correctamente!";
        mensaje.style.color = "green";
    }

    document.getElementById("recurso-titulo").value = "";
    document.getElementById("recurso-descripcion").value = "";
    document.getElementById("recurso-enlace").value = "";

    mostrarRecursosAdmin();
    mostrarRecursosUsuario();
    actualizarEstadisticas();
}

function mostrarRecursosAdmin() {
    const lista = document.getElementById("lista-admin");
    if (!lista) return;

    recursos = obtener("edusex_recursos");

    if (!Array.isArray(recursos)) recursos = [];

    if (recursos.length === 0) {
        lista.innerHTML = "<p>Aún no hay recursos publicados.</p>";
        return;
    }

    lista.innerHTML = recursos.map(r => `
        <div class="recurso">
            <h3>${seguro(r.titulo)}</h3>
            <p>${seguro(r.descripcion)}</p>
            <small>${seguro(r.categoria)} | ${seguro(r.fecha)}</small>

            ${r.enlace ? `
                <p>
                    <a href="${seguro(r.enlace)}"
                       target="_blank"
                       rel="noopener noreferrer">
                       Consultar recurso
                    </a>
                </p>
            ` : ""}

            <button class="btn-eliminar"
                onclick="eliminarRecurso(${Number(r.id)})">
                Eliminar recurso
            </button>
        </div>
    `).join("");
}
function mostrarRecursosUsuario() {
    const lista = document.getElementById("recursos-publicados");
    if (!lista) return;

    recursos = obtener("edusex_recursos");

    if (!Array.isArray(recursos)) recursos = [];

    if (recursos.length === 0) {
        lista.innerHTML =
            "<p>Próximamente se publicarán nuevos recursos.</p>";
        return;
    }

    lista.innerHTML = recursos.map(r => `
        <div class="recurso">
            <h3>${seguro(r.titulo)}</h3>
            <p>${seguro(r.descripcion)}</p>
            <small>${seguro(r.categoria)} | ${seguro(r.fecha)}</small>

            ${r.enlace ? `
                <p>
                    <a href="${seguro(r.enlace)}"
                       target="_blank"
                       rel="noopener noreferrer">
                       Ver material
                    </a>
                </p>
            ` : ""}
        </div>
    `).join("");
}

function eliminarRecurso(id) {
    if (!confirm("¿Estás seguro de eliminar este recurso?")) return;

    recursos = obtener("edusex_recursos");

    recursos = recursos.filter(r => r.id !== id);

    guardar("edusex_recursos", recursos);

    mostrarRecursosAdmin();
    mostrarRecursosUsuario();
    actualizarEstadisticas();
}

// =============================================
// 13. ESTADÍSTICAS DEL ADMINISTRADOR
// =============================================

function actualizarEstadisticas() {
    usuarios = obtener("edusex_usuarios");
    recursos = obtener("edusex_recursos");
    comentarios = obtener("edusex_comentarios");

    const totalUsuarios = document.getElementById("total-usuarios");
    const totalRecursos = document.getElementById("total-recursos");
    const totalComentarios = document.getElementById("total-comentarios");

    if (totalUsuarios) totalUsuarios.textContent = usuarios.length;
    if (totalRecursos) totalRecursos.textContent = recursos.length;
    if (totalComentarios) totalComentarios.textContent = comentarios.length;
}

// =============================================
// 14. LISTA DE USUARIOS PARA ADMINISTRADOR
// =============================================

function mostrarUsuariosAdmin() {
    const lista = document.getElementById("admin-lista-usuarios");
    if (!lista) return;

    usuarios = obtener("edusex_usuarios");

    if (!Array.isArray(usuarios)) usuarios = [];

    if (usuarios.length === 0) {
        lista.innerHTML = "<p>Aún no hay usuarios registrados.</p>";
        return;
    }

    lista.innerHTML = usuarios.map(u => `
        <div class="usuario-admin">
            <h3>${seguro(u.nombre)}</h3>
            <p>Correo: ${seguro(u.correo)}</p>
            <small>Registro: ${seguro(u.fecha || "Sin fecha")}</small>
            <button onclick="eliminarUsuario(${Number(u.id)})">
                Eliminar usuario
            </button>
        </div>
    `).join("");
}

function eliminarUsuario(id) {
    if (!confirm("¿Deseas eliminar esta cuenta?")) return;

    usuarios = obtener("edusex_usuarios");

    usuarios = usuarios.filter(u => u.id !== id);

    guardar("edusex_usuarios", usuarios);

    mostrarUsuariosAdmin();
    actualizarEstadisticas();
}

// =============================================
// 15. INICIALIZACIÓN
// =============================================

document.addEventListener("DOMContentLoaded", () => {
    usuarios = obtener("edusex_usuarios");
    recursos = obtener("edusex_recursos");
    comentarios = obtener("edusex_comentarios");

    if (!Array.isArray(usuarios)) usuarios = [];
    if (!Array.isArray(recursos)) recursos = [];
    if (!Array.isArray(comentarios)) comentarios = [];

    actualizarEstadisticas();
});
