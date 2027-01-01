/* مطبخ دودو — كود مشترك عام بين المينيو والإدارة.
   لا يحتوي بيانات أو دوال إدارة حساسة؛ تلك في admin.js ولا تُحمَّل عند العميل. */
const DODO_ADMIN_PAGE=!!window.DODO_ADMIN_PAGE;

"use strict";
const LOGO="img/logo.svg";
const SUPABASE_URL='https://qjtggzwqtrrsovzmjksr.supabase.co';
const SUPABASE_ANON_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFqdGdnendxdHJyc292em1qa3NyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg0OTA1OTYsImV4cCI6MjExNDA2NjU5Nn0.c67wWTQZ2bcF4-6NdHN9qwyAOwwU0dJNyTYitijl9FM';
const DEFAULT_ITEMS=[{"id": 1, "name": "بانيه", "price": 40, "category": "سندوتشات فرنساوي", "description": "بانيه من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://images.pexels.com/photos/7595072/pexels-photo-7595072.jpeg?auto=compress&cs=tinysrgb&w=600"}, {"id": 2, "name": "كفتة لحمة بلدي", "price": 40, "category": "سندوتشات فرنساوي", "description": "كفتة لحمة بلدي من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://www.djazairikitchen.com/img/recipes/grilled-kofta-sandwich-27fc75c437ca.webp"}, {"id": 3, "name": "كبدة فراخ", "price": 25, "category": "سندوتشات فرنساوي", "description": "كبدة فراخ من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://kebdaki.com/wp-content/uploads/2024/02/KEBDAKI_800x800_5-600x600.jpg"}, {"id": 4, "name": "شاورما", "price": 35, "category": "سندوتشات فرنساوي", "description": "شاورما من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://images.deliveryhero.io/image/hungerstation/menus/product/hsimg-637527?width=1440&quality=75&webp=true"}, {"id": 5, "name": "سجق", "price": 35, "category": "سندوتشات فرنساوي", "description": "سجق من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://images.pexels.com/photos/18396045/pexels-photo-18396045.jpeg?auto=compress&cs=tinysrgb&h=627&fit=crop&w=1200"}, {"id": 6, "name": "حواوشي", "price": 35, "category": "سندوتشات فرنساوي", "description": "حواوشي من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "img/item-6.svg"}, {"id": 7, "name": "بطاطس سوري", "price": 60, "category": "سندوتشات فرنساوي", "description": "بطاطس سوري من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://images.deliveryhero.io/image/talabat/MenuItems/mmw_638533771144336423"}, {"id": 8, "name": "رغيف فرنساوي استربس", "price": 40, "category": "سندوتشات فرنساوي", "description": "رغيف فرنساوي استربس من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://cdn.orderbro.de/cdn-cgi/image/format=auto,fit=scale-down,quality=85,width=3840/upload/4426fb26-a69e-4c41-9533-251017737232.png"}, {"id": 9, "name": "سندوتش مصري كبدة فراخ", "price": 30, "category": "سندوتشات فرنساوي", "description": "سندوتش مصري كبدة فراخ من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://images.deliveryhero.io/image/talabat/Menuitems/سندوتش_كبده638269892090065991.jpg"}, {"id": 10, "name": "برجر محشي موتزاريلا", "price": 120, "category": "سندوتشات فرنساوي", "description": "برجر محشي موتزاريلا من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "img/item-10.svg"}, {"id": 11, "name": "كبيرة لحمة", "price": 370, "category": "صينية بشاميل", "description": "كبيرة لحمة من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://pharaohsbites.com/assets/img/menu-real/w/macarona-bechamel-480.webp"}, {"id": 12, "name": "كبيرة فراخ", "price": 300, "category": "صينية بشاميل", "description": "كبيرة فراخ من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://images.deliveryhero.io/image/talabat/MenuItems/مكرونه_بالفراخ_بصوص__637631713262713032.jpg"}, {"id": 13, "name": "وسط لحمة", "price": 200, "category": "صينية بشاميل", "description": "وسط لحمة من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://7chy.com/media/tenants/cmvcqv7o803tkcoxb65w8oos5/heB7suvP-G-w2WyY.webp"}, {"id": 14, "name": "وسط فراخ", "price": 180, "category": "صينية بشاميل", "description": "وسط فراخ من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://cdn.knd.ro/media/521/2864/1709/20317633/1/mac-cheese-american-style-macaroni-pasta-cheesy-sauce-selective-focus-2.jpg?w=1980"}, {"id": 15, "name": "طاجن بشاميل فراخ", "price": 70, "category": "صينية بشاميل", "description": "طاجن بشاميل فراخ من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://images.pexels.com/photos/38103947/pexels-photo-38103947/free-photo-of-baked-cheesy-pasta-with-fresh-parsley.jpeg?cs=tinysrgb&dpr=1&w=500"}, {"id": 16, "name": "طاجن بشاميل لحمة", "price": 80, "category": "صينية بشاميل", "description": "طاجن بشاميل لحمة من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://mesarasa.com/media/accc766c-90d2-4cd2-9b62-4942762aea5a?width=640&format=webp&quality=75&withoutEnlargement=true"}, {"id": 17, "name": "صينية بطاطس", "price": 160, "category": "صينية بشاميل", "description": "صينية بطاطس من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://cheftinaskitchen.com/wp-content/uploads/2026/02/0_0-1772211111277-768x960.jpeg.webp"}, {"id": 18, "name": "طاجن كبدة فراخ", "price": 55, "category": "الطواجن والمتبل", "description": "طاجن كبدة فراخ من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://www.socialhaiq.com/apaya/uploads/socialha_16673076584099.jpg"}, {"id": 19, "name": "كبدة فراخ بالموتزاريلا", "price": 70, "category": "الطواجن والمتبل", "description": "كبدة فراخ بالموتزاريلا من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://lafoy.menu/photo_s/foto-6186-0.jpg"}, {"id": 20, "name": "طاجن كبدة فراخ نص كيلو بالخلطة", "price": 210, "category": "الطواجن والمتبل", "description": "طاجن كبدة فراخ نص كيلو بالخلطة من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://images.deliveryhero.io/image/talabat/MenuItems/2432022_Talabat_Egypt_Man638336539271824670.jpg"}, {"id": 21, "name": "طاجن فراخ", "price": 60, "category": "الطواجن والمتبل", "description": "طاجن فراخ من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/21/Tajine_Moroccan.jpg/1280px-Tajine_Moroccan.jpg?utm_source=en.wikivoyage.org&utm_campaign=index&utm_content=thumbnail"}, {"id": 22, "name": "طاجن لحمة", "price": 60, "category": "الطواجن والمتبل", "description": "طاجن لحمة من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://www.mandela.cafe/_next/image?url=https%3A%2F%2Fgwndltcvnbitthlanusd.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fmenu-items%2Fproduct%2F1781980014713-84f1b2b7-5f39-466d-afa8-35ef1d87666b.webp&w=2048&q=75"}, {"id": 23, "name": "طاجن فراخ بالموتزاريلا", "price": 75, "category": "الطواجن والمتبل", "description": "طاجن فراخ بالموتزاريلا من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://images.deliveryhero.io/image/talabat/MenuItems/images638433624838695157.jpg"}, {"id": 24, "name": "طاجن لحمة بالموتزاريلا", "price": 75, "category": "الطواجن والمتبل", "description": "طاجن لحمة بالموتزاريلا من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://corebidgemarketservice.com/wp-content/uploads/2026/12/beef-lombardi-casserole.jpg"}, {"id": 25, "name": "طاجن سجق بالموتزاريلا", "price": 180, "category": "الطواجن والمتبل", "description": "طاجن سجق بالموتزاريلا من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://kaseytrenum.com/wp-content/uploads/2020/08/mozzarella-cheesy-sausage-casserole.jpg"}, {"id": 26, "name": "طاجن براني", "price": 180, "category": "الطواجن والمتبل", "description": "طاجن براني من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://elhadragroup.com/img/dish-roz-moammar-lahma.jpg"}, {"id": 27, "name": "بانيه متبل ومقلي", "price": 350, "category": "الطواجن والمتبل", "description": "بانيه متبل ومقلي من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://images.pexels.com/photos/35532748/pexels-photo-35532748.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500"}, {"id": 28, "name": "بانيه متبل بس", "price": 300, "category": "الطواجن والمتبل", "description": "بانيه متبل بس من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://supertasty.recipes/wp-content/uploads/2025/10/Slow-Cooker-Chicken-Parmesan-Process-8.jpg"}, {"id": 29, "name": "نص بانيه متبل ومقلي", "price": 190, "category": "الطواجن والمتبل", "description": "نص بانيه متبل ومقلي من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "img/item-29.svg"}, {"id": 30, "name": "شاورما متبل وجاهز", "price": 350, "category": "الطواجن والمتبل", "description": "شاورما متبل وجاهز من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://whollyhalal.ca/cdn/shop/files/wh-chicken-shawarma-strips-raw.png?v=1797962526&width=990"}, {"id": 31, "name": "شاورما متبل بس", "price": 300, "category": "الطواجن والمتبل", "description": "شاورما متبل بس من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://spiceupbites.com/wp-content/uploads/2026/12/chicken-shawarma-with-garlic-sauce-step1-572x1024.webp"}, {"id": 32, "name": "شاورما متبل ومستوي", "price": 215, "category": "الطواجن والمتبل", "description": "شاورما متبل ومستوي من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://images.pexels.com/photos/7703785/pexels-photo-7703785.jpeg?auto=compress&w=600"}, {"id": 33, "name": "فرخة كاملة ورز وسلطة", "price": 310, "category": "المشويات", "description": "فرخة كاملة ورز وسلطة من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://www.longbeachbreeze.com/wp-content/uploads/2026/06/pexels-dee-dave-60341237-8017998.jpg"}, {"id": 34, "name": "نص فرخة ورز وسلطة", "price": 170, "category": "المشويات", "description": "نص فرخة ورز وسلطة من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://images.deliveryhero.io/image/talabat/MenuItems/half_grilled_chicken_9638076710943370924.jpg"}, {"id": 35, "name": "ربع فرخة ورز وسلطة", "price": 130, "category": "المشويات", "description": "ربع فرخة ورز وسلطة من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://img.cdn4dd.com/p/fit=cover,width=1200,height=1200,format=auto,quality=90/media/photosV2/7a69e6ca-09f8-4cf0-89cd-81ce5f72cec5-retina-large.jpg"}, {"id": 36, "name": "طاجن لحمة بلدي بالبصل ورز وسلطة", "price": 225, "category": "المشويات", "description": "طاجن لحمة بلدي بالبصل ورز وسلطة من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://images.deliveryhero.io/image/talabat/Menuitems/611d4961f9954624b355986fb637848467259575302.jpg"}, {"id": 37, "name": "علبة بطاطس طبيخ", "price": 80, "category": "المشويات", "description": "علبة بطاطس طبيخ من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://talabat.dhmedia.io/image/global-menu-service/TB_AE/vendor/668548/product/2579590501/e2d4ee63-e419-40c3-adde-d611a9a457d9_enhanced.jpg"}, {"id": 38, "name": "كيلو لحمة بلدي ورز وسلطة", "price": 640, "category": "المشويات", "description": "كيلو لحمة بلدي ورز وسلطة من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://www.arise-app.com/images/dishes/es/bistec-de-res-con-arroz-y-ensalada-6rodbq.webp"}, {"id": 39, "name": "كيلو سمك مقلي ورز وسلطة", "price": 300, "category": "المشويات", "description": "كيلو سمك مقلي ورز وسلطة من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://images.pexels.com/photos/36627096/pexels-photo-36627096/free-photo-of-delicieux-filet-de-poulet-avec-riz-et-salade.jpeg?cs=tinysrgb&dpr=1&w=500"}, {"id": 40, "name": "كبدة بلدي ربع كيلو ورز وسلطة وطحينة", "price": 260, "category": "المشويات", "description": "كبدة بلدي ربع كيلو ورز وسلطة وطحينة من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://images.deliveryhero.io/image/hungerstation/menuitem/image_url_ref/91fe64f6d7645e894c54511d2008be77.jpg?width=1440&quality=75&webp=true"}, {"id": 41, "name": "كبدة بلدي نص كيلو ورز وسلطة وطحينة", "price": 360, "category": "المشويات", "description": "كبدة بلدي نص كيلو ورز وسلطة وطحينة من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://cn-geo1.uber.com/image-proc/resize/eats/format=webp/width=550/height=440/quality=70/srcb64=aHR0cHM6Ly90Yi1zdGF0aWMudWJlci5jb20vcHJvZC9pbWFnZS1wcm9jL3Byb2Nlc3NlZF9pbWFnZXMvNmRkYjc2NDM3NTcyNTZjZjcyY2NiZjVkNDk5ZjMxZTIvZDAzZTUyYjNjOGFmMTlkOGZhODIyMmUyM2VmZDljZmEuanBlZw=="}, {"id": 42, "name": "ربع لحمة بلدي ورز وسلطة", "price": 260, "category": "المشويات", "description": "ربع لحمة بلدي ورز وسلطة من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://www.arise-app.com/images/dishes/pt/prato-de-bife-com-arroz-e-salada-wo25zt.webp"}, {"id": 43, "name": "نص لحمة بلدي ورز وسلطة", "price": 380, "category": "المشويات", "description": "نص لحمة بلدي ورز وسلطة من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://assets.joinoko.com/client-sites/thai-korat-restaurant/84c566eb80a78ce792b434b2.jpg"}, {"id": 44, "name": "نص كفتة بلدي", "price": 320, "category": "المشويات", "description": "نص كفتة بلدي من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://images.pexels.com/photos/5191852/pexels-photo-5191852.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1"}, {"id": 45, "name": "ربع كفتة بلدي", "price": 240, "category": "المشويات", "description": "ربع كفتة بلدي من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://static.spotapps.co/spots/8c/0ba1f131d94f9782341914b33bbfd1/full"}, {"id": 46, "name": "كيلو كفتة بلدي", "price": 530, "category": "المشويات", "description": "كيلو كفتة بلدي من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://images.pexels.com/photos/37058644/pexels-photo-37058644/free-photo-of-saftige-grillede-kebaber-pa-utendors-grilling.jpeg?auto=compress&w=600"}, {"id": 47, "name": "شاورما فراخ", "price": 100, "category": "الكريبات", "description": "شاورما فراخ من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://images.pexels.com/photos/5779364/pexels-photo-5779364.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"}, {"id": 48, "name": "استربس", "price": 120, "category": "الكريبات", "description": "استربس من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://images.deliveryhero.io/image/talabat/MenuItems/strips_crepe638233055697674402.jpg"}, {"id": 49, "name": "بطاطس", "price": 70, "category": "الكريبات", "description": "بطاطس من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://images.deliveryhero.io/image/talabat/MenuItems/Crepe_House_Fries_Crepe_O638722933275102187.jpg"}, {"id": 50, "name": "كيك سادة", "price": 100, "category": "الحلويات", "description": "كيك سادة من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "img/item-50.svg"}, {"id": 51, "name": "كيك شوكولاتة", "price": 120, "category": "الحلويات", "description": "كيك شوكولاتة من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "img/item-51.svg"}, {"id": 52, "name": "رز باللبن", "price": 15, "category": "الحلويات", "description": "رز باللبن من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://www.healthymezze.com/_next/image?url=%2Fimages%2Frecipes%2Fhealthy-roz-bel-laban.webp&w=1536&q=75"}, {"id": 53, "name": "صينية كنافة", "price": 100, "category": "الحلويات", "description": "صينية كنافة من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/28/Modern_Kuwaiti_Kunafa_2.jpg/960px-Modern_Kuwaiti_Kunafa_2.jpg?_=20260415164627"}, {"id": 54, "name": "بطاطس", "price": 20, "category": "الإضافات", "description": "بطاطس من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://studyfinds.com/wp-content/uploads/2021/06/pexels-dzenina-lukac-1583884.jpg"}, {"id": 55, "name": "موتزاريلا", "price": 20, "category": "الإضافات", "description": "موتزاريلا من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://framerusercontent.com/images/2316knK0vdEJAiEtJ2lnmYLuSOM.jpg"}, {"id": 56, "name": "علبة سلطة", "price": 15, "category": "الإضافات", "description": "علبة سلطة من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "img/item-56.svg"}, {"id": 57, "name": "علبة طحينة", "price": 15, "category": "الإضافات", "description": "علبة طحينة من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://www.easyrecipechef.com/wp-content/uploads/2026/03/Tahini.webp"}, {"id": 58, "name": "قطعة البانيه", "price": 40, "category": "الإضافات", "description": "قطعة البانيه من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://res.cloudinary.com/zerocater/image/upload/f_webp,q_auto/v1778778059/xrjrkehpolfp8wtjtbnh.png"}, {"id": 59, "name": "طاجن رز بشعرية سادة", "price": 40, "category": "الإضافات", "description": "طاجن رز بشعرية سادة من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "img/item-59.svg"}, {"id": 60, "name": "سلطة تونة", "price": 290, "category": "سلطات", "description": "سلطة تونة من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://images.pexels.com/photos/6632288/pexels-photo-6632288.jpeg?auto=compress&cs=tinysrgb&w=600"}, {"id": 61, "name": "2 قطعة بانيه ورز وسلطة وعيش", "price": 180, "category": "الوجبات", "description": "2 قطعة بانيه ورز وسلطة وعيش من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "img/item-61.svg"}, {"id": 62, "name": "4 صوابع كفتة ورز وسلطة وطحينة", "price": 150, "category": "الوجبات", "description": "4 صوابع كفتة ورز وسلطة وطحينة من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://a.mktgcdn.com/p/XXuk1aDt6ic44giPBK2IgaXKj-wPNBqUUWyRI0Kw-AM/1000x1000.png"}, {"id": 63, "name": "ربع كبدة فراخ ورز وسلطة وعيش", "price": 130, "category": "الوجبات", "description": "ربع كبدة فراخ ورز وسلطة وعيش من مطبخ دودو، يتحضر طازة بعد الطلب.", "available": true, "tags": [], "img": "https://souschef.georgiadelivers.com/menu_images/item-4317-1.webp?v=1783923441"}];
const CATS=["سندوتشات فرنساوي","صينية بشاميل","الطواجن والمتبل","المشويات","الكريبات","الحلويات","سلطات","الإضافات","الوجبات"];
const FILTERS=[["popular","الأكثر طلبًا 🔥"],["new","جديد ✨"]];
const POPULAR=[1,4,6,10,15,21,33,47,61,62],NEW=[10,26,39,60],SPICY=[5,25,47];
DEFAULT_ITEMS.forEach(i=>{i.tags=[];if(POPULAR.includes(i.id))i.tags.push("popular");if(NEW.includes(i.id))i.tags.push("new");});
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store={get(k,d){try{const v=localStorage.getItem("dodo2_"+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem("dodo2_"+k,JSON.stringify(v));return true}catch(e){return false}},remove(k){try{localStorage.removeItem("dodo2_"+k)}catch(e){}}};
const DEF_SETTINGS={name:"مطبخ دودو",slogan:"أكل المطاعم من البيت",whatsapp:"01128453664",address:"سوهاج، الشرق، بحري مستشفى الجامعة عند مشتل زهور الوادي",open:14,close:23,prep:"30 لـ 45 دقيقة",offer:"",minOrder:0,zones:"الشرق عند كازالوفا:25\nمديرية الأمن:25\nمستشفى راشد:35\nأخميم:50\nالمجلس:50\nالزهراء:50\nاليوم الواحد:50\nشارع الجمهورية:45\nسيتي:50\nالشهيد:45\nالعارف:40\nالقيسارية:45\nالمحطة:40\nالثقافة:35\nالمخبز الآلي:40\nالحويتي:40",zonesVersion:2,ramadan:false,rOpen:16,rClose:2};
const storedSettings=store.get("settings",{});let settings=Object.assign({},DEF_SETTINGS,storedSettings);delete settings.cash;if(storedSettings.zonesVersion!==2){settings.zones=DEF_SETTINGS.zones;settings.zonesVersion=2;store.set("settings",settings)}if(/matbakh|dodo/i.test(settings.name||""))settings.name="مطبخ دودو";
/* أولوية صورة الصنف ثابتة ولا تتغير إلا برفع صريح حديث من الإدارة:
   الهوية بالاسم الطبيعي أولًا ثم الـid، لأن id القادم من sort_order قد لا يطابق الصنف.
   1) صورة مرفوعة من الإدارة بعد IMG_EPOCH فقط (customImgAt حديث)
   2) صورة الصنف الأصلية في DEFAULT_ITEMS بنفس الاسم ثم الـid
   3) صورة Supabase للأصناف الجديدة غير المعروفة فقط  4) اللوجو آخر بديل. */
const IMG_EPOCH=Date.parse("2026-12-30T14:10:00+02:00");
const normName=s=>String(s||"").trim().replace(/[\u064B-\u0652]/g,"").replace(/[إأآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/\s+/g," ");
const defaultByName=(name,cat)=>DEFAULT_ITEMS.find(x=>normName(x.name)===normName(name)&&(!cat||x.category===cat))||DEFAULT_ITEMS.find(x=>normName(x.name)===normName(name));
const defaultById=id=>DEFAULT_ITEMS.find(x=>x.id===id);
const freshCustom=(img,at)=>!!(img&&String(img).startsWith("data:")&&at&&Date.parse(at)>IMG_EPOCH);
/* ختم رفع الصورة بيتنقل مع image_url في المزامنة عشان العميل يعرف إنها صورة محمد المرفوعة
   مش صورة قديمة، ويتشال قبل العرض. من غير ختم حديث الصورة الأصلية تفضل ثابتة. */
const stampCustom=(img,at)=>freshCustom(img,at)?img+"#dodoCustomAt="+encodeURIComponent(at):img;
const parseStamped=img=>{const s=String(img||"");const m=s.match(/#dodoCustomAt=([^#]+)$/);return m?{img:s.slice(0,m.index),at:decodeURIComponent(m[1])}:{img:s,at:null}};
function canonicalImg(id,name,remoteImg,customImg,customImgAt,cat){
  if(freshCustom(customImg,customImgAt))return customImg;
  const d=defaultByName(name,cat)||defaultById(id);
  if(d)return d.img;
  if(remoteImg&&String(remoteImg).startsWith("data:"))return remoteImg;
  if(remoteImg&&/^https:\/\//.test(remoteImg))return remoteImg;
  return LOGO;
}
/* صورة العرض تُحسب لحظة الرسم دايمًا، مش من حالة items المخزنة:
   مصغرة الإدارة = صورة المينيو بالظبط مهما كان في localStorage أو Supabase. */
const itemImg=i=>canonicalImg(i.id,i.name,i.img,i.customImg?i.img:null,i.customImgAt,i.category);
/* بصمة الأصناف الظاهرة: لو المزامنة ما غيّرت حاجة ما نعيدش رسم الشبكة فما تومضش الصور */
const itemsSig=()=>items.map(i=>[i.id,i.name,i.price,i.category,i.available===false?0:1,(i.img||"").length,i.customImgAt||""].join("|")).join(";");
const hadCachedItems=!!store.get("items",null);let items=store.get("items",null)||JSON.parse(JSON.stringify(DEFAULT_ITEMS));
if(store.get("imgFixVersion","")!=="4"){items.forEach(i=>{if(!freshCustom(i.img,i.customImgAt)){i.customImg=false;delete i.customImgAt;const d=defaultByName(i.name)||defaultById(i.id);if(d)i.img=d.img}});store.set("imgFixVersion","4");store.set("items",items)}
items.forEach(i=>{const d=defaultByName(i.name,i.category);if(d)i.id=d.id;i.img=canonicalImg(i.id,i.name,i.img,i.customImg?i.img:null,i.customImgAt);i.customImg=freshCustom(i.img,i.customImgAt)});
const menuImagesVersion="2026-12-29-sections-v1";if(store.get("menuImagesVersion","")!==menuImagesVersion){items.forEach(i=>{const d=defaultByName(i.name);if(d){i.posX=d.posX;i.posY=d.posY}});store.set("menuImagesVersion",menuImagesVersion)}
const CAT_FIXES=[[/رز معمر/,"الطواجن والمتبل"],[/بطاطس طبيخ/,"الطواجن والمتبل"],[/سمك مقلي/,"الوجبات"]];
function fixCategories(list){(list||[]).forEach(i=>{if(i.category==="سندوتشات")i.category="سندوتشات فرنساوي"});(list||[]).forEach(i=>{if(i.category==="المشويات"){const f=CAT_FIXES.find(([rx])=>rx.test(i.name||""));if(f)i.category=f[1]}});return list}
fixCategories(items);

const OWNER_PHONES=["01122854073","01128453664"];
const normPhone=p=>{let d=String(p||"").replace(/\D/g,"");if(d.startsWith("0020"))d=d.slice(2);if(d.startsWith("20")&&d.length===12)d="0"+d.slice(2);return d};
const isOwnerPhone=p=>OWNER_PHONES.includes(normPhone(p));
const clearedCustomer=c=>({name:"",phone:"",address:"",zone:"",fulfil:c&&c.fulfil==="pickup"?"pickup":"delivery"});
const sanitizeCustomer=c=>{c=Object.assign({name:"",phone:"",address:"",zone:"",fulfil:"delivery"},c||{});return isOwnerPhone(c.phone)?clearedCustomer(c):c};
let cart=store.get("cart",[]),customer=clearedCustomer();store.remove("customer");
/* upgrade-v2:start — حماية السلة والطلب: تعقيم، منع تكرار، حالات موحدة */
const clampQty=q=>Math.max(1,Math.min(99,Math.floor(+q)||1));
const cartLineKey=l=>JSON.stringify([l.id,[...(l.extras||[])].map(Number).sort((a,b)=>a-b),String(l.note||"").trim(),l.spice==="حار"?"حار":"بارد"]);
function sanitizeCartLines(lines){
  if(!Array.isArray(lines))return[];
  const byKey=new Map();
  for(const raw of lines){
    if(!raw||typeof raw!=="object")continue;
    const it=items.find(i=>i.id===+raw.id);if(!it)continue;
    const extras=[...new Set((Array.isArray(raw.extras)?raw.extras:[]).map(Number))]
      .filter(x=>{const e=items.find(i=>i.id===x);return e&&e.category==="الإضافات"&&e.available!==false});
    const line={id:it.id,qty:clampQty(raw.qty),note:String(raw.note||"").trim().slice(0,200),
      extras,spice:["الحلويات","سلطات","الإضافات"].includes(it.category)?"بارد":(raw.spice==="حار"?"حار":"بارد")};
    line.key=cartLineKey(line);
    const prev=byKey.get(line.key);
    if(prev)prev.qty=clampQty(prev.qty+line.qty);else byKey.set(line.key,line);
  }
  return [...byKey.values()].slice(0,100); /* سقف سطور السلة ضد payload/DOM ضخم */
}
const ORDER_STATUSES=["جديد","تجهيز","جاهز","تم التسليم","ملغي"];
function normalizeStatus(s){
  const map={"استلمنا":"جديد","جديد":"جديد","pending":"جديد","بيتحضر":"تجهيز","تجهيز":"تجهيز","preparing":"تجهيز","confirmed":"تجهيز",
    "جاهز":"جاهز","ready":"جاهز","خرج للتوصيل":"جاهز","delivering":"جاهز","وصل":"تم التسليم","تم التسليم":"تم التسليم",
    "completed":"تم التسليم","اتلغى":"ملغي","ملغي":"ملغي","cancelled":"ملغي"};
  return map[String(s||"").trim()]||"جديد";
}
const isCancelledStatus=s=>normalizeStatus(s)==="ملغي";
function orderFingerprint(obj){const str=JSON.stringify(obj);let h=5381;for(let i=0;i<str.length;i++)h=((h<<5)+h+str.charCodeAt(i))>>>0;return h.toString(36)+":"+str.length}
function newUuid(){try{if(crypto.randomUUID)return crypto.randomUUID()}catch(e){}
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==="x"?r:(r&0x3|0x8)).toString(16)})}
let orderSubmitting=false;
function queuePendingOrder(payload){
  let q=store.get("pendingRemoteOrders",[]);if(!Array.isArray(q))q=[];
  if(payload.id)q=q.filter(p=>!p||p.id!==payload.id);
  q.push(payload);store.set("pendingRemoteOrders",q.slice(-20));
}
async function sendOrderPayload(payload){
  const rows=await sb("orders","POST",payload,"return=minimal");
  /* 409 = نفس UUID اتسجل قبل كده (الرد ضاع): الطلب موجود، ما يتكررش */
  if(rows===true||/\b409\b/.test(String(window.lastSbError||"")))return true;
  queuePendingOrder(payload);return false;
}
/* upgrade-v2:end */
cart=sanitizeCartLines(cart);

function saveCustomerDraft(){customer=sanitizeCustomer(customer);store.remove("customer")}
let phoneLookupDone="",registeredPhone="",registeredName="",autoFilledName="",returningSaved=false;
function renderReturningBanner(){const el=$("returningBanner");if(!el)return;const ph=($("coPhone")?.value||"").replace(/\D/g,"");el.hidden=false;
  const side=(pill,small)=>`<div class="coWelcomeSide"><span class="coPill">${pill}</span><small>${small}</small></div>`;
  const wrap=(title,body,pill,small)=>`<div class="coAvatar"><img src="${LOGO}" alt=""><i>✓</i></div><div class="coWelcomeTxt"><h3>${title}</h3><p>${body}</p></div>${side(pill,small)}`;
  if(isOwnerPhone(ph))el.innerHTML=wrap("أهلاً بيك 👋","اكتب بيانات الطلب","✓ طلبك في خطوة واحدة","♡ أكل المطاعم من البيت");
  else if(registeredPhone&&ph===registeredPhone&&registeredName)el.innerHTML=wrap("أهلاً بيك تاني يا "+esc(registeredName.split(" ")[0])+" 👋","اسمك ظهر من طلبك اللي فات، كمّل عنوانك واطلب على طول","✓ متسجل عندنا","♡ شكرًا لثقتك فينا");
  else if(registeredPhone&&ph===registeredPhone)el.innerHTML=wrap("رقمك متسجل عندنا ✅","كمّل بياناتك واطلب على طول","✓ متسجل عندنا","♡ شكرًا لثقتك فينا");
  else el.innerHTML=wrap("أهلاً بيك 👋","اكتب بياناتك مرة واحدة، وهتتحفظ لطلبك الجاي","✓ طلبك في خطوة واحدة","♡ أكل المطاعم من البيت");}
async function lookupCustomerByPhone(){const ph=normPhone($("coPhone")?.value||"");if(isOwnerPhone(ph)){registeredPhone="";registeredName="";phoneLookupDone="";renderReturningBanner();return}if(!/^01[0-9]{9}$/.test(ph)){if(registeredPhone){registeredPhone="";registeredName="";phoneLookupDone=""}if(autoFilledName&&$("coName")?.value===autoFilledName){$("coName").value="";customer.name="";autoFilledName=""}renderReturningBanner();return}if(phoneLookupDone===ph){renderReturningBanner();return}const nowL=Date.now();if(window.__phoneLookupAt&&nowL-window.__phoneLookupAt<600){clearTimeout(window.__phoneLookupTimer);window.__phoneLookupTimer=setTimeout(lookupCustomerByPhone,650);return}window.__phoneLookupAt=nowL;const lkN=+(sessionStorage.getItem("dodoPhoneLookups")||0);if(lkN>=5){renderReturningBanner();return}sessionStorage.setItem("dodoPhoneLookups",String(lkN+1));phoneLookupDone=ph;let foundName="";try{const rpc=await sb("rpc/customer_name_by_phone","POST",{p_phone:ph});if(typeof rpc==="string")foundName=rpc.trim();else if(Array.isArray(rpc)&&rpc[0])foundName=String(rpc[0].name||rpc[0].customer_name||"").trim();else if(rpc&&typeof rpc==="object")foundName=String(rpc.name||"").trim();}catch(e){}if(normPhone($("coPhone")?.value||"")!==ph)return;if(foundName&&!isOwnerPhone(ph)){registeredPhone=ph;registeredName=foundName;const nameEl=$("coName");if(nameEl){nameEl.value=foundName;customer.name=foundName;autoFilledName=foundName}}else{if(registeredPhone===ph){registeredPhone="";registeredName=""}if(autoFilledName&&$("coName")?.value===autoFilledName){$("coName").value="";customer.name="";autoFilledName=""}}renderReturningBanner();updateCheckoutSteps()}
function restoreZoneIdx(){const z=zonesList();const i=z.findIndex(x=>x.name===customer.zone);zoneIdx=i>=0?i:0;return zoneIdx}
let reviews=(store.get("reviews",[])||[]).filter(r=>r&&r.ok); /* العميل يرى المعتمدة فقط؛ المعلّقة تُحمَّل في admin.js بعد الدخول */
let visits=store.get("visits",0),orderSeq=store.get("orderSeq",0),orderSeqDate=store.get("orderSeqDate","");
const todayKey=()=>new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
function resetOrderSeqIfNewDay(){const today=todayKey();if(orderSeqDate!==today){orderSeq=0;orderSeqDate=today;store.set("orderSeq",orderSeq);store.set("orderSeqDate",orderSeqDate)}}
if(!store.get("orderDailyV1",false)){orderSeq=0;orderSeqDate=todayKey();store.set("orderSeq",orderSeq);store.set("orderSeqDate",orderSeqDate);store.set("orderDailyV1",true)}
resetOrderSeqIfNewDay();
const ALL_CAT="الكل";
let cat=ALL_CAT,filter="all",query="",limit=24,sortMode="default";
let saveAll=function(){
  store.set("settings",settings);
  store.set("items",items.map(i=>{const d=defaultByName(i.name)||defaultById(i.id);return Object.assign({},i,{img:(d&&i.img===d.img&&!freshCustom(i.img,i.customImgAt))?"":i.img})}));
  store.set("cart",cart);customer=sanitizeCustomer(customer);store.remove("customer");
  store.set("visits",visits);store.set("orderSeq",orderSeq);store.set("orderSeqDate",orderSeqDate);
};
const itemById=id=>items.find(i=>i.id===id);
const imgPos=i=>{const x=Math.min(100,Math.max(0,i.posX==null?50:+i.posX)),y=Math.min(100,Math.max(0,i.posY==null?50:+i.posY));return x+"% "+y+"%"};
const waNum=()=>"20"+String(settings.whatsapp).replace(/\D/g,"").replace(/^0/,"");
function toast(m){$("toastTxt").textContent=m;$("toast").style.display="flex";clearTimeout(toast.t);toast.t=setTimeout(()=>$("toast").style.display="none",2400)}
let sbAuthTokenProvider=null; /* admin.js يركّبه بعد الدخول فقط */
async function sb(table,method="GET",body,prefer){
  if(!SUPABASE_ANON_KEY)return null;
  if(sbAuthTokenProvider&&!(await sbAuthTokenProvider()))return null
  const authToken=(sbAuthTokenProvider&&sbAuthTokenProvider._token)||SUPABASE_ANON_KEY;
  const bodyStr=body?JSON.stringify(body):undefined;
  try{const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),method==="GET"?8000:45000);
    const r=await fetch(SUPABASE_URL+"/rest/v1/"+table,{method,signal:ctl.signal,
      headers:{apikey:SUPABASE_ANON_KEY,Authorization:"Bearer "+authToken,"Content-Type":"application/json",Prefer:prefer||"return=representation"},
      body:bodyStr});
    clearTimeout(t);if(!r.ok){window.lastSbError=method+" "+table.split("?")[0]+" "+r.status+" "+(await r.text()).slice(0,200);return null}const txt=await r.text();return txt?JSON.parse(txt):true;
  }catch(e){window.lastSbError=method+" "+table.split("?")[0]+" "+String(e&&e.message||e);return null}
}
async function sbLoad(){
  const [srows,rows]=await Promise.all([sb("settings?select=restaurant_name,whatsapp,phone,address,is_open,zones,offer,hours,opening_hours&id=eq.1&limit=1"),sb("menu_items?select=name,price,category,description,is_available,image_url,sort_order&order=sort_order.asc&limit=1000")]);
  if(Array.isArray(srows)&&srows[0]){const r=srows[0];if(r.restaurant_name)settings.name=/matbakh|dodo/i.test(r.restaurant_name)?"مطبخ دودو":r.restaurant_name;if(r.whatsapp)settings.whatsapp=r.whatsapp;else if(r.phone)settings.whatsapp=r.phone;if(r.address)settings.address=r.address;if(typeof r.is_open==="boolean")settings.sbOpen=r.is_open;
    if(typeof r.zones==="string"&&r.zones.trim()){settings.zones=r.zones;settings.zonesVersion=2}
    if(typeof r.offer==="string")settings.offer=r.offer;
    let hrs=null;try{hrs=typeof r.hours==="string"&&r.hours.trim()?JSON.parse(r.hours):(r.hours&&typeof r.hours==="object"?r.hours:null)}catch(e){hrs=null}
    if(hrs){if(Number.isFinite(+hrs.open))settings.open=+hrs.open;if(Number.isFinite(+hrs.close))settings.close=+hrs.close;if(typeof hrs.prep==="string"&&hrs.prep)settings.prep=hrs.prep;if(typeof hrs.ramadan==="boolean")settings.ramadan=hrs.ramadan;if(Number.isFinite(+hrs.rOpen))settings.rOpen=+hrs.rOpen;if(Number.isFinite(+hrs.rClose))settings.rClose=+hrs.rClose;if(Number.isFinite(+hrs.minOrder))settings.minOrder=+hrs.minOrder;if(typeof hrs.slogan==="string"&&hrs.slogan)settings.slogan=hrs.slogan;if(typeof hrs.occasion==="string"&&hrs.occasion){settings.occasion=hrs.occasion;store.set("occasionPreview",hrs.occasion)}if(Array.isArray(hrs.approvedReviews)){const pend=(typeof reviews!=="undefined"?reviews.filter(r=>r&&!r.ok):[]);reviews=[...hrs.approvedReviews.map(r=>({name:r.name,stars:r.stars,text:r.text,ok:true})),...pend];if(DODO_ADMIN_PAGE&&window.__dodoAdminUnlocked&&window.__dodoAdminUnlocked())store.set("reviews",reviews);if(typeof renderReviews==="function")renderReviews()}if(typeof applyOccasion==="function")applyOccasion();if(hrs.imgPos&&typeof hrs.imgPos==="object")Object.entries(hrs.imgPos).forEach(([id,v])=>{const i=itemById(+id);if(i&&Array.isArray(v)){i.posX=+v[0];i.posY=+v[1]}})}
    else if(typeof r.opening_hours==="string"){const m=r.opening_hours.match(/(\d{1,2})(?::\d{2})?\s*-\s*(\d{1,2})/);if(m){settings.open=+m[1];settings.close=+m[2]}}
    store.set("settings",settings);renderHero()}
  if(Array.isArray(rows)&&rows.length>=10){
    const oldPos=Object.fromEntries(items.map(i=>[i.id,[i.posX,i.posY]]));
    const oldCustom=Object.fromEntries(items.filter(i=>freshCustom(i.img,i.customImgAt)).map(i=>[normName(i.name),[i.img,i.customImgAt]]));
    const prevSig=itemsSig();items=rows.map((r,idx)=>{
      const byName=defaultByName(r.name,r.category);
      const id=byName?byName.id:((r.sort_order>=1&&r.sort_order<=999)?r.sort_order:1000+idx);
      const stamped=parseStamped(r.image_url);const defImg=(defaultByName(r.name,r.category)||{}).img||"";
      /* صورة data: في قاعدة البيانات مختلفة عن الأصلية = رفع صريح من محمد حتى لو من غير ختم (رفع قبل إصلاح الختم) */
      const remoteCustom=freshCustom(stamped.img,stamped.at)?[stamped.img,stamped.at]:(stamped.img&&stamped.img.startsWith("data:")&&stamped.img!==defImg?[stamped.img,new Date(IMG_EPOCH+1000).toISOString()]:null);
      const localPair=oldCustom[normName(r.name)]||null;
      const customPair=(remoteCustom&&(!localPair||Date.parse(remoteCustom[1])>=Date.parse(localPair[1])))?remoteCustom:localPair;
      const custom=customPair?customPair[0]:null;const customAt=customPair?customPair[1]:null;
      return {id,name:r.name,price:Math.max(0,+r.price||0),category:r.category,description:r.description||"",available:r.is_available!==false,
        tags:[...(POPULAR.includes(id)?["popular"]:[]),...(NEW.includes(id)?["new"]:[])],
        img:canonicalImg(id,r.name,stamped.img,custom,customAt,r.category),customImg:!!custom,customImgAt:customAt||undefined,
        posX:(oldPos[id]||[])[0],posY:(oldPos[id]||[])[1]};
    });
    fixCategories(items);
    items=[...new Map(items.map(i=>[i.id,i])).values()].sort((a,b)=>a.id-b.id);
    const sigChanged=itemsSig()!==prevSig;saveAll();if(sigChanged||!window.__gridDone){renderGrid();if(window.__dodoOnMenuLoaded)window.__dodoOnMenuLoaded()}if(window.__dodoCaptureBaseline)window.__dodoCaptureBaseline();
  }
}

let syncStatus=store.get("syncStatus","المزامنة مفتوحة — دوس «مزامنة الأصناف والإعدادات دلوقتي»");
function setSyncStatus(txt){syncStatus=txt;store.set("syncStatus",txt);document.querySelectorAll("[data-sync-status]").forEach(el=>el.textContent=txt);const st=document.getElementById("saveStatus");if(st)st.textContent=txt}if(/اترفضت|مقيدة/.test(syncStatus))syncStatus="المزامنة مفتوحة — دوس «مزامنة الأصناف والإعدادات دلوقتي»";
let swReg=null;
async function registerServiceWorker(){
  if(swReg)return swReg;
  if(!("serviceWorker" in navigator)||!(location.protocol==="https:"||location.hostname==="localhost"))return null;
  try{swReg=await navigator.serviceWorker.register("sw.js");return swReg}catch(e){return null}
}
let _retryOrdersBusy=false;
async function retryPendingOrders(){
  if(_retryOrdersBusy)return;_retryOrdersBusy=true;
  try{
  const q0=store.get("pendingRemoteOrders",[]);if(!Array.isArray(q0)||!q0.length)return;
  const seen=new Set(),q=q0.filter(p=>{if(!p)return false;if(p.id){if(seen.has(p.id))return false;seen.add(p.id)}return true});
  const left=[];
  for(const payload of q){
    const rows=await sb("orders","POST",payload,"return=minimal");
    if(rows!==true&&!/\b409\b/.test(String(window.lastSbError||"")))left.push(payload);
  }
  const cur=store.get("pendingRemoteOrders",[]),seenIds=new Set(q.map(x=>x&&x.id).filter(Boolean));
  const added=Array.isArray(cur)?cur.filter(x=>x&&(!x.id||!seenIds.has(x.id))):[];
  store.set("pendingRemoteOrders",left.concat(added).slice(-20));
  }finally{_retryOrdersBusy=false}
}
function isOpenNow(){const{o,c}=hours();const h=new Date().getHours();return c>o?(h>=o&&h<c):(h>=o||h<c)}
function hours(){return settings.ramadan?{o:+settings.rOpen,c:+settings.rClose}:{o:+settings.open,c:+settings.close}}
function isOpen(){const h=new Date().getHours(),{o,c}=hours();return c>o?(h>=o&&h<c):(h>=o||h<c)}
function fmtHour(h){h=((h%24)+24)%24;if(h===0)return"12 بالليل";if(h<12)return h+" الصبح";if(h===12)return"12 ظهرًا";if(h<18)return(h-12)+" ظهرًا";return(h-12)+" بالليل"}

/* occasion:start */
const OCCASIONS={
 "ramadan":{title:"رمضان كريم 🌙",msg:"كل سنة وانتوا طيبين، ربنا يتقبل منا ومنكم صالح الأعمال"},
 "eid-fitr":{title:"عيد فطر مبارك 🎉",msg:"كل سنة وانتوا طيبين، عيدكم مبارك"},
 "eid-adha":{title:"عيد أضحى مبارك 🐑",msg:"كل سنة وانتوا طيبين، تقبل الله منا ومنكم"},
 "arafah":{title:"يوم عرفة 🤲",msg:"تقبل الله منا ومنكم، لا تنسونا من دعائكم"},
 "dhul-hijjah":{title:"العشر الأوائل من ذي الحجة 🌙",msg:"أيام مباركة، تقبل الله منا ومنكم صالح الأعمال"},
 "hijri-new":{title:"عام هجري جديد 🌙",msg:"كل سنة وانتوا طيبين، سنة سعيدة عليكم"},
 "ashura":{title:"يوم عاشوراء 🌿",msg:"تقبل الله منا ومنكم صالح الأعمال"},
 "mawlid":{title:"المولد النبوي الشريف ﷺ",msg:"صلوا على أشرف الخلق، كل سنة وانتوا طيبين"},
 "isra":{title:"الإسراء والمعراج 🌙",msg:"كل سنة وانتوا طيبين، صلوا على النبي ﷺ"},
 "shaban":{title:"ليلة النصف من شعبان 🌙",msg:"كل سنة وانتوا طيبين، ربنا يبلغنا رمضان"},
 "chr-christmas":{title:"عيد ميلاد مجيد ⭐",msg:"كل سنة وانتوا طيبين، أيامكم فرحة وسلام"},
 "chr-epiphany":{title:"عيد الغطاس المجيد 🕊️",msg:"كل سنة وانتوا طيبين، أيامكم فرحة وسلام"},
 "chr-palm":{title:"أحد الشعانين 🌿",msg:"كل سنة وانتوا طيبين، أيامكم فرحة وسلام"},
 "chr-easter":{title:"عيد قيامة مجيد 🕊️",msg:"كل سنة وانتوا طيبين، أيامكم فرحة وسلام"}
};
const HIJRI_MONTHS=["محرم","صفر","ربيع الأول","ربيع الآخر","جمادى الأولى","جمادى الآخرة","رجب","شعبان","رمضان","شوال","ذو القعدة","ذو الحجة"];
function hijriParts(date){
  try{
    const parts=new Intl.DateTimeFormat("en-u-ca-islamic",{timeZone:"Africa/Cairo",day:"numeric",month:"numeric",year:"numeric"}).formatToParts(date||new Date());
    const get=t=>{const x=parts.find(p=>p.type===t);return x?parseInt(x.value,10):NaN};
    const d=get("day"),m=get("month"),y=get("year");
    return (d>=1&&m>=1&&m<=12&&y>0)?{day:d,month:m,year:y}:null;
  }catch(e){return null}
}
function occasionForHijri(h){
  if(!h)return null;
  const d=h.day,m=h.month;
  if(m===9)return "ramadan";
  if(m===10&&d<=3)return "eid-fitr";
  if(m===12&&d===9)return "arafah";
  if(m===12&&d>=10&&d<=13)return "eid-adha";
  if(m===12&&d<=8)return "dhul-hijjah";
  if(m===1&&d===1)return "hijri-new";
  if(m===1&&(d===9||d===10))return "ashura";
  if(m===3&&d===12)return "mawlid";
  if(m===7&&d===27)return "isra";
  if(m===8&&d===15)return "shaban";
  return null;
}
function cairoParts(date){
  try{
    const parts=new Intl.DateTimeFormat("en",{timeZone:"Africa/Cairo",day:"numeric",month:"numeric",year:"numeric"}).formatToParts(date||new Date());
    const get=t=>{const x=parts.find(p=>p.type===t);return x?parseInt(x.value,10):NaN};
    const d=get("day"),m=get("month"),y=get("year");
    return (d>=1&&m>=1&&m<=12&&y>0)?{day:d,month:m,year:y}:null;
  }catch(e){return null}
}
function orthodoxEaster(year){ /* Julian computus, +13 days Gregorian (1900-2099) */
  const a=year%4,b=year%7,c=year%19,d=(19*c+15)%30,e=(2*a+4*b-d+34)%7;
  const month=Math.floor((d+e+114)/31),day=((d+e+114)%31)+1;
  const dt=new Date(Date.UTC(year,month-1,day+13));
  return {year:dt.getUTCFullYear(),month:dt.getUTCMonth()+1,day:dt.getUTCDate()};
}
function dayDiff(a,b){return Math.round((Date.UTC(a.year,a.month-1,a.day)-Date.UTC(b.year,b.month-1,b.day))/86400000)}
function shiftDay(p,n){const dt=new Date(Date.UTC(p.year,p.month-1,p.day+n));return{year:dt.getUTCFullYear(),month:dt.getUTCMonth()+1,day:dt.getUTCDate()}}
function christianOccasionFor(p){ /* each occasion shows max 2 days: the day and the next */
  if(!p)return null;
  const within2=target=>{const x=dayDiff(p,target);return x===0||x===1};
  for(const y of [p.year-1,p.year]){
    if(within2({year:y,month:1,day:7}))return "chr-christmas";
    if(within2({year:y,month:1,day:19}))return "chr-epiphany";
    const easter=orthodoxEaster(y);
    if(within2(shiftDay(easter,-7)))return "chr-palm";
    if(within2(easter))return "chr-easter";
  }
  return null;
}
/* occasion:end */
function currentOccasionKey(){
  const preview=(typeof settings!=="undefined"&&settings.occasion)||store.get("occasionPreview","auto");
  if(preview==="none")return null;
  if(preview&&preview!=="auto"&&OCCASIONS[preview])return preview;
  return christianOccasionFor(cairoParts())||occasionForHijri(hijriParts());
}

/* Ramadan iftar/suhoor countdown (approx solar calc for Sohag) */
let ramTimer=null;
function sunEvent(date,zenith,isSunset){
  const rad=Math.PI/180,lat=26.56,lng=31.69;
  const start=new Date(date.getFullYear(),0,0),doy=Math.floor((date-start)/864e5);
  const lngHour=lng/15,t=doy+(((isSunset?18:6)-lngHour)/24);
  const M=(0.9856*t)-3.289;
  let L=M+(1.916*Math.sin(M*rad))+(0.020*Math.sin(2*M*rad))+282.634;L=((L%360)+360)%360;
  let RA=Math.atan(0.91764*Math.tan(L*rad))/rad;RA=((RA%360)+360)%360;RA+=Math.floor(L/90)*90-Math.floor(RA/90)*90;RA/=15;
  const sinDec=0.39782*Math.sin(L*rad),cosDec=Math.cos(Math.asin(sinDec));
  const cosH=(Math.cos(zenith*rad)-(sinDec*Math.sin(lat*rad)))/(cosDec*Math.cos(lat*rad));
  if(cosH>1||cosH<-1)return null;
  let H=isSunset?Math.acos(cosH)/rad:360-Math.acos(cosH)/rad;H/=15;
  const T=H+RA-(0.06571*t)-6.622,UT=((T-lngHour)%24+24)%24;
  const out=new Date(date.getFullYear(),date.getMonth(),date.getDate());
  out.setMinutes(Math.round((UT+2)*60)); /* Egypt UTC+2 */
  return out;
}
function ramCountdownHtml(){
  const now=new Date(),maghrib=sunEvent(now,90.833,true),fajr=sunEvent(now,108,false);
  let target,label;
  if(fajr&&now<fajr){target=fajr;label="⏳ باقي على أذان الفجر ونهاية السحور"}
  else if(maghrib&&now<maghrib){target=maghrib;label="🌅 باقي على أذان المغرب والإفطار"}
  else{const tmr=new Date(now);tmr.setDate(tmr.getDate()+1);target=sunEvent(tmr,108,false);label="🌙 صومًا مقبولًا وإفطارًا شهيًا — باقي على السحور"}
  if(!target)return"";
  let diff=Math.max(0,target-now),h=Math.floor(diff/36e5),m=Math.floor(diff%36e5/6e4),sec=Math.floor(diff%6e4/1e3);
  const pad=n=>String(n).padStart(2,"0");
  return '<div style="font-weight:800;margin-top:10px">'+label+'</div><div class="ram-count"><b>'+pad(h)+'<span>ساعة</span></b><b>'+pad(m)+'<span>دقيقة</span></b><b>'+pad(sec)+'<span>ثانية</span></b></div><small>المواعيد تقريبية حسب موقع سوهاج، تأكد من أذان منطقتك</small>';
}
function ramBannerHtml(extra){
  const h=hijriParts(),day=(h&&h.month===9)?h.day:null;
  const prog=day?'<div class="ram-prog"><i style="width:'+Math.round(day/30*100)+'%"></i></div><small>ليلة '+day+' من رمضان 🌙</small>':"";
  return '<div class="banner ramadan"><div class="ram-title">'+esc(OCCASIONS.ramadan.title)+'</div><small>'+esc(OCCASIONS.ramadan.msg+extra)+'</small><div id="ramCount">'+ramCountdownHtml()+'</div>'+prog+'</div>';
}
function applyOccasion(){
  const key=currentOccasionKey(),box=$("occasionBanner");
  if(key&&OCCASIONS[key]){
    document.body.dataset.occasion=key;
    const h=hijriParts();
    let extra="";
    if(key==="ramadan"&&h&&h.day>=21)extra=" — العشر الأواخر، ليلة القدر خير من ألف شهر";
    if(box)box.innerHTML=(key==="ramadan")?ramBannerHtml(extra):'<div class="banner occasion">'+esc(OCCASIONS[key].title)+'<small>'+esc(OCCASIONS[key].msg+extra)+'</small></div>';
    clearInterval(ramTimer);
    if(key==="ramadan")ramTimer=setInterval(()=>{const c=$("ramCount");if(c)c.innerHTML=ramCountdownHtml()},1000);
  }else{
    delete document.body.dataset.occasion;clearInterval(ramTimer);
    if(box)box.innerHTML="";
  }
}
function renderHero(){
  if(/matbakh|dodo/i.test(settings.name||""))settings.name="مطبخ دودو";
  const open=isOpen(),{o,c}=hours();
  $("hName").textContent=settings.name;$("heroName").textContent=settings.name;
  $("hSlogan").textContent=settings.slogan;$("heroSlogan").textContent=settings.slogan;
  $("fName").textContent=settings.name+" — "+settings.slogan;$("fAddr").textContent=settings.address;
  document.title=settings.name+" | "+settings.slogan;
  $("waFloat").href="https://wa.me/"+waNum();
  $("btnCall").href="tel:+20"+String(settings.whatsapp).replace(/\D/g,"").replace(/^0/,"");
  $("heroPills").innerHTML=
    `<span class="pill"><span class="dot ${open?"on":""}"></span>${open?"مفتوح دلوقتي، اطلب براحتك":"مقفول دلوقتي، بنفتح "+fmtHour(o)}</span>`+
    `<span class="pill">🕐 يوميًا من ${fmtHour(o)} لـ ${fmtHour(c)}</span>`+
    (DODO_ADMIN_PAGE?`<span class="pill">⏱ التجهيز ${esc(settings.prep)}</span>`:"")+
    `<span class="pill">🛵 توصيل كل أماكن سوهاج والمحافظة</span>`;
  $("closedBanner").innerHTML=open?"":`<div class="banner closed">المطبخ مقفول دلوقتي، بنفتح يوميًا الساعة ${fmtHour(o)}. اتصفح المنيو وجهّز طلبك، وهنأكد معاك أول ما نفتح.</div>`;
  $("offerBanner").innerHTML=(DODO_ADMIN_PAGE&&settings.offer)?(()=>{const m=String(settings.offer).match(/(\d+(?:\.\d+)?)\s*(%|٪)/);const d=m?`<span class="discount-badge">خصم ${esc(m[1])}%</span>`:(/خصم/.test(settings.offer)?`<span class="discount-badge">خصم</span>`:"");return `<div class="banner offer">${d}🎁 ${esc(settings.offer)}</div>`})():"";
}
const searchCache=new WeakMap();
function normSearch(s){return String(s||"").toLowerCase().replace(/[\u064B-\u0652\u0640]/g,"").replace(/[إأآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/ؤ/g,"و").replace(/ئ/g,"ي").replace(/ء/g,"").replace(/[^\p{L}\p{N}\s]/gu," ").split(/\s+/).filter(Boolean).map(w=>{const m=w.match(/^(?:وال|بال|فال|كال|لل|ال)(.+)$/);let r=m&&m[1].length>=3?m[1]:w;if(r.length>3&&r.endsWith("ه"))r=r.slice(0,-1);return r}).join(" ")}
function itemSearchText(i){let t=searchCache.get(i);if(t===undefined){t=normSearch(i.name+" "+i.category+" "+(i.description||""));searchCache.set(i,t)}return t}
function visibleItems(){
  const words=normSearch(query).split(" ").filter(Boolean);
  if(cat!==ALL_CAT&&!CATS.includes(cat))cat=ALL_CAT;
  const list=items.filter(i=>(words.length?words.every(w=>itemSearchText(i).includes(w)):(cat===ALL_CAT||i.category===cat))&&(filter==="all"||i.tags.includes(filter)));
  if(sortMode==="price-asc")list.sort((a,b)=>a.price-b.price);
  else if(sortMode==="price-desc")list.sort((a,b)=>b.price-a.price);
  return list;
}
function cartQty(id){return cart.filter(l=>l.id===id).reduce((s,l)=>s+l.qty,0)}
const CAT_ICONS={"سندوتشات فرنساوي":"🥖","صينية بشاميل":"🍝","الطواجن والمتبل":"🍲","المشويات":"🍢","الكريبات":"🌯","الحلويات":"🍰","سلطات":"🥗","الإضافات":"➕","الوجبات":"🍱"};
function renderCats(scrollActive=false){
   $("cats").innerHTML=[ALL_CAT,...CATS].map(c=>`<button class="chip ${c===cat?"on":""}" data-cat="${esc(c)}" aria-pressed="${c===cat}"><span class="catIc" aria-hidden="true">${CAT_ICONS[c]||"🍽️"}</span>${esc(c)}</button>`).join("");
  $("filters").innerHTML=FILTERS.map(([k,l])=>`<button class="chip filter ${k===filter?"on":""}" data-filter="${k}" aria-pressed="${k===filter}">${l}</button>`).join("");
  document.querySelectorAll("[data-cat]").forEach(b=>b.onclick=()=>{cat=b.dataset.cat;query="";const si=$("search");if(si)si.value="";const sc=$("searchClear");if(sc)sc.classList.remove("show");limit=24;renderCats(true);renderGrid();const menuEl=$("menu");if(menuEl&&window.scrollY>menuEl.offsetTop+40)menuEl.scrollIntoView({behavior:"smooth",block:"start"})});
  document.querySelectorAll("[data-filter]").forEach(b=>b.onclick=()=>{filter=filter===b.dataset.filter?"all":b.dataset.filter;limit=24;renderCats();renderGrid()});
  if(scrollActive){const active=document.querySelector("[data-cat].on");if(active)active.scrollIntoView({behavior:"smooth",block:"nearest",inline:"center"})}
}
function tagHtml(i){let h="";if(i.tags.includes("popular"))h+='<span class="tag tag-popular">🔥 الأكثر طلبًا</span>';if(i.tags.includes("new"))h+='<span class="tag tag-new">✨ جديد</span>';if(canSpice(i))h+='<span class="tag tag-hot">🌶️ حار متاح</span>';return h}
const cardSpice={};
const NO_SPICE_CATS=["الحلويات","سلطات","الإضافات"];
const canSpice=i=>!!i&&!NO_SPICE_CATS.includes(i.category);
function imgFallback(el){
  const id=+el.dataset.imgId||0,d=defaultById(id);
  if(d&&el.dataset.retried!=="1"&&!el.src.startsWith("data:")){el.dataset.retried="1";el.src=d.img;return}
  el.onerror=null;el.src=LOGO;
}
function setCardSpice(id,v,btn){cardSpice[id]=v;const seg=btn&&btn.closest('.spiceSeg');if(!seg)return;seg.querySelectorAll('button').forEach((b,i)=>{const on=(i===1)===(v==='حار');b.className=on?(i===1?'on hot':'on'):'';b.setAttribute('aria-pressed',on)})}
function spiceSeg(id,cur,dis){return `<div class="spiceLbl">عايزه سبايسي؟</div><div class="spiceSeg" role="group" aria-label="عايزه سبايسي؟"><button type="button" ${dis?"disabled":""} class="${cur!=="حار"?"on":""}" aria-pressed="${cur!=="حار"}" onclick="setCardSpice(${id},'بارد',this)">من غير شطة</button><button type="button" ${dis?"disabled":""} class="${cur==="حار"?"on hot":""}" aria-pressed="${cur==="حار"}" onclick="setCardSpice(${id},'حار',this)">حراق 🌶️</button></div>`}
function addControl(i,un){const q=cartQty(i.id);if(!q)return `<button class="addbtn" ${un?"disabled":""} onclick="addToCart(${i.id},[],'',1,cardSpice[${i.id}]||'بارد')">${un?"غير متوفر":"أضف +"}</button>`;return `<div class="addstep" role="group" aria-label="الكمية في السلة"><button type="button" class="stepbtn" aria-label="نقص" onclick="stepQty(${i.id},-1)">−</button><b>${q} في السلة</b><button type="button" class="stepbtn" aria-label="زوّد" ${un?"disabled":""} onclick="stepQty(${i.id},1)">+</button></div>`}
function renderGrid(){window.__gridDone=true;
  const list=visibleItems(),show=list.slice(0,limit);
  const sh=$("sectionHead");if(sh)sh.innerHTML=`<h2>${esc(query?`نتائج البحث عن «${query}»`:cat)}</h2><span>${list.length} صنف</span>`;
  $("grid").innerHTML=show.map(i=>{const un=i.available===false;return `<article class="card${un?" unavailable":""}"${un?' aria-disabled="true"':""}>
    <div class="ph" onclick="openItem(${i.id})"><img src="${esc(itemImg(i))}" data-img-id="${i.id}" alt="${esc(i.name)}" style="object-position:${imgPos(i)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" width="520" height="390" onerror="imgFallback(this)"><span class="badges">${tagHtml(i)}</span>${un?'<span class="unavail">غير متوفر</span>':""}</div>
    <div class="bd"><span class="cat">${esc(i.category)}</span><h3>${esc(i.name)}</h3>
    <div class="price">${i.price} جنيه</div>
    ${canSpice(i)?spiceSeg(i.id,cardSpice[i.id]||"بارد",un):""}
    ${addControl(i,un)}</div></article>`}).join("");
  $("grid").setAttribute("aria-busy","false");
  $("empty").style.display=list.length?"none":"block";
  if(!list.length)$("emptyMsg").textContent=query?`مش لاقي «${query}»، جرّب كلمة تانية.`:"مفيش أصناف ظاهرة هنا دلوقتي.";
  $("btnMore").style.display=list.length>limit?"block":"none";
  renderCartBar();
}
$("btnMore").onclick=e=>{const b=e.currentTarget;b.disabled=true;b.textContent="جاري التحميل…";$("grid").setAttribute("aria-busy","true");setTimeout(()=>{limit=Math.min(240,limit+24);renderGrid();b.disabled=false;b.textContent="عرض المزيد"},120)};
const searchInput=$("search"),searchClear=$("searchClear");
function syncSearchClear(){searchClear.classList.toggle("show",!!searchInput.value)}
function clearSearch(focus=false){searchInput.value="";query="";limit=24;syncSearchClear();renderGrid();if(focus)searchInput.focus()}
function resetMenuFilters(){cat=ALL_CAT;filter="all";sortMode="default";const ss=$("sortSel");if(ss)ss.value="default";searchInput.value="";query="";limit=24;syncSearchClear();renderCats(true);renderGrid()}
let searchTimer=null;
searchInput.addEventListener("input",e=>{syncSearchClear();query=e.target.value.trim();limit=24;
  clearTimeout(searchTimer);searchTimer=setTimeout(renderGrid,110);
  if(query.length>=2&&Date.now()-lastSearchBump>4000){lastSearchBump=Date.now();bumpEvent("search")}});
searchClear.onclick=()=>clearSearch(true);syncSearchClear();
const sortSel=$("sortSel");if(sortSel)sortSel.addEventListener("change",e=>{sortMode=e.target.value;limit=24;renderGrid()});
function lineTotal(l){const i=itemById(l.id);if(!i)return 0;let t=i.price*l.qty;(l.extras||[]).forEach(x=>{const e=itemById(x);if(e)t+=e.price*l.qty});return t}
function cartCount(){return cart.reduce((s,l)=>s+l.qty,0)}
function cartSubtotal(){return cart.reduce((s,l)=>s+lineTotal(l),0)}
function renderCartBar(){const n=cartCount();$("cartBadge").textContent=n;const bar=$("cartBar");bar.classList.toggle("show",n>0);bar.setAttribute("aria-hidden",n>0?"false":"true");document.body.classList.toggle("cart-open",n>0);$("cartBarTxt").innerHTML="<small>"+(n===1?"صنف واحد في السلة":n===2?"صنفين في السلة":n+" أصناف في السلة")+"</small><b>الإجمالي "+cartSubtotal()+" جنيه</b>"}
function clearCart(){cart=[];store.set("cart",[]);saveAll();renderGrid();renderCartBar()}
function addToCart(id,extras=[],note="",qty=1,spice="بارد"){
  const it=itemById(id);if(!it||it.available===false){toast("الصنف ده غير متوفر دلوقتي");return}
  if(!canSpice(it))spice="بارد";
  extras=[...new Set((extras||[]).map(Number))].filter(x=>{const e=itemById(x);return e&&e.category==="الإضافات"&&e.available!==false});
  note=String(note||"").trim().slice(0,200);qty=clampQty(qty);
  const key=cartLineKey({id,extras,note,spice});
  const found=cart.find(l=>l.key===key);
  if(found)found.qty=clampQty(found.qty+qty);else cart.push({key,id,qty,note,extras,spice});
  saveAll();renderGrid();bumpEvent("addCart");toast("اتضاف للسلة ✅");
}
function stepQty(id,d){
  if(d>0){addToCart(id,[],"",1,cardSpice[id]||"بارد");return}
  for(let k=cart.length-1;k>=0;k--){if(cart[k].id===id){cart[k].qty--;if(cart[k].qty<=0)cart.splice(k,1);break}}
  saveAll();renderGrid();
}
function openSheet(html,keepScroll){const sh=$("sheet"),st=keepScroll?sh.scrollTop:0;sh.innerHTML=html;$("overlay").classList.add("open");sh.scrollTop=st}
function closeSheet(){
  if(DODO_ADMIN_PAGE&&window.__dodoAdminUnlocked&&window.__dodoAdminUnlocked()){
    if($("admTabs"))return; /* لوحة الإدارة نفسها لا تُقفل بـ Escape/الضغط بره */
    if(window.__dodoRenderAdmin){window.__dodoRenderAdmin();return}
  }
  $("overlay").classList.remove("open")}
$("overlay").addEventListener("click",e=>{if(e.target.id==="overlay")closeSheet()});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeSheet()});
const xBtn='<button class="x" onclick="closeSheet()" aria-label="قفل">✕</button>';
let detailQty=1,detailSpice="بارد",detailItemId=null;
function setDetailSpice(v){detailSpice=v;if(detailItemId!=null){cardSpice[detailItemId]=v;renderGrid()}const c=document.getElementById("dSpiceCold"),h=document.getElementById("dSpiceHot");if(c){c.className=v!=="حار"?"on":"";c.setAttribute("aria-pressed",v!=="حار")}if(h){h.className=v==="حار"?"on hot":"";h.setAttribute("aria-pressed",v==="حار")}}
function openItem(id){
  const i=itemById(id);if(!i)return;const un=i.available===false;detailQty=1;detailItemId=id;detailSpice=cardSpice[id]||"بارد";
  const extras=items.filter(x=>x.category==="الإضافات"&&x.available!==false);
  openSheet(`${xBtn}<div class="bigWrap${un?" unavailable":""}"><img class="bigimg" src="${esc(itemImg(i))}" data-img-id="${i.id}" alt="${esc(i.name)}" style="object-position:${imgPos(i)}" referrerpolicy="no-referrer" onerror="imgFallback(this)">${un?'<span class="unavail">غير متوفر</span>':""}</div>
    <h2>${esc(i.name)}</h2><div class="sub">${esc(i.category)} ${tagHtml(i)}</div>
    <p style="margin:0">${esc(i.description||"")}</p>
    <div style="font-weight:800;color:var(--green);font-size:19px;margin-top:8px">${i.price} جنيه</div>
    <label class="f">إضافات</label>
    ${extras.map(e=>`<label class="chk"><input type="checkbox" class="extraChk" value="${e.id}" ${un?"disabled":""} onchange="updateDetailBtn()"> ${esc(e.name)}<span class="p">+${e.price}</span></label>`).join("")}
    ${canSpice(i)?`<label class="f">عايزه سبايسي؟</label><div class="spiceSeg" style="max-width:320px"><button type="button" id="dSpiceCold" ${un?"disabled":""} class="${cardSpice[id]!=="حار"?"on":""}" onclick="setDetailSpice('بارد')">من غير شطة</button><button type="button" id="dSpiceHot" ${un?"disabled":""} class="${cardSpice[id]==="حار"?"on hot":""}" onclick="setDetailSpice('حار')">حراق 🌶️</button></div>`:""}<label class="f">ملاحظة على الصنف</label>
    <input class="inp" id="detailNote" ${un?"disabled":""} placeholder="مثال: من غير شطة، صوص زيادة...">
    <div class="qtyrow" style="margin-top:14px"><button class="qbtn" ${un?"disabled":""} onclick="detailQty=Math.max(1,detailQty-1);document.getElementById('dq').textContent=detailQty;updateDetailBtn()">−</button><b id="dq">1</b><button class="qbtn" ${un?"disabled":""} onclick="detailQty=Math.min(99,detailQty+1);document.getElementById('dq').textContent=detailQty;updateDetailBtn()">+</button></div>
    <button class="btn green full" id="detailAddBtn" ${un?"disabled":""} onclick="confirmDetail(${i.id})">${un?"غير متوفر":"أضف للسلة — "+i.price+" جنيه"}</button>`);
}
function updateDetailBtn(){const b=$("detailAddBtn"),i=itemById(detailItemId);if(!b||!i)return;let t=i.price;document.querySelectorAll(".extraChk:checked").forEach(c=>{const e=itemById(+c.value);if(e)t+=e.price});b.textContent="أضف للسلة — "+(t*detailQty)+" جنيه"}
function confirmDetail(id){
  const it=itemById(id);if(!it||it.available===false){toast("الصنف ده غير متوفر دلوقتي");return}
  const extras=[...document.querySelectorAll(".extraChk:checked")].map(c=>+c.value);
  addToCart(id,extras,$("detailNote").value.trim(),detailQty,detailSpice);closeSheet();
}
let fulfil=customer.fulfil==="pickup"?"pickup":"delivery";
let zoneIdx=0;
function zonesList(){const z=String(settings.zones||"").split("\n").map(s=>s.trim()).filter(Boolean).map(s=>{const[a,...rest]=s.split(":");const fee=parseFloat(String(rest.join(":")).replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[^0-9.]/g,""));return{name:(a||"").trim(),fee:Number.isFinite(fee)?Math.max(0,fee):0}}).filter(z=>z.name);z.push({name:"مكان آخر / مش موجود في القائمة",fee:0,other:true});return z}
function selectedZone(){const zones=zonesList();return fulfil==="delivery"&&zones.length?zones[Math.min(zoneIdx,zones.length-1)]:null}
function openZonePicker(){const z=zonesList();const d=document.createElement("div");d.className="zoneSheet";d.id="zoneSheet";d.innerHTML=`<div class="zoneCard"><div class="zoneHead"><span>اختار منطقة التوصيل</span><button class="zoneCheck" onclick="closeZonePicker()" aria-label="إغلاق">✕</button></div><input class="zoneSearch" placeholder="دوّر على منطقتك…" oninput="filterZones(this.value)"><div class="zoneList" id="zoneList">${z.map((x,i)=>`<button class="zoneRow ${i===zoneIdx?"sel":""}" data-name="${esc(x.name)}" onclick="pickZone(${i})"><span>${i===zoneIdx?'<span class="zoneCheck">✓</span> ':""}${esc(x.name)}</span><span class="zoneFee">${x.other?"يتم الاتفاق على الواتساب":x.fee+" جنيه"}</span></button>`).join("")}</div></div>`;d.onclick=e=>{if(e.target===d)closeZonePicker()};document.body.appendChild(d)}
function closeZonePicker(){const d=$("zoneSheet");if(d)d.remove()}
function filterZones(q){document.querySelectorAll(".zoneRow").forEach(r=>r.style.display=r.dataset.name.includes(q.trim())?"":"none")}
function pickZone(i){zoneIdx=i;const pz=selectedZone();if(pz){customer.zone=pz.name;saveCustomerDraft()}closeZonePicker();const z=selectedZone();const b=$("zoneBtn");if(b&&z)b.innerHTML=zoneBtnHtml(z);renderTotals()}
function zoneBtnHtml(z){return `<span class="coFieldIcon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/></svg></span><span class="coFieldMain"><label>منطقة التوصيل — سوهاج</label><span class="coZoneVal"><strong>${esc(z.name)}</strong><b>${z.other?"يتم الاتفاق على الواتساب":z.fee+" جنيه"}</b><span class="chev">▾</span></span></span><span class="coCheck show">✓</span>`}

