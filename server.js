const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn, execFile, execFileSync } = require('child_process');
const { randomUUID } = require('crypto');

const PORT = 4545;
const DATA = path.join(__dirname, 'projects.json');
const isWindows = process.platform === 'win32';
const running = new Map(); // "id:partie" -> processus
const logs = new Map(); // id -> lignes
const localUrls = new Map(); // id -> { frontend, backend }

// ---------- Données ----------
function readProjects() {
  if (!fs.existsSync(DATA)) return [];
  return JSON.parse(fs.readFileSync(DATA, 'utf8')).map(upgrade);
}

// Convertit un ancien projet (un frontend + un backend) en liste de services
function upgrade(project) {
  if (project.services) return project;
  const { frontendDir, frontendCmd, backendDir, backendCmd, ...rest } = project;
  const services = [
    { type: 'frontend', name: 'Frontend', dir: frontendDir, commands: frontendCmd },
    { type: 'backend', name: 'Backend', dir: backendDir, commands: backendCmd },
  ];
  return { ...rest, services: services.filter((service) => service.commands) };
}

function saveProjects(list) {
  fs.writeFileSync(DATA + '.tmp', JSON.stringify(list, null, 2));
  fs.renameSync(DATA + '.tmp', DATA); // évite un fichier à moitié écrit
}

function cleanProject(input) {
  const text = (value) => String(value || '').trim();
  const project = { id: input.id || randomUUID() };
  for (const key of ['name', 'description', 'logo']) {
    project[key] = text(input[key]);
  }
  if (!project.name) throw new Error('Le nom est obligatoire.');
  const names = new Set();
  project.services = (input.services || []).map((service) => {
    const type = service.type === 'backend' ? 'backend' : 'frontend';
    const label = type === 'backend' ? 'Backend' : 'Frontend';
    const name = text(service.name).replace(/[\[\]]/g, '') || `${label} ${names.size + 1}`;
    const dir = text(service.dir);
    const commands = text(service.commands);
    if (names.has(name)) throw new Error(`Deux services portent le nom « ${name} ».`);
    names.add(name);
    if (!commands) throw new Error(`Ajoute une commande au service « ${name} ».`);
    if (!(dir && fs.existsSync(dir))) throw new Error(`Dossier introuvable pour « ${name} » : ${dir || '(vide)'}`);
    return { type, name, dir, commands };
  });
  if (!project.services.length) throw new Error('Ajoute au moins un service.');
  return project;
}

// ---------- Processus ----------
const LOCAL_URL = /https?:\/\/(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1?\])(?::\d+)?[^\s"'<>()\[\]]*/i;

// Retient l'adresse locale affichée par un frontend (jamais l'adresse IP du réseau)
function detectUrl(id, name, line) {
  const match = line.match(LOCAL_URL);
  if (!match) return;
  const urls = localUrls.get(id) || new Map();
  // La ligne « Local: » de Vite est prioritaire
  if (!urls.has(name) || line.includes('Local:')) {
    urls.set(name, match[0].replace(/[.,;:]+$/, '').replace(/\/\/(0\.0\.0\.0|\[::\])/, '//localhost'));
  }
  localUrls.set(id, urls);
}

// Un lien possible par frontend (les backends ne s’ouvrent pas)
function openUrlsOf(project) {
  const urls = localUrls.get(project.id);
  return project.services
    .filter((service) => service.type === 'frontend' && urls?.has(service.name))
    .map((service) => ({ name: service.name, url: urls.get(service.name) }));
}

function addLog(id, type, name, data) {
  const lines = logs.get(id) || [];
  const clean = data.toString().replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '');
  for (const line of clean.split(/\r?\n/)) {
    if (!line.trim()) continue;
    lines.push(`[${type} ${name}] ${line}`);
    if (type === 'frontend' && !line.startsWith('> ')) detectUrl(id, name, line);
  }
  logs.set(id, lines.slice(-500));
}

// Tous les processus actifs d'un projet
function childrenOf(id) {
  return [...running].filter(([key]) => key.startsWith(`${id}:`)).map(([, child]) => child);
}

