
};const $=s=>document.querySelector(s);
let currentUser=null, dashboard=null, currentSection="home", activePhone="";
const login=$("#login"), app=$("#app");
function toast(t){const el=$("#toast");el.textContent=t;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2400)}
async function api(url,opts={}){const r=await fetch(url,{headers:{"Content-Type":"application/json"},...opts});const d=await r.json();if(!r.ok)throw Error(d.error||"خطا در ارتباط");return d}
async function boot(){try{const d=await api("/api/me");if(d.user)showApp(d.user)}catch(e){}}
function showApp(user){currentUser=user;login.classList.add("hidden");app.classList.remove("hidden");$("#who").textContent=user.phone;$("#roleLabel").textContent=user.role==="admin"?"مدیر کل سیستم":"حساب کاربری";$("#tiles").style.display=user.role==="admin"?"grid":"none";if(user.role==="admin")loadDashboard();else toast("با موفقیت وارد شدید");}
$("#sendBtn").onclick=async()=>{try{activePhone=$("#phone").value.trim();const d=await api("/api/send-code",{method:"POST",body:JSON.stringify({phone:activePhone})});$("#phoneStep").classList.add("hidden");$("#loginError").textContent="";if(d.adminLogin){$("#adminStep").classList.remove("hidden");$("#adminUsername").focus();}else{$("#codeStep").classList.remove("hidden");$("#demoCode").textContent="کد ورود شما: "+d.demoCode;$("#demoCode").classList.remove("hidden");}}catch(e){$("#loginError").textContent=e.message}};
$("#adminLoginBtn").onclick=async()=>{try{const d=await api("/api/admin-login",{method:"POST",body:JSON.stringify({phone:activePhone,username:$("#adminUsername").value.trim(),password:$("#adminPassword").value})});showApp(d.user);}catch(e){$("#loginError").textContent=e.message}};
$("#adminBackBtn").onclick=()=>{$("#adminStep").classList.add("hidden");$("#phoneStep").classList.remove("hidden");$("#adminPassword").value=""};
$("#verifyBtn").onclick=async()=>{try{const d=await api("/api/verify-code",{method:"POST",body:JSON.stringify({phone:activePhone,code:$("#code").value.trim()})});showApp(d.user)}catch(e){$("#loginError").textContent=e.message}};
$("#backBtn").onclick=()=>{$("#phoneStep").classList.remove("hidden");$("#codeStep").classList.add("hidden");$("#loginError").textContent=""};
$("#logout").onclick=async()=>{await api("/api/logout",{method:"POST"});location.reload()};
async function loadDashboard(){try{dashboard=await api("/api/dashboard");}catch(e){toast(e.message)}}
function money(n){return Number(n||0).toLocaleString("fa-IR")+" تومان"}
function section(title,body){
 const w=$("#workspace");
 w.classList.remove("hidden");
 w.innerHTML=`
 <div class="workspace-head">
   <h3>${title}</h3>
   <button class="secondary" id="closeWorkspace">بستن</button>
 </div>
 ${body}`;

 $("#closeWorkspace").onclick=()=>{
   w.classList.add("hidden");
   window.scrollTo({top:0,behavior:"smooth"});
 };

 requestAnimationFrame(()=>{
   w.scrollIntoView({
     behavior:"smooth",
     block:"start"
   });
 });
}
function openSection(s){
 currentSection=s;
 document.querySelectorAll(".bottom-nav button").forEach(b=>b.classList.toggle("active",b.dataset.section===s));
 if(s==="categories"){
  if(!ecStore)return renderStorefront().then(()=>openSection(s));
  const cats=["همه محصولات",...(ecStore.categories||[])];
  section("دسته‌بندی محصولات",`<div class="category-pills">${cats.map((c,i)=>`<button class="category-pill" data-cat="${i===0?"all":c}">${c}</button>`).join("")}</div><div id="categoryResults" class="store-products"></div>`);
  const draw=(cat)=>{const items=cat==="all"?ecStore.products:ecStore.products.filter(x=>x.category===cat);$("#categoryResults").innerHTML=items.map(x=>`<article class="store-product"><div class="product-art">${x.image?`<img src="${x.image}" style="width:100%;height:100%;object-fit:cover;border-radius:12px">`:"◇"}</div><h4>${x.name}</h4><p>${x.description||x.category}</p><b>${money(x.price)}</b><button data-catadd="${x.id}" class="add-btn">افزودن به سبد</button></article>`).join("")||'<p class="empty">در این دسته هنوز کالایی وجود ندارد.</p>';document.querySelectorAll("[data-catadd]").forEach(b=>b.onclick=()=>{const id=Number(b.dataset.catadd),v=ecCart.find(q=>q.id===id);if(v)v.qty++;else ecCart.push({id,qty:1});ecSaveCart();toast("به سبد خرید اضافه شد")})};
  draw("all");document.querySelectorAll("[data-cat]").forEach(b=>b.onclick=()=>draw(b.dataset.cat));return;
 }
 if(s==="more"){
  const items=[["products","محصولات"],["orders","سفارش‌ها"],["plans","طرح‌های خرید"],["checks","طرح‌های چکی"],["payments","پرداخت‌ها"],["brands","برندها"],["gallery","گالری تصاویر"],["identity","احراز هویت"],["users","کاربران"],["wallet","کیف پول"],["addresses","آدرس‌ها"],["favorites","علاقه‌مندی‌ها"]];
  section("بخش‌های بیشتر",`<div class="more-grid">${items.filter(x=>currentUser?.role==="admin"||["orders","identity","addresses","favorites"].includes(x[0])).map(x=>`<button class="more-item" data-more="${x[0]}"><span>◇</span><b>${x[1]}</b></button>`).join("")}</div>`);
  document.querySelectorAll("[data-more]").forEach(b=>b.onclick=()=>openSection(b.dataset.more));return;
 }
 if(s==="account"){
  section("حساب کاربری",`<div class="account-card"><div class="account-avatar">♙</div><h3>${currentUser?.name||"کاربر عمارت کریستال"}</h3><p>${currentUser?.phone||""}</p><span class="order-plan">${currentUser?.role==="admin"?"مدیر فروشگاه":"مشتری"}</span></div><div class="account-links"><button data-account="profile">اطلاعات حساب</button><button data-account="orders">سفارش‌های من</button><button data-account="addresses">آدرس‌ها</button><button data-account="identity">احراز هویت</button><button data-account="favorites">علاقه‌مندی‌ها</button></div>`);
  document.querySelectorAll("[data-account]").forEach(b=>b.onclick=()=>openSection(b.dataset.account));return;
 }
 if(s==="plans")return renderPlans();
 if(s==="identity")return renderIdentity();
 if(s==="home"){ $("#workspace").classList.add("hidden");window.scrollTo({top:0,behavior:"smooth"});return}
 if(s==="products"){if(!dashboard)return loadDashboard().then(()=>openSection(s));renderProducts();return}
 if(s==="categories"){let cats=dashboard?.categories||[];section("دسته‌بندی‌ها",`<form id="catForm" class="form-grid"><label>نام دسته‌بندی<input name="name" required placeholder="مثلاً ظروف پذیرایی"></label><div><button class="add-btn" style="margin-top:25px">افزودن دسته‌بندی</button></div></form><div class="product-list">${cats.map(x=>`<div class="product-row">${x}</div>`).join("")||'<p class="empty">هنوز دسته‌ای ثبت نشده است.</p>'}</div>`);$("#catForm").onsubmit=async e=>{e.preventDefault();try{await api("/api/categories",{method:"POST",body:JSON.stringify({name:e.target.name.value})});await loadDashboard();openSection(s);toast("دسته‌بندی اضافه شد")}catch(x){toast(x.message)}};return}
 const map={plans:["طرح‌های خرید", "purchasePlans"],brands:["برندها","brands"],orders:["سفارش‌ها","orders"],payments:["پرداخت‌ها","payments"],users:["کاربران","users"],checks:["طرح‌های چکی","checks"],gallery:["گالری تصاویر","gallery"],wallet:["کیف پول کاربران","wallet"],favorites:["علاقه‌مندی‌ها",null],addresses:["آدرس‌ها",null],profile:["پروفایل",null],account:["حساب کاربری",null],cart:["سبد خرید",null],more:["بخش‌های بیشتر",null],external:["درخواست‌های سرویس‌ها",null],content:["محتوای فروش صنفی",null],access:["دسترسی کاربران",null],roles:["مدیریت نقش‌ها",null],security:["مدیریت استراتژی‌ها",null]};
 const [title,key]=map[s]||["بخش فروشگاه",null];let arr=key?(dashboard?.[key]||[]):[];
 let body=arr.length?`<div class="product-list">${arr.map(x=>`<div class="product-row"><div><b>${x.name||x.phone||x.title||x.description||"مورد ثبت‌شده"}</b><small>${x.createdAt?new Date(x.createdAt).toLocaleDateString("fa-IR"):""}</small></div></div>`).join("")}</div>`:'<p class="empty">موردی برای نمایش وجود ندارد. این بخش آماده ثبت و توسعه است.</p>';
 if(["orders","payments","checks","gallery","brands","wallet"].includes(s)) body+=`<form id="genericForm" class="form-grid"><label>عنوان / توضیحات<input name="title" placeholder="عنوان مورد جدید" required></label><div><button class="add-btn" style="margin-top:25px">ثبت مورد</button></div></form>`;
 section(title,body);
 const form=$("#genericForm");if(form)form.onsubmit=async e=>{e.preventDefault();try{await api("/api/section/"+key,{method:"POST",body:JSON.stringify({title:e.target.title.value})});await loadDashboard();openSection(s);toast("ثبت شد")}catch(x){toast(x.message)}};
}
function renderProducts(){const ps=dashboard?.products||[];section("مدیریت محصولات",`<button class="add-btn" id="newProduct">+ افزودن محصول</button><div class="product-list">${ps.map(p=>`<div class="product-row"><div><b>${p.name}</b><small>${p.category} · ${money(p.price)} · موجودی: ${p.stock}</small></div><div class="actions"><button data-edit="${p.id}">ویرایش</button><button data-del="${p.id}">حذف</button></div></div>`).join("")||'<p class="empty">هنوز محصولی ثبت نشده است.</p>'}</div><div id="productForm"></div>`);
 $("#newProduct").onclick=()=>productForm();
 document.querySelectorAll("[data-del]").forEach(b=>b.onclick=async()=>{if(confirm("این محصول حذف شود؟")){await api("/api/products/"+b.dataset.del,{method:"DELETE"});await loadDashboard();renderProducts();toast("محصول حذف شد")}});
 document.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>productForm(ps.find(p=>p.id===Number(b.dataset.edit))));
}
function productForm(p={}){const f=$("#productForm");f.innerHTML=`<h4>${p.id?"ویرایش محصول":"افزودن محصول جدید"}</h4><form id="pForm" class="form-grid"><label>نام محصول<input name="name" required value="${p.name||""}"></label><label>دسته‌بندی<input name="category" value="${p.category||""}"></label><label>قیمت (تومان)<input name="price" type="number" min="0" required value="${p.price||""}"></label><label>موجودی<input name="stock" type="number" min="0" value="${p.stock||0}"></label><label class="wide">توضیحات<input name="description" value="${p.description||""}"></label><div class="wide"><button class="add-btn">ذخیره محصول</button></div></form>`;
 $("#pForm").onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));try{await api(p.id?"/api/products/"+p.id:"/api/products",{method:p.id?"PUT":"POST",body:JSON.stringify(d)});await loadDashboard();renderProducts();toast("محصول ذخیره شد")}catch(x){toast(x.message)}}}