/* ===== أحداث محلية بسيطة (على جهاز العميل بس، من غير تتبع أشخاص) ===== */
function bumpEvent(k){try{const e=store.get("events",{});e[k]=(+e[k]||0)+1;store.set("events",e)}catch(err){}}
let lastSearchBump=0;
/* ===== آخر طلب محفوظ على الجهاز: إعادة طلب + حالة طلب ===== */
let pendingCustomer=null;
function lastOrder(){const o=store.get("lastOrder",null);return o&&Array.isArray(o.lines)&&o.lines.length?o:null}
function renderReorderBar(){
  const bar=$("reorderBar");if(!bar)return;const o=lastOrder();
  if(!o){bar.classList.remove("show");bar.innerHTML="";return}
  const d=new Date(o.date);const when=isNaN(d)?"":d.toLocaleDateString("ar-EG",{day:"numeric",month:"long"});
  bar.innerHTML=`<div class="grow"><b>أهلًا بيك تاني 👋</b><small>آخر طلب ${o.code?("كود "+esc(o.code)+" "):""}${when?("• "+when+" "):""}• ${o.total} جنيه</small></div>
  <button class="btn green" type="button" onclick="reorderLast()">اطلب تاني 🔁</button>
  <button class="btn ghost" type="button" onclick="openOrderStatus()">حالة طلبي</button>
  <button class="mini" type="button" onclick="clearSavedData()">مسح بياناتي المحفوظة</button>`;
  bar.classList.add("show");
}
function clearSavedData(){store.remove("lastOrder");pendingCustomer=null;renderReorderBar();toast("اتمسحت بياناتك المحفوظة من الجهاز ده")}
function reorderLast(){
  const o=lastOrder();if(!o){toast("مفيش طلب سابق محفوظ");return}
  const extrasByName={};items.filter(i=>i.category==="الإضافات").forEach(i=>extrasByName[i.name]=i.id);
  const rebuilt=[];let skipped=0;
  o.lines.forEach(l=>{
    const it=itemById(l.id)||items.find(i=>i.name===l.name);
    if(!it||it.available===false){skipped++;return}
    const extras=(l.extras||[]).map(n=>extrasByName[n]).filter(Boolean);
    const spice=canSpice(it)&&(l.spice==="حار")?"حار":"بارد";
    const note=l.note||"",qty=Math.max(1,Math.min(99,+l.qty||1));
    rebuilt.push({key:JSON.stringify([it.id,extras.slice().sort(),note,spice]),id:it.id,qty,note,extras,spice});
  });
  if(!rebuilt.length){toast("أصناف آخر طلب مش متاحة دلوقتي");return}
  cart=rebuilt;pendingCustomer=o.customer||null;saveAll();renderGrid();bumpEvent("reorder");
  toast(skipped?("اتعبّت السلة، و"+skipped+" صنف بقى مش متاح"):"اتعبّت السلة من آخر طلب ✅");
  openCart();
}
function openOrderStatus(){
  const o=lastOrder();
  if(!o){openSheet(`${xBtn}<h2>حالة طلبي</h2><div class="sub">مفيش طلب محفوظ على الجهاز ده لسه. بعد ما تأكد طلبك هيظهر هنا بكوده.</div>`);return}
  const d=new Date(o.date);
  const lines=o.lines.map(l=>`<div class="totrow"><span>${esc(l.name)} × ${l.qty}</span><span>${l.total} جنيه</span></div>`).join("");
  const ask="أهلًا مطبخ دودو، عايز أستفسر عن حالة طلبي"+(o.code?(" كود "+o.code):"")+" (إجمالي "+o.total+" جنيه).";
  openSheet(`${xBtn}<h2>حالة طلبي 📦</h2>
  <div class="sub">كود الطلب <b style="color:var(--green);font-size:17px">${esc(o.code||"—")}</b>${isNaN(d)?"":" • "+d.toLocaleString("ar-EG")}<br>
  التأكيد والحالة النهائية بيكونوا على واتساب مع المطعم، والصفحة دي بتعرض آخر طلب محفوظ على جهازك بس.</div>
  <div class="totals">${lines}<div class="totrow big"><span>الإجمالي</span><span>${o.total} جنيه</span></div></div>
  <a class="btn green full" target="_blank" rel="noopener" href="https://wa.me/${waNum()}?text=${encodeURIComponent(ask)}">استفسر واتساب بالكود 💬</a>
  <button class="btn ghost full" type="button" onclick="reorderLast()">اطلب نفس الطلب تاني 🔁</button>
  <button class="btn ghost full" type="button" onclick="openReview()">قيّم تجربتك ⭐</button>`);
}
function openCart(){
  if(!cart.length){openSheet(`${xBtn}<div class="empty-cart"><div class="ic">🧺</div><h2>سلتك فاضية لسه</h2><p>اختار أكلة تعجبك من المنيو وضيفها للسلة،<br>وبعدين ارجع هنا عشان تأكد طلبك.</p><button type="button" class="btn green full" onclick="closeSheet();document.getElementById('menu').scrollIntoView({behavior:'smooth'})">تصفح المنيو</button></div>`);return}
  if(pendingCustomer){customer=sanitizeCustomer(pendingCustomer);pendingCustomer=null}store.remove("customer");
  bumpEvent("checkoutStart");
  returningSaved=false;phoneLookupDone="";registeredPhone="";registeredName="";autoFilledName="";
  openSheet(`<div class="co2" id="coRoot">
    <div class="coHead">
      <button type="button" class="coCircleBtn" onclick="closeSheet()" aria-label="السلة"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 8h15l-1.5 9h-12z"/><path d="M6 8 5 3H2"/><circle cx="9" cy="20" r="1.6"/><circle cx="17" cy="20" r="1.6"/></svg><span class="coBagBadge" id="coBagCount">${cartCount()}</span></button>
      <div class="coBrand"><img src="${LOGO}" alt="لوجو مطبخ دودو"><div><b>مطبخ دودو</b><span>DODO KITCHEN</span></div></div>
      <button type="button" class="coCircleBtn" onclick="closeSheet()" aria-label="رجوع للمنيو">‹</button>
    </div>
    <div class="coWelcome" id="returningBanner" role="status"></div>
    <div class="coTitleRow"><h2>إتمام الطلب</h2></div>
    <div class="steps" aria-label="خطوات الطلب"><span id="coStep1" class="on">١ راجع طلبك</span><span id="coStep2">٢ بياناتك</span><span id="coStep3">٣ ابعت واتساب</span></div>
    <section class="coCard"><div class="coCardHead"><div class="ttl"><span class="coHeadCheck" id="chkHeadOrder">✓</span><div><h3>طلبك</h3><p>راجع الأصناف والكمية قبل التأكيد</p></div></div></div><div id="cartLines"></div></section>
    <section class="coCard">
      <div class="coCardHead"><div class="ttl"><span class="coHeadCheck" id="chkHeadData">✓</span><div><h3 id="coDataTitle">بيانات الطلب</h3><p>اكتب رقم موبايلك ولو طلبت قبل كده اسمك هيظهر تلقائياً</p></div></div>
      <button type="button" class="coEdit" onclick="document.getElementById('coName').focus()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>تعديل</button></div>
      <div class="coField"><span class="coFieldIcon"><svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5Z"/></svg></span>
        <div class="coFieldMain"><label for="coName">الاسم بالكامل *</label><input id="coName" name="name" autocomplete="off" value="${esc(customer.name||"")}" placeholder="اسمك"></div>
        <span class="coCheck" id="chkName">✓</span></div>
      <div class="coField"><span class="coFieldIcon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18.5h2"/></svg></span>
        <div class="coFieldMain"><label for="coPhone">رقم الموبايل *</label><input id="coPhone" name="phone" autocomplete="off" value="${esc(customer.phone||"")}" placeholder="01xxxxxxxxx" inputmode="tel"><span class="coChip" id="coPhoneChip">✓ رقم أساسي</span></div>
        <span class="coCheck" id="chkPhone">✓</span></div>
      <div class="coField coDeliveryOnly"><span class="coFieldIcon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/></svg></span>
        <div class="coFieldMain"><label for="coAddr">العنوان بالتفصيل *</label><input id="coAddr" name="address" autocomplete="off" value="${esc(customer.address||"")}" placeholder="الشارع، العمارة، علامة مميزة"></div>
        <span class="coCheck" id="chkAddr">✓</span></div>
      <div class="coField coNotes"><span class="coFieldIcon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg></span>
        <div class="coFieldMain"><label for="coNotes">ملاحظات على الطلب (اختياري)</label><textarea id="coNotes" rows="1" placeholder="مثال: علامة مميزة، أو أي حاجة تحب تقولها لنا..."></textarea></div></div>
    </section>
    <div class="coTotals" id="totals"></div>
    <div class="coTrust"><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6Z"/><path d="m9 12 2 2 4-4"/></svg>تأكيد واتساب</span><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21C7 17 4 13.5 4 9.5A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 8 3.5C20 13.5 17 17 12 21Z"/></svg>يتحضر طازة</span><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5"/></svg>بياناتك محفوظة</span></div>
    <div class="err" id="coErr" role="alert" aria-live="assertive"></div>
    <div class="coConfirmWrap"><button type="button" class="coConfirm" onclick="submitOrder()"><span class="coConfirmTxt"><b><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>تأكيد الطلب</b><small>إرسال واتساب • <span id="coConfirmTotal"></span></small></span><span class="coGo">‹</span></button>
    <p class="coTerms">بالضغط على تأكيد الطلب هيفتح <b>واتساب</b> لتأكيد طلبك معانا</p>
    <button type="button" class="coBackLink" onclick="closeSheet()">رجوع للمنيو</button></div>
  </div>`);
  renderCartLines();renderTotals();updateCheckoutSteps();renderReturningBanner();lookupCustomerByPhone();
  ["coName","coPhone","coAddr","coNotes"].forEach(id=>{const el=$(id);if(el){el.addEventListener("input",()=>{const e0=$("coErr");if(e0)e0.style.display="none";el.closest(".coField")?.classList.remove("errField");const ph=normPhone($("coPhone").value);if(isOwnerPhone(ph)){customer=clearedCustomer(customer);store.remove("customer");returningSaved=false;registeredPhone="";registeredName="";autoFilledName="";phoneLookupDone="";if(id==="coPhone"){$("coName").value="";$("coAddr").value=""}updateCheckoutSteps();renderReturningBanner();return}customer.name=$("coName").value.trim();customer.phone=ph;customer.address=$("coAddr").value.trim();if(id==="coName"&&customer.name!==autoFilledName)autoFilledName="";saveCustomerDraft();updateCheckoutSteps()});el.addEventListener("focus",updateCheckoutSteps);if(id==="coPhone"){el.addEventListener("blur",lookupCustomerByPhone);el.addEventListener("input",()=>{renderReturningBanner();lookupCustomerByPhone()})}}});
}
function checkoutReady(){const name=$("coName")?.value.trim(),phone=normPhone($("coPhone")?.value||""),addr=$("coAddr")?.value.trim();return !!name&&/^01[0-9]{9}$/.test(phone)&&!!addr}
function updateCheckoutSteps(){if(!$("coStep1"))return;const stage=checkoutReady()?3:2;[1,2,3].forEach(n=>$("coStep"+n).classList.toggle("on",n<=stage));
  const okName=!!$("coName")?.value.trim(),okPhone=/^01[0-9]{9}$/.test(normPhone($("coPhone")?.value||"")),okAddr=!!$("coAddr")?.value.trim();
  $("chkName")?.classList.toggle("show",okName);$("chkPhone")?.classList.toggle("show",okPhone);$("chkAddr")?.classList.toggle("show",okAddr);
  $("coPhoneChip")?.classList.toggle("show",okPhone);
  $("chkHeadOrder")?.classList.toggle("show",cart.length>0);
  $("chkHeadData")?.classList.toggle("show",checkoutReady());
  [["coName",okName],["coPhone",okPhone],["coAddr",okAddr]].forEach(([id,ok])=>{if(ok)$(id)?.closest(".coField")?.classList.remove("errField")})}
