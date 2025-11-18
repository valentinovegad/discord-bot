import 'dotenv/config';
import {
  Client,
  EmbedBuilder,
  GatewayIntentBits,
  Partials,
  PermissionsBitField,
  PermissionFlagsBits,
  AttachmentBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle
} from 'discord.js';
import { getPool, ensureSchema } from './db.js';
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';

/* =========================
   ENV / CONFIG
========================= */
const ROLE_CIUDADANO  = process.env.ROLE_CIUDADANO_ID  || '';
const ROLE_VERIFICADO = process.env.ROLE_VERIFICADO_ID || '';
const ROLE_PENDIENTE  = process.env.ROLE_PENDIENTE_ID  || '';
const STAFF_ROLE_ID   = process.env.STAFF_ROLE_ID      || '';
const VIEWER_ROLE_IDS = (process.env.VIEWER_ROLE_IDS || '')
  .split(',').map(s => s.trim()).filter(Boolean);
const parseIdList = (value) => (value || '').split(',').map((s) => s.trim()).filter(Boolean);

// PD (roles y canales del departamento policial)
const POLICE_ROLE_IDS        = (process.env.POLICE_ROLE_IDS || '')
  .split(',').map(s => s.trim()).filter(Boolean);
const PD_SUPERVISOR_ROLE_IDS = (process.env.PD_SUPERVISOR_ROLE_IDS || '')
  .split(',').map(s => s.trim()).filter(Boolean);
const JUDGE_ROLE_IDS         = (process.env.JUDGE_ROLE_IDS || '')
  .split(',').map(s => s.trim()).filter(Boolean);
const CASE_PREFIX            = process.env.CASE_PREFIX || 'WPD';
const PD_RECORDS_CHANNEL_ID  = process.env.PD_RECORDS_CHANNEL_ID || '';
const PD_RAPSHEET_CHANNEL_ID = process.env.PD_RAPSHEET_CHANNEL_ID || '';
const CON_CARGOS_ROLE_ID     = process.env.CON_CARGOS_ROLE_ID || '';

// Estado del servidor / votación
const SERVER_MANAGER_ROLE_IDS = (process.env.SERVER_MANAGER_ROLE_IDS || '')
  .split(',').map(s => s.trim()).filter(Boolean);
const SERVER_STATUS_CHANNEL_ID = process.env.SERVER_STATUS_CHANNEL_ID || '';
const VERIFICATION_LOG_CHANNEL_ID = process.env.VERIFICATION_LOG_CHANNEL_ID || '';
const WARNINGS_LOG_CHANNEL_ID = process.env.WARNINGS_LOG_CHANNEL_ID || '';
const SERVER_RULES_DOC_URL = process.env.SERVER_RULES_DOC_URL || '';
const ROLEPLAY_RULES_DOC_URL = process.env.ROLEPLAY_RULES_DOC_URL || '';
const RULES_IMAGE_URL = process.env.RULES_IMAGE_URL || '';
const RULES_ROLE_ID = process.env.RULES_ROLE_ID || '';
const VOTING_ROLE_ID = process.env.VOTING_ROLE_ID || '';
const VOTING_PING_ROLES = (process.env.VOTING_PING_ROLE_IDS || '').split(',').map((id) => id.trim()).filter(Boolean);
const RULES_PING_ROLES = (process.env.RULES_PING_ROLE_IDS || '').split(',').map((id) => id.trim()).filter(Boolean);

// Roles adicionales
const SAY_ALLOWED_ROLE_IDS = (process.env.SAY_ALLOWED_ROLE_IDS || '')
  .split(',').map(s => s.trim()).filter(Boolean);
const WARNING_LOW_ROLE_ID  = process.env.WARNING_LOW_ROLE_ID  || '';
const WARNING_MED_ROLE_ID  = process.env.WARNING_MED_ROLE_ID  || '';
const WARNING_HIGH_ROLE_ID = process.env.WARNING_HIGH_ROLE_ID || '';
const WARNING_ROLE_BY_SEVERITY = {
  low: WARNING_LOW_ROLE_ID,
  med: WARNING_MED_ROLE_ID,
  high: WARNING_HIGH_ROLE_ID
};

// Tickets
const TICKETS_CATEGORY_ID = process.env.TICKETS_CATEGORY_ID || '';
const APPLICATION_REVIEW_CHANNEL_ID = process.env.APPLICATION_REVIEW_CHANNEL_ID || '';
const ROLE_APPLICATION_DEPARTMENTS = {
  police: {
    label: 'Departamento de Policía',
    roleIds: parseIdList(process.env.ROLE_APP_POLICE_ROLE_IDS),
    questions: [
      'Explica tu experiencia previa en cuerpos de seguridad.',
      'Disponibilidad horaria dentro del servidor.',
      '¿Por qué deseas unirte al departamento policial?'
    ]
  },
  fire: {
    label: 'Bomberos / Rescate',
    roleIds: parseIdList(process.env.ROLE_APP_FIRE_ROLE_IDS),
    questions: [
      'Describe cualquier experiencia en atención de emergencias.',
      '¿Cómo reaccionarías ante una emergencia múltiple?',
      'Disponibilidad horaria dentro del servidor.'
    ]
  },
  ems: {
    label: 'Hospital / EMS',
    roleIds: parseIdList(process.env.ROLE_APP_EMS_ROLE_IDS),
    questions: [
      'Explica tus conocimientos médicos o de primeros auxilios.',
      '¿Cómo manejarías un paciente conflictivo?',
      'Disponibilidad horaria dentro del servidor.'
    ]
  },
  dot: {
    label: 'LADOT / Servicios Civiles',
    roleIds: parseIdList(process.env.ROLE_APP_DOT_ROLE_IDS),
    questions: [
      '¿Qué te motiva a unirte a LADOT?',
      'Describe cómo actuarías ante un cierre vial repentino.',
      'Disponibilidad horaria dentro del servidor.'
    ]
  },
  fbi: {
    label: 'FBI — Investigaciones Federales',
    roleIds: parseIdList(process.env.ROLE_APP_FBI_ROLE_IDS),
    questions: [
      '¿Qué experiencia tienes en investigación avanzada o trabajo encubierto?',
      'Describe una situación donde actuaste bajo presión y qué hiciste.',
      'Disponibilidad horaria dentro del servidor.'
    ]
  },
  marines: {
    label: 'Cuerpos de Marines',
    roleIds: parseIdList(process.env.ROLE_APP_MARINES_ROLE_IDS),
    questions: [
      'Describe tu disciplina y capacidad para acatar órdenes.',
      '¿Cómo manejarías un despliegue conjunto con otros departamentos?',
      'Disponibilidad horaria dentro del servidor.'
    ]
  },
  ice: {
    label: 'I.C.E USA',
    roleIds: parseIdList(process.env.ROLE_APP_ICE_ROLE_IDS),
    questions: [
      'Explica por qué deseas formar parte de I.C.E y qué aportarías.',
      '¿Cómo equilibrarías la seguridad con el trato humano durante operativos?',
      'Disponibilidad horaria dentro del servidor.'
    ]
  },
  judge: {
    label: 'Poder Judicial / Jueces',
    roleIds: parseIdList(process.env.ROLE_APP_JUDGE_ROLE_IDS),
    questions: [
      'Describe tu experiencia previa en temas legales o arbitrales.',
      '¿Cómo garantizarías imparcialidad ante casos complejos?',
      'Disponibilidad horaria dentro del servidor.'
    ]
  }
};

/* =========================
   CLIENT
========================= */
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.DirectMessages
  ],
  partials: [Partials.Channel]
});

/* =========================
   FONTS (opcional)
========================= */
try {
  GlobalFonts.registerFromPath('/System/Library/Fonts/Supplemental/Arial Bold.ttf', 'ArialBold');
} catch {}
try {
  GlobalFonts.registerFromPath('/System/Library/Fonts/Supplemental/Arial.ttf', 'Arial');
} catch {}

/* =========================
   HELPERS COMUNES
========================= */
function hasAnyRole(member, ids) {
  if (!ids?.length) return false;
  return ids.some(id => member?.roles?.cache?.has?.(id));
}
function isJudge(member) {
  return hasAnyRole(member, JUDGE_ROLE_IDS);
}
function isStaff(member) {
  return member?.permissions?.has?.(PermissionsBitField.Flags.ManageRoles) ||
         (STAFF_ROLE_ID && member?.roles?.cache?.has?.(STAFF_ROLE_ID));
}
function isPD(member) {
  return isStaff(member) || hasAnyRole(member, POLICE_ROLE_IDS);
}
function isPDSupervisor(member) {
  return isStaff(member) || hasAnyRole(member, PD_SUPERVISOR_ROLE_IDS);
}
function isServerManager(member) {
  return member?.permissions?.has?.(PermissionFlagsBits.ManageGuild) ||
         SERVER_MANAGER_ROLE_IDS.some(id => member?.roles?.cache?.has?.(id));
}

async function nextCaseId() {
  const yr = new Date().getFullYear();
  const [[row]] = await getPool().query('SELECT n FROM pd_case_seq WHERE yr=? FOR UPDATE', [yr]);
  if (!row) {
    await getPool().query('INSERT INTO pd_case_seq (yr, n) VALUES (?, 1)', [yr]);
    return `${CASE_PREFIX}-${yr}-0001`;
  } else {
    const n = row.n + 1;
    await getPool().query('UPDATE pd_case_seq SET n=? WHERE yr=?', [n, yr]);
    return `${CASE_PREFIX}-${yr}-${String(n).padStart(4, '0')}`;
  }
}

function calcAge(yyyy_mm_dd) {
  const parts = yyyy_mm_dd.split('-').map(Number);
  if (parts.length !== 3) return null;
  const [y, m, d] = parts;
  const dob = new Date(Date.UTC(y, m - 1, d));
  if (isNaN(dob.getTime())) return null;
  const now = new Date();
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const mo = now.getUTCMonth() - dob.getUTCMonth();
  const da = now.getUTCDate() - dob.getUTCDate();
  if (mo < 0 || (mo === 0 && da < 0)) age--;
  return age;
}

function canViewOthers(member) {
  try {
    if (isStaff(member)) return true;
    if (!VIEWER_ROLE_IDS.length) return false;
    return VIEWER_ROLE_IDS.some(id => member?.roles?.cache?.has?.(id));
  } catch {
    return false;
  }
}

async function setRoles(member, add = [], remove = []) {
  const me = member.guild.members.me;
  if (!me.permissions.has(PermissionsBitField.Flags.ManageRoles)) {
    throw new Error('El bot no tiene permiso para gestionar roles.');
  }
  for (const roleId of [...add, ...remove]) {
    const role = member.guild.roles.cache.get(roleId);
    if (role && role.position >= me.roles.highest.position) {
      throw new Error(`El rol ${role?.name} está por encima del bot en la jerarquía.`);
    }
  }
  if (add.length) await member.roles.add(add);
  if (remove.length) await member.roles.remove(remove);
}