async function renderIdentity(){
 if(currentUser?.role==='admin'){
  try{
   await loadDashboard();const users=dashboard?.users||[];
   section('وضعیت احراز هویت اولیه مشتریان',`<p class="muted">این بخش نشان می‌دهد کدام مشتری کد ملی با قالب معتبر وارد کرده است. تأیید رسمی هویت یا مالکیت سیم‌کارت انجام نمی‌شود و خود کد ملی ذخیره نمی‌شود.</p><div class="product-list">${users.map(u=>`<div class="product-row"><div><b>${u.phone}</b><small>${u.identityStatus==='code_submitted'?'کد ملی ثبت شده؛ بررسی ساختار انجام شده':'هنوز کد ملی ثبت نکرده'}</small></div><span>${u.identitySubmittedAt?new Date(u.identitySubmittedAt).toLocaleDateString('fa-IR'):''}</span></div>`).join('')||'<p class="empty">هنوز کاربری ثبت نشده است.</p>'}</div>`);
  }catch(e){toast(e.message)}
  return;
 }
 try{
  const st=await api('/api/identity/status');
  const done=st.status==='code_submitted';
  const label=done?'کد ملی شما ثبت شد و ساختار آن بررسی شده است.':'برای تکمیل مرحله اولیه، کد ملی خود را وارد کنید.';
  section('احراز هویت اولیه',`<div class="identity-card"><div class="identity-status">${label}</div><p>شماره موبایل حساب شما: <b>${st.phone}</b></p><form id="identityForm" class="form-grid"><label class="wide">کد ملی ۱۰ رقمی<input name="nationalCode" inputmode="numeric" maxlength="10" pattern="[0-9۰-۹٠-٩]{10}" placeholder="کد ملی خود را وارد کنید" required></label><div class="wide"><button class="add-btn">${done?'ثبت دوباره کد ملی':'ثبت کد ملی و بررسی'}</button></div></form><p class="identity-note">در این نسخه فقط ۱۰ رقمی بودن و رقم کنترل کد ملی بررسی می‌شود. کد ملی ذخیره نمی‌شود و این نتیجه به معنی احراز هویت رسمی یا تطبیق با مالک سیم‌کارت نیست.</p></div>`);
  $('#identityForm').onsubmit=async e=>{
   e.preventDefault();const btn=e.target.querySelector('button');btn.disabled=true;
   try{
    const code=e.target.nationalCode.value.replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
    const r=await api('/api/identity/verify',{method:'POST',body:JSON.stringify({nationalCode:code})});
    toast(r.message);renderIdentity();
   }catch(x){toast(x.message)}finally{btn.disabled=false}
  };
 }catch(e){toast(e.message)}
}

