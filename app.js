const $ = id => document.getElementById(id);
const el = (tag, name, value) => {
  const node = document.createElement(tag);
  if (name) node.className = name;
  if (value) node.textContent = value;
  return node;
};
const colors = {
  'Light blue':['#bad1df','cool'], 'Blue':['#415b77','cool'], 'Tan':['#ae875c','warm'],
  'Red':['#bd2335','warm'], 'White':['#f0eee7','neutral'], 'Charcoal':['#41423e','neutral'],
  'Black':['#252321','neutral'], 'Burgundy':['#754658','warm'], 'Olive':['#606546','warm'],
  'Cream':['#e3d5bc','neutral'], 'Gray':['#8a8b87','neutral'], 'Navy':['#26374e','cool']
};
const item = (id, name, category, mode, color, photo) => ({id,name,category,mode,color,photo,sample:!photo});
const starter = [
  item('polo','Light blue polo','Top','Casual','Light blue','polo-top'),
  item('tee','Red graphic tee','Top','Casual','Red','red-top'),
  item('chinos','Tan chinos','Bottom','Casual','Tan','chinos'),
  item('jeans','Dark blue jeans','Bottom','Casual','Blue','jeans'),
  item('sneakers','White sneakers','Shoes','Casual','White'),
  item('white','White dress shirt','Top','Formal','White','white-top'),
  item('stripe','Blue striped shirt','Top','Formal','Light blue','stripe-top'),
  item('check','Burgundy checked shirt','Top','Formal','Burgundy','check-top'),
  item('charcoal','Charcoal jacket','Jacket','Formal','Charcoal','jacket'),
  item('trousers','Charcoal trousers','Bottom','Formal','Charcoal'),
  item('oxford','Black dress shoes','Shoes','Formal','Black'),
  item('socks','Black socks','Socks','Both','Black')
];
const storage = 'fitroom-wardrobe-v1';
let added = [];
try { added = JSON.parse(localStorage.getItem(storage) || '[]'); } catch {}
let detailLook;
let galleryFilter = 'All';
let mode = 'Casual', looks = [];
const all = () => [...starter.map(piece => added.find(upload => upload.id === piece.id) ?? piece),
  ...added.filter(piece => piece.id.startsWith('own-'))];
