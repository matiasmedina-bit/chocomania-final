// server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');

const app = express();

// CORS: permite abrir el HTML directamente en el navegador (file://) o desde 127.0.0.1
app.use(cors({
  origin: true,
  credentials: true,
}));
app.use(express.json());

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'chocomaniadb',
  waitForConnections: true,
  connectionLimit: 10,
});

app.get('/api/health', async (req, res) => {
  try {
    const [r] = await pool.query('SELECT 1 AS ok');
    res.json({ ok: true, db: r?.[0]?.ok === 1 });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { email, pass } = req.body || {};
    if (!email || !pass) {
      return res.status(400).json({ ok: false, error: 'Faltan credenciales' });
    }
    const [rows] = await pool.query(
      'SELECT id, name, email FROM users WHERE email=? AND pass=? LIMIT 1',
      [email, pass]
    );
    if (rows.length === 0) {
      return res.status(401).json({ ok: false, error: 'Credenciales inválidas' });
    }
    return res.json({ ok: true, user: rows[0] });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'Error del servidor' });
  }
});

// Puerto
const PORT = Number(process.env.PORT || 3000);
app.listen(PORT, () => {
  console.log(`API Chocomanía escuchando en http://127.0.0.1:${PORT}`);
});
// === GENERAR TOKEN: POST /api/forgot ===
// Body: { email }  -> Crea token de 10 minutos y lo retorna (en demo lo devolvemos en JSON)
app.post('/api/forgot', async (req, res) => {
  try {
    const { email } = req.body || {};
    if (!email) return res.status(400).json({ ok: false, error: 'Falta email' });

    // ¿Existe el usuario?
    const [u] = await pool.query('SELECT id FROM users WHERE email=? LIMIT 1', [email]);
    if (u.length === 0) {
      // Para no filtrar existencia, respondemos OK "genérico"
      return res.json({ ok: true, sent: true });
    }

    // Genera token y expira en 10 minutos
    const token = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
    const exp = new Date(Date.now() + 10 * 60 * 1000);
    await pool.query(
      'INSERT INTO reset_tokens(email, token, exp_at, used) VALUES (?,?,?,0)',
      [email, token, exp]
    );

    // En un sistema real, enviarías correo. Para demo: devolvemos token y exp
    return res.json({
      ok: true,
      token,
      expTs: exp.getTime(), // timestamp ms (para que el front muestre el contador)
      sent: true
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'Error del servidor' });
  }
});

// === CAMBIAR CONTRASEÑA: POST /api/reset ===
// Body: { token, pass }
app.post('/api/reset', async (req, res) => {
  try {
    const { token, pass } = req.body || {};
    if (!token || !pass) return res.status(400).json({ ok: false, error: 'Falta token/pass' });

    // Busca token válido (no usado y no expirado)
    const [rows] = await pool.query(
      'SELECT email, exp_at, used FROM reset_tokens WHERE token=? LIMIT 1',
      [token]
    );
    if (rows.length === 0) return res.status(400).json({ ok: false, error: 'Token inválido' });

    const row = rows[0];
    if (row.used) return res.status(400).json({ ok: false, error: 'Token ya utilizado' });
    const expMs = new Date(row.exp_at).getTime();
    if (Date.now() > expMs) return res.status(400).json({ ok: false, error: 'Token expirado' });

    // Actualiza contraseña del usuario (en demo guardamos texto plano)
    await pool.query('UPDATE users SET pass=? WHERE email=?', [pass, row.email]);
    await pool.query('UPDATE reset_tokens SET used=1 WHERE token=?', [token]);

    return res.json({ ok: true, changed: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'Error del servidor' });
  }
});
