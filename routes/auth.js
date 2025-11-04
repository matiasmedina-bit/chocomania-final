import { Router } from "express";
import { pool } from "../db.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const router = Router();

/**
 * POST /api/auth/register
 * body: { nombre, apellido, correo, password, telefono }
 */
router.post("/register", async (req, res) => {
  try {
    const { nombre = "", apellido = "", correo, password, telefono = "" } = req.body;

    if (!correo || !password) {
      return res.status(400).json({ error: "correo y password son requeridos" });
    }

    const [existe] = await pool.query("SELECT id FROM usuarios WHERE correo=?", [correo]);
    if (existe.length) return res.status(409).json({ error: "Correo ya registrado" });

    const hash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      "INSERT INTO usuarios (nombre, apellido, correo, password, telefono) VALUES (?,?,?,?,?)",
      [nombre, apellido, correo, hash, telefono]
    );

    res.status(201).json({ id: result.insertId });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Error registrando usuario" });
  }
});

/**
 * POST /api/auth/login
 * body: { correo, password }
 */
router.post("/login", async (req, res) => {
  try {
    const { correo, password } = req.body;
    if (!correo || !password) return res.status(400).json({ error: "correo y password requeridos" });

    const [rows] = await pool.query("SELECT id, password FROM usuarios WHERE correo=?", [correo]);
    if (!rows.length) return res.status(401).json({ error: "Credenciales inválidas" });

    const ok = await bcrypt.compare(password, rows[0].password);
    if (!ok) return res.status(401).json({ error: "Credenciales inválidas" });

    const token = jwt.sign({ id: rows[0].id, correo }, process.env.JWT_SECRET, { expiresIn: "8h" });
    res.json({ token });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Error en login" });
  }
});

export default router;
