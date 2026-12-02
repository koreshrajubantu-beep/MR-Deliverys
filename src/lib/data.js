import {collection,addDoc,doc,updateDoc,deleteDoc,onSnapshot,query,where,orderBy,serverTimestamp,getDoc} from "firebase/firestore";
import {ref,uploadBytes,getDownloadURL,deleteObject} from "firebase/storage";
import {db,storage} from "./firebase";

export function watchShops(callback){
  return onSnapshot(query(collection(db,"shops"),where("active","==",true)),s=>callback(s.docs.map(d=>({id:d.id,...d.data()}))));
}
export function watchProducts(callback,shopId=null){
  const q=shopId?query(collection(db,"products"),where("shopId","==",shopId),where("active","==",true)):query(collection(db,"products"),where("active","==",true));
  return onSnapshot(q,s=>callback(s.docs.map(d=>({id:d.id,...d.data()}))));
}
export async function uploadProductImage(file,uid){
  if(!file || !file.type.startsWith("image/")) throw new Error("Choose an image file.");
  if(file.size>5*1024*1024) throw new Error("Image must be 5 MB or smaller.");
  const path=`product-images/${uid}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,"_")}`;
  const r=ref(storage,path); await uploadBytes(r,file,{contentType:file.type}); return {url:await getDownloadURL(r),path};
}
export async function addProduct(data){return addDoc(collection(db,"products"),{...data,active:true,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});}
export async function updateProduct(id,patch){return updateDoc(doc(db,"products",id),{...patch,updatedAt:serverTimestamp()});}
export async function placeSeparateShopOrders({customer,cart,address,paymentMethod}){
  const grouped={}; for(const item of cart){(grouped[item.shopId]??=[]).push(item);}
  const ids=[];
  for(const [shopId,items] of Object.entries(grouped)){
    const shopSnap=await getDoc(doc(db,"shops",shopId));
    if(!shopSnap.exists()||shopSnap.data().active!==true) throw new Error("A selected shop is unavailable.");
    const total=items.reduce((sum,i)=>sum+i.price*i.quantity,0);
    const ref=await addDoc(collection(db,"orders"),{
      customerId:customer.uid,customerPhone:customer.phoneNumber||"",shopId,shopName:shopSnap.data().name,
      items:items.map(i=>({productId:i.id,name:i.name,price:i.price,quantity:i.quantity})),
      address,paymentMethod,total,status:"new",riderId:null,createdAt:serverTimestamp(),updatedAt:serverTimestamp()
    }); ids.push(ref.id);
  }
  return ids;
}
export function watchCustomerOrders(uid,callback){return onSnapshot(query(collection(db,"orders"),where("customerId","==",uid),orderBy("createdAt","desc")),s=>callback(s.docs.map(d=>({id:d.id,...d.data()}))));}
export function watchShopOrders(shopId,callback){return onSnapshot(query(collection(db,"orders"),where("shopId","==",shopId),orderBy("createdAt","desc")),s=>callback(s.docs.map(d=>({id:d.id,...d.data()}))));}
export function watchAssignedOrders(uid,callback){return onSnapshot(query(collection(db,"orders"),where("riderId","==",uid),orderBy("createdAt","desc")),s=>callback(s.docs.map(d=>({id:d.id,...d.data()}))));}
export function watchAllOrders(callback){return onSnapshot(query(collection(db,"orders"),orderBy("createdAt","desc")),s=>callback(s.docs.map(d=>({id:d.id,...d.data()}))));}
export async function updateOrderStatus(orderId,status){return updateDoc(doc(db,"orders",orderId),{status,updatedAt:serverTimestamp()});}
export async function assignRider(orderId,riderId){return updateDoc(doc(db,"orders",orderId),{riderId,status:"assigned",updatedAt:serverTimestamp()});}
export function watchUsersByRole(role,callback){return onSnapshot(query(collection(db,"users"),where("role","==",role),where("active","==",true)),s=>callback(s.docs.map(d=>({id:d.id,...d.data()}))));}
