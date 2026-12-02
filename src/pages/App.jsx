
import React, { useEffect, useState } from "react";

import {
  useAuth,
  startEmailLinkLogin,
  finishEmailLinkLogin,
  isEmailLinkLogin,
  logout
} from "../lib/auth";

import {
  watchShops,
  watchProducts,
  addProduct,
  uploadProductImage,
  placeSeparateShopOrders,
  watchCustomerOrders,
  watchShopOrders,
  watchAssignedOrders,
  watchAllOrders,
  watchUsersByRole,
  updateOrderStatus,
  assignRider
} from "../lib/data";

import {
  doc,
  setDoc,
  collection,
  addDoc,
  serverTimestamp
} from "firebase/firestore";

import { getFunctions, httpsCallable } from "firebase/functions";
import { db } from "../lib/firebase";

export default function App() {
  const { user, profile, loading } = useAuth();

  const [email, setEmail] = useState("");
  const [emailSent, setEmailSent] = useState(false);
  const [linkMode, setLinkMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (isEmailLinkLogin()) {
      setLinkMode(true);
      const savedEmail = window.localStorage.getItem("emailForSignIn");
      if (savedEmail) setEmail(savedEmail);
    }
  }, []);

  async function handleEmailLogin() {
    try {
      setErr("");
      setBusy(true);

      if (!email.trim()) {
        throw new Error("Please enter your email address.");
      }

      if (linkMode) {
        await finishEmailLinkLogin(email.trim());
        setLinkMode(false);
      } else {
        await startEmailLinkLogin(email.trim());
        setEmailSent(true);
      }
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function createCustomerProfile() {
    try {
      setErr("");

      await setDoc(
        doc(db, "users", user.uid),
        {
          uid: user.uid,
          email: user.email || "",
          role: "customer",
          active: true,
          createdAt: serverTimestamp()
        },
        { merge: true }
      );

      window.location.reload();
    } catch (e) {
      setErr("Profile creation failed: " + e.message);
    }
  }

  if (loading) {
    return <main>Loading MR Deliverys...</main>;
  }

  return (
    <>
      <header>
        <div>
          <div className="brand">
            MR <span>Deliverys</span>
          </div>
          <div className="tag">
            Food • Grocery • Jaggampeta & nearby villages
          </div>
        </div>

        {user && (
          <button className="secondary" onClick={logout}>
            Log out
          </button>
        )}
      </header>

      <main>
        {!user ? (
          <div className="card" style={{ maxWidth: 480, margin: "35px auto" }}>
            <span className="badge">PASSWORDLESS EMAIL LOGIN</span>
            <h1>Welcome to MR Deliverys</h1>

            {emailSent ? (
              <>
                <p className="success">
                  Login link sent! Please check your email inbox.
                </p>
                <p className="small">
                  Open the email link using this same device and browser.
                </p>
                <button
                  className="secondary"
                  onClick={() => setEmailSent(false)}
                >
                  Back
                </button>
              </>
            ) : (
              <>
                <p className="muted">
                  Sign in without a password. Enter your email address and
                  we will send you a secure login link.
                </p>

                <label>Email address</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />

                <button
                  disabled={busy || !email.trim()}
                  onClick={handleEmailLogin}
                >
                  {busy
                    ? "Please wait..."
                    : linkMode
                    ? "Complete sign in"
                    : "Send login link"}
                </button>
              </>
            )}

            {err && <p className="error">{err}</p>}

            <p className="small">
              No password required. You must have access to your email inbox.
            </p>
          </div>
        ) : !profile ? (
          <div className="card">
            <h2>Welcome to MR Deliverys!</h2>
            <p>Your customer profile is not set up yet.</p>
            <button onClick={createCustomerProfile}>
              Create customer profile
            </button>
            {err && <p className="error">{err}</p>}
          </div>
        ) : !profile.active ? (
          <div className="card">
            <h2>Account paused</h2>
            <p>Please contact MR Deliverys admin.</p>
          </div>
        ) : (
          <Dashboard user={user} profile={profile} />
        )}
      </main>

      <div className="footer">
        © {new Date().getFullYear()} MR Deliverys
      </div>
    </>
  );
}

function Dashboard({ user, profile }) {
  const [shops, setShops] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [riders, setRiders] = useState([]);
  const [cart, setCart] = useState([]);
  const [msg, setMsg] = useState("");

  const [shopName, setShopName] = useState("");
  const [shopType, setShopType] = useState("restaurant");

  const [newProduct, setNewProduct] = useState({
    name: "",
    price: "",
    category: "food"
  });

  const [photo, setPhoto] = useState(null);
  const [address, setAddress] = useState("");
  const [payment, setPayment] = useState("cod");

  const [adminProduct, setAdminProduct] = useState({
    shopId: "",
    name: "",
    price: "",
    category: "food"
  });

  const [adminPhoto, setAdminPhoto] = useState(null);

  const [provision, setProvision] = useState({
    phone: "+91",
    role: "shop",
    shopId: "",
    name: ""
  });

  useEffect(() => watchShops(setShops), []);

  useEffect(() => {
    if (profile.role === "customer") {
      return watchProducts(setProducts);
    }

    if (profile.role === "shop" && profile.shopId) {
      return watchProducts(setProducts, profile.shopId);
    }
  }, [profile.role, profile.shopId]);

  useEffect(() => {
    if (profile.role === "customer") {
      return watchCustomerOrders(user.uid, setOrders);
    }

    if (profile.role === "shop" && profile.shopId) {
      return watchShopOrders(profile.shopId, setOrders);
    }

    if (profile.role === "rider") {
      return watchAssignedOrders(user.uid, setOrders);
    }

    if (profile.role === "admin") {
      const stopOrders = watchAllOrders(setOrders);
      const stopRiders = watchUsersByRole("rider", setRiders);

      return () => {
        stopOrders();
        stopRiders();
      };
    }
  }, [profile.role, profile.shopId, user.uid]);

  async function createShop() {
    try {
      if (!shopName.trim()) throw new Error("Enter shop name.");

      await addDoc(collection(db, "shops"), {
        name: shopName.trim(),
        type: shopType,
        ownerId: user.uid,
        active: true,
        createdAt: serverTimestamp()
      });

      setMsg("Shop created.");
      setShopName("");
    } catch (e) {
      setMsg(e.message);
    }
  }

  async function saveProduct() {
    try {
      if (!newProduct.name.trim()) throw new Error("Enter product name.");
      if (!newProduct.price || Number(newProduct.price) <= 0) {
        throw new Error("Enter a valid product price.");
      }

      let image = null;
      if (photo) image = await uploadProductImage(photo, user.uid);

      await addProduct({
        shopId: profile.shopId,
        name: newProduct.name.trim(),
        price: Number(newProduct.price),
        category: newProduct.category,
        imageUrl: image?.url || "",
        imagePath: image?.path || "",
        ownerId: user.uid
      });

      setNewProduct({ name: "", price: "", category: "food" });
      setPhoto(null);
      setMsg("Product added.");
    } catch (e) {
      setMsg(e.message);
    }
  }

  async function saveAdminProduct() {
    try {
      if (!adminProduct.shopId) throw new Error("Choose a shop.");
      if (!adminProduct.name.trim()) throw new Error("Enter product name.");
      if (!adminProduct.price || Number(adminProduct.price) <= 0) {
        throw new Error("Enter a valid price.");
      }

      let image = null;
      if (adminPhoto) image = await uploadProductImage(adminPhoto, user.uid);

      await addProduct({
        shopId: adminProduct.shopId,
        name: adminProduct.name.trim(),
        price: Number(adminProduct.price),
        category: adminProduct.category,
        imageUrl: image?.url || "",
        imagePath: image?.path || "",
        ownerId: user.uid
      });

      setAdminProduct({
        shopId: "",
        name: "",
        price: "",
        category: "food"
      });
      setAdminPhoto(null);
      setMsg("Admin product added.");
    } catch (e) {
      setMsg(e.message);
    }
  }

  async function provisionAccount() {
    try {
      const fn = httpsCallable(getFunctions(), "provisionAccount");
      const result = await fn(provision);

      setMsg("Account provisioned: " + result.data.uid);
      setProvision({
        phone: "+91",
        role: "shop",
        shopId: "",
        name: ""
      });
    } catch (e) {
      setMsg(e.message);
    }
  }

  async function checkout() {
    try {
      if (!address.trim()) throw new Error("Enter delivery address.");

      const ids = await placeSeparateShopOrders({
        customer: user,
        cart,
        address: address.trim(),
        paymentMethod: payment
      });

      setCart([]);
      setMsg("Placed " + ids.length + " separate shop order(s).");
    } catch (e) {
      setMsg(e.message);
    }
  }

  function addCart(product) {
    setCart(old => {
      const existing = old.find(item => item.id === product.id);

      if (existing) {
        return old.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...old, { ...product, quantity: 1 }];
    });
  }

  async function changeStatus(id, status) {
    try {
      await updateOrderStatus(id, status);
      setMsg("Order status updated.");
    } catch (e) {
      setMsg(e.message);
    }
  }

  async function assign(id, riderId) {
    try {
      if (!riderId) throw new Error("Choose a delivery boy.");
      await assignRider(id, riderId);
      setMsg("Rider assigned.");
    } catch (e) {
      setMsg(e.message);
    }
  }

  return (
    <>
      <div className="card">
        <span className="badge">{profile.role.toUpperCase()}</span>

        <h1>
          {profile.role === "customer"
            ? "Food & Grocery"
            : profile.role === "shop"
            ? "Shop dashboard"
            : profile.role === "rider"
            ? "My deliveries"
            : "Admin control centre"}
        </h1>

        <p className="muted">
          {user.email || user.phoneNumber || "MR Deliverys"}
        </p>

        {msg && <p className="success">{msg}</p>}
      </div>

      {profile.role === "customer" && (
        <>
          <h2>Available shops</h2>
          <div className="grid">
            {shops.map(shop => (
              <div className="tile" key={shop.id}>
                <h3>{shop.name}</h3>
                <span className="badge">{shop.type}</span>
              </div>
            ))}
          </div>

          <h2>Products</h2>
          <div className="grid">
            {products.map(product => (
              <div className="tile" key={product.id}>
                {product.imageUrl && (
                  <img src={product.imageUrl} alt={product.name} />
                )}
                <h3>{product.name}</h3>
                <p>₹{product.price}</p>
                <button onClick={() => addCart(product)}>Add to cart</button>
              </div>
            ))}
          </div>

          <div className="card">
            <h2>Cart — split by shop</h2>

            {cart.length === 0 && <p>Your cart is empty.</p>}

            {cart.map(item => (
              <p key={item.id}>
                {item.name} × {item.quantity} — ₹{item.price * item.quantity}
              </p>
            ))}

            <label>Delivery address</label>
            <textarea
              value={address}
              onChange={e => setAddress(e.target.value)}
              placeholder="Enter your full delivery address"
            />

            <label>Payment</label>
            <select
              value={payment}
              onChange={e => setPayment(e.target.value)}
            >
              <option value="cod">Cash on delivery</option>
            </select>

            <button
              disabled={!cart.length || !address.trim()}
              onClick={checkout}
            >
              Place separate shop orders
            </button>
          </div>

          <h2>My orders</h2>
          {orders.map(order => (
            <OrderCard key={order.id} order={order} />
          ))}
        </>
      )}

      {profile.role === "shop" && (
        <>
          <div className="card">
            <h2>Add product</h2>

            <label>Product name</label>
            <input
              value={newProduct.name}
              onChange={e =>
                setNewProduct({ ...newProduct, name: e.target.value })
              }
            />

            <label>Price</label>
            <input
              type="number"
              value={newProduct.price}
              onChange={e =>
                setNewProduct({ ...newProduct, price: e.target.value })
              }
            />

            <label>Category</label>
            <select
              value={newProduct.category}
              onChange={e =>
                setNewProduct({ ...newProduct, category: e.target.value })
              }
            >
              <option value="food">Food</option>
              <option value="grocery">Grocery</option>
            </select>

            <label>Product photo (optional)</label>
            <input
              type="file"
              accept="image/*"
              onChange={e => setPhoto(e.target.files?.[0] || null)}
            />

            <button
              disabled={
                !profile.shopId ||
                !newProduct.name.trim() ||
                !newProduct.price
              }
              onClick={saveProduct}
            >
              Add product
            </button>
          </div>

          <h2>My products</h2>
          <div className="grid">
            {products.map(product => (
              <div className="tile" key={product.id}>
                {product.imageUrl && (
                  <img src={product.imageUrl} alt={product.name} />
                )}
                <b>{product.name}</b>
                <p>₹{product.price}</p>
              </div>
            ))}
          </div>

          <h2>Shop orders</h2>
          {orders.map(order => (
            <OrderCard
              key={order.id}
              order={order}
              actions={
                <>
                  <button onClick={() => changeStatus(order.id, "preparing")}>
                    Accept / preparing
                  </button>
                  <button
                    className="secondary"
                    onClick={() => changeStatus(order.id, "ready")}
                  >
                    Ready for pickup
                  </button>
                </>
              }
            />
          ))}
        </>
      )}

      {profile.role === "rider" && (
        <>
          <h2>Assigned deliveries</h2>
          {orders.map(order => (
            <OrderCard
              key={order.id}
              order={order}
              actions={
                <>
                  <button onClick={() => changeStatus(order.id, "picked_up")}>
                    Picked up
                  </button>
                  <button onClick={() => changeStatus(order.id, "delivered")}>
                    Delivered
                  </button>
                </>
              }
            />
          ))}
        </>
      )}

      {profile.role === "admin" && (
        <>
          <div className="card">
            <h2>Create shop</h2>

            <label>Shop name</label>
            <input
              value={shopName}
              onChange={e => setShopName(e.target.value)}
            />

            <label>Type</label>
            <select
              value={shopType}
              onChange={e => setShopType(e.target.value)}
            >
              <option value="restaurant">Restaurant</option>
              <option value="grocery">Grocery shop</option>
            </select>

            <button onClick={createShop}>Create shop</button>
          </div>

          <div className="card">
            <h2>Provision shop / delivery account</h2>

            <label>Person name</label>
            <input
              value={provision.name}
              onChange={e =>
                setProvision({ ...provision, name: e.target.value })
              }
            />

            <label>Phone with country code</label>
            <input
              value={provision.phone}
              onChange={e =>
                setProvision({ ...provision, phone: e.target.value })
              }
            />

            <label>Account type</label>
            <select
              value={provision.role}
              onChange={e =>
                setProvision({ ...provision, role: e.target.value })
              }
            >
              <option value="shop">Shop owner</option>
              <option value="rider">Delivery boy</option>
            </select>

            {provision.role === "shop" && (
              <>
                <label>Link to shop</label>
                <select
                  value={provision.shopId}
                  onChange={e =>
                    setProvision({ ...provision, shopId: e.target.value })
                  }
                >
                  <option value="">Choose shop</option>
                  {shops.map(shop => (
                    <option value={shop.id} key={shop.id}>
                      {shop.name}
                    </option>
                  ))}
                </select>
              </>
            )}

            <button onClick={provisionAccount}>
              Create / link account
            </button>
            <p className="small">
              This needs the admin-only provisionAccount Cloud Function to be
              deployed and configured.
            </p>
          </div>

          <div className="card">
            <h2>Admin: add product to any shop</h2>

            <label>Shop</label>
            <select
              value={adminProduct.shopId}
              onChange={e =>
                setAdminProduct({ ...adminProduct, shopId: e.target.value })
              }
            >
              <option value="">Choose shop</option>
              {shops.map(shop => (
                <option value={shop.id} key={shop.id}>
                  {shop.name}
                </option>
              ))}
            </select>

            <label>Product name</label>
            <input
              value={adminProduct.name}
              onChange={e =>
                setAdminProduct({ ...adminProduct, name: e.target.value })
              }
            />

            <label>Price</label>
            <input
              type="number"
              value={adminProduct.price}
              onChange={e =>
                setAdminProduct({ ...adminProduct, price: e.target.value })
              }
            />

            <label>Category</label>
            
            <select
              value={adminProduct.category}
              onChange={e =>
                setAdminProduct({
                  ...adminProduct,
                  category: e.target.value
                })
              }
            >
              <option value="food">Food</option>
              <option value="grocery">Grocery</option>
            </select>

            <label>Product photo</label>
            <input
              type="file"
              accept="image/*"
              onChange={e => setAdminPhoto(e.target.files?.[0] || null)}
            />

            <button
              disabled={
                !adminProduct.shopId ||
                !adminProduct.name ||
                !adminProduct.price
              }
              onClick={saveAdminProduct}
            >
              Upload admin product
            </button>
          </div>

          <h2>All orders — assign riders</h2>

          {orders.map(o => (
            <OrderCard
              key={o.id}
              o={o}
              actions={
                <>
                  <select
                    id={"r" + o.id}
                    defaultValue=""
                  >
                    <option value="">Choose rider</option>
                    {riders.map(r => (
                      <option value={r.id} key={r.id}>
                        {r.phone || r.email || r.id}
                      </option>
                    ))}
                  </select>

                  <button
                    onClick={() =>
                      assign(
                        o.id,
                        document.getElementById("r" + o.id).value
                      )
                    }
                  >
                    Assign rider
                  </button>
                </>
              }
            />
          ))}
        </>
      )}
    </>
  );
}

function OrderCard({ o, actions }) {
  return (
    <div className="order">
      <b>Order {o.id}</b>
      <span className="badge">{o.status}</span>

      <p className="small">
        Shop: {o.shopName || o.shopId} • Customer: {o.customerPhone || o.customerId}
      </p>

      {o.items?.map(i => (
        <p key={i.productId} className="small">
          {i.name} × {i.quantity} — ₹{i.price * i.quantity}
        </p>
      ))}

      <b>Total ₹{o.total}</b>

      {actions && (
        <div className="row" style={{ marginTop: 10 }}>
          {actions}
        </div>
      )}
    </div>
  );
}