function renderCartLines(){
  $("cartLines").innerHTML=cart.map((l,idx)=>{const i=itemById(l.id);if(!i)return"";
    const ex=(l.extras||[]).map(x=>itemById(x)?.name).filter(Boolean).join("، ");
    return `<div class="line"><img src="${esc(itemImg(i))}" data-img-id="${i.id}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="imgFallback(this)"><div class="grow"><b>${esc(i.name)}</b>
    ${ex?`<div style="font-size:11.5px;color:var(--muted)">إضافات: ${esc(ex)}</div>`:""}${canSpice(i)?`<label style="font-size:12px">عايزه سبايسي؟ <select onchange="setLineSpice(${idx},this.value)"><option value="بارد" ${l.spice!=="حار"?"selected":""}>لا، من غير شطة</option><option value="حار" ${l.spice==="حار"?"selected":""}>أيوه، حراق 🌶️</option></select></label>`:""}
    <input class="noteinp" placeholder="ملاحظة على الصنف" value="${esc(l.note||"")}" maxlength="200" onchange="setLineNote(${idx},this.value)">
    <div class="qtyrow" style="justify-content:flex-start;gap:10px"><button class="qbtn" onclick="lineQty(${idx},-1)" aria-label="نقص">−</button><b>${l.qty}</b><button class="qbtn" onclick="lineQty(${idx},1)" aria-label="زوّد">+</button><button type="button" class="delLine" onclick="removeLine(${idx})">حذف 🗑</button></div></div>
    <span class="lt">${lineTotal(l)} جنيه</span></div>`}).join("");
}
function mergeCartDuplicates(){cart=sanitizeCartLines(cart)}
function setLineNote(idx,v){if(!cart[idx])return;cart[idx].note=String(v||"").trim().slice(0,200);mergeCartDuplicates();saveAll();renderCartLines();renderTotals()}
function setLineSpice(idx,v){if(!cart[idx])return;cart[idx].spice=v==="حار"?"حار":"بارد";cardSpice[cart[idx].id]=cart[idx].spice;mergeCartDuplicates();saveAll();renderGrid();renderCartLines();renderTotals()}
function lineQty(idx,d){if(!cart[idx])return;cart[idx].qty+=d;if(cart[idx].qty<=0)cart.splice(idx,1);else cart[idx].qty=clampQty(cart[idx].qty);saveAll();renderGrid();if(!cart.length){closeSheet();return}renderCartLines();renderTotals()}
function removeLine(idx){if(!cart[idx])return;cart.splice(idx,1);saveAll();renderGrid();if(!cart.length){closeSheet();toast("السلة فضيت");return}renderCartLines();renderTotals();toast("اتحذف الصنف من السلة")}
function totals(){
  const sub=cartSubtotal();
  return{sub,fee:0,total:sub};
}
function renderTotals(){const t=totals();const el=$("totals");if(!el)return;
  el.innerHTML=`<div class="totrow"><span>المجموع الفرعي (${cartCount()} ${cartCount()===1?"قطعة":"قطع"})</span><span>${t.sub} جنيه</span></div>
  <div class="totrow big"><span>الإجمالي</span><span>${t.total} <small>جنيه</small></span></div>`;
  const ct=$("coConfirmTotal");if(ct)ct.textContent=t.total+" جنيه";
  const bag=$("coBagCount");if(bag)bag.textContent=cartCount();
}
function submitOrder(){
  if(orderSubmitting)return;
  cart=sanitizeCartLines(cart);
  if(!cart.length){toast("السلة فاضية");return}
  const removed=cart.filter(l=>{const i=itemById(l.id);return !i||i.available===false});
  cart=cart.filter(l=>{const i=itemById(l.id);return i&&i.available!==false});
  if(!cart.length){saveAll();renderGrid();toast("الأصناف دي بقت مش متاحة");return}
  if(removed.length){saveAll();renderGrid();renderCartLines();renderTotals();toast("في صنف بقى مش متاح واتشال من السلة، راجع طلبك")}
  const name=$("coName").value.trim().slice(0,80),phone=normPhone($("coPhone").value),addr=$("coAddr").value.trim().slice(0,300),notes=$("coNotes").value.trim().slice(0,500);
  const err=$("coErr");err.style.display="none";
  const fail=(m,id)=>{err.textContent=m;err.style.display="block";updateCheckoutSteps();if(id)$(id).closest(".coField")?.classList.add("errField");requestAnimationFrame(()=>{err.scrollIntoView({behavior:"smooth",block:"center"});if(id)setTimeout(()=>$(id).focus({preventScroll:true}),380)})};
  if(name.length<2)return fail("اكتب اسمك الأول","coName");
  if(!/^01[0-9]{9}$/.test(phone))return fail("اكتب رقم موبايل صح 11 رقم بيبدأ بـ 01","coPhone");
  if(addr.length<3)return fail("اكتب العنوان بالتفصيل","coAddr");
  const t=totals();
  if(!(t.total>0))return fail("السلة فاضية");
  orderSubmitting=true;
  const confirmBtn=document.querySelector(".coConfirm");
  if(confirmBtn){confirmBtn.disabled=true;const ct=confirmBtn.querySelector(".coConfirmTxt b");if(ct)ct.textContent="بيتسجل الطلب…"}
  try{
  customer=isOwnerPhone(phone)?clearedCustomer():{name,phone,address:addr,zone:"",fulfil:"delivery"};saveCustomerDraft();
  /* مسودة طلب ثابتة لنفس السلة والبيانات: إعادة الضغط أو إعادة المحاولة
     بعد قطع النت تستخدم نفس الرقم والكود وUUID فلا يتكرر الطلب */
  const fp=orderFingerprint([cart.map(l=>[l.id,l.qty,l.extras,l.note,l.spice]),name,phone,addr,notes,t.total]);
  let draft=store.get("orderDraft",null);
  if(!draft||draft.fp!==fp||!draft.id){
    resetOrderSeqIfNewDay();orderSeq++;
    const rand=(newUuid().replace(/-/g,"").slice(0,6)).toUpperCase();
    draft={fp,id:newUuid(),num:orderSeq,
      code:"D"+new Date().toISOString().slice(2,10).replace(/-/g,"")+"-"+orderSeq+"-"+rand,
      date:new Date().toISOString()};
    store.set("orderSeq",orderSeq);store.set("orderSeqDate",orderSeqDate);store.set("orderDraft",draft);
  }
  const num=draft.num,orderCode=draft.code;
  const order={remoteId:draft.id,num,code:orderCode,date:draft.date,name,phone,address:addr,fulfil:"delivery",zone:"",notes,
    lines:cart.map(l=>({id:l.id,name:itemById(l.id)?.name,price:itemById(l.id)?.price,qty:l.qty,spice:l.spice||"بارد",note:l.note,extras:(l.extras||[]).map(x=>itemById(x)?.name).filter(Boolean),total:lineTotal(l)})),
    sub:t.sub,fee:0,total:t.total,status:"جديد"};
  {const own=store.get("customerOrders",[]);const ownList=Array.isArray(own)?own:[];
  if(!ownList.some(o=>o.remoteId===draft.id||o.code===orderCode)){ownList.unshift(order);store.set("customerOrders",ownList.slice(0,20))}
  if(window.__dodoRecordOwnOrder)window.__dodoRecordOwnOrder(order)}
  if(!isOwnerPhone(phone))store.set("lastOrder",{code:orderCode,num,date:order.date,total:t.total,fulfil:"delivery",zone:"",
    customer:{name,phone,address:addr,zone:"",fulfil:"delivery"},
    lines:order.lines.map(l=>({id:l.id,name:l.name,qty:l.qty,spice:l.spice,note:l.note,extras:l.extras,total:l.total}))});
  bumpEvent("orderSubmit");
  const remotePayload={id:draft.id,customer_name:name,customer_phone:phone,customer_address:addr,items:order.lines,total:t.total,status:"pending",notes:[notes,"طلب رقم "+num+" كود "+orderCode,"وقت الإرسال: "+order.date].filter(Boolean).join(" | ")};
  const offline=!navigator.onLine;
  sendOrderPayload(remotePayload).then(ok=>{
    const el=document.getElementById("orderSyncState");if(!el)return;
    el.textContent=ok?"اتسجل الطلب عند المطعم ✅ — التأكيد النهائي بييجي على واتساب من المطعم."
      :"الطلب محفوظ على جهازك وهيتبعت للمطعم أول ما النت يرجع — ابعته واتساب دلوقتي عشان ما يتأخرش.";
  });
  if(!isOwnerPhone(phone))sb("rpc/register_customer","POST",{p_name:name,p_phone:phone,p_address:addr});
  customer=clearedCustomer();store.remove("customer");registeredPhone="";registeredName="";autoFilledName="";phoneLookupDone="";
  const when=new Date(order.date).toLocaleString("ar-EG",{timeZone:"Africa/Cairo",day:"numeric",month:"long",hour:"numeric",minute:"2-digit"});
  const msg=["طلب جديد من منيو مطبخ دودو 🍽","رقم الطلب: "+num+" (كود "+orderCode+")","وقت الطلب: "+when,"الاسم: "+name,"الموبايل: "+phone,
    "العنوان: "+addr,"—",
    ...order.lines.map(l=>`• ${l.name}${canSpice(itemById(l.id))?` (${l.spice==="حار"?"حراق 🌶️":"من غير شطة"})`:""} × ${l.qty} = ${l.total} جنيه`+(l.extras.length?`\n  إضافات: ${l.extras.join("، ")}`:"")+(l.note?`\n  ملاحظة: ${l.note}`:"")),"—",
    "الإجمالي: "+t.total+" جنيه",
    notes?("ملاحظات: "+notes):""].filter(Boolean).join("\n");
  openSheet(`${xBtn}<div style="text-align:center;padding:10px 0"><div style="font-size:46px">${offline?"📴":"✅"}</div>
    <h2>${offline?"طلبك محفوظ يا ":"طلبك اتسجل يا "}${esc(name.split(" ")[0])}</h2>
    <p>رقم طلبك <b style="font-size:20px;color:var(--green)">${num}</b> وكوده <b style="color:var(--green)">${orderCode}</b><br>الإجمالي ${t.total} جنيه</p>
    <p id="orderSyncState" style="color:var(--muted);font-size:13px">${offline?"مفيش نت دلوقتي: الطلب محفوظ على جهازك وهيتبعت أول ما النت يرجع.":"بيتسجل الطلب عند المطعم…"}</p>
    <p style="color:var(--muted);font-size:13px">ابعت الطلب واتساب عشان تأكده معانا — فتح واتساب لوحده مش تأكيد استلام، التأكيد لما المطعم يرد عليك. احفظ الكود للاستفسار عن حالة طلبك.</p>
    <a class="btn green full" target="_blank" rel="noopener" onclick="clearCart();store.remove('orderDraft');renderReorderBar()" href="https://wa.me/${waNum()}?text=${encodeURIComponent(msg)}">إرسال الطلب واتساب</a>
    <button class="btn ghost full" type="button" onclick="openCart()">تعديل الطلب</button>
    <p style="color:var(--muted);font-size:13px;margin:14px 0 8px">انضم لجروب مطبخ دودو على الواتساب عشان يوصلك الجديد أول بأول 👇</p>
    <a class="btn ghost full" target="_blank" rel="noopener" href="https://chat.whatsapp.com/JNkmq5p4HYgB66cAy3h683">انضم لجروب الواتساب 💬</a>
    <button class="btn ghost full" onclick="openReview()">قيّم تجربتك ⭐</button><button class="btn ghost full" onclick="closeSheet();renderReorderBar()">تمام</button></div>`);
  }finally{orderSubmitting=false}
}
function renderReviews(){
  const ok=reviews.filter(r=>r&&r.ok).slice(0,50);
  $("reviews").innerHTML=ok.length?ok.map(r=>`<div class="rev"><span class="stars">${"★".repeat(Math.max(0,Math.min(5,Math.round(+r.stars)||0)))}${"☆".repeat(5-Math.max(0,Math.min(5,Math.round(+r.stars)||0)))}</span> <b>${esc(r.name)}</b><div class="revfull">${esc(r.text)}</div></div>`).join(""):'';
}
let reviewStars=5;
function setReviewStars(n){reviewStars=n;document.querySelectorAll(".starPick button").forEach((b,i)=>b.classList.toggle("on",i<n))}
function openReview(){
  reviewStars=5;
  openSheet(`${xBtn}<h2>قيّم تجربتك ⭐</h2><div class="sub">تقييمك هيتبعت واتساب للمطعم ويتراجع قبل ما يظهر على الموقع، فمش بيتنشر تلقائيًا.</div>
  <label class="f">تقييمك</label>
  <div class="starPick" role="radiogroup" aria-label="عدد النجوم">${[1,2,3,4,5].map(n=>`<button type="button" class="${n<=5?"on":""}" onclick="setReviewStars(${n})" aria-label="${n} نجوم">★</button>`).join("")}</div>
  <label class="f">اسمك (اختياري)</label><input class="inp" id="rvName" value="" autocomplete="off" placeholder="اسمك أو سيبه فاضي">
  <label class="f">رأيك</label><textarea class="inp" id="rvText" placeholder="قولنا رأيك في الأكل والخدمة"></textarea>
  <button class="btn green full" onclick="submitReview()">ابعت التقييم واتساب 💬</button>`);
}
function submitReview(){
  const name=$("rvName").value.trim(),text=$("rvText").value.trim();
  if(!text){toast("اكتب رأيك الأول");return}
  const o=lastOrder();
  const msg=["تقييم جديد من منيو مطبخ دودو ⭐","النجوم: "+"★".repeat(reviewStars)+" ("+reviewStars+"/5)",
    name?("الاسم: "+name):"الاسم: عميل",o&&o.code?("كود الطلب: "+o.code):"","الرأي: "+text].filter(Boolean).join("\n");
  bumpEvent("reviewSubmit");closeSheet();
  toast("شكرًا! هنفتح واتساب عشان تبعت تقييمك، وهيظهر بعد المراجعة ✅");
  window.open("https://wa.me/"+waNum()+"?text="+encodeURIComponent(msg),"_blank");
}
const isDodoApp=/\bDodoApp\//.test(navigator.userAgent||"");
let _flushVisitsBusy=false;
async function flushPendingVisits(){
  if(_flushVisitsBusy)return;_flushVisitsBusy=true;
  try{
  if(store.get("owner",false)||isDodoApp){store.set("pendingVisits",[]);return}
  const q0=store.get("pendingVisits",[]);if(!Array.isArray(q0)||!q0.length)return;
  const q=q0.slice(-20),left=[];
  for(const payload of q){const ok=await sb("visits","POST",payload,"return=minimal");if(!ok)left.push(payload)}
  const cur=store.get("pendingVisits",[]),added=Array.isArray(cur)?cur.slice(q0.length):[];
  store.set("pendingVisits",left.concat(added).slice(-20));
  }finally{_flushVisitsBusy=false}
}
function countVisitOnce(){
  if(store.get("owner",false)||isDodoApp){store.set("pendingVisits",[]);return}
  if(!sessionStorage.getItem("dodo_counted")){
    sessionStorage.setItem("dodo_counted","1");
    visits++;saveAll();
    const q=store.get("pendingVisits",[]);
    q.push({page:location.pathname+(location.search||""),referrer:document.referrer||"",user_agent:navigator.userAgent});
    store.set("pendingVisits",q.slice(-20));
  }
  flushPendingVisits();
}
function initDhikr(){
  const msgs=["🤲 صلِّ على أشرف الخلق ﷺ","🌿 استغفر الله العظيم وأتوب إليه","✨ سبحان الله وبحمده","💛 اللهم صلِّ وسلم على نبينا محمد","🌙 لا إله إلا الله"];
  let i=store.get("dhikrIndex",0);if(!Number.isInteger(i)||i<0)i=0;i%=msgs.length;
  const box=$("reminder"),msg=$("reminderMsg");if(!box||!msg)return;
  msg.textContent=msgs[i];store.set("dhikrIndex",(i+1)%msgs.length);
  const hide=()=>box.classList.remove("show");
  box.classList.add("show");setTimeout(hide,9000);
  $("reminderClose").onclick=e=>{e.stopPropagation();hide()};
}
function initAutoUpdate(V){
  if("serviceWorker" in navigator){let reloaded=false;
    navigator.serviceWorker.addEventListener("controllerchange",()=>{if(reloaded)return;reloaded=true;location.reload()});
    navigator.serviceWorker.getRegistration().then(r=>{if(r)r.update()}).catch(()=>{})}
  fetch("version.json?t="+Date.now(),{cache:"no-store"}).then(r=>r.ok?r.json():null).then(d=>{
    if(d&&d.version&&d.version!==V&&sessionStorage.getItem("dodo_upd")!==d.version){
      sessionStorage.setItem("dodo_upd",d.version);
      const u=new URL(location.href);u.searchParams.set("v",d.version);location.replace(u.toString())}
  }).catch(()=>{});
}
let deferredInstall=null;
function initInstallPrompt(){
  addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;const b=$("btnInstall");if(b)b.classList.add("show")});
  addEventListener("appinstalled",()=>{deferredInstall=null;const b=$("btnInstall");if(b)b.classList.remove("show");bumpEvent("install")});
  const b=$("btnInstall");if(b)b.onclick=async()=>{if(!deferredInstall){toast("من قائمة المتصفح اختار «إضافة إلى الشاشة الرئيسية»");return}deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;b.classList.remove("show")};
}
function initCommonPage(){
  $("hLogo").src=LOGO;$("heroLogo").src=LOGO;$("fLogo").src=LOGO;
  $("btnCart").onclick=openCart;$("btnCartBar").onclick=openCart;
  $("btnReview").onclick=openReview;
  countVisitOnce();
  addEventListener("online",flushPendingVisits);
  initDhikr();
  const tp=new URLSearchParams(location.search).get("themePreview");
  if(tp&&(tp==="auto"||tp==="none"||OCCASIONS[tp]))store.set("occasionPreview",tp);
  applyOccasion();setInterval(applyOccasion,30*60*1000);
  renderHero();renderReviews();renderReorderBar();registerServiceWorker();
  initAutoUpdate("20270101o");
  initInstallPrompt();
  addEventListener("scroll",()=>{$("toTop").style.display=scrollY>700?"block":"none"},{passive:true});
}