function pad2(n) {
  return n.toString().padStart(2, '0');
}
function fmtDMY(date) {
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()}`;
}
function ymdFromAny(v) {
  if (!v) return '';
  if (v instanceof Date) {
    const year = v.getFullYear();
    const month = String(v.getMonth() + 1).padStart(2, '0');
    const day = String(v.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  if (typeof v === 'number') {
    const d = new Date(v);
    if (!isNaN(d)) return ymdFromAny(d);
  }
  const s = String(v);
  const m = s.match(/(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : s.slice(0, 10);
}
function dmyFromAny(v) {
  const ymd = ymdFromAny(v);
  if (!ymd) return '';
  const [year, month, day] = ymd.split('-');
  return `${day}/${month}/${year}`;
}

function hasSayPermission(member) {
  return isServerManager(member) || isStaff(member) || hasAnyRole(member, SAY_ALLOWED_ROLE_IDS);
}

function warningRoleForSeverity(severity) {
  return WARNING_ROLE_BY_SEVERITY[severity] || null;
}

async function syncWarningRoles(member, severity) {
  const add = [];
  if (severity) {
    const roleId = warningRoleForSeverity(severity);
    if (roleId) add.push(roleId);
  }
  const remove = Object.values(WARNING_ROLE_BY_SEVERITY)
    .filter(Boolean)
    .filter((roleId) => !add.includes(roleId));
  if (!add.length && !remove.length) return;
  await setRoles(member, add, remove);
}

function canManageWarnings(member) {
  return isServerManager(member) || isStaff(member);
}

function calcLicenseDates(base = Date.now(), years = 4) {
  const issuedAt = base;
  const expires = new Date(issuedAt);
  expires.setFullYear(expires.getFullYear() + years);
  return { issuedAt, expiresAt: expires.getTime() };
}

function formatDiscordTime(ts, style = 'R') {
  if (!ts) return '—';
  return `<t:${Math.floor(Number(ts) / 1000)}:${style}>`;
}

function buildLicenseEmbed(licenseRow, dniRow) {
  const embed = new EmbedBuilder()
    .setColor(0x2563eb)
    .setTitle(`Licencia tipo ${licenseRow.license_type}`)
    .addFields(
      { name: 'Titular', value: dniRow ? `${dniRow.nombre} ${dniRow.apellido}` : `<@${licenseRow.discord_id}>`, inline: true },
      { name: 'Estado', value: licenseRow.status, inline: true },
      { name: 'Emitida', value: formatDiscordTime(licenseRow.issued_at, 'D'), inline: true },
      { name: 'Expira', value: formatDiscordTime(licenseRow.expires_at, 'R'), inline: true }
    )
    .setTimestamp(new Date());
  if (licenseRow.notes) {
    embed.addFields({ name: 'Notas', value: licenseRow.notes.slice(0, 1024) });
  }
  return embed;
}

function buildRulesEmbed(type, guildName) {
  const isServer = type === 'server';
  const title = isServer ? '📘 Normativas generales del servidor' : '🎭 Reglas de Roleplay';
  const desc = isServer
    ? 'En este canal encontrarás las reglas oficiales del servidor, procesos administrativos y lineamientos para una experiencia ordenada.'
    : 'Lineamientos de rol estricto para mantener la inmersión. Léelos antes de participar en cualquier escena RP.';
  const bullets = [
    '🛡️ Es obligatorio que todos lean y comprendan estas normas antes de participar.',
    '🚫 El desconocimiento de las reglas no exime de sanciones.',
    '🤝 Mantén un ambiente respetuoso; cada interacción suma al realismo.',
    '🔄 Revisa este canal con frecuencia; las normativas pueden actualizarse en cualquier momento.'
  ];

  const embed = new EmbedBuilder()
    .setColor(isServer ? 0x3b82f6 : 0x8b5cf6)
    .setTitle(`${guildName || 'Servidor RP'} — ${isServer ? 'Normativa oficial' : 'Guías de Roleplay'}`)
    .setDescription(`**${title}**\n${desc}\n\n${bullets.join('\n')}`)
    .setFooter({ text: 'Cumple las reglas y ayuda a mantener la mejor experiencia en la ciudad.' })
    .setTimestamp(new Date());

  if (RULES_IMAGE_URL) {
    embed.setThumbnail(RULES_IMAGE_URL);
  }
  return embed;
}

function buildApplicationEmbed({ label, questions }, applicantId, answers) {
  const embed = new EmbedBuilder()
    .setColor(0x0ea5e9)
    .setTitle(`Solicitud — ${label}`)
    .addFields({ name: 'Solicitante', value: `<@${applicantId}>`, inline: true })
    .setTimestamp(new Date());
  questions.forEach((question, idx) => {
    embed.addFields({
      name: question,
      value: answers[idx] || '—'
    });
  });
  return embed;
}

async function postWarningLog(guild, content) {
  if (!WARNINGS_LOG_CHANNEL_ID) return false;
  if (!guild) return false;
  try {
    const ch = await guild.channels.fetch(WARNINGS_LOG_CHANNEL_ID);
    if (ch?.isTextBased()) {
      await ch.send({ content });
      return true;
    }
  } catch (err) {
    console.warn('No se pudo publicar en WARNINGS_LOG_CHANNEL_ID:', err);
  }
  return false;
}

function getTicketStaffRoleIds() {
  const set = new Set([
    STAFF_ROLE_ID,
    ...SERVER_MANAGER_ROLE_IDS,
    ...POLICE_ROLE_IDS,
    ...PD_SUPERVISOR_ROLE_IDS,
    ...JUDGE_ROLE_IDS
  ].filter(Boolean));
  return [...set];
}

function canManageTickets(member, openerId) {
  return member.id === openerId || isServerManager(member) || isStaff(member);
}

async function closeTicket(ticketRow, guild, closedById, reason = '') {
  await getPool().execute(
    'UPDATE tickets SET status="closed", closed_at=? WHERE id=?',
    [Date.now(), ticketRow.id]
  );
  if (!guild) return;
  try {
    const channel = await guild.channels.fetch(ticketRow.channel_id);
    if (!channel?.isTextBased()) return;
    await channel.send({ content: `🔒 Ticket cerrado por <@${closedById}>${reason ? ` — ${reason}` : ''}` }).catch(() => {});
    await channel.permissionOverwrites.edit(ticketRow.opener_discord_id, { ViewChannel: false }).catch(() => {});
    if (!channel.name.startsWith('closed-')) {
      await channel.setName(`closed-${channel.name}`.slice(0, 95)).catch(() => {});
    }
  } catch (err) {
    console.warn('No se pudo cerrar el canal del ticket:', err);
  }
}

async function generateTranscript(channel, limit = 100) {
  if (!channel?.isTextBased()) {
    return Buffer.from('Canal no disponible.', 'utf8');
  }
  const messages = await channel.messages.fetch({ limit }).catch(() => null);
  if (!messages) return Buffer.from('No se pudieron leer los mensajes.', 'utf8');
  const sorted = [...messages.values()].sort((a, b) => a.createdTimestamp - b.createdTimestamp);
  const lines = sorted.map((msg) => {
    const timestamp = new Date(msg.createdTimestamp).toISOString();
    const author = msg.author?.tag ?? msg.author?.id ?? 'Usuario desconocido';
    const attachments = msg.attachments?.size
      ? ` [adjuntos: ${[...msg.attachments.values()].map((att) => att.url).join(', ')}]`
      : '';
    const content = msg.cleanContent || '(sin contenido)';
    return `[${timestamp}] ${author}: ${content}${attachments}`;
  });
  return Buffer.from(lines.join('\n') || 'Sin mensajes registrados.', 'utf8');
}

/* =========================
   CONFIG — Votación/Estado Servidor
========================= */
const MIN_VOTES = Number(process.env.MIN_VOTES ?? 8);
const VOTE_DURATION_MIN = Number(process.env.VOTE_DURATION_MIN ?? 10);
const SERVER_ICON_URL = process.env.SERVER_ICON_URL || null;     // opcional
const SERVER_BANNER_URL = process.env.SERVER_BANNER_URL || null; // opcional

function addBrandingTo(embed, guild) {
  if (SERVER_ICON_URL) {
    embed.setAuthor({ name: guild?.name ?? 'Servidor', iconURL: SERVER_ICON_URL });
  }
  if (SERVER_BANNER_URL) {
    embed.setImage(SERVER_BANNER_URL);
  }
  return embed;
}

function bigHeaderText(text) {
  // Agrega un punto grande (●) al inicio del texto para usar como encabezado visual
  return `● ${text}`;
}

function voteOpenEmbed({ descripcion }) {
  const embed = new EmbedBuilder()
    .setColor(0x2563eb)
    .setTitle(bigHeaderText('Votación para abrir la ciudad'))
    .setDescription(
      `⚠️ **La votación está abierta.**\n${descripcion}\n\n` +
      `**Reacciona con los botones** para indicar si estás disponible.`
    )
    .addFields(
      { name: 'Votos Obtenidos', value: '0', inline: true },
      { name: 'Votos Faltantes', value: String(MIN_VOTES), inline: true }
    )
    .setFooter({ text: `Se requiere un mínimo de ${MIN_VOTES} votos` })
    .setTimestamp(new Date());
  return embed;
}

function voteClosedEmbed({ ok, got, need }) {
  const falta = Math.max(need - got, 0);
  const embed = new EmbedBuilder()
    .setTimestamp(new Date())
    .setFooter({ text: 'Gracias por su participación.' });
  if (ok) {
    embed.setColor(0x22c55e)
      .setTitle('🟢 Votación Aprobada')
      .setDescription('✅ **Se alcanzó el mínimo de votos requeridos.** La ciudad puede abrirse.')
      .addFields(
        { name: 'Votos Obtenidos', value: String(got), inline: true },
        { name: 'Mínimo Requerido', value: String(need), inline: true }
      );
  } else {
    embed.setColor(0xef4444)
      .setTitle('🔴 Votación Fallida')
      .setDescription(`⚠️ **No se alcanzó el mínimo de ${need} votos necesarios.** La ciudad permanecerá cerrada.`)
      .addFields(
        { name: 'Votos Obtenidos', value: String(got), inline: true },
        { name: 'Votos Faltantes', value: String(falta), inline: true }
      );
  }
  return embed;
}

function statusOpenEmbed({ codigo, desc }) {
  const embed = new EmbedBuilder()
    .setColor(0x22c55e)
    .setTitle('🟢 Servidor ABIERTO');
  const codeText = codigo ? `\`${codigo}\`` : '`—`';
  const description =
    '¡Bienvenido! La ciudad está **abierta**.\n\n' +
    `**Código de acceso:** ${codeText}\n\n` +
    '**Indicaciones:**\n' +
    '• Respeta las reglas RP en todo momento.\n' +
    '• Reporta cualquier incidencia a Staff por tickets.\n' +
    (desc ? `\n**Notas:** ${desc}` : '');
  embed.setDescription(description);
  embed.setTimestamp(new Date());
  return embed;
}

function statusClosedEmbed({ desc }) {
  const embed = new EmbedBuilder()
    .setColor(0xef4444)
    .setTitle('🔴 Servidor CERRADO')
    .setDescription(
      `La ciudad está **cerrada** actualmente.\n\n` +
      `**Motivo/Notas:** ${desc || 'Mantenimiento, falta de personal o decisión administrativa.'}\n\n` +
      `Mantente atento a este canal para próximas aperturas.`
    )
    .setTimestamp(new Date());
  return embed;
}

function statusUpdatingEmbed({ desc }) {
  const embed = new EmbedBuilder()
    .setColor(0xf59e0b)
    .setTitle('🟡 Servidor en ACTUALIZACIÓN')
    .setDescription(
      `Estamos aplicando **mejoras y/o reparaciones**.\n\n` +
      `Durante este periodo el acceso está restringido.\n` +
      (desc ? `\n**Notas:** ${desc}` : '')
    )
    .setTimestamp(new Date());
  return embed;
}

