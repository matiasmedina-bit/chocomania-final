import { Router } from "express";
import { pool } from "../db.js";
import { auth } from "../middleware/auth.js";

const router = Router();

/**
 * POST /api/pedidos/crear   (Bearer)
 * body: { id_cupon? }
 * Simula pago, descuenta stock, limpia carrito
 */
router.post("/crear", auth, async (req, res) => {
  const { id_cupon = null } = req.body;

  try {
    // traer carrito
    const [carritoRow] = await pool.query(
      "SELECT id FROM carrito WHERE id_usuario=? ORDER BY id DESC LIMIT 1",
      [req.user.id]
    );
    if (!carritoRow.length) return res.status(400).json({ error: "Carrito vacío" });
    const idCarrito = carritoRow[0].id;

    const [items] = await pool.query(
      `SELECT cd.cantidad, p.id, p.precio, p.stock
       FROM carrito_detalle cd
       JOIN productos p ON p.id=cd.id_producto
       WHERE cd.id_carrito=?`,
      [idCarrito]
    );
    if (!items.length) return res.status(400).json({ error: "Carrito vacío" });

    // validar stock
    for (const it of items) {
      if (it.cantidad > it.stock) {
        return res.status(400).json({ error: `Stock insuficiente para producto ${it.id}` });
      }
    }

    let total = items.reduce((sum, it) => sum + it.cantidad * it.precio, 0);

    // cupón
    if (id_cupon) {
      const [cup] = await pool.query(
        "SELECT id, descuento, fecha_expiracion, uso_maximo, usado FROM cupones WHERE id=?",
        [id_cupon]
      );
      if (
        cup.length &&
        new Date(cup[0].fecha_expiracion) >= new Date() &&
        cup[0].usado < cup[0].uso_maximo
      ) {
        total = Math.max(0, Math.round(total * (1 - cup[0].descuento / 100)));
      }
    }

    // crear pedido
    const [p] = await pool.query(
      "INSERT INTO pedidos (id_usuario, total, estado, id_cupon) VALUES (?,?, 'pagado', ?)",
      [req.user.id, total, id_cupon]
    );

    // detalle + bajar stock
    for (const it of items) {
      await pool.query(
        "INSERT INTO pedido_detalle (id_pedido, id_producto, cantidad, precio_unitario) VALUES (?,?,?,?)",
        [p.insertId, it.id, it.cantidad, it.precio]
      );
      await pool.query("UPDATE productos SET stock = stock - ? WHERE id=?", [it.cantidad, it.id]);
    }

    // limpiar carrito
    await pool.query("DELETE FROM carrito_detalle WHERE id_carrito=?", [idCarrito]);

    // pago simulado
    await pool.query("INSERT INTO pagos (id_pedido, metodo_pago, monto) VALUES (?,?,?)", [
      p.insertId,
      "tarjeta",
      total
    ]);

    res.status(201).json({ id_pedido: p.insertId, total });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Error creando pedido" });
  }
});

/**
 * GET /api/pedidos/mios   (Bearer)
 */
router.get("/mios", auth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, fecha, total, estado
       FROM pedidos
       WHERE id_usuario=?
       ORDER BY fecha DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Error listando pedidos" });
  }
});

export default router;
