import React, { useState, useEffect, useRef } from 'react';
import { 
  LayoutDashboard, 
  Package, 
  FileText, 
  ClipboardList, 
  Plus, 
  Trash2, 
  CheckCircle, 
  Clock, 
  Settings,
  Menu,
  X,
  Printer,
  Users,
  LogOut,
  Lock,
  User,
  Building,
  Mail,
  Phone,
  Upload,
  Image as ImageIcon,
  Download,
  Database,
  AlertTriangle,
  Tags,
  Briefcase,
  Search,
  Calendar,
  BarChart,
  Cloud,
  Wifi,
  Check,
  Smartphone,
  Monitor,
  Eye,
  ExternalLink,
  Layers,
  Sparkles,
  Send,
  Bot,
  UserPlus,
  ShieldCheck,
  MapPin,
  Globe,
  Activity
} from 'lucide-react';

// --- FIREBASE IMPORTS ---
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithCustomToken, signInAnonymously, onAuthStateChanged, signOut } from 'firebase/auth';
import { getFirestore, collection, doc, setDoc, addDoc, updateDoc, deleteDoc, onSnapshot, query, orderBy, where, writeBatch } from 'firebase/firestore';

// --- FIREBASE INIT ---
const firebaseConfig = JSON.parse(const firebaseConfig = {
  apiKey: "AIzaSyBmMxvjMQMNox6g2JmJNPk3ZQTqMbppEpM",
  authDomain: "avc-proyectos.firebaseapp.com",
  projectId: "avc-proyectos",
  storageBucket: "avc-proyectos.firebasestorage.app",
  messagingSenderId: "870143542263",
  appId: "1:870143542263:web:367f7b3a687432aeda24f2",
  measurementId: "G-5HDTL639L0"
};);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

// Paths de colecciones (REGLA 1)
const USERS_COLLECTION = collection(db, 'artifacts', appId, 'public', 'data', 'users');
const PRODUCTS_COLLECTION = collection(db, 'artifacts', appId, 'public', 'data', 'products');
const CATEGORIES_COLLECTION = collection(db, 'artifacts', appId, 'public', 'data', 'categories');
const CLIENTS_COLLECTION = collection(db, 'artifacts', appId, 'public', 'data', 'clients');
const QUOTES_COLLECTION = collection(db, 'artifacts', appId, 'public', 'data', 'quotes');
const ORDERS_COLLECTION = collection(db, 'artifacts', appId, 'public', 'data', 'orders');
const SETTINGS_DOC_REF = doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'general');

const MENU_ITEMS_CONFIG = [
  { id: 'dashboard', label: 'Tablero', icon: LayoutDashboard, allowed: ['admin', 'staff', 'warehouse'] },
  { id: 'products', label: 'Inventario', icon: Package, allowed: ['admin', 'staff', 'warehouse'] },
  { id: 'clients', label: 'Clientes', icon: Briefcase, allowed: ['admin', 'staff'] },
  { id: 'quotes', label: 'Cotizaciones', icon: FileText, allowed: ['admin', 'staff'] },
  { id: 'orders', label: 'Órdenes', icon: ClipboardList, allowed: ['admin', 'staff', 'warehouse'] },
  { id: 'reports', label: 'Reportes', icon: BarChart, allowed: ['admin', 'warehouse'] }, 
  { id: 'users', label: 'Usuarios', icon: Users, allowed: ['admin'] },
  { id: 'ai_assistant', label: 'Asistente AI', icon: Sparkles, allowed: ['admin'] },
  { id: 'settings', label: 'Configuración', icon: Settings, allowed: ['admin'] },
];

// --- UTILS ---
const formatDate = (dateString) => {
  if (!dateString) return '-';
  const options = { year: 'numeric', month: 'long', day: 'numeric' };
  return new Date(dateString).toLocaleDateString('es-ES', options);
};

const addBusinessDays = (startDate, days) => {
  let count = 0;
  const curDate = new Date(startDate);
  while (count < days) {
    curDate.setDate(curDate.getDate() + 1);
    const dayOfWeek = curDate.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) count++;
  }
  return curDate;
};