/* =========================
   BANNER DEL SERVIDOR
========================= */
async function postOrReplaceBanner(channelId, payload, kind) {
  try {
    const [[prev]] = await getPool().query('SELECT message_id FROM server_banner WHERE channel_id=?', [channelId]);
    if (prev?.message_id) {
      try {
        const channel = await client.channels.fetch(channelId);
        if (channel?.isTextBased()) {
          const oldMsg = await channel.messages.fetch(prev.message_id).catch(() => null);
          if (oldMsg) {
            await oldMsg.delete().catch(() => {});
          }
        }
      } catch {}
    }
  } catch {}
  const channel = await client.channels.fetch(channelId);
  if (!channel?.isTextBased()) {
    throw new Error('El canal de estado no es de texto.');
  }
  const message = await channel.send(payload);
  await getPool().execute(
    `REPLACE INTO server_banner (channel_id, message_id, kind, updated_at)
     VALUES (?, ?, ?, ?)`,
    [channelId, message.id, kind, Date.now()]
  );
  return message;
}

/* =========================
   EMBEDS — Casos PD
========================= */
function caseEmbed(base, cargos = [], evidCount = 0) {
  const embed = new EmbedBuilder()
    .setTitle(`Caso ${base.case_id} — ${base.estado.toUpperCase()}`)
    .addFields(
      { name: 'Sujeto', value: `<@${base.sujeto_discord_id}>`, inline: true },
      { name: 'Tipo', value: base.tipo || '—', inline: true },
      { name: 'Severidad', value: base.severidad || '—', inline: true }
    )
    .addFields({ name: 'Resumen', value: base.resumen || '—' })
    .setFooter({ text: `Creado por ${base.creado_por}` })
    .setTimestamp(new Date(Number(base.creado_at)))
    .setColor(base.estado === 'cerrado' ? 0x64748b : 0x2563eb);
  if (cargos.length) {
    const cargosList = cargos.slice(0, 6).map(c =>
      `• **${c.codigo}** — ${c.descripcion} \`${c.nivel}\` (${c.multa || 0}$, ${c.carcel_min || 0}m)`
    ).join('\n');
    embed.addFields({ name: 'Cargos', value: cargosList });
  }
  embed.addFields({ name: 'Evidencias', value: String(evidCount) });
  return embed;
}

/* =========================
   RENDER DNI (PNG)
========================= */
async function renderDniCard(row, opts = {}) {
  const W = 1400, H = 900;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');

  // Fondo con degradado
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#e6ebf5');
  grad.addColorStop(1, '#d4d9e6');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Marca de agua de texto grande
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = '#204c8c';
  ctx.font = 'bold 200px Arial, ArialBold, Sans-Serif';
  ctx.fillText('WASHINGTON', 80, 320);
  ctx.globalAlpha = 1;

  // Borde
  ctx.strokeStyle = '#8291b3';
  ctx.lineWidth = 6;
  ctx.strokeRect(30, 30, W - 60, H - 60);

  // Encabezado (nombre del servidor y título del documento)
  ctx.fillStyle = '#1f3d7a';
  ctx.font = 'bold 60px Arial, ArialBold, Sans-Serif';
  const titulo = (opts.serverName || 'WASHINGTON RP').toUpperCase();
  ctx.fillText(titulo, 60, 110);
  ctx.font = 'bold 40px Arial, ArialBold, Sans-Serif';
  ctx.fillText('DOCUMENTO DE IDENTIDAD', 60, 160);

  // Marco para la foto (rectángulo con esquinas redondeadas)
  const PHOTO_X = 80, PHOTO_Y = 220, PHOTO_W = 420, PHOTO_H = 520, R = 22;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(PHOTO_X + R, PHOTO_Y);
  ctx.arcTo(PHOTO_X + PHOTO_W, PHOTO_Y, PHOTO_X + PHOTO_W, PHOTO_Y + PHOTO_H, R);
  ctx.arcTo(PHOTO_X + PHOTO_W, PHOTO_Y + PHOTO_H, PHOTO_X, PHOTO_Y + PHOTO_H, R);
  ctx.arcTo(PHOTO_X, PHOTO_Y + PHOTO_H, PHOTO_X, PHOTO_Y, R);
  ctx.arcTo(PHOTO_X, PHOTO_Y, PHOTO_X + PHOTO_W, PHOTO_Y, R);
  ctx.closePath();
  ctx.clip();
  const fotoUrl = row.foto_url || opts.avatarUrl || null;
  if (fotoUrl) {
    try {
      const img = await loadImage(fotoUrl);
      const scale = Math.max(PHOTO_W / img.width, PHOTO_H / img.height);
      const iw = img.width * scale;
      const ih = img.height * scale;
      const ix = PHOTO_X + (PHOTO_W - iw) / 2;
      const iy = PHOTO_Y + (PHOTO_H - ih) / 2;
      ctx.drawImage(img, ix, iy, iw, ih);
    } catch {
      ctx.fillStyle = '#b9c3d9';
      ctx.fillRect(PHOTO_X, PHOTO_Y, PHOTO_W, PHOTO_H);
    }
  } else {
    ctx.fillStyle = '#b9c3d9';
    ctx.fillRect(PHOTO_X, PHOTO_Y, PHOTO_W, PHOTO_H);
  }
  ctx.restore();
  ctx.strokeStyle = '#96a6c8';
  ctx.lineWidth = 4;
  ctx.strokeRect(PHOTO_X, PHOTO_Y, PHOTO_W, PHOTO_H);

  // Datos personales
  const L = 560;
  const TOP = 240;
  const LH = 90;
  const birthDateStr = dmyFromAny(row.fecha_nacimiento);
  const dataFields = [
    { label: 'Nombre',     value: (row.nombre || '—').toUpperCase() },
    { label: 'Apellidos',  value: (row.apellido || '—').toUpperCase() },
    { label: 'Usuario',    value: row.roblox_username || '—' },
    { label: 'Nacimiento', value: birthDateStr || '—' },
    { label: 'Sangre',     value: row.tipo_sangre || '—' },
    { label: 'Sexo',       value: (row.genero || '—').toUpperCase() }
  ];
  ctx.font = 'bold 40px Arial, ArialBold, Sans-Serif';
  const LABEL_W = Math.max(...dataFields.map(d => ctx.measureText(`${d.label.toUpperCase()}:`).width));
  const GUTTER = 20;
  const valueX = L + LABEL_W + GUTTER;
  const RIGHT_MARGIN = 80;
  const maxValueW = (W - RIGHT_MARGIN) - valueX;

  function drawClamped(text, x, y, font, color, maxWidth) {
    ctx.font = font;
    ctx.fillStyle = color;
    let t = String(text);
    if (ctx.measureText(t).width <= maxWidth) {
      ctx.fillText(t, x, y);
      return;
    }
    while (t.length && ctx.measureText(t + '…').width > maxWidth) {
      t = t.slice(0, -1);
    }
    ctx.fillText(t + '…', x, y);
  }
  dataFields.forEach((d, i) => {
    const y = TOP + i * LH;
    ctx.font = 'bold 40px Arial, ArialBold, Sans-Serif';
    ctx.fillStyle = '#1f3d7a';
    ctx.fillText(`${d.label.toUpperCase()}:`, L, y);
    drawClamped(d.value, valueX, y, 'bold 45px Arial, ArialBold, Sans-Serif', '#0e1726', maxValueW);
  });

  // Código de DNI y fecha de expedición
  const issueDate = fmtDMY(new Date());
  const dniCode = `WAS-${String(row.discord_id).slice(-3)}-${String(row.id || 0).padStart(3, '0')}`;
  ctx.fillStyle = '#0e1726';
  ctx.font = 'bold 54px Arial, ArialBold, Sans-Serif';
  ctx.fillText(`# ${dniCode}`, 80, H - 80);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#1f3d7a';
  ctx.font = 'bold 56px Arial, ArialBold, Sans-Serif';
  ctx.fillText('EXPEDIDA', W - 80, H - 135);
  ctx.fillStyle = '#0e1726';
  ctx.font = 'bold 54px Arial, ArialBold, Sans-Serif';
  ctx.fillText(issueDate, W - 80, H - 70);
  ctx.textAlign = 'left';

  return canvas.toBuffer('image/png');
}

/* =========================
   READY
========================= */
client.once('ready', async () => {
  await ensureSchema();
  await getPool().query('SELECT 1');
  console.log(`✅ Conectado a MySQL y bot listo como ${client.user.tag}`);
});