document.querySelectorAll("[data-section]").forEach(b=>b.addEventListener("click",()=>openSection(b.dataset.section)));
boot();

let ecStore=null,ecCart=JSON.parse(sessionStorage.getItem("ec_cart")||"[]");
const ecFa=n=>Number(n||0).toLocaleString("fa-IR");
function ecSaveCart(){sessionStorage.setItem("ec_cart",JSON.stringify(ecCart));const c=document.querySelector("#cartCount");if(c)c.textContent=ecFa(ecCart.reduce((a,x)=>a+x.qty,0));}
async function renderStorefront(){try{ecStore=await api("/api/store");const host=document.querySelector("#storeProducts");host.innerHTML=ecStore.products.map(p=>`<article class="store-product"><div class="product-art">${p.image?`<img src="${p.image}" style="width:100%;height:100%;object-fit:cover;border-radius:12px">`:"◇"}</div><h4>${p.name}</h4><p>${p.description||p.category}</p><b>${money(p.price)}</b><button data-ecadd="${p.id}" style="margin-top:10px" ${p.stock<=0?"disabled":""}>${p.stock<=0?"ناموجود":"افزودن به سبد"}</button></article>`).join("");host.querySelectorAll("[data-ecadd]").forEach(b=>b.onclick=()=>{const id=Number(b.dataset.ecadd),found=ecCart.find(x=>x.id===id);if(found)found.qty++;else ecCart.push({id,qty:1});ecSaveCart();toast("به سبد خرید اضافه شد")});ecSaveCart();}catch(e){}}
async function ecCartPage(){if(!ecStore)return renderStorefront().then(ecCartPage);const lines=ecCart.map(x=>({...ecStore.products.find(p=>p.id===x.id),qty:x.qty})).filter(x=>x.id),sum=lines.reduce((a,x)=>a+x.price*x.qty,0),ship=Number(ecStore.settings?.shippingFee)||50000;
 section("سبد خرید",`${lines.length?lines.map(x=>`<div class="cart-line"><div><b>${x.name}</b><small>${money(x.price)} × ${ecFa(x.qty)}</small></div><div><b>${money(x.price*x.qty)}</b> <button data-ecrm="${x.id}">حذف</button></div></div>`).join(""):'<p class="empty">سبد خرید شما خالی است.</p>'}<p>جمع کالاها: <b>${money(sum)}</b></p><p>ارسال: <b>${money(ship)}</b></p><h3>مبلغ نهایی: ${money(sum+ship)}</h3>${lines.length?`<form id="ecCheckout" class="checkout-form"><div class="form-grid"><label>نام گیرنده<input name="name" required></label><label>شماره موبایل<input name="phone" value="${currentUser?.phone||""}" required></label><label class="wide">طرح خرید<select class="plan-select" name="purchasePlanId" id="ecPlan" required><option value="">در حال دریافت طرح‌ها...</option></select></label><label class="wide">آدرس کامل<textarea name="address" rows="3" required></textarea></label><label class="wide">توضیحات<textarea name="notes" rows="2"></textarea></label></div><button>ثبت سفارش</button><small>درگاه بانکی هنوز متصل نیست؛ سفارش برای تأیید مدیر ثبت می‌شود.</small></form>`:""}`);
 document.querySelectorAll("[data-ecrm]").forEach(b=>b.onclick=()=>{ecCart=ecCart.filter(x=>x.id!==Number(b.dataset.ecrm));ecSaveCart();ecCartPage()});
 const planSelect=document.querySelector("#ecPlan");if(planSelect){try{const plans=await api("/api/plans");planSelect.innerHTML=plans.map(x=>`<option value="${x.id}">${x.name}${x.description?" — "+x.description:""}</option>`).join("");}catch(e){planSelect.innerHTML='<option value="">طرحی موجود نیست</option>'}}
 const f=document.querySelector("#ecCheckout");if(f)f.onsubmit=async e=>{e.preventDefault();try{const data=Object.fromEntries(new FormData(f));const r=await api("/api/checkout",{method:"POST",body:JSON.stringify({...data,items:ecCart})});ecCart=[];ecSaveCart();await renderStorefront();section("سفارش ثبت شد",`<p>سفارش با موفقیت ثبت شد.</p><h3>کد پیگیری: ${r.order.code}</h3><p>مبلغ: ${money(r.order.total)}</p><p>وضعیت: ${r.order.status}</p>`)}catch(x){toast(x.message)}};
}
async function ecMyOrders(){try{const a=await api("/api/my-orders");section("سفارش‌های من",a.length?a.map(o=>`<div class="product-row"><div><b>${o.code}</b><small>${o.items.map(i=>i.name+" × "+i.qty).join("، ")} · ${money(o.total)}</small><small>طرح خرید: ${o.purchasePlan?.name||"ثبت نشده"} · ${o.status}</small></div><button data-invoice="${o.id}">نمایش فاکتور</button></div>`).join(""):'<p class="empty">سفارشی ثبت نشده است.</p>');document.querySelectorAll("[data-invoice]").forEach(b=>b.onclick=()=>{const o=a.find(x=>x.id===Number(b.dataset.invoice));showInvoice(o,false)});}catch(e){toast(e.message)}}
async function ecAdminOrders(){await loadDashboard();const a=dashboard?.orders||[];section("مدیریت سفارش‌ها",a.length?a.map(o=>`<div class="product-row"><div><b>${o.code} · ${o.name}</b><small>کالاها: ${o.items.map(i=>i.name+" × "+i.qty).join("، ")}</small><small>طرح خرید: ${o.purchasePlan?.name||"ثبت نشده"} · مبلغ: ${money(o.total)}</small><small>${o.address}</small></div><div class="admin-tools"><select data-ecstatus="${o.id}">${["در انتظار بررسی","تأیید شده","در حال آماده‌سازی","ارسال شده","تحویل شده","لغو شده"].map(s=>`<option ${o.status===s?"selected":""}>${s}</option>`).join("")}</select><button data-admin-invoice="${o.id}">فاکتور</button><button data-delete-invoice="${o.id}" class="danger">حذف فاکتور</button></div></div>`).join(""):'<p class="empty">سفارشی ثبت نشده است.</p>');document.querySelectorAll("[data-ecstatus]").forEach(x=>x.onchange=async()=>{try{await api("/api/orders/"+x.dataset.ecstatus+"/status",{method:"PUT",body:JSON.stringify({status:x.value})});await ecAdminOrders();toast("وضعیت سفارش به‌روزرسانی شد")}catch(e){toast(e.message)}});document.querySelectorAll("[data-admin-invoice]").forEach(b=>b.onclick=()=>showInvoice(a.find(o=>o.id===Number(b.dataset.adminInvoice)),true));document.querySelectorAll("[data-delete-invoice]").forEach(b=>b.onclick=async()=>{if(confirm("فاکتور حذف شود؟ موجودی کالاها در صورت نیاز برگردانده می‌شود.")){try{await api("/api/orders/"+b.dataset.deleteInvoice,{method:"DELETE"});await ecAdminOrders();toast("فاکتور حذف شد")}catch(e){toast(e.message)}}});}
function showInvoice(o,isAdmin){if(!o)return;const rows=o.items.map((x,i)=>`<tr><td>${i+1}</td><td>${x.name}</td><td>${x.qty}</td><td>${money(x.price)}</td><td>${money(x.price*x.qty)}</td></tr>`).join("");section("فاکتور سفارش",`<div class="invoice-actions no-print"><button id="printInvoice">چاپ / ذخیره PDF</button><button id="backInvoices" class="secondary">بازگشت</button></div><div class="invoice-paper" id="invoicePaper"><div class="invoice-top"><div><div class="invoice-brand">✧ عمارت کریستال</div><div class="invoice-meta">فاکتور فروش اینترنتی</div></div><div class="invoice-meta">شماره فاکتور: ${o.code}<br>تاریخ: ${new Date(o.createdAt).toLocaleDateString("fa-IR")}<br>وضعیت: ${o.status}</div></div><p><b>خریدار:</b> ${o.name}　 <b>موبایل:</b> ${o.phone}</p><p><b>نشانی:</b> ${o.address}</p><p><b>طرح خرید:</b> ${o.purchasePlan?.name||"ثبت نشده"} ${o.purchasePlan?.description||""}</p><table class="invoice-table"><thead><tr><th>ردیف</th><th>شرح کالا</th><th>تعداد</th><th>قیمت واحد</th><th>جمع</th></tr></thead><tbody>${rows}</tbody></table><div class="invoice-total"><div>جمع کالاها: <b>${money(o.subtotal)}</b></div><div>هزینه ارسال: <b>${money(o.shipping)}</b></div><hr><div>مبلغ نهایی: <b>${money(o.total)}</b></div></div><p class="invoice-meta">روش پرداخت: ${o.paymentStatus||"در انتظار تأیید"}<br>با سپاس از خرید شما از عمارت کریستال</p></div>`);$("#printInvoice").onclick=()=>window.print();$("#backInvoices").onclick=()=>isAdmin?ecAdminOrders():ecMyOrders();}
async function renderPlans(){try{const plans=await api("/api/plans");section("مدیریت طرح‌های خرید",`<form id="planForm" class="form-grid"><label>نام طرح<input name="name" required placeholder="مثلاً اقساط سه‌ماهه"></label><label>توضیحات<input name="description" placeholder="شرایط و توضیحات طرح"></label><div class="wide"><button class="add-btn">افزودن طرح خرید</button></div></form><div class="product-list">${plans.map(x=>`<div class="product-row"><div><b>${x.name}</b><small>${x.description||"بدون توضیحات"}</small></div><button data-plan-del="${x.id}" class="danger">حذف</button></div>`).join("")}</div>`);$("#planForm").onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));try{await api("/api/plans",{method:"POST",body:JSON.stringify(d)});renderPlans();toast("طرح خرید اضافه شد")}catch(x){toast(x.message)}};document.querySelectorAll("[data-plan-del]").forEach(b=>b.onclick=async()=>{await api("/api/plans/"+b.dataset.planDel,{method:"DELETE"});renderPlans();toast("طرح حذف شد")})}catch(e){toast(e.message)}}
document.querySelector("#openCart")?.addEventListener("click",ecCartPage);
const ecOriginalOpen=openSection;
openSection=function(s){if(s==="cart"){ecCartPage();return}if(s==="orders"){if(currentUser?.role==="admin")ecAdminOrders();else ecMyOrders();return}ecOriginalOpen(s)};
const ecOriginalShow=showApp;
showApp=function(u){ecOriginalShow(u);renderStorefront()};
// ==================== پشتیبانی آنلاین عمارت کریستال ====================
let supportCustomerTimer = null;
let supportAdminTimer = null;
let supportAdminSelected = null;