const matching = (category) => all().filter(piece => piece.category === category && [mode,'Both'].includes(piece.mode));
const tone = piece => colors[piece.color][1];
const stylingNotes = {
  'polo,jeans': 'The pale polo lifts the dark denim. Leave it untucked for a relaxed line.',
  'tee,jeans': 'Let the red tee be the focus. Dark denim keeps the rest of the outfit quiet.',
  'stripe,trousers': 'Charcoal grounds the pale blue stripes. Tuck in the shirt to keep the waistline clean.',
  'check,trousers': 'The muted burgundy softens the charcoal. The small check gives the shirt texture.',
  'white,trousers': 'The white shirt breaks up the dark tailoring and draws the eye upward.'
};
const palette = look => {
  const [top,bottom] = look;
  const note = stylingNotes[[top.id,bottom.id].join(",")];
  if (note) return note;
  if (tone(top) === 'neutral' && tone(bottom) === 'neutral') return top.color + ' and ' + bottom.color.toLowerCase() + ' keep the palette neutral and give the outfit a clean base.';
  if (tone(top) === 'neutral') return 'The ' + top.color.toLowerCase() + ' top lets the ' + bottom.color.toLowerCase() + ' bottoms carry the palette.';
  if (tone(bottom) === 'neutral') return 'The ' + bottom.color.toLowerCase() + ' base lets the ' + top.color.toLowerCase() + ' top add color without competing with it.';
  if (tone(top) === tone(bottom)) return top.color + ' and ' + bottom.color.toLowerCase() + ' share a ' + tone(top) + ' undertone.';
  return top.color + ' and ' + bottom.color.toLowerCase() + ' balance each other with a mix of cool and warm tones.';
};
function score(look) {
  const [top,bottom] = look;
  let total = look.reduce((sum,piece) => sum + (piece.id.startsWith('own-') ? 8 : 0),0);
  const tones = [tone(top),tone(bottom)];
  if (tones.includes('neutral')) total += 3;
  if (top.id === 'polo' || top.id === 'white') total += 4;
  if (bottom.id === 'jeans') total += 2;
  return total;
}
const hasGarmentPhoto = piece => piece.photo?.startsWith('data:');
function chooseShoes(group,top,bottom,dressCode) {
  const photographed = group.filter(hasGarmentPhoto);
  const candidates = photographed.length ? photographed : group;
  function matchScore(shoe) {
    let points = tone(shoe) === 'neutral' ? 3 : 0;
    if (shoe.color === bottom.color) points += 4;
    if (shoe.color === top.color) points += 2;
    if (tone(shoe) === tone(bottom)) points += 1;
    if (dressCode === 'Formal' && shoe.color === 'Black') points += 3;
    return points;
  }
  return candidates.slice().sort((a,b) => matchScore(b)-matchScore(a))[0];
}
function pick() {
  const categories = ['Top','Bottom','Jacket','Shoes','Socks','Accessory'];
  const groups = categories.map(matching).filter(group => group.length);
  // The palette is scored on the top and bottom. Rank other slots independently.
  const pairs = groups[0].flatMap(top => groups[1].map(bottom => {
    const remainder = groups.slice(2).map(group => group[0].category === 'Shoes'
      ? chooseShoes(group,top,bottom,mode)
      : group.find(hasGarmentPhoto) ?? group[0]);
    return [top,bottom,...remainder];
  }));
  const best = pairs.sort((a,b) => score(b)-score(a))[0];
  const options = best.flatMap((piece,index) => matching(piece.category).filter(other => other.id !== piece.id).map(other => best.map((current,i) => i === index ? other : current)));
  const sameBase = options.filter(look => look[0].id !== best[0].id);
  const otherSwaps = options.filter(look => look[0].id === best[0].id);
  looks = [best,...[...sameBase.sort((a,b)=>score(b)-score(a)),...otherSwaps.sort((a,b)=>score(b)-score(a))].slice(0,2)];
  render();
}
function image(source,alt,cls) {
  const picture = el('img',cls);
  picture.src = assets[source] ?? source;
  picture.alt = alt;
  return picture;
}
const garmentAsset = piece => 'garment-' + piece.id;
function garmentPhoto(piece) {
  if (hasGarmentPhoto(piece)) return image(piece.photo,piece.name);
  if (assets[garmentAsset(piece)]) return image(garmentAsset(piece),'Demo image of ' + piece.name);
  return el('span','photoPending','Photo needed');
}
function tile(piece) {
  const box = el('div','tile');
  box.append(garmentPhoto(piece));
  box.append(el('span','',piece.name));
  if (!hasGarmentPhoto(piece) && assets[garmentAsset(piece)]) box.append(el('small','muted','Demo image'));
  return box;
}
const todayKey = () => 'fitroom-wear-' + new Date().toDateString();
let todayLook = '';
try { todayLook = localStorage.getItem(todayKey()) || ''; } catch {}
function wearButton(look) {
  const name = look.map(piece => piece.name).join(' + ');
  const button = el('button','button detailWear',todayLook === name ? 'Selected for today' : 'Confirm today’s outfit');
  button.disabled = todayLook === name;
  button.onclick = () => {
    todayLook = name;
    try { localStorage.setItem(todayKey(),todayLook); } catch {}
    button.textContent = 'Selected for today';
    button.disabled = true;
  };
  return button;
}
const referenceLooks = [
  {top:'check', ids:['check','trousers','oxford','socks'], photo:'check', mode:'Formal'},
  {top:'stripe', ids:['stripe','trousers','oxford','socks'], photo:'stripe', mode:'Formal'},
  {top:'polo', ids:['polo','jeans','sneakers','socks'], photo:'polo', mode:'Casual'},
  {top:'tee', ids:['tee','jeans','sneakers','socks'], photo:'red', mode:'Casual'},
  {top:'white', ids:['white','trousers','charcoal','oxford','socks'], photo:'formal', mode:'Formal'}
];
const lookKey = look => look.map(piece => piece.id).sort().join(',');
const photoKey = look => 'fitroom-outfit-photo-' + lookKey(look);
function preview(look) {
  let savedPhoto;
  try { savedPhoto = localStorage.getItem(photoKey(look)); } catch {}
  if (savedPhoto) return [image(savedPhoto,'Your uploaded outfit photo','photo'),'Your outfit photo'];
  const reference = referenceLooks.find(entry => entry.top === look[0].id);
  if (!reference) return [el('div','photo blankPhoto','Add an outfit photo in the detail view'),''];
  const exact = reference.ids.slice().sort().join(',') === lookKey(look);
  return [image(reference.photo,'Full-body portrait wearing the ' + look[0].name.toLowerCase(),'photo portraitPhoto ' + reference.photo),
    ['AI full-body preview', exact ? '' : 'some pieces differ'].filter(Boolean).join(' · ')];
}
const isGallery = () => location.hash === '#outfits';
function openLook(look) {
  detailLook = look;
  showDetail();
  $('detail').showModal();
}
function render() {
  const browse = isGallery();
  $('homePlanner').hidden = browse;
  $('galleryFilters').hidden = !browse;
  $('galleryIntro').hidden = !browse;
  $('results').classList.toggle('home',!browse);
  $('homeLink').setAttribute('aria-current',browse ? 'false' : 'page');
  $('outfitsLink').setAttribute('aria-current',browse ? 'page' : 'false');
  document.querySelectorAll('[data-filter]').forEach(button => button.setAttribute('aria-pressed', button.dataset.filter === galleryFilter));
  document.querySelectorAll('[data-home-mode]').forEach(button => button.setAttribute('aria-pressed', button.dataset.homeMode === mode));
  $('resultTitle').textContent = browse ? 'Outfits' : 'Today’s top pick';
  $('resultTitle').parentElement.classList.toggle('galleryHeading',browse);
  $('resultMeta').textContent = browse ? '' : mode;
  const galleryLooks = referenceLooks.filter(entry => galleryFilter === 'All' || entry.mode === galleryFilter).map(entry => {
    const wardrobe = all();
    const look = entry.ids.map(id => wardrobe.find(piece => piece.id === id));
    const shoes = wardrobe.filter(piece => piece.category === 'Shoes' && [entry.mode,'Both'].includes(piece.mode));
    const chosen = look.map(piece => piece.category === 'Shoes' ? chooseShoes(shoes,look[0],look[1],entry.mode) : piece);
    return {look:chosen,dressCode:entry.mode,title:look[0].name};
  });
  const topPick = looks[0];
  const entries = browse ? galleryLooks : [{
    look:topPick,dressCode:mode,title:topPick[0].name + ' + ' + topPick[1].name.toLowerCase()
  }];
  if (browse) $('resultMeta').textContent = entries.length + (entries.length === 1 ? ' look' : ' looks');
  const grid = $('results');
  grid.replaceChildren(...entries.map(({look,dressCode,title}) => {
    const card = el('article','card');
    const button = el('button','photoButton');
    button.setAttribute('aria-label','Inspect ' + title);
    const [visual,caption] = preview(look);
    button.append(visual);
    button.onclick = () => openLook(look);
    const media = el('div','media');
    media.append(button);
    const body = el('div','cardBody');
    body.append(el('h3','',title),el('p','muted',browse ? dressCode : palette(look)));
    if (browse) {
      const lineup = el('div','cardLineup');
      for (const category of ['Top','Bottom','Shoes']) {
        const piece = look.find(garment => garment.category === category);
        if (piece) {
          const tile = el('div','lineupTile');
          tile.append(garmentPhoto(piece));
          lineup.append(tile);
        }
      }
      body.append(lineup);
      const view = el('button','button wear','Wear this today');
      view.onclick = button.onclick;
      body.append(view);
    } else {
      if (caption) body.append(el('p','muted',caption));
      body.append(garmentList(look));
    }
    card.append(media,body);
    return card;
  }));
}
function openImagePreview(title,photo,fullOutfit = false) {
  const dialog = $('garmentPreview');
  dialog.classList.toggle('fullOutfitPreview',fullOutfit);
  $('garmentPreviewTitle').textContent = title;
  $('garmentPreviewImage').replaceChildren(photo);
  dialog.showModal();
}
function garmentList(look) {
  const list = el('div','garmentList');
  const categories = ['Top','Jacket','Bottom','Socks','Shoes','Accessory'];
  categories.flatMap(category => look.filter(piece => piece.category === category)).forEach(piece => {
    const photo = garmentPhoto(piece);
    const canEnlarge = hasGarmentPhoto(piece) || Boolean(assets[garmentAsset(piece)]);
    const row = el(canEnlarge ? 'button' : 'div','garmentRow' + (canEnlarge ? ' garmentInspect' : ''));
    const text = el('span','garmentLabel');
    text.append(el('span','muted',piece.category === 'Bottom' ? 'Pants' : piece.category),el('strong','',piece.name));
    if (!hasGarmentPhoto(piece) && canEnlarge) text.append(el('span','muted',piece.sample ? 'Sample item · Demo image' : 'Demo image'));
    row.append(photo,text);
    if (canEnlarge) {
      row.type = 'button';
      row.setAttribute('aria-label','Enlarge ' + piece.name);
      const cue = el('span','enlargeCue','+');
      cue.setAttribute('aria-hidden','true');
      row.append(cue);
      row.onclick = () => openImagePreview(piece.name,garmentPhoto(piece));
    }
    list.append(row);
  });
  return list;
}
function showDetail() {
  const look = detailLook;
  const [visual,label] = preview(look);
  const left = el('div','detailPortrait');
  const stage = el('div','portraitStage');
  if (visual.tagName === 'IMG') {
    const inspect = el('button','portraitInspect');
    inspect.type = 'button';
    inspect.setAttribute('aria-label','Enlarge full outfit');
    const cue = el('span','portraitCue','Enlarge outfit');
    cue.setAttribute('aria-hidden','true');
    inspect.append(visual,cue);
    inspect.onclick = () => openImagePreview('Full outfit',image(visual.src,visual.alt),true);
    stage.append(inspect);
  } else {
    stage.append(visual);
  }
  left.append(stage,el('p','muted',label));
  const right = el('div','pieces');
  right.append(garmentList(look),el('p','detailText',palette(look)));
  const photoField = el('label','detailActions muted','Add a full outfit photo');
  const file = el('input');
  file.type='file';
  file.accept='image/*';
  file.onchange = async () => {
    if (!file.files[0]) return;
    try {
      localStorage.setItem(photoKey(look),await resizePhoto(file.files[0]));
      render();
      showDetail();
    } catch { photoField.append(el('span','', ' Could not save this photo. Try a smaller JPG or PNG.')); }
  };
  photoField.append(file);
  left.append(photoField);
  right.append(wearButton(look));
  $('detailContent').replaceChildren(left,right);
}
function renderCloset() {
  $('closet').replaceChildren(...all().map(piece => {
    const card = tile(piece);
    const label = el('label','',hasGarmentPhoto(piece) ? 'Replace photo' : 'Add photo');
    const input = el('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.setAttribute('aria-label','Upload exact garment photo for ' + piece.name);
    input.onchange = async () => {
      if (!input.files[0]) return;
      input.disabled = true;
      try {
        const photo = await resizePhoto(input.files[0]);
        const next = [...added.filter(other => other.id !== piece.id),{...piece,photo,sample:false}];
        localStorage.setItem(storage,JSON.stringify(next));
        added = next;
        $('status').textContent = 'Photo saved for ' + piece.name + '.';
        renderCloset();
        pick();
      } catch {
        $('status').textContent = 'Could not save this garment photo. Try a smaller JPG or PNG.';
        input.disabled = false;
      }
    };
    label.append(input);
    card.append(label);
    return card;
  }));
}
Object.keys(colors).forEach(color=>$('colors').add(new Option(color,color)));
document.querySelectorAll('[data-home-mode]').forEach(button => button.onclick = () => {
  mode = button.dataset.homeMode;
  pick();
});
document.querySelectorAll('[data-filter]').forEach(button => button.onclick = () => {
  galleryFilter = button.dataset.filter;
  render();
});
window.addEventListener('hashchange',() => { render(); window.scrollTo(0,0); });
$('openWardrobe').onclick = () => { renderCloset(); $('wardrobe').showModal(); };
document.querySelectorAll('[data-close]').forEach(button=>button.onclick=() => $(button.dataset.close).close());
$('addForm').onsubmit = async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const data = new FormData(form);
  const submit = form.querySelector('button');
  submit.disabled = true;
  try {
    if (!data.get('name').trim()) throw Error('Enter a garment name.');
    const photo = await resizePhoto(data.get('photo'));
    const next = [...added,item('own-' + Date.now(),data.get('name').trim(),data.get('category'),data.get('mode'),data.get('color'),photo)];
    localStorage.setItem(storage,JSON.stringify(next));
    added = next;
    form.reset();
    $('status').textContent = 'Added to your wardrobe.';
    renderCloset();
    pick();
  } catch (error) {
    $('status').textContent = error.name === 'QuotaExceededError' ? 'This browser’s wardrobe storage is full.' : 'Could not add that item. Try a JPG or PNG with a garment name.';
  } finally {
    submit.disabled = false;
  }
};
async function resizePhoto(file) {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1,950 / Math.max(bitmap.width,bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1,Math.round(bitmap.width*scale));
    canvas.height = Math.max(1,Math.round(bitmap.height*scale));
    const context = canvas.getContext('2d');
    context.fillStyle = 'white';
    context.fillRect(0,0,canvas.width,canvas.height);
    context.drawImage(bitmap,0,0,canvas.width,canvas.height);
    return canvas.toDataURL('image/jpeg',.85);
  } finally { bitmap.close(); }
}
const assets = {
  "red": "assets/red.jpg",
  "garment-charcoal": "assets/garment-charcoal.jpg",
  "garment-trousers": "assets/garment-trousers.jpg",
  "garment-jeans": "assets/garment-jeans.jpg",
  "formal": "assets/formal.jpg",
  "check": "assets/check.jpg",
  "garment-white": "assets/garment-white.jpg",
  "garment-polo": "assets/garment-polo.jpg",
  "garment-chinos": "assets/garment-chinos.jpg",
  "garment-tee": "assets/garment-tee.jpg",
  "garment-check": "assets/garment-check.jpg",
  "garment-stripe": "assets/garment-stripe.jpg",
  "stripe": "assets/stripe.jpg",
  "garment-sneakers": "assets/garment-sneakers.jpg",
  "polo": "assets/polo.jpg",
  "garment-oxford": "assets/garment-oxford.jpg",
  "garment-socks": "assets/garment-socks.jpg"
};
pick();
