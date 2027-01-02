const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn, execFile, execFileSync } = require('child_process');
const { randomUUID } = require('crypto');

const PORT = 4545;
const DATA = path.join(__dirname, 'projects.json');
const PARTS = ['frontend', 'backend'];
const running = new Map(); // "id:partie" -> processus
const logs = new Map(); // id -> lignes

// ---------- Données ----------
function readProjects() {
  if (!fs.existsSync(DATA)) return [];
  return JSON.parse(fs.readFileSync(DATA, 'utf8'));
}

function saveProjects(list) {
  fs.writeFileSync(DATA + '.tmp', JSON.stringify(list, null, 2));
  fs.renameSync(DATA + '.tmp', DATA); // évite un fichier à moitié écrit
}

function cleanProject(input) {
  const text = (value) => String(value || '').trim();
  const project = { id: input.id || randomUUID() };
  for (const key of ['name', 'description', 'url', 'logo', 'frontendDir', 'frontendCmd', 'backendDir', 'backendCmd']) {
    project[key] = text(input[key]);
  }
  if (!project.name) throw new Error('Le nom est obligatoire.');
  if (project.url && !/^https?:\/\//i.test(project.url)) throw new Error('L’URL doit commencer par http://');
  if (!project.frontendCmd && !project.backendCmd) throw new Error('Ajoute au moins une commande.');
  const isImage = /^data:image\/png;base64,[a-z0-9+/=]+$/i.test(project.logo);
  if (project.logo && (!isImage || project.logo.length > 300000)) throw new Error('Logo invalide ou trop lourd.');
  for (const part of PARTS) {
    const dir = project[part + 'Dir'];
    if (project[part + 'Cmd'] && !(dir && fs.existsSync(dir))) {
      throw new Error(`Dossier ${part} introuvable : ${dir || '(vide)'}`);
    }
  }
  return project;
}

// ---------- Processus ----------
function addLog(id, part, data) {
  const lines = logs.get(id) || [];
  const clean = data.toString().replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '');
  for (const line of clean.split(/\r?\n/)) {
    if (line.trim()) lines.push(`[${part}] ${line}`);
  }
  logs.set(id, lines.slice(-500));
}

// Tous les processus actifs d'un projet
function childrenOf(id) {
  return [...running].filter(([key]) => key.startsWith(`${id}:`)).map(([, child]) => child);
}

// Une commande par ligne
function commandsOf(project, part) {
  return project[part + 'Cmd'].split('\n').map((line) => line.trim()).filter(Boolean);
}

function run(project, part, command, number) {
  const key = `${project.id}:${part}:${number}`;
  const label = `${part} ${number}`;
  const child = spawn(command, {
    cwd: project[part + 'Dir'],
    shell: true,
    windowsHide: true,
    env: { ...process.env, FORCE_COLOR: '0', PYTHONUNBUFFERED: '1', PYTHONIOENCODING: 'utf-8' },
  });
  running.set(key, child);
  addLog(project.id, label, `> ${command}`);
  child.stdout.on('data', (data) => addLog(project.id, label, data));
  child.stderr.on('data', (data) => addLog(project.id, label, data));
  child.on('error', (err) => addLog(project.id, label, `Erreur : ${err.message}`));
  child.on('close', (code) => {
    running.delete(key);
    addLog(project.id, label, `Processus terminé (code ${code})`);
  });
}

// Les commandes démarrent toutes en même temps
function start(project) {
  if (childrenOf(project.id).length) return;
  logs.set(project.id, []);
  for (const part of PARTS) {
    commandsOf(project, part).forEach((command, i) => run(project, part, command, i + 1));
  }
}

function killTree(child) {
  return new Promise((resolve) => {
    execFile('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true }, () => resolve());
  });
}

function stop(id) {
  return Promise.all(childrenOf(id).map(killTree));
}

// Filet de sécurité : tout est tué quand le lanceur se ferme
process.on('exit', () => {
  for (const child of running.values()) {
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
    return send(res, 200, list.map((p) => ({ ...p, running: childrenOf(p.id).length })));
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