function supportEscape(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

function supportTime(value) {
  try {
    return new Date(value).toLocaleTimeString("fa-IR", {
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch {
    return "";
  }
}

function supportStyles() {
  if ($("#supportStyles")) return;

  const style = document.createElement("style");
  style.id = "supportStyles";

  style.textContent = `
    .support-fab{
      position:fixed;left:18px;bottom:92px;z-index:10020;
      border:1px solid #c9a85b;
      background:linear-gradient(135deg,#171717,#302514);
      color:#f3d58b;border-radius:999px;padding:13px 18px;
      box-shadow:0 10px 30px #0004;font:inherit;
      font-weight:800;cursor:pointer
    }
    .support-fab span{margin-left:7px}
    .support-window{
      position:fixed;left:18px;bottom:150px;
      width:min(365px,calc(100vw - 28px));
      height:min(520px,calc(100dvh - 190px));
      z-index:10030;background:#111;border:1px solid #b99549;
      border-radius:20px;box-shadow:0 18px 55px #0008;
      display:none;overflow:hidden;color:#f7f2e7;direction:rtl
    }
    .support-window.open{display:flex;flex-direction:column}
    .support-head{
      padding:15px;background:linear-gradient(120deg,#171717,#342817);
      border-bottom:1px solid #80652e;display:flex;
      align-items:center;justify-content:space-between
    }
    .support-head b{display:block;color:#f1d38b}
    .support-head small{color:#c8b98f}
    .support-close{
      background:transparent!important;color:#e8d39e!important;
      border:0!important;font-size:22px;cursor:pointer
    }
    .support-messages{
      padding:13px;overflow:auto;flex:1;display:flex;
      flex-direction:column;gap:10px;
      background:radial-gradient(circle at top,#252016,#101010 65%)
    }
    .support-msg{
      max-width:86%;padding:10px 12px;border-radius:14px;
      background:#282828;border:1px solid #414141;
      align-self:flex-start;white-space:pre-wrap;
      overflow-wrap:anywhere;font-size:13px
    }
    .support-msg.mine{
      align-self:flex-end;background:#3a2e19;border-color:#967638
    }
    .support-msg small{
      display:block;color:#c7b68d;font-size:10px;margin-top:5px
    }
    .support-compose{
      display:flex;gap:8px;padding:10px;
      border-top:1px solid #514326;background:#181818
    }
    .support-compose textarea{
      resize:none;min-height:42px;max-height:90px;flex:1;
      background:#242424;color:#fff;border:1px solid #554729;
      border-radius:12px;padding:10px;font:inherit;outline:none
    }
    .support-compose button,.support-action{
      background:#b99750!important;color:#17130b!important;
      border:0!important;border-radius:11px;padding:9px 13px;
      font:inherit;font-weight:800;cursor:pointer
    }
    .support-note{
      color:#b9ad91;text-align:center;font-size:11px;padding:7px
    }
    .support-admin-layout{
      display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);
      gap:12px
    }
    .support-admin-list,.support-admin-chat{
      border:1px solid #554729;border-radius:14px;
      padding:10px;min-width:0;background:#171717
    }
    .support-chat-item{
      width:100%;text-align:right;padding:10px;margin:4px 0;
      border-radius:10px;border:1px solid #444;
      background:#222;color:#f5ecd9;cursor:pointer;font:inherit
    }
    .support-chat-item.selected{
      border-color:#c5a45c;background:#332a1b
    }
    .support-chat-item small{
      display:block;color:#c8b98f;margin-top:4px
    }
    .support-admin-messages{
      height:320px;overflow:auto;display:flex;
      flex-direction:column;gap:8px;padding:8px;
      background:#101010;border-radius:10px;margin:10px 0
    }
    .support-admin-tools{
      display:flex;gap:8px;align-items:center;flex-wrap:wrap
    }
    .support-admin-tools select{
      background:#222;color:#fff;border:1px solid #80652e;
      border-radius:8px;padding:8px
    }
    @media(max-width:650px){
      .support-admin-layout{grid-template-columns:1fr}
      .support-admin-list{max-height:230px;overflow:auto}
      .support-admin-messages{height:260px}
    }
  `;

  document.head.appendChild(style);
}

function initSupportUI() {
  if (!currentUser || currentUser.role === "admin" || $("#supportFab")) return;

  supportStyles();

  const fab = document.createElement("button");
  fab.id = "supportFab";
  fab.className = "support-fab";
  fab.innerHTML = "<span>✧</span> پشتیبانی آنلاین";

  const panel = document.createElement("div");
  panel.id = "supportWindow";
  panel.className = "support-window";

  panel.innerHTML = `
    <div class="support-head">
      <div>
        <b>پشتیبانی عمارت کریستال</b>
        <small>پاسخ‌گویی آنلاین به شما</small>
      </div>
      <button class="support-close" id="supportClose" aria-label="بستن">×</button>
    </div>

    <div class="support-messages" id="supportMessages">
      <div class="support-note">برای شروع گفتگو، پیام خود را بنویسید.</div>
    </div>

    <div class="support-note" id="supportStatusNote">
      پیام‌های شما فقط برای مدیران پشتیبانی قابل مشاهده است.
    </div>

    <form class="support-compose" id="supportCustomerForm">
      <textarea id="supportCustomerText" maxlength="2000"
        placeholder="پیام خود را بنویسید..." required></textarea>
      <button type="submit">ارسال</button>
    </form>
  `;

  document.body.append(fab, panel);

  fab.onclick = () => {
    panel.classList.toggle("open");

    if (panel.classList.contains("open")) {
      loadCustomerSupport();
      startCustomerSupportPolling();
    } else {
      stopCustomerSupportPolling();
    }
  };

  $("#supportClose").onclick = () => {
    panel.classList.remove("open");
    stopCustomerSupportPolling();
  };

  $("#supportCustomerForm").onsubmit = async e => {
    e.preventDefault();

    const input = $("#supportCustomerText");
    const text = input.value.trim();

    if (!text) return;

    try {
      await api("/api/support/my/messages", {
        method: "POST",
        body: JSON.stringify({ text })
      });

      input.value = "";
      await loadCustomerSupport();

    } catch (err) {
      toast(err.message);
    }
  };
}async function loadCustomerSupport() {
  if (!currentUser || currentUser.role === "admin" || !$("#supportMessages")) return;

  try {
    const data = await api("/api/support/my");
    const host = $("#supportMessages");

    if (!data.messages.length) {
      host.innerHTML = `
        <div class="support-note">
          سلام! به پشتیبانی عمارت کریستال خوش آمدید.
          پیام خود را ارسال کنید تا مدیران پاسخ دهند.
        </div>`;
    } else {
      host.innerHTML = data.messages.map(m => `
        <div class="support-msg ${m.senderRole === "customer" ? "mine" : ""}">
          ${supportEscape(m.text)}
          <small>
            ${m.senderRole === "admin" ? "پشتیبانی عمارت کریستال" : "شما"}
            · ${supportTime(m.createdAt)}
          </small>
        </div>
      `).join("");

      host.scrollTop = host.scrollHeight;
    }

    const note = $("#supportStatusNote");

    if (note) {
      note.textContent = data.conversation?.status === "closed"
        ? "گفتگوی قبلی بسته شده است؛ با ارسال پیام جدید گفتگوی تازه‌ای آغاز می‌شود."
        : "پیام‌های شما فقط برای مدیران پشتیبانی قابل مشاهده است.";
    }

  } catch (err) {
    if (err.message.includes("وارد")) toast(err.message);
  }
}

function startCustomerSupportPolling() {
  stopCustomerSupportPolling();
  supportCustomerTimer = setInterval(loadCustomerSupport, 3000);
}

function stopCustomerSupportPolling() {
  if (supportCustomerTimer) clearInterval(supportCustomerTimer);
  supportCustomerTimer = null;
}

async function renderAdminSupport() {
  if (currentUser?.role !== "admin") {
    return toast("فقط مدیران به پشتیبانی دسترسی دارند.");
  }

  if (supportAdminTimer) clearInterval(supportAdminTimer);

  supportAdminSelected = null;

  section("پشتیبانی آنلاین مشتریان", `
    <p class="muted">
      گفتگوهای مشتریان را انتخاب کنید و از همین بخش پاسخ دهید.
    </p>

    <div class="support-admin-layout">
      <div class="support-admin-list">
        <h4>فهرست گفتگوها</h4>
        <div id="supportAdminList">در حال دریافت گفتگوها...</div>
      </div>

      <div class="support-admin-chat">
        <h4 id="supportAdminTitle">یک گفتگو را انتخاب کنید</h4>

        <div class="support-admin-messages" id="supportAdminMessages">
          <div class="support-note">هنوز گفتگویی انتخاب نشده است.</div>
        </div>

        <div class="support-admin-tools" id="supportAdminTools"></div>

        <form class="support-compose" id="supportAdminForm">
          <textarea id="supportAdminText" maxlength="2000"
            placeholder="پاسخ مدیر..." required></textarea>
          <button type="submit">ارسال پاسخ</button>
        </form>
      </div>
    </div>
  `);

  $("#supportAdminForm").onsubmit = async e => {
    e.preventDefault();

    if (!supportAdminSelected) {
      return toast("ابتدا یک گفتگو را انتخاب کنید.");
    }

    const input = $("#supportAdminText");
    const text = input.value.trim();

    if (!text) return;

    try {
      await api(
        `/api/admin/support/chats/${supportAdminSelected}/messages`,
        {
          method: "POST",
          body: JSON.stringify({ text })
        }
      );

      input.value = "";

      await loadAdminSupportList();
      await loadAdminSupportConversation(supportAdminSelected);

    } catch (err) {
      toast(err.message);
    }
  };

  await loadAdminSupportList();

  supportAdminTimer = setInterval(async () => {
    await loadAdminSupportList();

    if (supportAdminSelected) {
      await loadAdminSupportConversation(supportAdminSelected, true);
    }
  }, 3000);
}

async function loadAdminSupportList() {
  const host = $("#supportAdminList");
  if (!host) return;

  try {
    const chats = await api("/api/admin/support/chats");

    if (!chats.length) {
      host.innerHTML = '<p class="empty">هنوز پیامی از مشتریان دریافت نشده است.</p>';
      return;
    }

    host.innerHTML = chats.map(c => `
      <button
        class="support-chat-item ${Number(supportAdminSelected) === c.id ? "selected" : ""}"
        data-support-chat="${c.id}">

        <b>${supportEscape(c.userName || "مشتری")}</b>

        <small>
          ${supportEscape(c.userPhone || "")}
          · ${c.status === "closed" ? "بسته" : "باز"}
          ${c.unread ? " · پیام خوانده‌نشده: " + c.unread : ""}
        </small>

        <small>${supportEscape(c.lastMessage || "")}</small>
      </button>
    `).join("");

    host.querySelectorAll("[data-support-chat]").forEach(b => {
      b.onclick = async () => {
        supportAdminSelected = Number(b.dataset.supportChat);
        await loadAdminSupportList();
        await loadAdminSupportConversation(supportAdminSelected);
      };
    });

  } catch (err) {
    host.textContent = err.message;
  }
}

async function loadAdminSupportConversation(id, quiet = false) {
  if (!$("#supportAdminMessages")) return;

  try {
    const data = await api(`/api/admin/support/chats/${id}`);

    const title = $("#supportAdminTitle");

    if (title) {
      title.textContent =
        `${data.conversation.userName || "مشتری"} · ${data.conversation.userPhone}`;
    }

    const host = $("#supportAdminMessages");
    if (!host) return;

    const previousNearBottom =
      host.scrollHeight - host.scrollTop - host.clientHeight < 70;

    host.innerHTML = data.messages.map(m => `
      <div class="support-msg ${m.senderRole === "admin" ? "mine" : ""}">
        ${supportEscape(m.text)}
        <small>
          ${m.senderRole === "admin" ? "مدیر" : "مشتری"}
          · ${supportTime(m.createdAt)}
        </small>
      </div>
    `).join("") || '<div class="support-note">این گفتگو هنوز پیامی ندارد.</div>';

    if (!quiet || previousNearBottom) {
      host.scrollTop = host.scrollHeight;
    }

    const tools = $("#supportAdminTools");

    if (tools) {
      tools.innerHTML = `
        <span class="support-note">
          وضعیت: ${data.conversation.status === "closed" ? "بسته" : "باز"}
        </span>

        <button type="button" class="support-action" id="supportToggleStatus">
          ${data.conversation.status === "closed" ? "بازگشایی گفتگو" : "بستن گفتگو"}
        </button>
      `;
    }

    $("#supportToggleStatus").onclick = async () => {
      const status =
        data.conversation.status === "closed" ? "open" : "closed";

      try {
        await api(`/api/admin/support/chats/${id}`, {
          method: "PATCH",
          body: JSON.stringify({ status })
        });

        await loadAdminSupportList();
        await loadAdminSupportConversation(id);

      } catch (err) {
        toast(err.message);
      }
    };

  } catch (err) {
    toast(err.message);
  }
}

const supportOriginalOpenSection = openSection;

openSection = function(s) {
  if (supportAdminTimer) {
    clearInterval(supportAdminTimer);
    supportAdminTimer = null;
  }

  if (s === "support") {
    renderAdminSupport();
    return;
  }

  return supportOriginalOpenSection(s);
};

const supportOriginalShowApp = showApp;

showApp = function(user) {
  supportOriginalShowApp(user);
  initSupportUI();
