-- Crear BD
CREATE DATABASE IF NOT EXISTS chocomania;
USE chocomania;

-- ============================
--         USUARIOS
-- ============================
DROP TABLE IF EXISTS sesiones;
DROP TABLE IF EXISTS pagos;
DROP TABLE IF EXISTS pedido_detalle;
DROP TABLE IF EXISTS pedidos;
DROP TABLE IF EXISTS carrito_detalle;
DROP TABLE IF EXISTS carrito;
DROP TABLE IF EXISTS cupones;
DROP TABLE IF EXISTS productos;
DROP TABLE IF EXISTS categorias;
DROP TABLE IF EXISTS direcciones;
DROP TABLE IF EXISTS usuarios;

CREATE TABLE usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  apellido VARCHAR(100) NOT NULL,
  correo VARCHAR(150) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  telefono VARCHAR(20),
  fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE direcciones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_usuario INT NOT NULL,
  calle VARCHAR(150) NOT NULL,
  numero VARCHAR(20) NOT NULL,
  comuna VARCHAR(100) NOT NULL,
  ciudad VARCHAR(100) NOT NULL,
  region VARCHAR(100) NOT NULL,
  FOREIGN KEY (id_usuario) REFERENCES usuarios(id) ON DELETE CASCADE
);

CREATE TABLE categorias (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  descripcion TEXT
);

CREATE TABLE productos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL,
  descripcion TEXT,
  precio INT NOT NULL,
  stock INT NOT NULL,
  imagen VARCHAR(255),
  id_categoria INT,
  FOREIGN KEY (id_categoria) REFERENCES categorias(id) ON DELETE SET NULL
);

CREATE TABLE cupones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  codigo VARCHAR(50) UNIQUE NOT NULL,
  descuento INT NOT NULL,      -- porcentaje
  fecha_expiracion DATE NOT NULL,
  uso_maximo INT DEFAULT 1,
  usado INT DEFAULT 0
);

CREATE TABLE carrito (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_usuario INT NOT NULL,
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_usuario) REFERENCES usuarios(id) ON DELETE CASCADE
);

CREATE TABLE carrito_detalle (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_carrito INT NOT NULL,
  id_producto INT NOT NULL,
  cantidad INT NOT NULL,
  FOREIGN KEY (id_carrito) REFERENCES carrito(id) ON DELETE CASCADE,
  FOREIGN KEY (id_producto) REFERENCES productos(id) ON DELETE CASCADE
);

CREATE TABLE pedidos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_usuario INT NOT NULL,
  fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  total INT NOT NULL,
  estado VARCHAR(50) DEFAULT 'pendiente',
  id_cupon INT,
  FOREIGN KEY (id_usuario) REFERENCES usuarios(id) ON DELETE CASCADE,
  FOREIGN KEY (id_cupon) REFERENCES cupones(id) ON DELETE SET NULL
);

CREATE TABLE pedido_detalle (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_pedido INT NOT NULL,
  id_producto INT NOT NULL,
  cantidad INT NOT NULL,
  precio_unitario INT NOT NULL,
  FOREIGN KEY (id_pedido) REFERENCES pedidos(id) ON DELETE CASCADE,
  FOREIGN KEY (id_producto) REFERENCES productos(id) ON DELETE CASCADE
);

CREATE TABLE pagos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_pedido INT NOT NULL,
  metodo_pago VARCHAR(50),
  monto INT NOT NULL,
  fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_pedido) REFERENCES pedidos(id) ON DELETE CASCADE
);

CREATE TABLE sesiones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_usuario INT NOT NULL,
  token VARCHAR(255) NOT NULL,
  fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_usuario) REFERENCES usuarios(id) ON DELETE CASCADE
);

-- ============================
--     DATOS DE EJEMPLO
-- ============================

INSERT INTO categorias (nombre, descripcion) VALUES
  ('Tabletas', 'Chocolates en barra de distintos porcentajes de cacao'),
  ('Bombones', 'Surtidos de bombones artesanales'),
  ('Cajas Regalo', 'Packs para regalar en ocasiones especiales');

INSERT INTO productos (nombre, descripcion, precio, stock, imagen, id_categoria) VALUES
  ('Tableta 70% cacao', 'Amargo premium 70%', 2500, 120, 'img/tableta70.jpg', 1),
  ('Tableta 55% cacao', 'Semiamargo 55%', 2200, 100, 'img/tableta55.jpg', 1),
  ('Bombones surtidos 12u', 'Caja surtida de 12 unidades', 5500, 60, 'img/bombones12.jpg', 2),
  ('Bombones avellana 6u', 'Relleno de avellana', 3500, 80, 'img/bombones_avellana_6.jpg', 2),
  ('Caja Regalo Amor', 'Combo romántico', 12990, 40, 'img/regalo_amor.jpg', 3);

INSERT INTO cupones (codigo, descuento, fecha_expiracion, uso_maximo, usado) VALUES
  ('BIENVENIDO10', 10, DATE_ADD(CURDATE(), INTERVAL 60 DAY), 100, 0),
  ('NAVIDAD15', 15, DATE_ADD(CURDATE(), INTERVAL 120 DAY), 200, 0);

-- Usuario demo: contraseña "demo123" (HASHEALA EN APP; aquí solo referencial)
INSERT INTO usuarios (nombre, apellido, correo, password, telefono)
VALUES ('Usuario', 'Demo', 'demo@chocomania.cl', '$2b$10$9t3r2S9l6P2O0h7k6y0sWe8xTn0cV4zQ8y5c2V7Fx7xCwVJ6cXr7K', ''); 
-- (hash corresponde a "demo123")
