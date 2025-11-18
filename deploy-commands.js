// deploy-commands.js — registra slash commands en tu GUILD
import 'dotenv/config';
import { REST, Routes } from 'discord.js';

const { APP_ID, BOT_TOKEN, GUILD_ID } = process.env;

if (!APP_ID || !BOT_TOKEN || !GUILD_ID) {
  console.error('Faltan APP_ID, BOT_TOKEN o GUILD_ID en .env');
  process.exit(1);
}

/** ================= DNI ================= **/
const dniCommands = [
  {
    name: 'registrar-dni',
    description: 'Registrar/actualizar tu DNI',
    options: [
      { name: 'usuario_roblox', type: 3, description: 'Usuario de Roblox', required: true },
      { name: 'nombre',         type: 3, description: 'Nombre',            required: true },
      { name: 'apellido',       type: 3, description: 'Apellido',          required: true },
      { name: 'fecha_nacimiento', type: 3, description: 'YYYY-MM-DD',      required: true },
      { name: 'tipo_sangre',    type: 3, description: 'Tipo de sangre (A+)', required: true },
      { name: 'genero',         type: 3, description: 'Género',            required: true },
      { name: 'foto',           type: 3, description: 'URL de foto',       required: false }
    ]
  },
  {
    name: 'dni',
    description: 'Ver tu DNI (o de otro si tienes permiso)',
    options: [
      { name: 'usuario', type: 6, description: 'Usuario de Discord', required: false },
      { name: 'roblox',  type: 3, description: 'Usuario de Roblox',  required: false }
    ]
  },
  { name: 'borrar-dni', description: 'Eliminar tu DNI' }
];

/** =============== POLICÍA (PD) =============== **/
const pdCommands = [
  {
    name: 'pd-caso',
    description: 'Gestión de casos policiales',
    options: [
      {
        type: 1, // SUB_COMMAND
        name: 'nueva',
        description: 'Crear un nuevo caso',
        options: [
          { name: 'sujeto',    type: 6, description: 'Usuario de Discord', required: true },
          { name: 'tipo',      type: 3, description: 'Tipo de incidente',  required: true,
            choices: [
              { name: 'Arresto', value: 'arresto' },
              { name: 'Robo',    value: 'robo' },
              { name: 'Alteración del orden', value: 'alteracion' },
              { name: 'Tránsito', value: 'transito' },
              { name: 'Otro',     value: 'otro' }
            ]
          },
          { name: 'severidad', type: 3, description: 'Severidad', required: true,
            choices: [
              { name: 'Baja',  value: 'baja' },
              { name: 'Media', value: 'media' },
              { name: 'Alta',  value: 'alta' }
            ]
          },
          { name: 'ubicacion',   type: 3, description: 'Ubicación',           required: false },
          { name: 'resumen',     type: 3, description: 'Resumen breve',       required: false },
          { name: 'cargos',      type: 3, description: 'Cargos (una por línea)', required: false },
          { name: 'evidence_url',type: 3, description: 'URL de evidencia (o adjunta archivo)', required: false }
        ]
      },
      {
        type: 1, // SUB_COMMAND
        name: 'ver',
        description: 'Ver un caso',
        options: [
          { name: 'case_id', type: 3, description: 'WPD-YYYY-####', required: false },
          { name: 'usuario', type: 6, description: 'Usuario de Discord', required: false },
          { name: 'roblox',  type: 3, description: 'Usuario de Roblox',  required: false }
        ]
      },
      {
        type: 1, // SUB_COMMAND
        name: 'cerrar',
        description: 'Cerrar un caso (solo Juez)',
        options: [
          { name: 'case_id',   type: 3, description: 'WPD-YYYY-####', required: true },
          { name: 'resultado', type: 3, description: 'Resultado/Sentencia', required: false },
          { name: 'multa',     type: 4, description: 'Multa en $',    required: false },
          { name: 'carcel_min',type: 4, description: 'Cárcel (min)',  required: false },
          { name: 'puntos',    type: 4, description: 'Puntos',        required: false },
          { name: 'observaciones', type: 3, description: 'Notas/observaciones', required: false }
        ]
      }
    ]
  }
];