/* =========================
   INTERACTIONS
========================= */
client.on('interactionCreate', async (interaction) => {
  if (interaction.isChatInputCommand()) {
    const { commandName } = interaction;
    /* ===== /registrar-dni ===== */
    if (commandName === 'registrar-dni') {
      const roblox   = interaction.options.getString('usuario_roblox', true);
      const nombre   = interaction.options.getString('nombre', true);
      const apellido = interaction.options.getString('apellido', true);
      const fechaRaw = interaction.options.getString('fecha_nacimiento', true);
      const fecha    = ymdFromAny(fechaRaw);
      const tipo     = interaction.options.getString('tipo_sangre', true);
      const genero   = interaction.options.getString('genero', true);
      const foto     = interaction.options.getString('foto') || '';

      const edad = calcAge(fecha);
      if (edad === null || edad < 0 || edad > 120) {
        await interaction.reply({ content: '❌ Fecha inválida. Usa **YYYY-MM-DD**.', ephemeral: true });
        return;
      }

      await getPool().execute(
        `INSERT INTO dni(
           discord_id, roblox_username, nombre, apellido,
           fecha_nacimiento, edad, tipo_sangre, genero,
           foto_url, estado, actualizado_at
         )
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'aprobado', ?)
         ON DUPLICATE KEY UPDATE
           roblox_username = VALUES(roblox_username),
           nombre          = VALUES(nombre),
           apellido        = VALUES(apellido),
           fecha_nacimiento= VALUES(fecha_nacimiento),
           edad            = VALUES(edad),
           tipo_sangre     = VALUES(tipo_sangre),
           genero          = VALUES(genero),
           foto_url        = VALUES(foto_url),
           estado          = 'aprobado',
           actualizado_at  = VALUES(actualizado_at)`,
        [
          interaction.user.id, roblox, nombre, apellido,
          fecha, edad, tipo, genero, foto, Date.now()
        ]
      );

      // Actualiza roles del usuario al registrar DNI
      try {
        const member = await interaction.guild.members.fetch(interaction.user.id);
        const addRoles = [];
        const removeRoles = [];
        if (ROLE_VERIFICADO) addRoles.push(ROLE_VERIFICADO);
        if (ROLE_CIUDADANO) addRoles.push(ROLE_CIUDADANO);
        if (VOTING_ROLE_ID) addRoles.push(VOTING_ROLE_ID);
        if (ROLE_PENDIENTE) removeRoles.push(ROLE_PENDIENTE);
        await setRoles(member, addRoles, removeRoles);
      } catch (e) {
        console.warn('No se pudieron actualizar roles:', e);
      }

      await interaction.reply({ content: '✅ **DNI creado y aprobado**. Tus roles han sido actualizados.' });
      return;
    }

    /* ===== /reglas ===== */
    if (commandName === 'reglas') {
      await interaction.deferReply({ ephemeral: true });
      if (!isServerManager(interaction.member)) {
        await interaction.editReply({ content: '❌ Solo staff puede publicar las reglas.' });
        return;
      }
      const tipo = interaction.options.getString('tipo', true); // server | roleplay
      const targetChannel = interaction.options.getChannel('canal') || interaction.channel;
      if (!targetChannel?.isTextBased()) {
        await interaction.editReply({ content: '⚠️ Debes elegir un canal de texto válido.' });
        return;
      }
      const docUrl = tipo === 'server' ? SERVER_RULES_DOC_URL : ROLEPLAY_RULES_DOC_URL;
      if (!docUrl) {
        await interaction.editReply({
          content: `⚠️ No se configuró la URL para ${tipo === 'server' ? 'SERVER_RULES_DOC_URL' : 'ROLEPLAY_RULES_DOC_URL'} en el .env.`
        });
        return;
      }
      const embed = buildRulesEmbed(tipo, interaction.guild?.name);
      const button = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setStyle(ButtonStyle.Link)
          .setURL(docUrl)
          .setEmoji('📕')
          .setLabel('Ver normativa')
      );
      try {
        const mentionText = RULES_PING_ROLES.length
          ? RULES_PING_ROLES.map((id) => `<@&${id}>`).join(' ')
          : null;
        await targetChannel.send({
          content: mentionText || undefined,
          embeds: [embed],
          components: [button]
        });
        await interaction.editReply({ content: `✅ Normativa publicada en ${targetChannel}.` });
      } catch (err) {
        console.error('Error enviando normativa:', err);
        await interaction.editReply({ content: '❌ No pude enviar el mensaje. Revisa permisos del bot.' });
      }
      return;
    }

    /* ===== /ticket ===== */
    if (commandName === 'ticket') {
      const pool = getPool();
      const sub = interaction.options.getSubcommand();
      if (!interaction.guild) {
        await interaction.reply({ content: 'Este comando solo funciona dentro de un servidor.', ephemeral: true });
        return;
      }

      if (sub === 'abrir') {
        await interaction.deferReply({ ephemeral: true });
        if (!TICKETS_CATEGORY_ID) {
          await interaction.editReply({ content: '⚠️ No hay categoría de tickets configurada.' });
          return;
        }
        const asunto = interaction.options.getString('asunto', true);
        const detalle = interaction.options.getString('detalle') || '';
        const [[existing]] = await pool.query(
          'SELECT * FROM tickets WHERE opener_discord_id=? AND status="open" LIMIT 1',
          [interaction.user.id]
        );
        if (existing) {
          await interaction.editReply({ content: `Ya tienes un ticket abierto: <#${existing.channel_id}>` });
          return;
        }
        const category = await interaction.guild.channels.fetch(TICKETS_CATEGORY_ID).catch(() => null);
        if (!category || category.type !== ChannelType.GuildCategory) {
          await interaction.editReply({ content: '⚠️ La categoría configurada no existe o no es válida.' });
          return;
        }
        const overwrites = [
          {
            id: interaction.guild.roles.everyone.id,
            deny: [PermissionFlagsBits.ViewChannel]
          },
          {
            id: interaction.user.id,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ReadMessageHistory
            ]
          }
        ];
        for (const roleId of getTicketStaffRoleIds()) {
          overwrites.push({
            id: roleId,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ReadMessageHistory
            ]
          });
        }
        let channel;
        try {
          channel = await interaction.guild.channels.create({
            name: `ticket-${interaction.user.username.toLowerCase().replace(/[^a-z0-9]/gi, '').slice(0, 8)}-${Date.now().toString().slice(-3)}`,
            type: ChannelType.GuildText,
            parent: category.id,
            permissionOverwrites: overwrites
          });
        } catch (err) {
          console.error('No se pudo crear el canal de ticket:', err);
          await interaction.editReply({ content: '❌ No pude crear el canal del ticket. Revisa permisos del bot.' });
          return;
        }
        const [result] = await pool.execute(
          'INSERT INTO tickets (opener_discord_id, channel_id, status, created_at) VALUES (?, ?, "open", ?)',
          [interaction.user.id, channel.id, Date.now()]
        );
        const ticketId = result.insertId;
        const buttons = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId(`ticket-close:${ticketId}`).setLabel('Cerrar').setStyle(ButtonStyle.Danger),
          new ButtonBuilder().setCustomId(`ticket-transcript:${ticketId}`).setLabel('Transcribir').setStyle(ButtonStyle.Secondary)
        );
        await channel.send({
          content:
            `👋 Hola <@${interaction.user.id}>. Describe tu duda o problema y el staff te atenderá pronto.\n` +
            `**Asunto:** ${asunto}\n${detalle ? `**Detalle:** ${detalle}` : ''}`,
          components: [buttons]
        });
        await interaction.editReply({ content: `🎫 Ticket creado en ${channel}.` });
        return;
      }

      if (sub === 'cerrar') {
        await interaction.deferReply({ ephemeral: true });
        const ticketIdOpt = interaction.options.getInteger('ticket_id');
        const usarCanalActual = interaction.options.getBoolean('canal_actual');
        let ticketRow = null;

        if (ticketIdOpt) {
          const [rows] = await pool.query('SELECT * FROM tickets WHERE id=?', [ticketIdOpt]);
          ticketRow = rows[0];
        } else if (usarCanalActual) {
          const [rows] = await pool.query('SELECT * FROM tickets WHERE channel_id=?', [interaction.channelId]);
          ticketRow = rows[0];
        } else {
          const [rows] = await pool.query(
            'SELECT * FROM tickets WHERE opener_discord_id=? AND status="open" ORDER BY created_at DESC LIMIT 1',
            [interaction.user.id]
          );
          ticketRow = rows[0];
        }

        if (!ticketRow) {
          await interaction.editReply({ content: '❌ No encontré ese ticket.' });
          return;
        }
        if (!canManageTickets(interaction.member, ticketRow.opener_discord_id)) {
          await interaction.editReply({ content: '❌ No puedes cerrar este ticket.' });
          return;
        }
        if (ticketRow.status === 'closed') {
          await interaction.editReply({ content: '⚠️ Ese ticket ya estaba cerrado.' });
          return;
        }
        await closeTicket(ticketRow, interaction.guild, interaction.user.id, 'Cerrado manualmente');
        await interaction.editReply({ content: '✅ Ticket cerrado.' });
        return;
      }

      await interaction.reply({ content: '❌ Subcomando desconocido.', ephemeral: true });
      return;
    }

    /* ===== /warn ===== */
    if (commandName === 'warn') {
      const sub = interaction.options.getSubcommand();
      const pool = getPool();

      if (sub === 'add') {
        await interaction.deferReply({ ephemeral: true });
        if (!canManageWarnings(interaction.member)) {
          await interaction.editReply({ content: '❌ No tienes permiso para emitir warnings.' });
          return;
        }
        const target = interaction.options.getUser('usuario', true);
        const severity = interaction.options.getString('severidad', true);
        const reason = interaction.options.getString('razon', true);
        if (!['low', 'med', 'high'].includes(severity)) {
          await interaction.editReply({ content: 'Severidad inválida.' });
          return;
        }
        await pool.execute(
          'INSERT INTO warnings (target_discord_id, moderator_discord_id, severity, reason, created_at) VALUES (?, ?, ?, ?, ?)',
          [target.id, interaction.user.id, severity, reason, Date.now()]
        );
        try {
          const member = await interaction.guild.members.fetch(target.id);
          await syncWarningRoles(member, severity);
        } catch (err) {
          console.warn('No se pudieron ajustar roles de warning:', err);
        }
        await interaction.editReply({ content: `⚠️ Warning **${severity.toUpperCase()}** registrado para ${target}.` });
        await postWarningLog(
          interaction.guild,
          `⚠️ <@${target.id}> recibió un warning **${severity.toUpperCase()}** por <@${interaction.user.id}> — ${reason}`
        );
        return;
      }

      if (sub === 'list') {
        const target = interaction.options.getUser('usuario') || interaction.user;
        const viewingSelf = target.id === interaction.user.id;
        const hasPerm = canManageWarnings(interaction.member);
        if (!viewingSelf && !hasPerm) {
          await interaction.reply({ content: 'Solo el staff puede ver los warnings de otros.', ephemeral: true });
          return;
        }
        await interaction.deferReply({ ephemeral: true });
        const [rows] = await pool.query(
          'SELECT severity, reason, moderator_discord_id, created_at FROM warnings WHERE target_discord_id=? ORDER BY created_at DESC LIMIT 10',
          [target.id]
        );
        if (!rows.length) {
          await interaction.editReply({ content: 'Sin warnings registrados.' });
          return;
        }
        const lines = rows.map((row) =>
          `• ${formatDiscordTime(row.created_at, 'f')} — **${row.severity.toUpperCase()}** por <@${row.moderator_discord_id}> — ${row.reason || 'Sin motivo'}`
        );
        await interaction.editReply({ content: lines.join('\n') });
        return;
      }

      if (sub === 'clear') {
        await interaction.deferReply({ ephemeral: true });
        if (!canManageWarnings(interaction.member)) {
          await interaction.editReply({ content: '❌ No tienes permiso para limpiar warnings.' });
          return;
        }
        const target = interaction.options.getUser('usuario', true);
        await pool.execute('DELETE FROM warnings WHERE target_discord_id=?', [target.id]);
        try {
          const member = await interaction.guild.members.fetch(target.id);
          await syncWarningRoles(member, null);
        } catch {}
        await interaction.editReply({ content: `✅ Warnings de ${target} eliminados.` });
        await postWarningLog(
          interaction.guild,
          `✅ <@${target.id}> quedó sin warnings (acción de <@${interaction.user.id}>).`
        );
        return;
      }
    }

    /* ===== /licencia ===== */
    if (commandName === 'licencia') {
      const pool = getPool();
      const subGroup = interaction.options.getSubcommandGroup(false);
      const sub = interaction.options.getSubcommand();

      if (sub === 'tramitar') {
        await interaction.deferReply({ ephemeral: true });
        const tipo = interaction.options.getString('tipo', true);
        const notas = interaction.options.getString('notas') || null;
        if (!['A', 'B', 'C'].includes(tipo)) {
          await interaction.editReply({ content: '❌ Tipo de licencia inválido.' });
          return;
        }
        const [[dniRow]] = await pool.query(
          'SELECT nombre, apellido FROM dni WHERE discord_id=?',
          [interaction.user.id]
        );
        if (!dniRow) {
          await interaction.editReply({ content: '⚠️ Primero necesitas tramitar tu DNI.' });
          return;
        }
        const [[existing]] = await pool.query(
          'SELECT * FROM driver_license WHERE discord_id=?',
          [interaction.user.id]
        );
        const now = Date.now();
        if (existing && existing.status === 'valida' && Number(existing.expires_at) > now) {
          await interaction.editReply({ content: '✅ Ya cuentas con una licencia vigente.' });
          return;
        }
        const { issuedAt, expiresAt } = calcLicenseDates(now, 4);
        await pool.execute(
          `INSERT INTO driver_license (discord_id, license_type, issued_at, expires_at, status, notes)
           VALUES (?, ?, ?, ?, 'valida', ?)
           ON DUPLICATE KEY UPDATE
             license_type = VALUES(license_type),
             issued_at   = VALUES(issued_at),
             expires_at  = VALUES(expires_at),
             status      = 'valida',
             notes       = VALUES(notes)`,
          [interaction.user.id, tipo, issuedAt, expiresAt, notas]
        );
        const licenseRow = {
          discord_id: interaction.user.id,
          license_type: tipo,
          issued_at: issuedAt,
          expires_at: expiresAt,
          status: 'valida',
          notes: notas
        };
        await interaction.editReply({
          content: '✅ Licencia emitida/renovada correctamente.',
          embeds: [buildLicenseEmbed(licenseRow, dniRow)]
        });
        return;
      }

      if (sub === 'mostrar') {
        const target = interaction.options.getUser('usuario') || interaction.user;
        const viewingSelf = target.id === interaction.user.id;
        const canViewOthers = isServerManager(interaction.member) || isPD(interaction.member) || isJudge(interaction.member);
        if (!viewingSelf && !canViewOthers) {
          await interaction.reply({ content: '❌ Solo personal autorizado puede ver licencias ajenas.', ephemeral: true });
          return;
        }
        await interaction.deferReply({ ephemeral: viewingSelf });
        const [[license]] = await pool.query(
          'SELECT * FROM driver_license WHERE discord_id=?',
          [target.id]
        );
        if (!license) {
          await interaction.editReply({ content: '⚠️ No se encontró una licencia registrada.' });
          return;
        }
        const [[dniRow]] = await pool.query(
          'SELECT nombre, apellido FROM dni WHERE discord_id=?',
          [target.id]
        );
        await interaction.editReply({ embeds: [buildLicenseEmbed(license, dniRow)] });
        return;
      }

      if (subGroup === 'estado' && sub === 'set') {
        await interaction.deferReply({ ephemeral: true });
        const hasPerm = isJudge(interaction.member) || hasAnyRole(interaction.member, PD_SUPERVISOR_ROLE_IDS);
        if (!hasPerm) {
          await interaction.editReply({ content: '❌ Solo jueces o supervisores pueden cambiar el estado.' });
          return;
        }
        const target = interaction.options.getUser('usuario', true);
        const nuevoEstado = interaction.options.getString('estado', true);
        const notas = interaction.options.getString('notas') || null;
        if (!['valida', 'suspendida', 'revocada'].includes(nuevoEstado)) {
          await interaction.editReply({ content: 'Estado inválido.' });
          return;
        }
        const [result] = await pool.execute(
          'UPDATE driver_license SET status=?, notes=COALESCE(?, notes) WHERE discord_id=?',
          [nuevoEstado, notas, target.id]
        );
        if (!result.affectedRows) {
          await interaction.editReply({ content: 'No se encontró una licencia para ese usuario.' });
          return;
        }
        try {
          await target.send(`Tu licencia ha sido marcada como **${nuevoEstado}**.${notas ? ` Motivo: ${notas}` : ''}`);
        } catch {}
        await interaction.editReply({ content: `✅ Estado actualizado a **${nuevoEstado}**.` });
        return;
      }

      await interaction.reply({ content: '❌ Subcomando desconocido.', ephemeral: true });
      return;
    }

    /* ===== /verificacion ===== */
    if (commandName === 'verificacion') {
      await interaction.deferReply({ ephemeral: true });
      const roblox = interaction.options.getString('roblox', true).trim();
      if (!roblox.length) {
        await interaction.editReply({ content: 'Debes ingresar tu usuario de Roblox.' });
        return;
      }

      try {
        const now = Date.now();
        const [[existing]] = await getPool().execute(
          'SELECT status FROM verifications WHERE applicant_discord_id = ?',
          [interaction.user.id]
        );
        const alreadyApproved = existing?.status === 'approved';

        await getPool().execute(
          `INSERT INTO verifications (
             applicant_discord_id,
             roblox_username,
             status,
             reviewer_discord_id,
             decided_at
           )
           VALUES (?, ?, 'approved', ?, ?)
           ON DUPLICATE KEY UPDATE
             roblox_username = VALUES(roblox_username),
             status = 'approved',
             reviewer_discord_id = VALUES(reviewer_discord_id),
             decided_at = VALUES(decided_at)`,
          [interaction.user.id, roblox, interaction.client.user?.id ?? null, now]
        );

        try {
          const member = await interaction.guild.members.fetch(interaction.user.id);
          const addRoles = [];
          const removeRoles = [];
          if (ROLE_VERIFICADO) addRoles.push(ROLE_VERIFICADO);
          if (RULES_ROLE_ID) addRoles.push(RULES_ROLE_ID);
          if (ROLE_PENDIENTE) removeRoles.push(ROLE_PENDIENTE);
          if (ROLE_NO_VERIFICADO) removeRoles.push(ROLE_NO_VERIFICADO);
          if (addRoles.length || removeRoles.length) {
            await setRoles(member, addRoles, removeRoles);
          }
        } catch (err) {
          console.warn('No se pudieron ajustar roles en verificación:', err);
        }

        if (VERIFICATION_LOG_CHANNEL_ID) {
          try {
            const logChannel = await interaction.client.channels.fetch(VERIFICATION_LOG_CHANNEL_ID);
            if (logChannel?.isTextBased()) {
              const embed = new EmbedBuilder()
                .setColor(0x22c55e)
                .setTitle('Nuevo usuario verificado')
                .setDescription(`<@${interaction.user.id}> vinculó **${roblox}**`)
                .setTimestamp(new Date(now));
              await logChannel.send({ embeds: [embed] });
            }
          } catch (err) {
            console.warn('No pude enviar log de verificación:', err);
          }
        }

        await interaction.editReply({
          content: alreadyApproved
            ? 'Actualizamos tu usuario de Roblox y confirmamos tu verificación.'
            : '✅ Listo, quedaste verificado automáticamente. ¡Bienvenido!'
        });
      } catch (err) {
        console.error('Error en /verificacion:', err);
        await interaction.editReply({ content: '❌ Ocurrió un problema al verificarte. Intenta más tarde.' });
      }
      return;
    }

    /* ===== /solicitar-rol ===== */
    if (commandName === 'solicitar-rol') {
      const deptKey = interaction.options.getString('departamento', true);
      const config = ROLE_APPLICATION_DEPARTMENTS[deptKey];
      if (!config) {
        await interaction.reply({ content: '⚠️ Ese departamento no está configurado.', ephemeral: true });
        return;
      }
      if (!APPLICATION_REVIEW_CHANNEL_ID) {
        await interaction.reply({ content: '⚠️ No hay canal de revisión configurado. Contacta al staff.', ephemeral: true });
        return;
      }
      const modal = new ModalBuilder()
        .setCustomId(`roleapp:${deptKey}`)
        .setTitle(`Solicitud — ${config.label}`);
      config.questions.forEach((question, idx) => {
        modal.addComponents(
          new ActionRowBuilder().addComponents(
            new TextInputBuilder()
              .setCustomId(`roleapp:q${idx}`)
              .setLabel(question.slice(0, 45))
              .setStyle(TextInputStyle.Paragraph)
              .setRequired(true)
              .setMaxLength(500)
          )
        );
      });
      await interaction.showModal(modal);
      return;
    }

    /* ===== /say ===== */
    if (commandName === 'say') {
      await interaction.deferReply({ ephemeral: true });
      if (!hasSayPermission(interaction.member)) {
        await interaction.editReply({ content: '❌ No tienes permisos para usar este comando.' });
        return;
      }
      const targetChannel = interaction.options.getChannel('canal', true);
      const message = interaction.options.getString('mensaje', true);
      const useEmbed = interaction.options.getBoolean('embed') ?? false;

      if (!targetChannel?.isTextBased() || targetChannel.guildId !== interaction.guildId) {
        await interaction.editReply({ content: '⚠️ Debes seleccionar un canal de texto dentro de este servidor.' });
        return;
      }

      try {
        if (useEmbed) {
          const embed = new EmbedBuilder()
            .setColor(0x5865f2)
            .setDescription(message)
            .setTimestamp(new Date());
          await targetChannel.send({ embeds: [embed] });
        } else {
          await targetChannel.send({ content: message });
        }
        await interaction.editReply({ content: `✅ Mensaje enviado a ${targetChannel}.` });
      } catch (err) {
        console.error('Error en /say:', err);
        await interaction.editReply({ content: '❌ No pude enviar el mensaje. Revisa los permisos del bot.' });
      }
      return;
    }

    /* ===== /dni ===== */
    if (commandName === 'dni') {
      const usuarioQuery = interaction.options.getUser('usuario');
      const robloxQuery  = interaction.options.getString('roblox');

      await interaction.deferReply({ ephemeral: true });
      const permitted = canViewOthers(interaction.member);

      let row;
      let avatarUrl = interaction.user.displayAvatarURL({ size: 256 });
      try {
        if (!permitted) {
          // Usuario no autorizado: solo puede ver su propio DNI
          const [selfRows] = await getPool().execute('SELECT * FROM dni WHERE discord_id = ?', [interaction.user.id]);
          row = selfRows[0];
          if (!row) {
            await interaction.editReply({ content: '❌ No tienes un DNI registrado.' });
            return;
          }
        } else {
          if (robloxQuery) {
            const [rows] = await getPool().execute('SELECT * FROM dni WHERE roblox_username = ?', [robloxQuery]);
            row = rows[0];
          } else if (usuarioQuery) {
            const [rows] = await getPool().execute('SELECT * FROM dni WHERE discord_id = ?', [usuarioQuery.id]);
            row = rows[0];
            if (usuarioQuery.displayAvatarURL) {
              avatarUrl = usuarioQuery.displayAvatarURL({ size: 256 });
            }
          } else {
            const [selfRows] = await getPool().execute('SELECT * FROM dni WHERE discord_id = ?', [interaction.user.id]);
            row = selfRows[0];
          }
          if (!row) {
            await interaction.editReply({
              content: robloxQuery
                ? `❌ No se encontró un DNI con el usuario de Roblox **${robloxQuery}**.`
                : (usuarioQuery ? '❌ No se encontró un DNI para ese usuario de Discord.' : '❌ No tienes un DNI registrado.')
            });
            return;
          }
        }

        const pngBuffer = await renderDniCard(row, {
          serverName: interaction.guild?.name || 'Washington RP',
          avatarUrl
        });
        const file = new AttachmentBuilder(pngBuffer, { name: 'dni.png' });
        await interaction.editReply({ content: '🪪 **Cédula de Identidad**', files: [file] });
      } catch (err) {
        console.error('Error en comando /dni:', err);
        // Si no se pudo adjuntar la imagen, envía los datos en texto plano
        if (row) {
          const fechaLimpia = dmyFromAny(row.fecha_nacimiento);
          const infoTexto =
            `**DNI — ${row.nombre} ${row.apellido}**\n` +
            `• Usuario Roblox: ${row.roblox_username || '—'}\n` +
            `• Usuario Discord: <@${row.discord_id}>\n` +
            `• Fecha de nacimiento: ${fechaLimpia || '—'}\n` +
            `• Edad: ${row.edad ?? '—'}\n` +
            `• Tipo de sangre: ${row.tipo_sangre || '—'}\n` +
            `• Género: ${row.genero || '—'}\n` +
            `• Estado: ${row.estado || '—'}`;
          await interaction.editReply({ content: infoTexto });
        } else {
          await interaction.editReply({ content: '❌ Error al obtener el DNI. Intenta más tarde.' });
        }
      }
      return;
    }

    /* ===== /pd-caso ===== */
    if (commandName === 'pd-caso') {
      const sub = interaction.options.getSubcommand();
      if (sub === 'nueva') {
        await interaction.deferReply({ ephemeral: true });
        if (!isPD(interaction.member)) {
          await interaction.editReply({ content: '❌ No tienes permiso para crear casos.' });
          return;
        }
        const sujeto    = interaction.options.getUser('sujeto', true);
        const tipo      = interaction.options.getString('tipo', true);
        const severidad = interaction.options.getString('severidad', true); // baja | media | alta
        const ubicacion = interaction.options.getString('ubicacion') || '';
        const resumen   = interaction.options.getString('resumen') || '';
        const cargosTxt = interaction.options.getString('cargos') || '';
        const evidenceUrlOption = interaction.options.getString('evidence_url');

        // Procesa los cargos ingresados (uno por línea)
        const cargoLines = cargosTxt.split(/\r?\n/).map(s => s.trim()).filter(Boolean);

        const caseId = await nextCaseId();
        const now = Date.now();

        // Inserta el caso en la base de datos
        await getPool().execute(
          `INSERT INTO pd_case
             (case_id, sujeto_discord_id, creado_por, estado, tipo, severidad, resumen, ubicacion, creado_at, actualizado_at)
           VALUES (?, ?, ?, 'abierto', ?, ?, ?, ?, ?, ?)`,
          [caseId, sujeto.id, interaction.user.id, tipo, severidad, resumen, ubicacion, now, now]
        );

        // Inserta cargos manuales (si se proporcionaron)
        for (const line of cargoLines) {
          await getPool().execute(
            `INSERT INTO pd_charge (case_id, codigo, descripcion, nivel, multa, carcel_min, puntos, creado_at)
             VALUES ((SELECT id FROM pd_case WHERE case_id=?), 'MANUAL', ?, 'DELITO', 0, 0, 0, ?)`,
            [caseId, line, now]
          );
          await getPool().execute(
            `INSERT INTO pd_audit_log (actor_id, entidad, entidad_id, accion, diff_json, creado_at)
             VALUES (?, 'charge', (SELECT id FROM pd_case WHERE case_id=?), 'create', JSON_OBJECT('line', ?), ?)`,
            [interaction.user.id, caseId, line, now]
          );
        }

        // Actualiza/añade el registro de antecedentes (rapsheet) del sujeto
        const tituloRegistro = (cargoLines[0] || tipo).toUpperCase();
        await getPool().execute(
          `INSERT INTO pd_rapsheet (user_discord_id, case_id, titulo, severidad, estado, creado_at)
           VALUES (?, ?, ?, ?, 'abierto', ?)
           ON DUPLICATE KEY UPDATE
             titulo = VALUES(titulo),
             severidad = VALUES(severidad),
             estado = 'abierto',
             creado_at = VALUES(creado_at)`,
          [sujeto.id, caseId, tituloRegistro, severidad, now]
        );

        // Notifica en el canal de registros de antecedentes (si está configurado)
        if (PD_RAPSHEET_CHANNEL_ID) {
          try {
            const rapSheetChannel = await client.channels.fetch(PD_RAPSHEET_CHANNEL_ID);
            if (rapSheetChannel?.isTextBased()) {
              await rapSheetChannel.send({
                content: `📘 **Registro agregado** | <@${sujeto.id}>\n• Caso: \`${caseId}\` — **${tituloRegistro}** — Sev: **${severidad.toUpperCase()}** — Estado: **ABIERTO**`
              });
            }
          } catch {}
        }

        // Agrega evidencia inicial si se proporcionó URL o archivo adjunto
        let evidenceUrl = evidenceUrlOption;
        if (!evidenceUrl && interaction.attachments.size > 0) {
          evidenceUrl = interaction.attachments.first().url;
        }
        if (evidenceUrl) {
          await getPool().execute(
            `INSERT INTO pd_evidence (case_id, tipo, url, descripcion, subido_por, creado_at)
             VALUES ((SELECT id FROM pd_case WHERE case_id=?), 'foto', ?, 'Evidencia inicial', ?, ?)`,
            [caseId, evidenceUrl, interaction.user.id, now]
          );
          await getPool().execute(
            `INSERT INTO pd_audit_log (actor_id, entidad, entidad_id, accion, diff_json, creado_at)
             VALUES (?, 'evidence', (SELECT id FROM pd_case WHERE case_id=?), 'create', JSON_OBJECT('url', ?), ?)`,
            [interaction.user.id, caseId, evidenceUrl, now]
          );
        }

        // Si severidad media/alta, asigna rol "Con Cargos" al usuario involucrado
        if (CON_CARGOS_ROLE_ID && (severidad === 'media' || severidad === 'alta')) {
          try {
            const targetMember = await interaction.guild.members.fetch(sujeto.id);
            await targetMember.roles.add(CON_CARGOS_ROLE_ID);
          } catch {}
        }

        // Construye embed del caso para la respuesta
        const baseCase = {
          case_id: caseId,
          sujeto_discord_id: sujeto.id,
          creado_por: interaction.user.tag,
          estado: 'abierto',
          tipo,
          severidad,
          resumen,
          ubicacion,
          creado_at: now
        };
        const evidCount = evidenceUrl ? 1 : 0;
        // Determina el color según la severidad
        let color = 0x2563eb;
        if (severidad === 'alta') color = 0xed1c24;
        else if (severidad === 'media') color = 0xf59e0b;
        const embed = caseEmbed(
          baseCase,
          cargoLines.map(txt => ({
            codigo: 'MANUAL',
            descripcion: txt,
            nivel: 'DELITO',
            multa: 0,
            carcel_min: 0
          })),
          evidCount
        ).setColor(color);
        try {
          embed.setThumbnail(sujeto.displayAvatarURL({ size: 256 }));
        } catch {}

        // Prepara mensaje de notificación (menciona a policía si caso de alto riesgo)
        let content = `🆕 Caso **${caseId}** creado para <@${sujeto.id}>.`;
        if (severidad === 'alta' && POLICE_ROLE_IDS.length) {
          const mentions = POLICE_ROLE_IDS.map(id => `<@&${id}>`).join(' ');
          content += `\n🚨 **ALTO RIESGO** — notificando a: ${mentions}`;
        }

        // Envía el caso al canal de registros policiales (si está configurado)
        if (PD_RECORDS_CHANNEL_ID) {
          try {
            const recordsChannel = await client.channels.fetch(PD_RECORDS_CHANNEL_ID);
            if (recordsChannel?.isTextBased()) {
              await recordsChannel.send({ content, embeds: [embed] });
            }
          } catch {}
        }

        // Responde al comando con el embed del caso creado
        await interaction.editReply({ content, embeds: [embed] });
        return;
      }

      if (sub === 'ver') {
        await interaction.deferReply({ ephemeral: true });
        if (!isPD(interaction.member)) {
          await interaction.editReply({ content: '❌ No tienes permiso para ver casos.' });
          return;
        }
        const caseIdInput = interaction.options.getString('case_id');
        const usuarioOpt  = interaction.options.getUser('usuario');
        const robloxOpt   = interaction.options.getString('roblox');

        async function renderCaseById(caseId) {
          const [[base]] = await getPool().query('SELECT * FROM pd_case WHERE case_id=?', [caseId]);
          if (!base) {
            await interaction.editReply({ content: `❌ No se encontró el caso **${caseId}**.` });
            return;
          }
          const [cargos] = await getPool().query('SELECT * FROM pd_charge WHERE case_id=? ORDER BY id', [base.id]);
          const [[evidCount]] = await getPool().query('SELECT COUNT(*) AS n FROM pd_evidence WHERE case_id=?', [base.id]);
          const embed = caseEmbed(base, cargos, evidCount.n);
          if (base.severidad === 'alta') {
            embed.setColor(0xed1c24);
          }
          try {
            const userObj = await client.users.fetch(base.sujeto_discord_id);
            embed.setThumbnail(userObj.displayAvatarURL({ size: 256 }));
          } catch {}
          await interaction.editReply({ content: `Caso \`${base.case_id}\``, embeds: [embed], components: [] });
        }

        if (caseIdInput) {
          await renderCaseById(caseIdInput);
          return;
        }

        // Búsqueda por usuario de Discord
        if (usuarioOpt) {
          const [rows] = await getPool().query(
            'SELECT case_id, severidad, estado, creado_at FROM pd_case WHERE sujeto_discord_id=? ORDER BY creado_at DESC LIMIT 25',
            [usuarioOpt.id]
          );
          if (!rows.length) {
            await interaction.editReply({ content: '❌ No se encontraron casos para ese usuario.', components: [] });
            return;
          }
          if (rows.length === 1) {
            await renderCaseById(rows[0].case_id);
            return;
          }
          // Construye un menú para seleccionar caso si hay múltiples
          const options = rows.map(r => ({
            label: r.case_id,
            description: `${r.severidad.toUpperCase()} • ${r.estado.toUpperCase()} • ${new Date(Number(r.creado_at)).toLocaleDateString()}`,
            value: r.case_id
          }));
          const menu = new StringSelectMenuBuilder()
            .setCustomId(`pd-viewpick:${interaction.user.id}`)
            .setPlaceholder('Selecciona un caso')
            .addOptions(options);
          const row = new ActionRowBuilder().addComponents(menu);
          await interaction.editReply({
            content: `Se encontraron **${rows.length}** casos para <@${usuarioOpt.id}>. Elige uno:`,
            components: [row]
          });
          return;
        }

        // Búsqueda por nombre de usuario de Roblox
        if (robloxOpt) {
          const [rowsId] = await getPool().query(
            'SELECT discord_id FROM dni WHERE roblox_username=? LIMIT 1',
            [robloxOpt]
          );
          const discordId = rowsId[0]?.discord_id;
          if (!discordId) {
            await interaction.editReply({ content: `❌ No se encontró Discord vinculado al usuario **${robloxOpt}**.`, components: [] });
            return;
          }
          const [rows] = await getPool().query(
            'SELECT case_id, severidad, estado, creado_at FROM pd_case WHERE sujeto_discord_id=? ORDER BY creado_at DESC LIMIT 25',
            [discordId]
          );
          if (!rows.length) {
            await interaction.editReply({ content: '❌ No se encontraron casos para ese usuario.', components: [] });
            return;
          }
          if (rows.length === 1) {
            await renderCaseById(rows[0].case_id);
            return;
          }
          const options = rows.map(r => ({
            label: r.case_id,
            description: `${r.severidad.toUpperCase()} • ${r.estado.toUpperCase()} • ${new Date(Number(r.creado_at)).toLocaleDateString()}`,
            value: r.case_id
          }));
          const menu = new StringSelectMenuBuilder()
            .setCustomId(`pd-viewpick:${interaction.user.id}`)
            .setPlaceholder('Selecciona un caso')
            .addOptions(options);
          const row = new ActionRowBuilder().addComponents(menu);
          await interaction.editReply({
            content: `Se encontraron **${rows.length}** casos para Roblox **${robloxOpt}**. Elige uno:`,
            components: [row]
          });
          return;
        }

        // Si no se proporcionó ningún criterio de búsqueda
        await interaction.editReply({ content: '❌ Debes proporcionar **case_id**, **usuario** (Discord) o **roblox** para buscar.' });
        return;
      }

      if (sub === 'cerrar') {
        await interaction.deferReply({ ephemeral: true });
        if (!isJudge(interaction.member)) {
          await interaction.editReply({ content: '❌ Solo un **Juez** puede cerrar casos.' });
          return;
        }
        const caseIdToClose = interaction.options.getString('case_id', true);
        const resultado  = interaction.options.getString('resultado') || '';
        const multa      = interaction.options.getInteger('multa') || 0;
        const carcel_min = interaction.options.getInteger('carcel_min') || 0;
        const puntos     = interaction.options.getInteger('puntos') || 0;
        const obs        = interaction.options.getString('observaciones') || '';

        const [[baseCase]] = await getPool().query('SELECT * FROM pd_case WHERE case_id=?', [caseIdToClose]);
        if (!baseCase) {
          await interaction.editReply({ content: `❌ No existe el caso **${caseIdToClose}**.` });
          return;
        }
        if (baseCase.estado === 'cerrado') {
          await interaction.editReply({ content: `⚠️ El caso **${caseIdToClose}** ya está cerrado.` });
          return;
        }

        const now = Date.now();
        // Marca el caso como cerrado en BD
        await getPool().execute(
          'UPDATE pd_case SET estado="cerrado", actualizado_at=? WHERE case_id=?',
          [now, caseIdToClose]
        );
        // Marca el registro de antecedentes como cerrado
        await getPool().execute(
          'UPDATE pd_rapsheet SET estado="cerrado" WHERE case_id=?',
          [caseIdToClose]
        );
        // Log de auditoría
        await getPool().execute(
          `INSERT INTO pd_audit_log (actor_id, entidad, entidad_id, accion, diff_json, creado_at)
           VALUES (?, 'case', ?, 'close',
                   JSON_OBJECT('resultado', ?, 'multa', ?, 'carcel_min', ?, 'puntos', ?, 'obs', ?),
                   ?)`,
          [interaction.user.id, baseCase.id, resultado, multa, carcel_min, puntos, obs, now]
        );

        // Quita rol "Con Cargos" si el usuario lo tiene
        if (CON_CARGOS_ROLE_ID) {
          try {
            const targetMember = await interaction.guild.members.fetch(baseCase.sujeto_discord_id);
            await targetMember.roles.remove(CON_CARGOS_ROLE_ID);
          } catch {}
        }

        // Obtiene datos actualizados y prepara embed del caso cerrado
        const [[updatedCase]] = await getPool().query('SELECT * FROM pd_case WHERE case_id=?', [caseIdToClose]);
        const [cargos] = await getPool().query('SELECT * FROM pd_charge WHERE case_id=? ORDER BY id', [updatedCase.id]);
        const [[eCount]] = await getPool().query('SELECT COUNT(*) AS n FROM pd_evidence WHERE case_id=?', [updatedCase.id]);

        const embed = caseEmbed(updatedCase, cargos, eCount.n)
          .setColor(0x64748b)
          .addFields(
            { name: 'Resultado', value: resultado || '—', inline: true },
            { name: 'Multa', value: `$${multa}`, inline: true },
            { name: 'Cárcel (min)', value: String(carcel_min), inline: true },
            { name: 'Puntos', value: String(puntos), inline: true }
          );
        if (obs) {
          embed.addFields({ name: 'Observaciones', value: obs });
        }
        try {
          const userObj = await client.users.fetch(updatedCase.sujeto_discord_id);
          embed.setThumbnail(userObj.displayAvatarURL({ size: 256 }));
        } catch {}

        // Notifica en el canal de registros policiales que el caso fue cerrado
        if (PD_RECORDS_CHANNEL_ID) {
          try {
            const recordsChannel = await client.channels.fetch(PD_RECORDS_CHANNEL_ID);
            if (recordsChannel?.isTextBased()) {
              await recordsChannel.send({
                content: `✅ **Caso ${caseIdToClose}** cerrado por <@${interaction.user.id}>.`,
                embeds: [embed]
              });
            }
          } catch {}
        }

        await interaction.editReply({ content: `✅ Caso **${caseIdToClose}** cerrado.`, embeds: [embed] });
        return;
      }

      // Si el subcomando no coincide con los esperados
      await interaction.reply({ content: '❌ Subcomando desconocido.', ephemeral: true });
      return;
    }

    /* ===== /server ===== */
    if (commandName === 'server') {
      const sub = interaction.options.getSubcommand();
      if (sub === 'abrir-votacion') {
        await interaction.deferReply({ ephemeral: true });
        if (!isServerManager(interaction.member)) {
          await interaction.editReply({ content: '❌ No tienes permiso para abrir una votación.' });
          return;
        }
        if (!SERVER_STATUS_CHANNEL_ID) {
          await interaction.editReply({ content: '⚠️ Falta configurar SERVER_STATUS_CHANNEL_ID en el .env.' });
          return;
        }
        const duracionMin = interaction.options.getInteger('duracion_min') ?? VOTE_DURATION_MIN;
        const descripcion = interaction.options.getString('descripcion') ||
          '¿Quién está disponible para **abrir la ciudad** ahora mismo? Presiona el botón correspondiente.';
        // Crea embed de votación
        let embed = voteOpenEmbed({ descripcion });
        embed = addBrandingTo(embed, interaction.guild);
        // Botones de votación
        const botones = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId('vote:yes').setLabel('Disponible ✅').setStyle(ButtonStyle.Success),
          new ButtonBuilder().setCustomId('vote:no').setLabel('No disponible ❌').setStyle(ButtonStyle.Danger)
        );
        // Publica mensaje de votación
        const mentionText = VOTING_PING_ROLES.length
          ? VOTING_PING_ROLES.map((id) => `<@&${id}>`).join(' ')
          : null;
        let voteMsg;
        try {
          voteMsg = await postOrReplaceBanner(
            SERVER_STATUS_CHANNEL_ID,
            {
              content: mentionText ? `${mentionText}\n⚠️ La votación ha comenzado.` : '⚠️ La votación ha comenzado.',
              embeds: [embed],
              components: [botones]
            },
            'vote'
          );
        } catch (err) {
          console.error('Error publicando votación:', err);
          await interaction.editReply({ content: '❌ No se pudo publicar la votación en el canal de estado.' });
          return;
        }
        try {
          await getPool().execute(
            `REPLACE INTO server_vote_state (message_id, yes_count, no_count, ends_at, updated_at)
             VALUES (?, 0, 0, ?, ?)`,
            [voteMsg.id, Date.now() + duracionMin * 60_000, Date.now()]
          );
        } catch (err) {
          console.error('Error registrando la votación en BD:', err);
          await interaction.editReply({ content: '❌ No pude guardar el conteo de la votación. Ejecuta las migraciones.' });
          return;
        }
        await interaction.editReply({ content: `✅ Votación abierta por **${duracionMin} min**.` });
        return;
      }

      if (sub === 'cerrar-votacion') {
        await interaction.deferReply({ ephemeral: true });
        if (!isServerManager(interaction.member)) {
          await interaction.editReply({ content: '❌ No tienes permiso para cerrar la votación.' });
          return;
        }
        if (!SERVER_STATUS_CHANNEL_ID) {
          await interaction.editReply({ content: '⚠️ Falta configurar SERVER_STATUS_CHANNEL_ID en el .env.' });
          return;
        }
        // Verifica si hay una votación activa en el canal de estado
        let bannerRow;
        try {
          [[bannerRow]] = await getPool().query(
            'SELECT message_id FROM server_banner WHERE channel_id=? AND kind=?',
            [SERVER_STATUS_CHANNEL_ID, 'vote']
          );
        } catch (err) {
          console.error('Error consultando server_banner:', err);
          await interaction.editReply({ content: '❌ No pude leer el estado del canal de votación.' });
          return;
        }
        if (!bannerRow?.message_id) {
          await interaction.editReply({ content: '⚠️ No hay ninguna votación activa en este momento.' });
          return;
        }
        let tally;
        try {
          [[tally]] = await getPool().query(
            'SELECT yes_count, no_count FROM server_vote_state WHERE message_id=?',
            [bannerRow.message_id]
          );
        } catch (err) {
          console.error('Error consultando server_vote_state:', err);
          await interaction.editReply({ content: '❌ No pude obtener los resultados guardados de la votación.' });
          return;
        }
        if (!tally) {
          await interaction.editReply({ content: '⚠️ No se encontró el conteo de la votación.' });
          return;
        }
        const got = Number(tally.yes_count || 0);
        const need = MIN_VOTES;
        const ok = got >= need;
        let resultEmbed = voteClosedEmbed({ ok, got, need });
        resultEmbed = addBrandingTo(resultEmbed, interaction.guild);
        // Publica resultado de la votación
        try {
          await postOrReplaceBanner(SERVER_STATUS_CHANNEL_ID, { content: '⚠️ La votación ha concluido.', embeds: [resultEmbed] }, 'vote-closed');
        } catch (err) {
          console.error('Error publicando resultado de votación:', err);
          await interaction.editReply({ content: '❌ No se pudo publicar el resultado en el canal de estado.' });
          return;
        }
        try {
          await getPool().execute('DELETE FROM server_vote_state WHERE message_id=?', [bannerRow.message_id]);
        } catch (err) {
          console.warn('No se pudo limpiar server_vote_state:', err?.message || err);
        }
        await interaction.editReply({ content: '✅ Votación cerrada y resultado publicado.' });
        return;
      }

      if (sub === 'estado') {
        await interaction.deferReply({ ephemeral: true });
        if (!isServerManager(interaction.member)) {
          await interaction.editReply({ content: '❌ No tienes permiso para cambiar el estado del servidor.' });
          return;
        }
        if (!SERVER_STATUS_CHANNEL_ID) {
          await interaction.editReply({ content: '⚠️ Falta configurar SERVER_STATUS_CHANNEL_ID en el .env.' });
          return;
        }
        const tipo = interaction.options.getString('tipo', true); // open | closed | updating
        const codigo = interaction.options.getString('codigo') || '';
        const desc = interaction.options.getString('descripcion') || '';
        let embed;
        if (tipo === 'open') embed = statusOpenEmbed({ codigo, desc });
        else if (tipo === 'closed') embed = statusClosedEmbed({ desc });
        else embed = statusUpdatingEmbed({ desc });
        embed = addBrandingTo(embed, interaction.guild);
        try {
          await postOrReplaceBanner(SERVER_STATUS_CHANNEL_ID, { embeds: [embed] }, tipo);
        } catch (err) {
          console.error('Error publicando estado del servidor:', err);
          await interaction.editReply({ content: '❌ No se pudo publicar el estado en el canal de estado.' });
          return;
        }
        await interaction.editReply({ content: '✅ Estado del servidor publicado.' });
        return;
      }

      // Subcomando desconocido
      await interaction.reply({ content: '❌ Subcomando desconocido.', ephemeral: true });
      return;
    }
  }

  // ---------- Modal submits ----------
  if (interaction.isModalSubmit()) {
    if (interaction.customId.startsWith('roleapp:rejectform:')) {
      const [, , appId, channelId, messageId] = interaction.customId.split(':');
      const reason = interaction.fields.getTextInputValue('roleapp_reject_reason') || 'Sin motivo.';
      const pool = getPool();
      const [[application]] = await pool.query('SELECT * FROM role_applications WHERE id=?', [Number(appId)]);
      if (!application) {
        await interaction.reply({ content: '❌ No encontré esa solicitud.', ephemeral: true });
        return;
      }
      if (application.status !== 'pending') {
        await interaction.reply({ content: '⚠️ Esa solicitud ya fue revisada.', ephemeral: true });
        return;
      }
      await pool.execute(
        'UPDATE role_applications SET status="rejected", reviewer_discord_id=?, decided_at=?, rejection_reason=? WHERE id=?',
        [interaction.user.id, Date.now(), reason, application.id]
      );
      try {
        const member = await interaction.guild.members.fetch(application.applicant_discord_id);
        await member.send(`Tu solicitud para **${ROLE_APPLICATION_DEPARTMENTS[application.department]?.label || application.department}** fue rechazada.\nMotivo: ${reason}`).catch(() => {});
      } catch {}
      await interaction.reply({ content: '❎ Solicitud rechazada.', ephemeral: true });
      if (channelId && messageId) {
        try {
          const channel = await interaction.guild.channels.fetch(channelId);
          const message = await channel?.messages.fetch(messageId);
          if (message) {
            const updatedEmbed = message.embeds?.length
              ? EmbedBuilder.from(message.embeds[0])
              : new EmbedBuilder().setDescription('Solicitud revisada');
            updatedEmbed
              .setColor(0xef4444)
              .addFields({ name: 'Estado', value: `Rechazada por <@${interaction.user.id}>`, inline: true })
              .addFields({ name: 'Motivo', value: reason });
            await message.edit({ embeds: [updatedEmbed], components: [] });
          }
        } catch (err) {
          console.warn('No pude actualizar el mensaje de la solicitud:', err?.message || err);
        }
      }
      return;
    }

    if (interaction.customId.startsWith('roleapp:')) {
      const [, deptKey] = interaction.customId.split(':');
      const config = ROLE_APPLICATION_DEPARTMENTS[deptKey];
      if (!config) {
        await interaction.reply({ content: '❌ Este formulario ya no es válido.', ephemeral: true });
        return;
      }
      const answers = config.questions.map((_, idx) =>
        interaction.fields.getTextInputValue(`roleapp:q${idx}`)?.trim() || ''
      );
      const pool = getPool();
      const [result] = await pool.execute(
        `INSERT INTO role_applications (
           applicant_discord_id, department, q1, q2, q3, created_at
         ) VALUES (?, ?, ?, ?, ?, ?)`,
        [interaction.user.id, deptKey, answers[0], answers[1], answers[2], Date.now()]
      );
      const appId = result.insertId;
      await interaction.reply({ content: '📨 Recibimos tu solicitud. El staff la revisará cuanto antes.', ephemeral: true });
      if (!APPLICATION_REVIEW_CHANNEL_ID) {
        console.warn('APPLICATION_REVIEW_CHANNEL_ID no configurado. No se pudo notificar al staff.');
        return;
      }
      try {
        const reviewChannel = await interaction.guild.channels.fetch(APPLICATION_REVIEW_CHANNEL_ID);
        if (reviewChannel?.isTextBased()) {
          const embed = buildApplicationEmbed(config, interaction.user.id, answers);
          const buttons = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId(`roleapp:approve:${appId}`).setLabel('Aprobar').setStyle(ButtonStyle.Success),
            new ButtonBuilder()
              .setCustomId(`roleapp:reject:${appId}:${reviewChannel.id}`)
              .setLabel('Rechazar')
              .setStyle(ButtonStyle.Danger)
          );
          await reviewChannel.send({ embeds: [embed], components: [buttons] });
        }
      } catch (err) {
        console.error('No se pudo notificar la solicitud al staff:', err);
      }
      return;
    }
  }

  // ---------- Botones ----------
  if (interaction.isButton()) {
    if (interaction.customId.startsWith('roleapp:approve:')) {
      const applicationId = Number(interaction.customId.split(':')[2]);
      if (!isServerManager(interaction.member) && !isStaff(interaction.member)) {
        await interaction.reply({ content: '❌ Solo el staff puede aprobar solicitudes.', ephemeral: true });
        return;
      }
      const pool = getPool();
      const [[application]] = await pool.query('SELECT * FROM role_applications WHERE id=?', [applicationId]);
      if (!application) {
        await interaction.reply({ content: '❌ No encontré esa solicitud.', ephemeral: true });
        return;
      }
      if (application.status !== 'pending') {
        await interaction.reply({ content: '⚠️ Esa solicitud ya fue revisada.', ephemeral: true });
        return;
      }
      const config = ROLE_APPLICATION_DEPARTMENTS[application.department];
      if (!config) {
        await interaction.reply({ content: '⚠️ Ese departamento ya no está disponible.', ephemeral: true });
        return;
      }
      try {
        const member = await interaction.guild.members.fetch(application.applicant_discord_id);
        if (config.roleIds.length) {
          await setRoles(member, config.roleIds, []);
        }
        await pool.execute(
          'UPDATE role_applications SET status="approved", reviewer_discord_id=?, decided_at=? WHERE id=?',
          [interaction.user.id, Date.now(), application.id]
        );
        await member.send(`🎉 Fuiste aceptado en **${config.label}**. Los roles ya fueron asignados.`).catch(() => {});
      } catch (err) {
        console.error('Error asignando roles del departamento:', err);
        await interaction.reply({ content: '❌ No pude asignar los roles. Revisa permisos del bot.', ephemeral: true });
        return;
      }
      const updatedEmbed = interaction.message.embeds?.length
        ? EmbedBuilder.from(interaction.message.embeds[0])
        : new EmbedBuilder();
      updatedEmbed
        .setColor(0x22c55e)
        .addFields({ name: 'Estado', value: `Aprobada por <@${interaction.user.id}>`, inline: true });
      await interaction.update({ embeds: [updatedEmbed], components: [] });
      return;
    }

    if (interaction.customId.startsWith('roleapp:reject:')) {
      if (!isServerManager(interaction.member) && !isStaff(interaction.member)) {
        await interaction.reply({ content: '❌ Solo el staff puede rechazar solicitudes.', ephemeral: true });
        return;
      }
      const [, , appId, channelId] = interaction.customId.split(':');
      const modal = new ModalBuilder()
        .setCustomId(`roleapp:rejectform:${appId}:${channelId}:${interaction.message.id}`)
        .setTitle('Rechazar solicitud');
      modal.addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('roleapp_reject_reason')
            .setLabel('Motivo del rechazo')
            .setStyle(TextInputStyle.Paragraph)
            .setRequired(true)
            .setMaxLength(400)
        )
      );
      await interaction.showModal(modal);
      return;
    }

    if (interaction.customId.startsWith('ticket-close:')) {
      const ticketId = Number(interaction.customId.split(':')[1]);
      if (!Number.isFinite(ticketId)) {
        await interaction.reply({ content: 'Botón inválido.', ephemeral: true });
        return;
      }
      await interaction.deferReply({ ephemeral: true });
      const [rows] = await getPool().query('SELECT * FROM tickets WHERE id=?', [ticketId]);
      const ticketRow = rows[0];
      if (!ticketRow) {
        await interaction.editReply({ content: '❌ Ticket no encontrado.' });
        return;
      }
      if (!canManageTickets(interaction.member, ticketRow.opener_discord_id)) {
        await interaction.editReply({ content: '❌ No puedes cerrar este ticket.' });
        return;
      }
      if (ticketRow.status === 'closed') {
        await interaction.editReply({ content: '⚠️ El ticket ya estaba cerrado.' });
        return;
      }
      await closeTicket(ticketRow, interaction.guild, interaction.user.id, 'Cerrado desde botón');
      await interaction.editReply({ content: '✅ Ticket cerrado.' });
      return;
    }

    if (interaction.customId.startsWith('ticket-transcript:')) {
      const ticketId = Number(interaction.customId.split(':')[1]);
      if (!Number.isFinite(ticketId)) {
        await interaction.reply({ content: 'Botón inválido.', ephemeral: true });
        return;
      }
      await interaction.deferReply({ ephemeral: true });
      const [rows] = await getPool().query('SELECT * FROM tickets WHERE id=?', [ticketId]);
      const ticketRow = rows[0];
      if (!ticketRow) {
        await interaction.editReply({ content: '❌ Ticket no encontrado.' });
        return;
      }
      if (!canManageTickets(interaction.member, ticketRow.opener_discord_id)) {
        await interaction.editReply({ content: '❌ No tienes permiso para transcribir este ticket.' });
        return;
      }
      const channel = await interaction.guild.channels.fetch(ticketRow.channel_id).catch(() => null);
      const buffer = await generateTranscript(channel);
      const attachment = new AttachmentBuilder(buffer, { name: `ticket-${ticketId}.txt` });
      await interaction.editReply({ content: '📄 Transcripción generada.', files: [attachment] });
      return;
    }

    if (interaction.customId === 'vote:yes' || interaction.customId === 'vote:no') {
      if (interaction.channelId !== SERVER_STATUS_CHANNEL_ID) {
        await interaction.reply({ content: '⚠️ Este botón no es válido en este canal.', ephemeral: true });
        return;
      }
      await interaction.deferUpdate();
      let tally;
      try {
        [[tally]] = await getPool().query(
          'SELECT yes_count, no_count FROM server_vote_state WHERE message_id=?',
          [interaction.message.id]
        );
      } catch (err) {
        console.error('Error consultando server_vote_state (botón):', err);
        await interaction.followUp({
          content: '❌ No pude leer el conteo de la votación. Ejecuta `npm run migrate` para actualizar la BD.',
          ephemeral: true
        }).catch(() => {});
        return;
      }
      if (!tally) {
        await interaction.followUp({ content: '⚠️ Votación no encontrada o expirada.', ephemeral: true });
        return;
      }
      let { yes_count, no_count } = tally;
      if (interaction.customId === 'vote:yes') {
        yes_count++;
      } else {
        no_count++;
      }
      await getPool().execute(
        'UPDATE server_vote_state SET yes_count=?, no_count=?, updated_at=? WHERE message_id=?',
        [yes_count, no_count, Date.now(), interaction.message.id]
      );
      const faltantes = Math.max(MIN_VOTES - yes_count, 0);
      const updatedEmbed = EmbedBuilder.from(interaction.message.embeds[0])
        .setFields(
          { name: 'Votos Obtenidos', value: String(yes_count), inline: true },
          { name: 'Votos Faltantes', value: String(faltantes), inline: true }
        )
        .setTimestamp(new Date());
      addBrandingTo(updatedEmbed, interaction.guild);
      await interaction.editReply({ embeds: [updatedEmbed], components: interaction.message.components });
      return;
    }
  }

  // ---------- Select Menus (pd-viewpick) ----------
  if (interaction.isStringSelectMenu()) {
    if (!interaction.customId.startsWith('pd-viewpick:')) {
      return;
    }
    const invokerId = interaction.customId.split(':')[1];
    if (interaction.user.id !== invokerId) {
      await interaction.reply({ content: '⚠️ Esta selección no te pertenece.', ephemeral: true });
      return;
    }
    await interaction.deferUpdate();
    const caseId = interaction.values[0];
    if (!caseId) {
      await interaction.editReply({ content: '❌ No se proporcionó ningún ID de caso.', components: [] });
      return;
    }
    const [[base]] = await getPool().query('SELECT * FROM pd_case WHERE case_id=?', [caseId]);
    if (!base) {
      await interaction.editReply({ content: '❌ No se encontró ese caso.', components: [] });
      return;
    }
    const [cargos] = await getPool().query('SELECT * FROM pd_charge WHERE case_id=? ORDER BY id', [base.id]);
    const [[evidCount]] = await getPool().query('SELECT COUNT(*) AS n FROM pd_evidence WHERE case_id=?', [base.id]);
    const embed = caseEmbed(base, cargos, evidCount.n);
    if (base.severidad === 'alta') {
      embed.setColor(0xed1c24);
    }
    try {
      const userObj = await client.users.fetch(base.sujeto_discord_id);
      embed.setThumbnail(userObj.displayAvatarURL({ size: 256 }));
    } catch {}
    await interaction.editReply({
      content: `Caso \`${base.case_id}\``,
      embeds: [embed],
      components: []
    });
    return;
  }
});

/* =========================
   LOGIN & DEBUG
========================= */
client.login(process.env.BOT_TOKEN);

// Logs básicos para depuración
client.on('interactionCreate', (i) => {
  if (i.isChatInputCommand()) {
    console.log(`[/${i.commandName}] Invocado por ${i.user.tag}`);
  } else if (i.isButton()) {
    console.log(`[Botón: ${i.customId}] en canal ${i.channelId}`);
  } else if (i.isStringSelectMenu()) {
    console.log(`[SelectMenu: ${i.customId}]`);
  }
});

client.on('guildMemberAdd', async (member) => {
  const rolesToAdd = [];
  if (ROLE_NO_VERIFICADO) rolesToAdd.push(ROLE_NO_VERIFICADO);
  if (RULES_ROLE_ID) rolesToAdd.push(RULES_ROLE_ID);
  if (!rolesToAdd.length) return;
  try {
    await setRoles(member, rolesToAdd, []);
  } catch (err) {
    console.warn('No se pudieron asignar roles de ingreso:', err?.message || err);
  }
});
