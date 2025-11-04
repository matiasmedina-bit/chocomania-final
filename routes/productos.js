import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

/**
 * GET /api/productos
 * Lista todos los productos con categoría
 */
router.get("/", async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT p.id, p.nombre, p.descripcion, p.precio, p.stock, p.imagen,
              c.id AS id_categoria, c.nombre AS categoria
       FROM productos p
       LEFT JOIN categorias c ON p.id_categoria = c.id`
    );
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Error listando productos" });
  }
});

/**
 * GET /api/productos/:id
 * Obtiene un producto por id
 */
router.get("/:id", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM productos WHERE id=?", [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: "No encontrado" });
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Error obteniendo producto" });
  }
});

export default router;
