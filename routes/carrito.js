import { Router } from "express";
import { pool } from "../db.js";
import { auth } from "../middleware/auth.js";

const router = Router();

async function ensureCarrito(idUsuario) {
  const [existe] = await pool.query(
    "SELECT id FROM carrito WHERE id_usuario=? ORDER BY id DESC LIMIT 1",
    [idUsuario]
  );
  if (existe.length) return existe[0].id;
  const [r] = await pool.query("INSERT INTO carrito (id_usuario) VALUES (?)", [idUsuario]);
  return r.insertId;
}

/**
 * GET /api/carrito   (Bearer)
 * Retorna items del carrito
 */
router.get("/", auth, async (req, res) => {
  try {
    const idCarrito = await ensureCarrito(req.user.id);
    const [items] = await pool.query(
      `SELECT cd.id, cd.cantidad, p.id AS id_producto, p.nombre, p.precio, p.imagen
       FROM carrito_detalle cd
       JOIN productos p ON p.id = cd.id_producto
       WHERE cd.id_carrito=?`,
      [idCarrito]
    );
    res.json({ idCarrito, items });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Error obteniendo carrito" });
  }
});

/**
 * POST /api/carrito/add   (Bearer)
 * body: { id_producto, cantidad }
 */
router.post("/add", auth, async (req, res) => {
  try {
    const { id_producto, cantidad = 1 } = req.body;
    if (!id_producto) return res.status(400).json({ error: "id_producto requerido" });

    const idCarrito = await ensureCarrito(req.user.id);
    const [existe] = await pool.query(
      "SELECT id, cantidad FROM carrito_detalle WHERE id_carrito=? AND id_producto=?",
      [idCarrito, id_producto]
    );

    if (existe.length) {
      await pool.query("UPDATE carrito_detalle SET cantidad=? WHERE id=?", [
        existe[0].cantidad + cantidad,
        existe[0].id
      ]);
    } else {
      await pool.query(
        "INSERT INTO carrito_detalle (id_carrito, id_producto, cantidad) VALUES (?,?,?)",
        [idCarrito, id_producto, cantidad]
      );
    }
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Error agregando al carrito" });
  }
});

/**
 * DELETE /api/carrito/item/:id   (Bearer)
 * Elimina ítem del carrito
 */
router.delete("/item/:id", auth, async (req, res) => {
  try {
    await pool.query("DELETE FROM carrito_detalle WHERE id=?", [req.params.id]);
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Error eliminando item" });
  }
});

export default router;
