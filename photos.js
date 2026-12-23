/* ---------------------------------------------------------------
   DE FOTO'S
   Nieuwe foto toevoegen: zet het bestand in de map images/ en
   kopieer hieronder een blok.

   id     korte unieke naam, alleen kleine letters en cijfers
   file   bestandsnaam in images/, of een volledig https-adres
   fact   wat er WERKELIJK te zien is (verschijnt bij de onthulling)
   spots  plekken om aan te wijzen: [van links %, van boven %]
          Weglaten mag: dan kiest de site zelf een willekeurige plek.
   --------------------------------------------------------------- */

/* Staan je foto's in een andere GitHub-repository? Zet hier dan:
   "https://raw.githubusercontent.com/NAAM/REPO/main/images/"       */
const PHOTO_BASE = "images/";

const PHOTOS = [
  { id: "lake", file: "lake.jpg",
    fact: "A misty lake with a few dark shapes in the water. They could be logs, rocks or birds. The picture can't tell you which. It is also computer-made.",
    spots: [[51, 64], [60, 64], [70, 65]] },
  { id: "night", file: "night-lights.jpg",
    fact: "Three blurry lights above a town at night. Without distance, time or place, you can't tell what they are. The picture is also computer-made.",
    spots: [[53, 28], [62, 25], [70, 29]] },
  { id: "moon", file: "moon.jpg",
    fact: "A grey ball covered in craters. It isn't even the real Moon: a computer drew it.",
    spots: [[44, 36], [56, 60], [66, 57], [52, 78]] },
  { id: "pigeons", file: "pigeons.jpg",
    fact: "Birds sitting on wires. That's what birds do. This picture is computer-made.",
    spots: [[21, 34], [66, 36], [45, 56], [77, 55], [23, 72]] },
  { id: "cloud", file: "cloud.jpg",
    fact: "A smooth, saucer-shaped cloud above a mountain. Real ones exist and are called lenticular clouds. This one is computer-made.",
    spots: [[60, 28], [57, 55], [72, 33]] },
  { id: "diagram", file: "diagram.jpg",
    fact: "A diagram about how people respond to persuasive information. It says nothing at all about this theory.",
    spots: [[34, 72], [65, 40], [32, 27], [90, 37]] },
  { id: "graduation", file: "graduation.jpg",
    fact: "An illustration of a graduation, seen from behind, with animals in the audience. It was never a photo.",
    spots: [[92, 74], [87, 36], [59, 17], [8, 12]] },
  { id: "virus", file: "virus.jpg",
    fact: "A computer illustration of a virus particle, with colours chosen by the artist.",
    spots: [[60, 34], [25, 77], [40, 24], [72, 69]] }
];