/** ============== SERVER (Votación/Estado) ============== **/
const serverCommands = [
  {
    name: 'server',
    description: 'Votación y estado del servidor',
    options: [
      {
        type: 1, // SUB_COMMAND
        name: 'abrir-votacion',
        description: 'Abrir una votación para disponibilidad',
        options: [
          { name: 'descripcion', type: 3, description: 'Texto de la votación', required: false },
          { name: 'duracion_min', type: 4, description: 'Duración en minutos (0 = manual)', required: false }
        ]
      },
      {
        type: 1,
        name: 'cerrar-votacion',
        description: 'Cerrar la votación activa'
      },
      {
        type: 1, // SUB_COMMAND
        name: 'estado',
        description: 'Publicar estado (abierto/cerrado/actualización)',
        options: [
          { name: 'tipo', type: 3, description: 'Estado', required: true,
            choices: [
              { name: 'Abierto',          value: 'open' },
              { name: 'Cerrado',          value: 'closed' },
              { name: 'En actualización', value: 'updating' }
            ]
          },
          { name: 'codigo',      type: 3, description: 'Código del servidor (solo si abierto)', required: false },
          { name: 'descripcion', type: 3, description: 'Notas/Descripción breve', required: false }
        ]
      }
    ]
  }
];

/** ============== SAY ============== **/
const sayCommand = [
  {
    name: 'say',
    description: 'Hablar como el bot en un canal',
    options: [
      { name: 'canal', type: 7, description: 'Canal de destino', required: true },
      { name: 'mensaje', type: 3, description: 'Contenido a enviar', required: true },
      { name: 'embed', type: 5, description: 'Enviar como embed', required: false }
    ]
  }
];

/** ============== LICENCIAS ============== **/
const licenciaCommands = [
  {
    name: 'licencia',
    description: 'Gestión de licencias de conducir',
    options: [
      {
        type: 1,
        name: 'tramitar',
        description: 'Solicitar o renovar tu licencia',
        options: [
          {
            name: 'tipo',
            type: 3,
            description: 'Tipo de licencia',
            required: true,
            choices: [
              { name: 'Tipo A', value: 'A' },
              { name: 'Tipo B', value: 'B' },
              { name: 'Tipo C', value: 'C' }
            ]
          },
          { name: 'notas', type: 3, description: 'Notas adicionales', required: false }
        ]
      },
      {
        type: 1,
        name: 'mostrar',
        description: 'Mostrar una licencia',
        options: [
          { name: 'usuario', type: 6, description: 'Usuario a consultar', required: false }
        ]
      },
      {
        type: 2, // SUB_COMMAND_GROUP
        name: 'estado',
        description: 'Actualizar estados',
        options: [
          {
            type: 1,
            name: 'set',
            description: 'Actualizar el estado de una licencia',
            options: [
              { name: 'usuario', type: 6, description: 'Usuario objetivo', required: true },
              {
                name: 'estado',
                type: 3,
                description: 'Nuevo estado',
                required: true,
                choices: [
                  { name: 'Válida', value: 'valida' },
                  { name: 'Suspendida', value: 'suspendida' },
                  { name: 'Revocada', value: 'revocada' }
                ]
              },
              { name: 'notas', type: 3, description: 'Motivo/notas', required: false }
            ]
          }
        ]
      }
    ]
  }
];

