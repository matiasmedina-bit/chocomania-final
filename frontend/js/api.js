// Chocomanía API simulada con LocalStorage

const LS_USERS = 'choco_users';
const LS_SESSION = 'choco_session';
const LS_CATALOG = 'choco_catalog';
const LS_CART = 'choco_cart';
const LS_ORDERS = 'choco_orders';
const LS_DISPATCH = 'choco_dispatch_orders';

function load(key){ return JSON.parse(localStorage.getItem(key) || '[]'); }
function save(key,val){ localStorage.setItem(key, JSON.stringify(val)); }

// ==== AUTH ====
export function apiRegister({nombre,email,password}){
  const users = load(LS_USERS);
  if(users.some(u=>u.email===email)) return {ok:false,msg:'Email ya registrado'};
  const id = Date.now();
  users.push({id,nombre,email,password,tipo:'cliente'});
  save(LS_USERS,users);
  return {ok:true};
}

export function apiLogin(email,password){
  const users = load(LS_USERS);
  const u = users.find(x=>x.email===email && x.password===password);
  if(!u) return {ok:false,msg:'Credenciales inválidas'};
  localStorage.setItem(LS_SESSION, JSON.stringify({id:u.id}));
  return {ok:true,user:u};
}

export function apiSession(){ return JSON.parse(localStorage.getItem(LS_SESSION)||'null'); }
export function apiLogout(){ localStorage.removeItem(LS_SESSION); }

// ==== CATALOGO ====
export function apiGetCatalog(){ return load(LS_CATALOG); }

// ==== CARRITO ====
export function apiGetCart(){ return load(LS_CART); }
export function apiAddToCart(id,qty){
  const cart = load(LS_CART);
  const f = cart.find(x=>x.id===id);
  if(f) f.qty += qty; else cart.push({id,qty});
  save(LS_CART,cart);
}
export function apiClearCart(){ save(LS_CART,[]); }

// ==== ORDENES ====
export function apiCreateOrder(userId){
  const cart = load(LS_CART);
  const catalog = load(LS_CATALOG);
  if(cart.length===0) return null;

  const items = cart.map(c=>{
    const p = catalog.find(x=>x.id===c.id);
    return {id:p.id,nombre:p.nombre,precio:p.precio,qty:c.qty};
  });
  const total = items.reduce((s,i)=>s+(i.qty*i.precio),0);
  const id = 'ORD-'+Date.now();

  const orders = load(LS_ORDERS);
  const order = {
    id,userId,items,total,
    fecha:new Date().toLocaleString('es-CL'),
    estado:'generada'
  };
  orders.push(order);
  save(LS_ORDERS,orders);
  apiClearCart();
  return order;
}

export function apiGetOrders(){ return load(LS_ORDERS); }

// ==== DESPACHO ====
export function apiAddDispatch(o){
  const d = load(LS_DISPATCH);
  d.push(o);
  save(LS_DISPATCH,d);
}
export function apiGetDispatch(){ return load(LS_DISPATCH); }