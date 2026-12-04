const gallery = document.querySelector("#hero-gallery");
const slidePicker = gallery.querySelector(".hero-gallery-picker");
const slides = gallery.querySelectorAll(".hero-slide");

function showSelectedPreview() {
  const selectedId = slidePicker.querySelector("input:checked").value;
  for (const slide of slides) slide.hidden = slide.id !== selectedId;
}

slidePicker.addEventListener("change", showSelectedPreview);
showSelectedPreview();
slidePicker.hidden = false;
