/**
 * 1. MODELO DE DATOS
 */
class Cita {
    constructor(id, nombre, apellidos, nacimiento, fechaCita, procedimiento, profesional, fechaRegistro = null) {
        this.id = id;
        this.nombre = nombre;
        this.apellidos = apellidos;
        this.nacimiento = nacimiento;
        this.fechaCita = fechaCita;
        this.procedimiento = procedimiento;
        this.profesional = profesional;
        this.fechaRegistro = fechaRegistro || new Date().toLocaleString();
    }
}

/**
 * 2. GESTOR DE LÓGICA CON JSONPlaceholder
 */
class GestorCitas {
    constructor() {
        this.citas = [];
        // Endpoint oficial de JSONPlaceholder
        this.API_URL = 'https://jsonplaceholder.typicode.com/posts';
    }

    async cargarCitas() {
        // Intentamos cargar de LocalStorage primero para persistencia real
        const locales = JSON.parse(localStorage.getItem('citas_dental'));

        if (locales && locales.length > 0) {
            this.citas = locales.map(c => new Cita(c.id, c.nombre, c.apellidos, c.nacimiento, c.fechaCita, c.procedimiento, c.profesional, c.fechaRegistro));
        } else {
            try {
                // Si no hay locales, pedimos 4 "posts" a JSONPlaceholder
                const response = await fetch(`${this.API_URL}?_limit=4`);
                const datosAPI = await response.json();
                
                // Adaptamos los posts de la API a nuestro formato de Cita
                this.citas = datosAPI.map(post => new Cita(
                    post.id, 
                    "Paciente",       // Nombre genérico
                    `API-${post.id}`, // Apellido basado en ID
                    "1995-05-10", 
                    new Date().toISOString(), 
                    post.title.substring(0, 20), // Usamos el 'title' como procedimiento
                    "Dr. JSONPlaceholder"
                ));
                this.guardarEnLocal();
            } catch (error) {
                console.error("Error API:", error);
            }
        }
    }

    async agregarCita(datos) {
        try {
            // Enviamos el POST a JSONPlaceholder
            const response = await fetch(this.API_URL, {
                method: 'POST',
                body: JSON.stringify(datos),
                headers: { 'Content-type': 'application/json; charset=UTF-8' }
            });

            const dataCita = await response.json();
            
            // JSONPlaceholder siempre devuelve ID 101, así que generamos uno único para nosotros
            const idUnico = Date.now();
            const nuevaCita = new Cita(idUnico, ...Object.values(datos));
            
            this.citas = [nuevaCita, ...this.citas];
            this.guardarEnLocal();
            return nuevaCita;
        } catch (error) {
            throw new Error("Fallo en la conexión");
        }
    }

    async eliminarCita(id) {
        try {
            // Simulación de DELETE en API externa
            await fetch(`${this.API_URL}/${id}`, { method: 'DELETE' });
            
            this.citas = this.citas.filter(c => c.id !== id);
            this.guardarEnLocal();
        } catch (error) {
            console.error("Error al borrar:", error);
        }
    }

    modificarCita(id, nuevosDatos) {
        this.citas = this.citas.map(c => c.id === id ? { ...c, ...nuevosDatos } : c);
        this.guardarEnLocal();
    }

    guardarEnLocal() {
        localStorage.setItem('citas_dental', JSON.stringify(this.citas));
    }
}

// --- 3. CONTROLADOR DEL DOM ---

const gestor = new GestorCitas();
const form = document.getElementById('formulario-cita');
const listaDiv = document.getElementById('lista-citas');
const btnGuardar = document.getElementById('btn-guardar');
const notificacion = document.getElementById('notificacion');
let editandoId = null;

const renderizarCitas = () => {
    listaDiv.innerHTML = '';
    
    gestor.citas.forEach(({ id, nombre, apellidos, fechaCita, procedimiento, profesional }) => {
        const div = document.createElement('div');
        div.className = 'cita-card';
        div.innerHTML = `
            <div class="info-paciente">
                <strong>${nombre} ${apellidos}</strong>
                <p>🦷 ${procedimiento} | 👨‍⚕️ ${profesional}</p>
                <p><small>📅 ${new Date(fechaCita).toLocaleString()}</small></p>
            </div>
            <div class="acciones">
                <button class="btn-edit" onclick="iniciarEdicion(${id})">Modificar</button>
                <button class="btn-delete" onclick="borrar(${id})">Eliminar</button>
            </div>
        `;
        listaDiv.appendChild(div);
    });
};

const avisar = (msg) => {
    notificacion.innerText = msg;
    setTimeout(() => notificacion.innerText = '', 3000);
};

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const datos = {
        nombre: document.getElementById('nombre').value,
        apellidos: document.getElementById('apellidos').value,
        nacimiento: document.getElementById('nacimiento').value,
        fechaCita: document.getElementById('fechaCita').value,
        procedimiento: document.getElementById('procedimiento').value,
        profesional: document.getElementById('profesional').value
    };

    try {
        if (editandoId) {
            gestor.modificarCita(editandoId, datos);
            editandoId = null;
            btnGuardar.innerText = "Agendar Cita";
            avisar("✅ Modificación guardada");
        } else {
            btnGuardar.innerText = "Conectando API...";
            await gestor.agregarCita(datos);
            avisar("🚀 Cita registrada exitosamente");
        }
        form.reset();
        renderizarCitas();
    } catch (e) {
        avisar("❌ Error de servidor");
    } finally {
        btnGuardar.innerText = editandoId ? "Guardar Cambios" : "Agendar Cita";
    }
});

window.borrar = async (id) => {
    if(confirm("¿Deseas eliminar esta cita?")) {
        await gestor.eliminarCita(id);
        renderizarCitas();
        avisar("🗑 Cita removida");
    }
};

window.iniciarEdicion = (id) => {
    const cita = gestor.citas.find(c => c.id === id);
    if (cita) {
        document.getElementById('nombre').value = cita.nombre;
        document.getElementById('apellidos').value = cita.apellidos;
        document.getElementById('nacimiento').value = cita.nacimiento;
        document.getElementById('fechaCita').value = cita.fechaCita;
        document.getElementById('procedimiento').value = cita.procedimiento;
        document.getElementById('profesional').value = cita.profesional;
        editandoId = id;
        btnGuardar.innerText = "Guardar Cambios";
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
};

// Arrancar aplicación
(async () => {
    await gestor.cargarCitas();
    renderizarCitas();
})();