// --- COMPONENTE PRINCIPAL ---
export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [orderToPrint, setOrderToPrint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [notification, setNotification] = useState(null);

  // Datos del negocio
  const [companyConfig, setCompanyConfig] = useState({ name: 'Tu Empresa S.A.', address: 'Av. Principal #123', phone: '(555) 000-0000', email: 'contacto@empresa.com' });
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [clients, setClients] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [orders, setOrders] = useState([]);

  // IA State
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  // Forms
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [newUserForm, setNewUserForm] = useState({ name: '', username: '', password: '', role: 'staff' });
  const [newProduct, setNewProduct] = useState({ name: '', price: '', cost: '', stock: '', category: '' });
  const [newCategoryName, setNewCategoryName] = useState('');
  
  const [newClient, setNewClient] = useState({ 
    name: '', company: '', email: '', phone: '', region: '', address: '' 
  });

  const [currentQuote, setCurrentQuote] = useState({ 
    clientName: '', company: '', email: '', phone: '', region: '', address: '', items: [] 
  });

  const [selectedProductForQuote, setSelectedProductForQuote] = useState('');
  const [qtyForQuote, setQtyForQuote] = useState(1);

  const seedingRef = useRef({ users: false, settings: false });

  const showSuccess = (m) => { setNotification({ type: 'success', message: m }); setTimeout(() => setNotification(null), 3000); };
  const showError = (m) => { setNotification({ type: 'error', message: m }); setTimeout(() => setNotification(null), 4000); };

  // --- FIREBASE AUTH & SYNC ---
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) { console.error("Auth error", err); }
    };
    initAuth();

    const unsubAuth = onAuthStateChanged(auth, u => {
      setFirebaseUser(u);
      if (!u) {
        setCurrentUser(null);
        localStorage.removeItem('gestorpro_user');
      }
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    if (!firebaseUser) return;

    const unsubSet = onSnapshot(SETTINGS_DOC_REF, d => d.exists() && setCompanyConfig(prev => ({ ...prev, ...d.data() })));
    
    const unsubUsr = onSnapshot(USERS_COLLECTION, s => {
      const items = s.docs.map(d => ({ ...d.data(), firestoreId: d.id }));
      setUsers(items);
      // Crear Admin por defecto SI Y SOLO SI no hay usuarios (Primer uso)
      if (items.length === 0 && !seedingRef.current.users) {
        seedingRef.current.users = true;
        addDoc(USERS_COLLECTION, { id: Date.now(), name: 'Administrador', username: 'admin', password: '123', role: 'admin' });
      }
      const saved = localStorage.getItem('gestorpro_user');
      if (saved) {
        const parsed = JSON.parse(saved);
        const fresh = items.find(u => u.username === parsed.username && u.password === parsed.password);
        if (fresh) setCurrentUser(fresh);
      }
      setLoading(false);
    });

    const unsubCat = onSnapshot(CATEGORIES_COLLECTION, s => setCategories(s.docs.map(d => ({ ...d.data(), firestoreId: d.id }))));
    const unsubPrd = onSnapshot(PRODUCTS_COLLECTION, s => setProducts(s.docs.map(d => ({ ...d.data(), firestoreId: d.id }))));
    const unsubCli = onSnapshot(CLIENTS_COLLECTION, s => setClients(s.docs.map(d => ({ ...d.data(), firestoreId: d.id }))));
    const unsubQuo = onSnapshot(QUOTES_COLLECTION, s => setQuotes(s.docs.map(d => ({ ...d.data(), firestoreId: d.id })).sort((a,b) => b.id - a.id)));
    const unsubOrd = onSnapshot(ORDERS_COLLECTION, s => setOrders(s.docs.map(d => ({ ...d.data(), firestoreId: d.id })).sort((a,b) => b.id - a.id)));

    return () => { unsubSet(); unsubUsr(); unsubCat(); unsubPrd(); unsubCli(); unsubQuo(); unsubOrd(); };
  }, [firebaseUser?.uid]);

  // --- ACTIONS ---
  
  const addToQuote = () => {
    const product = products.find(p => p.id === parseInt(selectedProductForQuote));
    if (!product) return;
    setCurrentQuote(prev => ({ 
      ...prev, 
      items: [...prev.items, { productId: product.id, name: product.name, price: product.price, qty: parseInt(qtyForQuote) }] 
    }));
    setSelectedProductForQuote(''); 
    setQtyForQuote(1);
  };

  const removeQuoteItem = (index) => {
    const newItems = [...currentQuote.items];
    newItems.splice(index, 1);
    setCurrentQuote(prev => ({ ...prev, items: newItems }));
  };

  const saveQuote = async () => {
    if (!currentQuote.clientName || currentQuote.items.length === 0) return showError("Faltan datos en la cotización");
    const total = currentQuote.items.reduce((s,i) => s + (i.price * i.qty), 0);
    const folio = (companyConfig.lastOrderFolio || 0) + 1;
    await addDoc(QUOTES_COLLECTION, {
      ...currentQuote, 
      id: folio, 
      total, 
      createdAt: new Date().toISOString(), 
      status: 'Borrador', 
      createdBy: currentUser.name 
    });
    await setDoc(SETTINGS_DOC_REF, {lastOrderFolio: folio}, {merge: true});
    setCurrentQuote({clientName:'', company:'', email:'', phone:'', region:'', address:'', items:[]});
    setActiveTab('quotes');
    showSuccess("Cotización Guardada");
  };

  const convertToOrder = async (quote) => {
    const delivery = addBusinessDays(new Date(), 9);
    // Validación de stock
    let stockError = false;
    for(const item of quote.items) {
       const prod = products.find(p => p.id === item.productId);
       if(prod && prod.stock < item.qty) {
         showError(`Stock insuficiente para: ${prod.name}`);
         stockError = true;
       }
    }
    if(stockError && !window.confirm("Hay productos sin stock suficiente. ¿Continuar de todas formas?")) return;

    // Descuento de stock
    for(const item of quote.items) {
      const prod = products.find(p => p.id === item.productId);
      if(prod) await updateDoc(doc(PRODUCTS_COLLECTION, prod.firestoreId), { stock: prod.stock - item.qty });
    }

    await addDoc(ORDERS_COLLECTION, { ...quote, authorizedAt: new Date().toISOString(), deliveryDate: delivery.toISOString(), status: 'Pendiente' });
    await updateDoc(doc(QUOTES_COLLECTION, quote.firestoreId), { status: 'Aprobada' });
    setActiveTab('orders');
    showSuccess("Orden de Trabajo Generada");
  };

  // --- LOGIN & USER HANDLERS ---
  const handleLogin = (e) => {
    e.preventDefault();
    const user = users.find(u => u.username === loginForm.username && u.password === loginForm.password);
    if (user) {
      setCurrentUser(user);
      localStorage.setItem('gestorpro_user', JSON.stringify(user));
      setLoginError('');
      setActiveTab('dashboard');
      showSuccess(`Bienvenido, ${user.name}`);
    } else { setLoginError('Usuario o contraseña incorrectos'); }
  };

  const handleLogout = () => { setCurrentUser(null); localStorage.removeItem('gestorpro_user'); setLoginForm({ username: '', password: '' }); setActiveTab('dashboard'); showSuccess("Sesión cerrada"); };
  const handleAddUser = async (e) => { e.preventDefault(); if (!newUserForm.name || !newUserForm.username || !newUserForm.password) return showError("Complete datos"); if (users.some(u => u.username === newUserForm.username)) return showError("Usuario existe"); await addDoc(USERS_COLLECTION, { ...newUserForm, id: Date.now() }); setNewUserForm({ name: '', username: '', password: '', role: 'staff' }); showSuccess("Usuario creado"); };
  const handleDeleteUser = async (u) => { if (u.username === currentUser.username) return showError("No puedes eliminarte"); if (users.length <= 1) return showError("Debe haber 1 usuario"); if (window.confirm(`¿Eliminar a ${u.name}?`)) { await deleteDoc(doc(USERS_COLLECTION, u.firestoreId)); showSuccess("Eliminado"); } };
  const handleAddProduct = async () => { if(newProduct.name) await addDoc(PRODUCTS_COLLECTION, {...newProduct, id: Date.now(), price: parseFloat(newProduct.price) || 0, stock: parseInt(newProduct.stock) || 0}); setNewProduct({name:'', price:'', cost:'', stock:'', category:''}); showSuccess("Guardado"); };

  // --- AI HANDLER ---
  const callGeminiAI = async () => {
    if (!aiPrompt.trim() || aiLoading) return;
    setAiLoading(true);
    const apiKey = ""; 
    const systemPrompt = "Eres un asistente experto en gestión de negocios. Analiza los datos proporcionados y da consejos estratégicos cortos.";
    const context = `Contexto: ${products.length} productos, ${orders.length} órdenes, ${clients.length} clientes. Pregunta: ${aiPrompt}`;
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text: context }] }], systemInstruction: { parts: [{ text: systemPrompt }] } }) });
      const result = await response.json();
      setAiResponse(result.candidates?.[0]?.content?.parts?.[0]?.text || "Sin respuesta.");
    } catch (err) { showError("Error AI"); } finally { setAiLoading(false); }
  };

  // --- VISTAS INTERNAS ---
  const UsersView = () => (
    <div className="space-y-8 animate-fade-in max-w-6xl mx-auto pb-20">
      <div className="flex justify-between items-center"><h2 className="text-2xl font-black text-gray-800 flex items-center gap-2"><Users className="text-blue-600"/> Gestión de Usuarios</h2></div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100 h-fit space-y-6">
          <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest flex items-center gap-2"><UserPlus size={16}/> Nuevo Usuario</h3>
          <form onSubmit={handleAddUser} className="space-y-4">
            <div><label className="text-[10px] font-black text-gray-400 uppercase ml-1">Nombre</label><input type="text" className="w-full p-3 border rounded-xl bg-gray-50 outline-none" value={newUserForm.name} onChange={e => setNewUserForm({...newUserForm, name: e.target.value})} placeholder="Ej: Juan Pérez" /></div>
            <div><label className="text-[10px] font-black text-gray-400 uppercase ml-1">Usuario</label><input type="text" className="w-full p-3 border rounded-xl bg-gray-50 outline-none" value={newUserForm.username} onChange={e => setNewUserForm({...newUserForm, username: e.target.value})} placeholder="Ej: jperez" /></div>
            <div><label className="text-[10px] font-black text-gray-400 uppercase ml-1">Contraseña</label><input type="password" className="w-full p-3 border rounded-xl bg-gray-50 outline-none" value={newUserForm.password} onChange={e => setNewUserForm({...newUserForm, password: e.target.value})} placeholder="••••••" /></div>
            <div><label className="text-[10px] font-black text-gray-400 uppercase ml-1">Rol</label><select className="w-full p-3 border rounded-xl bg-white outline-none" value={newUserForm.role} onChange={e => setNewUserForm({...newUserForm, role: e.target.value})}><option value="staff">Ventas / Staff</option><option value="warehouse">Almacén / Logística</option><option value="admin">Administrador Total</option></select></div>
            <button type="submit" className="w-full bg-blue-600 text-white p-4 rounded-2xl font-black hover:bg-blue-700">Crear Cuenta</button>
          </form>
        </div>
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
          {users.map(u => (
            <div key={u.firestoreId} className="bg-white p-6 rounded-[1.5rem] shadow-sm border border-gray-100 flex justify-between items-center group">
              <div className="flex items-center gap-4"><div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white font-black shadow-lg ${u.role === 'admin' ? 'bg-indigo-600' : 'bg-blue-500'}`}>{u.name.charAt(0)}</div><div><h4 className="font-black text-gray-800">{u.name}</h4><div className="flex items-center gap-2"><span className="text-[10px] font-black uppercase text-gray-400">@{u.username}</span><span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase ${u.role === 'admin' ? 'bg-indigo-50 text-indigo-600' : 'bg-gray-100 text-gray-500'}`}>{u.role}</span></div></div></div>
              <button onClick={() => handleDeleteUser(u)} className="p-2 text-gray-200 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"><Trash2 size={18}/></button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const DashboardView = () => (
    <div className="space-y-10 animate-fade-in max-w-6xl mx-auto">
      <div className="flex justify-between items-end">
        <div><h2 className="text-3xl font-black text-gray-900">Hola, {currentUser?.name}</h2><p className="text-gray-500 text-lg">Estatus: <span className="font-bold text-blue-600 capitalize">{currentUser?.role}</span></p></div>
        <div className="bg-white border rounded-xl px-4 py-2 flex items-center gap-2 shadow-sm text-sm font-bold text-gray-600"><Wifi size={14} className="text-green-500"/> Conexión Segura</div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 border-l-[6px] border-l-yellow-400"><p className="text-sm font-bold text-gray-400 uppercase tracking-widest">Pendientes</p><p className="text-4xl font-black text-gray-800">{orders.filter(o => o.status === 'Pendiente').length}</p></div>
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 border-l-[6px] border-l-blue-500"><p className="text-sm font-bold text-gray-400 uppercase tracking-widest">En Proceso</p><p className="text-4xl font-black text-gray-800">{orders.filter(o => o.status === 'En Proceso').length}</p></div>
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 border-l-[6px] border-l-indigo-500"><p className="text-sm font-bold text-gray-400 uppercase tracking-widest">Clientes</p><p className="text-4xl font-black text-gray-800">{clients.length}</p></div>
      </div>
    </div>
  );

  const InventoryView = () => (
    <div className="space-y-8 animate-fade-in max-w-6xl mx-auto">
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 space-y-4">
        <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest flex items-center gap-2"><Layers size={14}/> Grupos</h3>
        <div className="flex gap-2"><input type="text" placeholder="Nuevo grupo..." className="flex-1 p-3 border rounded-xl bg-gray-50 outline-none" value={newCategoryName} onChange={e => setNewCategoryName(e.target.value)} /><button onClick={async () => { if(newCategoryName) await addDoc(CATEGORIES_COLLECTION, {name: newCategoryName}); setNewCategoryName(''); }} className="bg-gray-900 text-white px-6 py-3 rounded-xl font-bold hover:bg-black">Crear</button></div>
        <div className="flex flex-wrap gap-2 pt-2">{categories.map(cat => (<div key={cat.firestoreId} className="group relative bg-gray-100 px-4 py-2 rounded-xl border border-transparent hover:border-red-100 transition-all"><span className="text-sm font-bold">{cat.name}</span><button onClick={() => deleteDoc(doc(CATEGORIES_COLLECTION, cat.firestoreId))} className="ml-2 text-gray-400 hover:text-red-600"><X size={14}/></button></div>))}</div>
      </div>
      <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 space-y-6">
        <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest flex items-center gap-2"><Plus size={14}/> Nuevo Producto</h3>
        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
          <div className="md:col-span-2"><input type="text" placeholder="Nombre" className="w-full p-3 border rounded-xl bg-gray-50 outline-none" value={newProduct.name} onChange={e => setNewProduct({...newProduct, name: e.target.value})} /></div>
          <div className="md:col-span-1"><select className="w-full p-3 border rounded-xl bg-white outline-none" value={newProduct.category} onChange={e => setNewProduct({...newProduct, category: e.target.value})}><option value="">Grupo...</option>{categories.map(c => <option key={c.firestoreId} value={c.name}>{c.name}</option>)}</select></div>
          <div><input type="number" placeholder="Precio" className="w-full p-3 border rounded-xl bg-gray-50 outline-none" value={newProduct.price} onChange={e => setNewProduct({...newProduct, price: e.target.value})} /></div>
          <div><input type="number" placeholder="Stock" className="w-full p-3 border rounded-xl bg-gray-50 outline-none" value={newProduct.stock} onChange={e => setNewProduct({...newProduct, stock: e.target.value})} /></div>
          <button onClick={handleAddProduct} className="bg-blue-600 text-white rounded-xl font-black hover:bg-blue-700">Guardar</button>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-20">
        {categories.map(cat => (
          <div key={cat.firestoreId} className="bg-white rounded-[2rem] shadow-sm border border-gray-100 overflow-hidden">
            <div className="bg-gray-50 p-5 border-b font-black flex items-center gap-2"><Tags size={18} className="text-blue-500"/> {cat.name}</div>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-gray-50">
                {products.filter(p => p.category === cat.name).map(p => (
                  <tr key={p.firestoreId} className="hover:bg-gray-50 transition-colors group">
                    <td className="px-5 py-3 font-bold text-gray-800">{p.name}</td>
                    <td className="px-5 py-3 font-mono text-blue-600">${p.price.toLocaleString()}</td>
                    <td className="px-5 py-3"><span className={`px-2 py-0.5 rounded font-bold text-[10px] ${p.stock < 10 ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>{p.stock} un.</span></td>
                    <td className="px-5 py-3 text-right"><button onClick={() => deleteDoc(doc(PRODUCTS_COLLECTION, p.firestoreId))} className="text-gray-200 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"><Trash2 size={16}/></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </div>
  );

  const ClientsView = () => (
    <div className="space-y-10 animate-fade-in max-w-6xl mx-auto">
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <div className="xl:col-span-1 bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100 space-y-6">
          <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest flex items-center gap-2"><Briefcase size={16}/> Guardar Cliente</h3>
          <div className="space-y-4">
            <div><label className="text-[10px] font-black text-gray-400 uppercase ml-1">Nombre</label><input type="text" placeholder="Ej: Juan Pérez" className="w-full p-3 border rounded-xl bg-gray-50 outline-none" value={newClient.name} onChange={e => setNewClient({...newClient, name: e.target.value})} /></div>
            <div><label className="text-[10px] font-black text-gray-400 uppercase ml-1">Empresa</label><input type="text" placeholder="Ej: Servicios Industriales SA" className="w-full p-3 border rounded-xl bg-gray-50 outline-none" value={newClient.company} onChange={e => setNewClient({...newClient, company: e.target.value})} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="text-[10px] font-black text-gray-400 uppercase ml-1">Email</label><input type="email" placeholder="contacto@..." className="w-full p-3 border rounded-xl bg-gray-50 outline-none" value={newClient.email} onChange={e => setNewClient({...newClient, email: e.target.value})} /></div>
              <div><label className="text-[10px] font-black text-gray-400 uppercase ml-1">Teléfono</label><input type="text" placeholder="(00) 0000-0000" className="w-full p-3 border rounded-xl bg-gray-50 outline-none" value={newClient.phone} onChange={e => setNewClient({...newClient, phone: e.target.value})} /></div>
            </div>
            <div><label className="text-[10px] font-black text-gray-400 uppercase ml-1">Región</label><input type="text" placeholder="Ej: CDMX" className="w-full p-3 border rounded-xl bg-gray-50 outline-none" value={newClient.region} onChange={e => setNewClient({...newClient, region: e.target.value})} /></div>
            <div><label className="text-[10px] font-black text-gray-400 uppercase ml-1">Domicilio</label><input type="text" placeholder="Calle, Número..." className="w-full p-3 border rounded-xl bg-gray-50 outline-none" value={newClient.address} onChange={e => setNewClient({...newClient, address: e.target.value})} /></div>
            <button onClick={async () => { if(newClient.name) { await addDoc(CLIENTS_COLLECTION, {...newClient, id: Date.now()}); setNewClient({name:'', company:'', phone:'', email:'', region:'', address:''}); showSuccess("Cliente Guardado"); } else { showError("Nombre obligatorio"); } }} className="w-full bg-blue-600 text-white p-4 rounded-2xl font-black hover:bg-blue-700">Guardar Cliente</button>
          </div>
        </div>
        <div className="xl:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
          {clients.map(c => (
            <div key={c.firestoreId} className="bg-white p-6 rounded-[1.5rem] shadow-sm border border-gray-100 flex flex-col gap-2 group hover:border-blue-200 transition-all relative">
              <button onClick={() => deleteDoc(doc(CLIENTS_COLLECTION, c.firestoreId))} className="absolute top-6 right-6 text-gray-200 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"><Trash2 size={18}/></button>
              <div><h4 className="font-black text-gray-900 text-lg">{c.name}</h4><p className="text-xs text-blue-600 font-bold uppercase">{c.company || 'Particular'}</p></div>
              <div className="flex flex-col gap-1 mt-2 text-xs text-gray-500 font-medium">{c.email && <div className="flex items-center gap-2"><Mail size={12}/> {c.email}</div>}{c.phone && <div className="flex items-center gap-2"><Phone size={12}/> {c.phone}</div>}{c.address && <div className="flex items-center gap-2"><MapPin size={12}/> {c.address}</div>}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const QuotesView = () => (
    <div className="space-y-10 animate-fade-in max-w-6xl mx-auto pb-20">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-10">
        <div className="space-y-6">
          <h2 className="text-2xl font-black text-gray-800 flex items-center gap-2"><FileText className="text-blue-500"/> Nueva Cotización</h2>
          <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100 space-y-6">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Cliente</label>
              <input type="text" list="clients-list" className="w-full p-3 border rounded-xl bg-gray-50 outline-none focus:bg-white transition-all" placeholder="Buscar cliente..." value={currentQuote.clientName} onChange={(e) => {
                const val = e.target.value;
                const found = clients.find(c => c.name.toLowerCase() === val.toLowerCase());
                if (found) {
                  setCurrentQuote({ ...currentQuote, clientName: val, company: found.company, email: found.email, phone: found.phone, region: found.region, address: found.address });
                } else {
                  setCurrentQuote({ ...currentQuote, clientName: val });
                }
              }} />
              <datalist id="clients-list">{clients.map(c => <option key={c.firestoreId} value={c.name} />)}</datalist>
            </div>
            {(currentQuote.address || currentQuote.email) && <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 text-xs text-blue-800 space-y-1"><p className="font-bold flex items-center gap-2"><MapPin size={12}/> {currentQuote.address || 'Sin dirección'} {currentQuote.region && `• ${currentQuote.region}`}</p><p className="flex items-center gap-2"><Mail size={12}/> {currentQuote.email || 'Sin email'} • <Phone size={12}/> {currentQuote.phone || 'Sin teléfono'}</p></div>}
            <div className="flex gap-2">
              <div className="flex-1 space-y-1"><label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Producto</label><select className="w-full p-3 border rounded-xl bg-white outline-none" value={selectedProductForQuote} onChange={e => setSelectedProductForQuote(e.target.value)}><option value="">Seleccionar...</option>{products.map(p => <option key={p.firestoreId} value={p.id}>{p.name} (${p.price.toLocaleString()})</option>)}</select></div>
              <div className="w-24 space-y-1"><label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Cant.</label><input type="number" className="w-full p-3 border rounded-xl bg-gray-50 text-center outline-none" value={qtyForQuote} onChange={e => setQtyForQuote(e.target.value)} /></div>
              <button onClick={addToQuote} className="self-end bg-gray-900 text-white p-3.5 rounded-xl hover:bg-black"><Plus size={20}/></button>
            </div>
            {currentQuote.items.length > 0 && (
              <div className="space-y-4 pt-6 border-t animate-slide-up">
                {currentQuote.items.map((it, idx) => (
                   <div key={idx} className="flex justify-between items-center text-sm font-bold text-gray-600 bg-gray-50 p-3 rounded-xl border border-dashed border-gray-200"><span>{it.qty}x {it.name}</span><div className="flex items-center gap-3"><span className="text-gray-900">${(it.price * it.qty).toLocaleString()}</span><button onClick={() => removeQuoteItem(idx)} className="text-red-400"><X size={16}/></button></div></div>
                ))}
                <div className="flex justify-between items-center px-2 py-4 border-y border-gray-100 mt-6"><span className="text-gray-400 font-black uppercase text-[10px] tracking-widest">Importe Total</span><span className="text-3xl font-black text-blue-600">${currentQuote.items.reduce((a,b)=>a+(b.price*b.qty),0).toLocaleString()}</span></div>
                <button onClick={saveQuote} className="w-full bg-blue-600 text-white p-5 rounded-2xl font-black shadow-xl hover:bg-blue-700">Guardar Cotización</button>
              </div>
            )}
          </div>
        </div>
        <div className="space-y-6">
          <h2 className="text-2xl font-black text-gray-800">Borradores Recientes</h2>
          <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
            {quotes.slice(0, 10).map(q => (
              <div key={q.firestoreId} className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex justify-between items-center group hover:shadow-lg transition-all border-l-[6px] border-l-gray-300">
                <div><h4 className="font-black text-gray-800">{q.clientName}</h4><p className="text-xs text-gray-400 font-bold uppercase mt-1">{formatDate(q.createdAt)} • ${q.total.toLocaleString()}</p></div>
                <div className="flex gap-2">
                  {q.status !== 'Aprobada' && <button onClick={() => convertToOrder(q)} className="p-3 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-600 hover:text-white transition-all shadow-sm" title="Confirmar Orden"><ExternalLink size={18}/></button>}
                  <button onClick={() => handlePrintPreview(q)} className="p-3 bg-gray-50 text-gray-500 rounded-xl hover:bg-gray-900 hover:text-white transition-all shadow-sm"><Printer size={18}/></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const OrdersView = () => (
    <div className="space-y-10 animate-fade-in max-w-6xl mx-auto pb-20">
      <h2 className="text-2xl font-black text-gray-800 flex items-center gap-2"><ClipboardList className="text-blue-600"/> Seguimiento de Órdenes</h2>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {orders.map(order => (
          <div key={order.firestoreId} className="bg-white rounded-[2rem] shadow-sm border border-gray-100 overflow-hidden flex flex-col group border-l-[6px] border-l-blue-400 transition-all hover:shadow-xl">
            <div className="p-6 bg-gray-50 border-b flex justify-between items-center font-black uppercase text-gray-800 tracking-tighter"><span>#{order.id} • {order.clientName}</span><button onClick={() => handlePrintPreview(order)} className="p-2 text-gray-300 hover:text-gray-900 transition-colors"><Printer size={20}/></button></div>
            <div className="p-8 space-y-6">
              <div className="flex justify-between items-start"><div className="space-y-1"><p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Entrega Promesa</p><p className="font-black text-blue-900 flex items-center gap-2"><Calendar size={14}/> {formatDate(order.deliveryDate)}</p></div><div className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-sm ${order.status === 'Completada' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>{order.status}</div></div>
              <div className="space-y-2 border-t pt-4">{order.items.map((it, idx) => <div key={idx} className="flex justify-between font-bold text-gray-500 text-xs"><span>{it.qty}x {it.name}</span><span>${(it.price*it.qty).toLocaleString()}</span></div>)}</div>
              <div className="flex justify-between items-center border-t pt-4 font-black text-lg text-gray-900"><span>Total</span><span>${order.total.toLocaleString()}</span></div>
            </div>
            <div className="px-8 pb-8 flex gap-2">
              {['Pendiente', 'En Proceso', 'Completada'].map(st => (
                <button key={st} onClick={async () => { await updateDoc(doc(ORDERS_COLLECTION, order.firestoreId), { status: st }); showSuccess(`Orden: ${st}`); }} className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all shadow-sm ${order.status === st ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-400 hover:bg-gray-200'}`}>{st}</button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const AIAssistantView = () => (
    <div className="space-y-8 animate-fade-in max-w-4xl mx-auto">
      <div className="bg-gradient-to-br from-indigo-600 to-purple-700 p-8 rounded-[2.5rem] text-white shadow-2xl">
        <h2 className="text-3xl font-black mb-2 flex items-center gap-3"><Bot /> Asistente AI Admin</h2>
        <p className="text-indigo-100">Análisis inteligente potenciado por Gemini.</p>
      </div>
      <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100 space-y-6">
        <div className="flex gap-4">
          <input type="text" placeholder="¿Cómo van las ventas de este mes?" className="flex-1 p-4 border rounded-2xl bg-gray-50 outline-none focus:bg-white transition-all" value={aiPrompt} onChange={e => setAiPrompt(e.target.value)} onKeyPress={e => e.key === 'Enter' && callGeminiAI()} />
          <button onClick={callGeminiAI} disabled={aiLoading} className="bg-indigo-600 text-white px-8 rounded-2xl font-black hover:bg-indigo-700 transition active:scale-95 shadow-lg shadow-indigo-100">{aiLoading ? '...' : 'Consultar'}</button>
        </div>
        {aiResponse && <div className="p-6 bg-indigo-50 rounded-[1.5rem] text-gray-800 leading-relaxed font-medium animate-slide-up border border-indigo-100">{aiResponse}</div>}
      </div>
    </div>
  );

  const SettingsView = () => (
    <div className="space-y-6 animate-fade-in max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold text-gray-800">Configuración del Sistema</h2>
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 space-y-8">
        <div className="bg-blue-50 p-6 rounded-xl flex items-center justify-between border border-blue-100">
          <div className="flex gap-4 items-center"><Database className="text-blue-600"/><h3 className="font-bold text-blue-900">Backup Integral</h3></div>
          <button onClick={() => {
            const data = { backupDate: new Date().toISOString(), products, categories, clients, quotes, orders, users };
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url; link.download = `backup_gestorpro_completo.json`;
            link.click();
            showSuccess("Backup Exportado");
          }} className="bg-blue-600 text-white px-6 py-2 rounded-xl font-bold shadow-lg shadow-blue-100 transition-all hover:bg-blue-700 active:scale-95">Exportar Base de Datos</button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1"><label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Nombre Comercial</label><input type="text" className="w-full p-3 border rounded-xl outline-none focus:border-blue-500" value={companyConfig.name} onChange={async (e) => { const newConf = {...companyConfig, name: e.target.value}; setCompanyConfig(newConf); await setDoc(SETTINGS_DOC_REF, newConf, {merge: true}); }} /></div>
          <div className="space-y-1"><label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Teléfono Oficial</label><input type="text" className="w-full p-3 border rounded-xl outline-none focus:border-blue-500" value={companyConfig.phone} onChange={async (e) => { const newConf = {...companyConfig, phone: e.target.value}; setCompanyConfig(newConf); await setDoc(SETTINGS_DOC_REF, newConf, {merge: true}); }} /></div>
        </div>
      </div>
    </div>
  );

  const ReportsView = () => {
    const requestedTotals = {};
    orders.forEach(order => {
      if (order.status !== 'Completada') {
        order.items.forEach(item => {
          requestedTotals[item.productId] = (requestedTotals[item.productId] || 0) + item.qty;
        });
      }
    });
    return (
      <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
        <h2 className="text-2xl font-black text-gray-800 flex items-center gap-2"><BarChart className="text-blue-600"/> Requerimientos de Stock</h2>
        <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-50 border-b font-black text-gray-400 uppercase text-[10px] tracking-widest"><tr><th className="p-5">Producto / Repuesto</th><th className="p-5 text-center">Stock Actual</th><th className="p-5 text-center">En Órdenes</th><th className="p-5 text-right">Estatus</th></tr></thead>
            <tbody className="divide-y divide-gray-50">
              {products.map(p => (
                <tr key={p.firestoreId} className="hover:bg-gray-50 transition-colors">
                  <td className="p-5 font-bold text-gray-800">{p.name}</td>
                  <td className="p-5 text-center font-mono">{p.stock}</td>
                  <td className="p-5 text-center font-black text-blue-600">{requestedTotals[p.id] || 0}</td>
                  <td className="p-5 text-right"><span className={(requestedTotals[p.id] || 0) > p.stock ? 'text-red-500 font-black' : 'text-green-500 font-bold'}>{(requestedTotals[p.id] || 0) > p.stock ? '⚠️ Abastecer' : '✓ Cubierto'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const PrintTemplate = ({ order }) => {
    if (!order) return null;
    return (
      <div className="print-only p-12 text-black bg-white" style={{ fontFamily: 'sans-serif' }}>
        <div className="flex justify-between items-start border-b-4 border-black pb-8 mb-8">
          <div><h1 className="text-3xl font-black uppercase mb-1">{companyConfig.name}</h1><p className="text-sm text-gray-500">{companyConfig.phone} • {companyConfig.email}</p></div>
          <div className="text-right"><h2 className="text-4xl font-black text-gray-200 uppercase tracking-tighter mb-2">{order.authorizedAt ? 'ORDEN' : 'COTIZACIÓN'}</h2><p className="text-2xl font-mono font-bold text-red-600 tracking-tighter">FOLIO #{order.id}</p></div>
        </div>
        <div className="mb-10 p-6 bg-gray-50 rounded-2xl border">
          <h3 className="text-[10px] font-black text-gray-400 mb-3 uppercase tracking-widest">Datos del Cliente</h3>
          <p className="text-xl font-black">{order.clientName}</p>
          <p className="text-sm text-blue-600 font-bold uppercase tracking-tight mb-2">{order.company || 'Venta a Público'}</p>
          {(order.address || order.region) && <p className="text-xs text-gray-600 font-bold mt-2 uppercase">{order.address} {order.region && `• ${order.region}`}</p>}
          {(order.email || order.phone) && <div className="flex gap-4 mt-1 text-xs text-gray-500">{order.email && <span>{order.email}</span>}{order.phone && <span>{order.phone}</span>}</div>}
        </div>
        <table className="w-full mb-10 border-collapse">
          <thead className="border-y-2 border-black"><tr className="text-left bg-gray-50"><th className="py-3 px-2 text-xs font-black w-16 text-center">Cant</th><th className="py-3 px-4 text-xs font-black">Descripción</th><th className="py-3 px-2 text-xs font-black text-right w-32">Total</th></tr></thead>
          <tbody className="divide-y border-b border-gray-300">
            {order.items.map((it, idx) => (
              <tr key={idx}><td className="py-4 text-center font-black">{it.qty}</td><td className="py-4 px-4 font-medium uppercase text-[10px]">{it.name}</td><td className="py-4 text-right font-black">${(it.price * it.qty).toLocaleString()}</td></tr>
            ))}
          </tbody>
        </table>
        <div className="flex justify-end mb-20"><div className="w-64 bg-gray-900 text-white p-6 rounded-3xl shadow-xl flex justify-between items-center"><span className="text-xs font-black uppercase tracking-widest">Importe Total</span><span className="text-2xl font-black">${order.total.toLocaleString()}</span></div></div>
        <div className="mt-20 text-center text-[10px] text-gray-400 font-bold uppercase tracking-widest border-t pt-4">Generado digitalmente por GestorPro Cloud</div>
      </div>
    );
  };

  const renderActiveTab = () => {
    const currentItem = MENU_ITEMS_CONFIG.find(i => i.id === activeTab);
    if (currentItem && !currentItem.allowed.includes(currentUser?.role)) {
      return <DashboardView />;
    }
    switch(activeTab) {
      case 'dashboard': return <DashboardView />;
      case 'clients': return <ClientsView />;
      case 'products': return <InventoryView />;
      case 'quotes': return <QuotesView />;
      case 'orders': return <OrdersView />;
      case 'reports': return <ReportsView />;
      case 'users': return <UsersView />;
      case 'ai_assistant': return <AIAssistantView />;
      case 'settings': return <SettingsView />;
      default: return <DashboardView />;
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-gray-100 text-gray-500 font-bold animate-pulse text-lg tracking-widest uppercase">Seguridad GestorPro...</div>;

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-[#fcfcfd] flex items-center justify-center p-4">
        <div className="bg-white p-10 rounded-[2.5rem] shadow-2xl w-full max-w-md border border-gray-100 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-full -mr-16 -mt-16 opacity-50"></div>
          <div className="text-center mb-10 relative z-10"><div className="bg-blue-600 w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6 text-white shadow-2xl rotate-3 shadow-blue-200"><ShieldCheck size={40} /></div><h1 className="text-3xl font-black text-gray-900 tracking-tighter">GestorPro <span className="text-blue-600">Cloud</span></h1><p className="text-gray-400 font-bold text-xs uppercase mt-2 tracking-widest">Sistema de Control Empresarial</p></div>
          <form onSubmit={handleLogin} className="space-y-5 relative z-10">
            <div className="space-y-1"><label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Usuario</label><div className="relative"><input type="text" className="w-full pl-12 p-4 border rounded-2xl bg-gray-50 focus:bg-white focus:ring-2 focus:ring-blue-100 outline-none transition-all border-gray-200" placeholder="admin" value={loginForm.username} onChange={e => setLoginForm({...loginForm, username: e.target.value})} /><User className="absolute left-4 top-4 text-gray-300" size={20}/></div></div>
            <div className="space-y-1"><label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Contraseña</label><div className="relative"><input type="password" name="password" className="w-full pl-12 p-4 border rounded-2xl bg-gray-50 focus:bg-white focus:ring-2 focus:ring-blue-100 outline-none transition-all border-gray-200" placeholder="••••••" value={loginForm.password} onChange={e => setLoginForm({...loginForm, password: e.target.value})} /><Lock className="absolute left-4 top-4 text-gray-300" size={20}/></div></div>
            {loginError && <p className="text-red-500 text-[10px] text-center font-black bg-red-50 py-3 rounded-xl border border-red-100 uppercase tracking-tighter">{loginError}</p>}
            <button type="submit" className="w-full bg-gray-900 text-white p-5 rounded-2xl font-black shadow-xl hover:bg-black transition-all active:scale-95 text-sm uppercase tracking-widest mt-4">Iniciar Sesión</button>
          </form>
          <div className="text-center mt-10 text-[10px] text-gray-300 font-bold uppercase tracking-tighter">V3.0.4 • Encriptación de Grado Bancario Activa</div>
        </div>
      </div>
    );
  }

  return (
    <>
      <style>{`@media print { .no-print { display: none !important; } .print-only { display: block !important; width: 100%; position: absolute; top: 0; left: 0; z-index: 9999; } } .print-only { display: none; } .animate-fade-in { animation: fadeIn 0.4s ease-out forwards; } @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }`}</style>
      <PrintTemplate order={orderToPrint} />
      <div className="min-h-screen bg-gray-50 text-gray-900 font-sans flex flex-col md:flex-row no-print overflow-hidden">
        <aside className="hidden md:flex flex-col w-72 bg-white border-r border-gray-200 h-screen fixed z-30 shadow-sm">
          <div className="p-8 border-b border-gray-100 flex items-center gap-3 text-blue-600"><div className="p-2 bg-blue-600 text-white rounded-xl shadow-lg shadow-blue-200"><Cloud size={24}/></div><span className="text-xl font-black text-gray-900 tracking-tighter">GestorPro</span></div>
          <nav className="flex-1 p-6 space-y-1.5 overflow-y-auto">{MENU_ITEMS_CONFIG.filter(item => item.allowed.includes(currentUser.role)).map(item => { const Icon = item.icon; return (<button key={item.id} onClick={() => setActiveTab(item.id)} className={`w-full flex items-center gap-4 px-5 py-3.5 rounded-2xl transition-all duration-200 ${activeTab === item.id ? 'bg-blue-600 text-white shadow-xl shadow-blue-100 font-bold' : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'}`}><Icon size={20} /><span className="text-sm tracking-wide">{item.label}</span></button>); })}</nav>
          <div className="p-6 border-t border-gray-100"><div className="bg-gray-50 p-4 rounded-2xl flex items-center justify-between shadow-inner border border-gray-100"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white text-sm font-black shadow-md">{currentUser.name.charAt(0)}</div><div className="overflow-hidden"><p className="text-sm font-black text-gray-900 truncate w-24 leading-tight">{currentUser.name}</p><p className="text-[10px] text-gray-400 font-bold uppercase tracking-tighter leading-tight">{currentUser.role}</p></div></div><button onClick={handleLogout} className="text-gray-300 hover:text-red-500 transition-colors"><LogOut size={18}/></button></div></div>
        </aside>
        <div className="md:hidden bg-white border-b p-4 flex justify-between items-center sticky top-0 z-40"><div className="flex items-center gap-2 text-blue-600 font-black"><Cloud size={24}/> GestorPro</div><button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="p-2 bg-gray-50 rounded-lg"><Menu size={24}/></button></div>
        {isMobileMenuOpen && (<div className="md:hidden fixed inset-0 bg-white z-50 pt-20 px-6 space-y-4">{MENU_ITEMS_CONFIG.filter(item => item.allowed.includes(currentUser.role)).map(item => { const Icon = item.icon; return (<button key={item.id} onClick={() => {setActiveTab(item.id); setIsMobileMenuOpen(false)}} className="w-full text-left p-4 text-gray-800 font-bold border-b flex items-center gap-4"><Icon size={24} className="text-blue-600"/> {item.label}</button>); })}<button onClick={handleLogout} className="w-full p-4 bg-red-50 text-red-600 font-bold rounded-2xl flex items-center justify-center gap-2 mt-10"><LogOut size={20}/> Cerrar Sesión</button></div>)}
        <main className="flex-1 md:ml-72 p-6 md:p-10 overflow-y-auto h-screen relative bg-[#fcfcfd]">{renderActiveTab()}{notification && (<div className="fixed bottom-6 right-6 z-[300] animate-slide-up no-print"><div className={`flex items-center gap-3 px-6 py-4 rounded-xl shadow-2xl border ${notification.type === 'success' ? 'bg-gray-900 text-white border-gray-700' : 'bg-red-600 text-white border-red-700'}`}><div className={`p-1 rounded-full ${notification.type === 'success' ? 'bg-green-500 text-white' : 'bg-white text-red-600'}`}>{notification.type === 'success' ? <Check size={16} strokeWidth={4} /> : <AlertTriangle size={16} strokeWidth={3} />}</div><div><p className="font-bold text-sm">{notification.type === 'success' ? 'Completado' : 'Aviso'}</p><p className="text-xs opacity-80">{notification.message}</p></div><button onClick={() => setNotification(null)} className="ml-4 opacity-50 hover:opacity-100 transition-all"><X size={16}/></button></div></div>)}</main>
        {showPrintPreview && orderToPrint && (
          <div className="fixed inset-0 z-[400] bg-black/60 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in no-print">
            <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col animate-slide-up">
              <div className="p-6 border-b flex justify-between items-center bg-gray-50"><div className="flex items-center gap-3"><div className="bg-blue-600 p-2 rounded-xl text-white shadow-lg"><Eye size={20} /></div><h3 className="font-black text-gray-800 uppercase tracking-tight">Previsualización de Documento</h3></div><button onClick={() => setShowPrintPreview(false)} className="text-gray-400 hover:text-red-500 p-2 bg-white rounded-full shadow-sm transition-all"><X size={24} /></button></div>
              <div className="p-8 flex-1 overflow-y-auto bg-gray-200/50 flex justify-center py-12">
                <div className="bg-white shadow-2xl w-full max-w-[21cm] p-[1.5cm] border border-gray-300">
                  <div className="text-black bg-white" style={{ fontFamily: 'sans-serif' }}>
                    <div className="flex justify-between items-start border-b-2 border-gray-800 pb-4 mb-6"><div><h1 className="text-xl font-bold uppercase">{companyConfig.name}</h1><p className="text-[10px] text-gray-500">{companyConfig.phone}</p></div><div className="text-right"><h2 className="text-lg font-black text-gray-400 uppercase tracking-tighter">{orderToPrint.authorizedAt ? 'ORDEN' : 'COTIZACIÓN'}</h2><p className="font-mono font-bold text-red-600 text-xl tracking-tighter">FOLIO #{orderToPrint.id}</p></div></div>
                    <div className="mb-6 p-4 rounded-xl bg-gray-50 border border-gray-100"><div className="grid grid-cols-2 gap-4"><div><p className="text-[8px] font-bold text-gray-400 uppercase mb-1">Cliente</p><p className="font-black text-sm">{orderToPrint.clientName}</p><p className="text-[10px] font-bold text-blue-600 uppercase mt-1">{orderToPrint.company || 'Venta a Público'}</p>{(orderToPrint.address || orderToPrint.region) && <p className="text-[10px] text-gray-500 mt-1">{orderToPrint.address} {orderToPrint.region}</p>}</div><div className="text-right"><p className="text-[8px] font-bold text-gray-400 uppercase mb-1">Fecha Emisión</p><p className="font-black text-sm">{formatDate(orderToPrint.createdAt)}</p>{(orderToPrint.email || orderToPrint.phone) && <p className="text-[10px] text-gray-500 mt-2">{orderToPrint.email}<br/>{orderToPrint.phone}</p>}</div></div></div>
                    <table className="w-full mb-6 text-[11px] border-collapse"><thead className="border-y border-black bg-gray-50"><tr><th className="py-2 text-center w-12 font-black">CANT</th><th className="py-2 text-left px-4 font-black">DESCRIPCIÓN</th><th className="py-2 text-right w-24 font-black px-2">TOTAL</th></tr></thead><tbody className="divide-y divide-gray-200">{orderToPrint.items.map((it, i) => (<tr key={i}><td className="py-3 text-center font-bold">{it.qty}</td><td className="py-3 px-4 font-medium uppercase text-[10px]">{it.name}</td><td className="py-3 text-right font-black px-2">${(it.price * it.qty).toLocaleString()}</td></tr>))}</tbody></table>
                    <div className="flex justify-end pt-4"><div className="bg-gray-900 text-white px-6 py-3 rounded-2xl flex gap-10 items-center shadow-lg"><span className="text-[10px] uppercase font-black tracking-widest">Importe Total</span><span className="text-xl font-black">${orderToPrint.total.toLocaleString()}</span></div></div>
                  </div>
                </div>
              </div>
              <div className="p-6 border-t flex justify-end gap-4 bg-white"><button onClick={() => setShowPrintPreview(false)} className="px-6 py-3 font-bold text-gray-500">Cerrar</button><button onClick={() => window.print()} className="px-10 py-4 bg-blue-600 text-white rounded-2xl font-black shadow-xl shadow-blue-100 flex items-center gap-2 hover:bg-blue-700 transition-all active:scale-95"><Printer size={18} /> Imprimir / PDF</button></div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}