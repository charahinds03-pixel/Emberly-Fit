// Dishes on the globe. Each entry should be reviewed by someone from that culture before launch.
export type Dish = {
  id: string;
  country: string;
  dish: string;
  local: string;
  story: string;
  /** Position on the globe illustration, in % of its width/height. */
  x: number;
  y: number;
};

export const DISHES: Dish[] = [
  { id: 'mx', country: 'Mexico', dish: 'Mole poblano', local: 'Mole poblano', x: 17, y: 38,
    story: 'From Puebla. Dried chiles, spices, nuts, seeds and chocolate ground into a deep, layered sauce. The word mole comes from the Nahuatl mōlli, meaning sauce.' },
  { id: 'bb', country: 'Barbados', dish: 'Cou-cou & flying fish', local: 'Cou-cou', x: 33, y: 47,
    story: "Barbados' national dish. Cou-cou is cornmeal and okra turned smooth with a cou-cou stick, a technique with roots in West African cooking, served with steamed flying fish in a tomato, onion and herb gravy." },
  { id: 'gd', country: 'Grenada', dish: 'Oil down', local: 'Oil down', x: 28, y: 56,
    story: "Grenada's national dish: breadfruit, salted meat, dumplings and callaloo slow-cooked in coconut milk until it soaks up the liquid and leaves a little oil behind. A big-pot dish made for gatherings." },
  { id: 'et', country: 'Ethiopia', dish: 'Injera with misir wot', local: 'እንጀራ (injera)', x: 58, y: 52,
    story: 'Injera is a spongy, slightly sour flatbread made from fermented teff, a grain native to the Ethiopian highlands. Stews like misir wot (spiced red lentils) go on top and everyone eats by hand from one platter.' },
  { id: 'in', country: 'India', dish: 'Dal tadka', local: 'दाल तड़का', x: 72, y: 40,
    story: 'Everyday lentils finished with a tadka: whole spices bloomed in hot ghee or oil, then poured over right before serving so the aroma hits the table.' },
  { id: 'jp', country: 'Japan', dish: 'Ichijū sansai', local: '一汁三菜 (one soup, three sides)', x: 84, y: 26,
    story: "The classic shape of a Japanese home meal: rice, one soup and three sides, balanced in flavor, color and cooking method. It's the backbone of washoku, recognized by UNESCO as intangible cultural heritage in 2013." },
];
