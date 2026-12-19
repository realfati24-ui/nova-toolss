// Ganti nama tampilan dan foto profil. Klik nama di pojok kanan atas.
export function initProfile(api, user) {
  const chip = document.querySelector('#who').parentElement;
  const icon = chip.querySelector('svg');
  let photo = '', img = chip.querySelector('img'), dlg = document.querySelector('#pdlg');
  if (!img) { img = document.createElement('img'); img.alt = ''; img.style.cssText = 'width:22px;height:22px;border-radius:50%;object-fit:cover'; chip.prepend(img); }
  const show = (p) => {
    photo = p.photo || '';
    document.querySelector('#who').textContent = p.name || user;
    img.hidden = !photo; if (photo) img.src = photo; icon.style.display = photo ? 'none' : '';
  };
  if (!dlg) {
    dlg = document.createElement('dialog'); dlg.id = 'pdlg'; dlg.className = 'card';
    dlg.style.cssText = 'width:min(320px,90vw);color:inherit';
    dlg.innerHTML = `<h3 style="margin-top:0">Profil</h3>
      <img id="pprev" alt="Foto profil" style="width:96px;height:96px;border-radius:50%;object-fit:cover;display:block;margin:0 auto 10px">
      <input id="pfile" type="file" accept="image/*" class="inp">
      <label for="pname">Nama tampilan</label><input id="pname" class="inp" maxlength="30">
      <div class="err" id="perr"></div>
      <button class="btn" id="psave" type="button" style="width:100%">Simpan</button>
      <button class="btn ghost" id="pclose" type="button" style="width:100%;margin-top:8px">Tutup</button>`;
    document.body.appendChild(dlg);
  }
  const $ = (s) => dlg.querySelector(s);
  const preview = () => { $('#pprev').style.display = photo ? 'block' : 'none'; if (photo) $('#pprev').src = photo; };
  show({});
  api('/api/profile').then(show).catch(() => {});
  chip.style.cursor = 'pointer'; chip.title = 'Ubah profil';
  chip.onclick = () => { $('#pname').value = document.querySelector('#who').textContent; $('#pfile').value = ''; $('#perr').textContent = ''; preview(); dlg.showModal(); };
  $('#pclose').onclick = () => dlg.close();
  $('#pfile').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      // Potong jadi persegi 192px supaya ringan.
      const b = await createImageBitmap(f), s = Math.min(b.width, b.height), c = document.createElement('canvas');
      c.width = c.height = 192;
      c.getContext('2d').drawImage(b, (b.width - s) / 2, (b.height - s) / 2, s, s, 0, 0, 192, 192);
      photo = c.toDataURL('image/jpeg', 0.85); preview();
    } catch { $('#perr').textContent = 'File itu bukan gambar yang bisa dibaca.'; }
  };
  $('#psave').onclick = async () => {
    try {
      show(await api('/api/profile', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: $('#pname').value, photo }) }));
      dlg.close();
    } catch (e) { $('#perr').textContent = e.message; }
  };
}