function run(project, service, command, key) {
  const log = (data) => addLog(project.id, service.type, service.name, data);
  const child = spawn(command, {
    cwd: service.dir,
    shell: true,
    windowsHide: true,
    detached: !isWindows, // macOS / Linux : un groupe de processus par commande
    env: { ...process.env, FORCE_COLOR: '0', PYTHONUNBUFFERED: '1', PYTHONIOENCODING: 'utf-8' },
  });
  running.set(key, child);
  log(`> ${command}`);
  child.stdout.on('data', log);
  child.stderr.on('data', log);
  child.on('error', (err) => log(`Erreur : ${err.message}`));
  child.on('close', (code) => {
    running.delete(key);
    log(`Processus terminé (code ${code})`);
  });
}

// Toutes les commandes de tous les services démarrent en même temps
function start(project) {
  if (childrenOf(project.id).length) return;
  logs.set(project.id, []);
  localUrls.delete(project.id);
  project.services.forEach((service, i) => {
    const commands = service.commands.split('\n').map((line) => line.trim()).filter(Boolean);
    commands.forEach((command, j) => run(project, service, command, `${project.id}:${i}:${j}`));
  });
}

// macOS / Linux : le signal est envoyé à tout le groupe (pid négatif)
function signalGroup(pid, signal) {
  try {
    process.kill(-pid, signal);
  } catch {} // déjà arrêté
}

function killTree(child) {
  return new Promise((resolve) => {
    if (isWindows) {
      execFile('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true }, () => resolve());
      return;
    }
    // Arrêt propre, puis forcé après 3 secondes
    const force = setTimeout(() => {
      signalGroup(child.pid, 'SIGKILL');
      resolve();
    }, 3000);
    child.once('close', () => {
      clearTimeout(force);
      resolve();
    });
    signalGroup(child.pid, 'SIGTERM');
  });
}

function stop(id) {
  return Promise.all(childrenOf(id).map(killTree));
}

// Filet de sécurité : tout est tué quand le lanceur se ferme
process.on('exit', () => {
  for (const child of running.values()) {
    if (!isWindows) {
      signalGroup(child.pid, 'SIGTERM');
      continue;
    }
    try {
      execFileSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
    } catch {}
  }
});
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) {
  process.on(signal, () => process.exit());
}

// ---------- HTTP ----------
function send(res, code, data) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  let body = '';
  for await (const chunk of req) body += chunk;
  return JSON.parse(body || '{}');
}

async function handle(req, res) {
  // Sécurité : ce serveur exécute des commandes, seul le tableau de bord doit y accéder
  const hosts = [`localhost:${PORT}`, `127.0.0.1:${PORT}`];
  const origin = req.headers.origin;
  const badOrigin = origin && !hosts.some((host) => origin === `http://${host}`);
  const badType = req.method !== 'GET' && req.headers['content-type'] !== 'application/json';
  if (!hosts.includes(req.headers.host) || badOrigin || badType) return send(res, 403, { error: 'Accès refusé' });

  if (req.method === 'GET' && req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(fs.readFileSync(path.join(__dirname, 'index.html')));
  }

  const [, api, resource, id, action] = req.url.split('/');
  if (api !== 'api') return send(res, 404, { error: 'Introuvable' });

  if (resource === 'quit' && req.method === 'POST') {
    await Promise.all([...running.values()].map(killTree));
    send(res, 200, {});
    return setTimeout(() => process.exit(), 200);
  }

  const list = readProjects();

  if (!id && req.method === 'GET') {
    return send(res, 200, list.map((p) => ({ ...p, running: childrenOf(p.id).length, openUrls: openUrlsOf(p) })));
  }
  if (!id && req.method === 'POST') {
    const project = cleanProject(await readBody(req));
    const index = list.findIndex((p) => p.id === project.id);
    if (index === -1) list.push(project);
    else list[index] = project;
    saveProjects(list);
    return send(res, 200, project);
  }

  const project = list.find((p) => p.id === id);
  if (!project) return send(res, 404, { error: 'Projet introuvable' });

  if (req.method === 'DELETE') {
    await stop(id);
    saveProjects(list.filter((p) => p.id !== id));
  } else if (action === 'start' && req.method === 'POST') {
    start(project);
  } else if (action === 'stop' && req.method === 'POST') {
    await stop(id);
  } else if (action === 'logs') {
    return send(res, 200, logs.get(id) || []);
  }
  send(res, 200, {});
}

const server = http.createServer((req, res) => {
  handle(req, res).catch((err) => send(res, 400, { error: err.message }));
});

server.on('error', (err) => {
  console.error(err.message); // ex. : lanceur déjà ouvert
  process.exit(1);
});

server.listen(PORT, '127.0.0.1', () => console.log(`Lanceur prêt : http://localhost:${PORT}`));
