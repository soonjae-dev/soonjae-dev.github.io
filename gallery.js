(async () => {
  const wall = document.getElementById('photo-wall');
  const status = document.getElementById('photo-message');
  try {
    const response = await fetch('gallery-data.json');
    if (!response.ok) throw new Error();
    const photos = await response.json();
    for (const photo of photos) {
      const figure = document.createElement('figure');
      const img = document.createElement('img');
      img.src = photo.src;
      img.alt = photo.description || photo.caption || '갤러리 사진';
      img.loading = 'lazy';
      figure.append(img);
      if (photo.caption) {
        const caption = document.createElement('figcaption');
        caption.textContent = photo.caption;
        figure.append(caption);
      }
      wall.append(figure);
    }
    status.textContent = photos.length ? '' : '아직 공개한 사진이 없습니다.';
  } catch {
    status.textContent = '사진을 불러오지 못했습니다. 잠시 후 다시 열어 주세요.';
  }
})();