/** ============== WARNINGS ============== **/
const warnCommands = [
  {
    name: 'warn',
    description: 'Sistema de warnings disciplinarios',
    options: [
      {
        type: 1,
        name: 'add',
        description: 'Agregar un warning',
        options: [
          { name: 'usuario', type: 6, description: 'Usuario', required: true },
          {
            name: 'severidad',
            type: 3,
            description: 'Severidad',
            required: true,
            choices: [
              { name: 'Low', value: 'low' },
              { name: 'Medium', value: 'med' },
              { name: 'High', value: 'high' }
            ]
          },
          { name: 'razon', type: 3, description: 'Motivo', required: true }
        ]
      },
      {
        type: 1,
        name: 'list',
        description: 'Ver warnings',
        options: [
          { name: 'usuario', type: 6, description: 'Usuario', required: false }
        ]
      },
      {
        type: 1,
        name: 'clear',
        description: 'Limpiar warnings de un usuario',
        options: [
          { name: 'usuario', type: 6, description: 'Usuario', required: true }
        ]
      }
    ]
  }
];

/** ============== TICKETS ============== **/
const ticketCommands = [
  {
    name: 'ticket',
    description: 'Sistema de tickets privados',
    options: [
      {
        type: 1,
        name: 'abrir',
        description: 'Abrir un ticket',
        options: [
          { name: 'asunto', type: 3, description: 'Título del ticket', required: true },
          { name: 'detalle', type: 3, description: 'Detalle opcional', required: false }
        ]
      },
      {
        type: 1,
        name: 'cerrar',
        description: 'Cerrar un ticket',
        options: [
          { name: 'ticket_id', type: 4, description: 'ID numérico del ticket', required: false },
          { name: 'canal_actual', type: 5, description: 'Usar el canal actual', required: false }
        ]
      }
    ]
  }
];

/** ============== VERIFICACIÓN (Auto) ============== **/
const verificacionCommands = [
  {
    name: 'verificacion',
    description: 'Verifícate enlazando tu usuario de Roblox',
    options: [
      { name: 'roblox', type: 3, description: 'Usuario de Roblox', required: true }
    ]
  }
];

/** ============== Reglas ============== **/
const reglasCommands = [
  {
    name: 'reglas',
    description: 'Publicar las reglas del servidor o del roleplay',
    options: [
      {
        name: 'tipo',
        type: 3,
        description: 'Selecciona qué normativa quieres publicar',
        required: true,
        choices: [
          { name: 'Servidor', value: 'server' },
          { name: 'Roleplay', value: 'roleplay' }
        ]
      },
      { name: 'canal', type: 7, description: 'Canal de destino (por defecto, el actual)', required: false }
    ]
  }
];

/** ============== Solicitudes de rol (deptos) ============== **/
const roleApplicationCommands = [
  {
    name: 'solicitar-rol',
    description: 'Aplicar a un departamento oficial',
    options: [
      {
        name: 'departamento',
        type: 3,
        description: 'Selecciona el departamento',
        required: true,
        choices: [
          { name: 'Policía', value: 'police' },
          { name: 'Bomberos / Rescate', value: 'fire' },
          { name: 'Hospital / EMS', value: 'ems' },
          { name: 'LADOT / Servicios Civiles', value: 'dot' },
          { name: 'FBI — Investigaciones Federales', value: 'fbi' },
          { name: 'Cuerpos de Marines', value: 'marines' },
          { name: 'I.C.E USA', value: 'ice' },
          { name: 'Poder Judicial / Jueces', value: 'judge' }
        ]
      }
    ]
  }
];

// ===== Cuerpo final
const commands = [
  ...dniCommands,
  ...pdCommands,
  ...serverCommands,
  ...sayCommand,
  ...licenciaCommands,
  ...warnCommands,
  ...ticketCommands,
  ...verificacionCommands,
  ...roleApplicationCommands,
  ...reglasCommands
];

const rest = new REST({ version: '10' }).setToken(BOT_TOKEN);

(async () => {
  try {
    console.log('Registrando slash commands (GUILD)…');
    await rest.put(
      Routes.applicationGuildCommands(APP_ID, GUILD_ID),
      { body: commands }
    );
    console.log(`✅ Comandos de GUILD registrados para ${GUILD_ID}`);
  } catch (err) {
    console.error('Error registrando comandos:', err);
    process.exit(1);
  }
})();
