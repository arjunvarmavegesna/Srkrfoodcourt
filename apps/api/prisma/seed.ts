/* eslint-disable no-console */
import { PrismaClient, type FoodType } from '@prisma/client';

const prisma = new PrismaClient();

const img = (id: string) =>
  `https://images.unsplash.com/photo-${id}?w=800&q=80&auto=format&fit=crop`;

const categories = [
  { name: 'Breakfast', slug: 'breakfast', emoji: '🍳', sortOrder: 1 },
  { name: 'Meals', slug: 'meals', emoji: '🍛', sortOrder: 2 },
  { name: 'Fast Food', slug: 'fast-food', emoji: '🍔', sortOrder: 3 },
  { name: 'Bakery', slug: 'bakery', emoji: '🥐', sortOrder: 4 },
  { name: 'Snacks', slug: 'snacks', emoji: '🍟', sortOrder: 5 },
  { name: 'Beverages', slug: 'beverages', emoji: '🥤', sortOrder: 6 },
  { name: 'Ice Cream', slug: 'ice-cream', emoji: '🍦', sortOrder: 7 },
  { name: 'Desserts', slug: 'desserts', emoji: '🍰', sortOrder: 8 },
];

type Seed = {
  name: string;
  slug: string;
  category: string;
  price: number; // paise
  foodType: FoodType;
  prepTimeMins: number;
  description: string;
  ingredients: string[];
  image: string;
  rating: number;
  ratingCount: number;
  flags?: Partial<{ isPopular: boolean; isTrending: boolean; isSpecialToday: boolean }>;
};

const products: Seed[] = [
  {
    name: 'Masala Dosa', slug: 'masala-dosa', category: 'breakfast', price: 7000, foodType: 'VEG',
    prepTimeMins: 12, description: 'Crispy golden dosa stuffed with spiced potato masala, served with sambar & chutney.',
    ingredients: ['Rice batter', 'Potato', 'Onion', 'Mustard', 'Curry leaves'], image: img('1630383249896-424e482df921'),
    rating: 4.7, ratingCount: 312, flags: { isPopular: true, isTrending: true },
  },
  {
    name: 'Idli Vada Combo', slug: 'idli-vada-combo', category: 'breakfast', price: 6000, foodType: 'VEG',
    prepTimeMins: 10, description: 'Two soft idlis and a crispy medu vada with sambar and coconut chutney.',
    ingredients: ['Rice', 'Urad dal', 'Sambar', 'Coconut'], image: img('1589301760014-d929f3979dbc'),
    rating: 4.5, ratingCount: 198, flags: { isPopular: true },
  },
  {
    name: 'Poha', slug: 'poha', category: 'breakfast', price: 4000, foodType: 'VEG',
    prepTimeMins: 8, description: 'Light flattened-rice breakfast tempered with peanuts, onion and lemon.',
    ingredients: ['Flattened rice', 'Peanuts', 'Onion', 'Lemon'], image: img('1626500155537-92e1d5d2a2e1'),
    rating: 4.3, ratingCount: 87,
  },
  {
    name: 'Veg Thali', slug: 'veg-thali', category: 'meals', price: 12000, foodType: 'VEG',
    prepTimeMins: 15, description: 'Wholesome thali — dal, two sabzis, rice, roti, curd, salad and sweet.',
    ingredients: ['Dal', 'Seasonal veg', 'Rice', 'Roti', 'Curd'], image: img('1546833999-b9f581a1996d'),
    rating: 4.6, ratingCount: 421, flags: { isPopular: true, isSpecialToday: true },
  },
  {
    name: 'Chicken Biryani', slug: 'chicken-biryani', category: 'meals', price: 16000, foodType: 'NON_VEG',
    prepTimeMins: 20, description: 'Fragrant dum biryani layered with tender chicken and saffron rice.',
    ingredients: ['Basmati rice', 'Chicken', 'Saffron', 'Fried onion', 'Spices'], image: img('1563379091339-03b21ab4a4f8'),
    rating: 4.8, ratingCount: 876, flags: { isPopular: true, isTrending: true, isSpecialToday: true },
  },
  {
    name: 'Paneer Butter Masala Meal', slug: 'paneer-butter-masala-meal', category: 'meals', price: 14000, foodType: 'VEG',
    prepTimeMins: 18, description: 'Rich, creamy paneer butter masala with butter naan and jeera rice.',
    ingredients: ['Paneer', 'Tomato', 'Butter', 'Cream', 'Naan'], image: img('1631452180519-c014fe946bc7'),
    rating: 4.7, ratingCount: 534, flags: { isPopular: true },
  },
  {
    name: 'Classic Veg Burger', slug: 'classic-veg-burger', category: 'fast-food', price: 8000, foodType: 'VEG',
    prepTimeMins: 10, description: 'Crunchy veg patty, fresh lettuce, cheese and house sauce in a toasted bun.',
    ingredients: ['Bun', 'Veg patty', 'Cheese', 'Lettuce', 'Sauce'], image: img('1568901346375-23c9450c58cd'),
    rating: 4.4, ratingCount: 290, flags: { isTrending: true },
  },
  {
    name: 'Chicken Zinger Burger', slug: 'chicken-zinger-burger', category: 'fast-food', price: 11000, foodType: 'NON_VEG',
    prepTimeMins: 12, description: 'Spicy crispy chicken fillet with creamy mayo and crunchy veggies.',
    ingredients: ['Bun', 'Chicken fillet', 'Mayo', 'Lettuce'], image: img('1606755962773-d324e0a13086'),
    rating: 4.6, ratingCount: 410, flags: { isPopular: true, isTrending: true },
  },
  {
    name: 'Margherita Pizza', slug: 'margherita-pizza', category: 'fast-food', price: 15000, foodType: 'VEG',
    prepTimeMins: 18, description: 'Wood-fired thin crust with San Marzano sauce, mozzarella and basil.',
    ingredients: ['Pizza base', 'Tomato sauce', 'Mozzarella', 'Basil'], image: img('1513104890138-7c749659a591'),
    rating: 4.5, ratingCount: 367, flags: { isPopular: true },
  },
  {
    name: 'Croissant', slug: 'croissant', category: 'bakery', price: 6000, foodType: 'EGG',
    prepTimeMins: 5, description: 'Buttery, flaky French croissant baked fresh every morning.',
    ingredients: ['Flour', 'Butter', 'Egg wash'], image: img('1555507036-ab1f4038808a'),
    rating: 4.6, ratingCount: 150,
  },
  {
    name: 'Veg Puff', slug: 'veg-puff', category: 'bakery', price: 3000, foodType: 'VEG',
    prepTimeMins: 4, description: 'Flaky puff pastry stuffed with spiced mixed vegetables.',
    ingredients: ['Puff pastry', 'Mixed veg', 'Spices'], image: img('1619535860434-ba1d8fa12536'),
    rating: 4.2, ratingCount: 102, flags: { isTrending: true },
  },
  {
    name: 'French Fries', slug: 'french-fries', category: 'snacks', price: 7000, foodType: 'VEG',
    prepTimeMins: 8, description: 'Golden, crispy salted fries served hot with ketchup.',
    ingredients: ['Potato', 'Salt', 'Oil'], image: img('1573080496219-bb080dd4f877'),
    rating: 4.5, ratingCount: 512, flags: { isPopular: true },
  },
  {
    name: 'Samosa (2 pcs)', slug: 'samosa', category: 'snacks', price: 3000, foodType: 'VEG',
    prepTimeMins: 6, description: 'Crispy fried samosas with spiced potato-pea filling.',
    ingredients: ['Maida', 'Potato', 'Peas', 'Spices'], image: img('1601050690597-df0568f70950'),
    rating: 4.4, ratingCount: 233, flags: { isTrending: true },
  },
  {
    name: 'Paneer Spring Rolls', slug: 'paneer-spring-rolls', category: 'snacks', price: 9000, foodType: 'VEG',
    prepTimeMins: 10, description: 'Crispy rolls packed with paneer and crunchy veggies, sweet-chilli dip.',
    ingredients: ['Paneer', 'Cabbage', 'Carrot', 'Wrapper'], image: img('1606503153255-59d8b8b82176'),
    rating: 4.3, ratingCount: 76,
  },
  {
    name: 'Cold Coffee', slug: 'cold-coffee', category: 'beverages', price: 8000, foodType: 'VEG',
    prepTimeMins: 5, description: 'Thick, frothy cold coffee blended with ice cream and chocolate.',
    ingredients: ['Coffee', 'Milk', 'Ice cream', 'Chocolate'], image: img('1461023058943-07fcbe16d735'),
    rating: 4.7, ratingCount: 645, flags: { isPopular: true, isTrending: true },
  },
  {
    name: 'Masala Chai', slug: 'masala-chai', category: 'beverages', price: 2000, foodType: 'VEG',
    prepTimeMins: 4, description: 'Strong, aromatic Indian tea brewed with milk and spices.',
    ingredients: ['Tea', 'Milk', 'Ginger', 'Cardamom'], image: img('1597481499750-3e6b22637e12'),
    rating: 4.6, ratingCount: 389, flags: { isPopular: true },
  },
  {
    name: 'Fresh Lime Soda', slug: 'fresh-lime-soda', category: 'beverages', price: 4000, foodType: 'VEG',
    prepTimeMins: 3, description: 'Refreshing lime soda — sweet, salty or mixed, your call.',
    ingredients: ['Lime', 'Soda', 'Sugar', 'Salt'], image: img('1437418747212-8d9709afab22'),
    rating: 4.3, ratingCount: 121,
  },
  {
    name: 'Vanilla Ice Cream', slug: 'vanilla-ice-cream', category: 'ice-cream', price: 5000, foodType: 'VEG',
    prepTimeMins: 2, description: 'Creamy Madagascar vanilla scoop — a timeless classic.',
    ingredients: ['Milk', 'Cream', 'Vanilla'], image: img('1497034825429-c343d7c6a68f'),
    rating: 4.5, ratingCount: 201,
  },
  {
    name: 'Chocolate Sundae', slug: 'chocolate-sundae', category: 'ice-cream', price: 9000, foodType: 'VEG',
    prepTimeMins: 5, description: 'Chocolate ice cream layered with fudge, nuts and a cherry on top.',
    ingredients: ['Chocolate ice cream', 'Fudge', 'Nuts', 'Cherry'], image: img('1563805042-7684c019e1cb'),
    rating: 4.7, ratingCount: 318, flags: { isTrending: true, isSpecialToday: true },
  },
  {
    name: 'Gulab Jamun (2 pcs)', slug: 'gulab-jamun', category: 'desserts', price: 5000, foodType: 'VEG',
    prepTimeMins: 4, description: 'Soft milk dumplings soaked in warm cardamom-rose sugar syrup.',
    ingredients: ['Khoya', 'Sugar syrup', 'Cardamom', 'Rose'], image: img('1601303516534-bf0b1eef8c2d'),
    rating: 4.8, ratingCount: 456, flags: { isPopular: true },
  },
  {
    name: 'Chocolate Brownie', slug: 'chocolate-brownie', category: 'desserts', price: 7000, foodType: 'EGG',
    prepTimeMins: 5, description: 'Fudgy, gooey chocolate brownie — best served warm.',
    ingredients: ['Chocolate', 'Butter', 'Egg', 'Flour'], image: img('1606313564200-e75d5e30476c'),
    rating: 4.6, ratingCount: 277, flags: { isTrending: true },
  },
  {
    name: 'Maggi Masala', slug: 'maggi-masala', category: 'snacks', price: 5000, foodType: 'VEG',
    prepTimeMins: 7, description: 'Hostel-favourite masala Maggi loaded with veggies.',
    ingredients: ['Noodles', 'Masala', 'Veggies'], image: img('1612927601601-6638404737ce'),
    rating: 4.4, ratingCount: 533, flags: { isPopular: true, isTrending: true },
  },
];

async function main() {
  console.log('🌱 Seeding SRKR Food Court...');

  const catBySlug = new Map<string, string>();
  for (const c of categories) {
    const row = await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, emoji: c.emoji, sortOrder: c.sortOrder, isActive: true },
      create: { ...c, isActive: true },
    });
    catBySlug.set(c.slug, row.id);
  }
  console.log(`  ✓ ${categories.length} categories`);

  for (const p of products) {
    const categoryId = catBySlug.get(p.category)!;
    await prisma.product.upsert({
      where: { slug: p.slug },
      update: {
        name: p.name, price: p.price, description: p.description, ingredients: p.ingredients,
        imageUrl: p.image, foodType: p.foodType, prepTimeMins: p.prepTimeMins,
        rating: p.rating, ratingCount: p.ratingCount, categoryId,
        isPopular: p.flags?.isPopular ?? false, isTrending: p.flags?.isTrending ?? false,
        isSpecialToday: p.flags?.isSpecialToday ?? false,
      },
      create: {
        name: p.name, slug: p.slug, price: p.price, description: p.description, ingredients: p.ingredients,
        imageUrl: p.image, foodType: p.foodType, prepTimeMins: p.prepTimeMins,
        rating: p.rating, ratingCount: p.ratingCount, categoryId,
        isPopular: p.flags?.isPopular ?? false, isTrending: p.flags?.isTrending ?? false,
        isSpecialToday: p.flags?.isSpecialToday ?? false,
      },
    });
  }
  console.log(`  ✓ ${products.length} products`);

  await prisma.coupon.upsert({
    where: { code: 'SRKR20' },
    update: {},
    create: { code: 'SRKR20', type: 'PERCENT', value: 20, maxDiscount: 5000, minOrder: 10000, isActive: true },
  });
  await prisma.coupon.upsert({
    where: { code: 'FLAT30' },
    update: {},
    create: { code: 'FLAT30', type: 'FLAT', value: 3000, minOrder: 15000, isActive: true },
  });
  console.log('  ✓ coupons: SRKR20, FLAT30');

  // demo staff (login is still via phone OTP; role is what matters)
  await prisma.user.upsert({
    where: { phone: '9000000001' },
    update: { role: 'SUPER_ADMIN', name: 'Super Admin' },
    create: { phone: '9000000001', role: 'SUPER_ADMIN', name: 'Super Admin' },
  });
  await prisma.user.upsert({
    where: { phone: '9000000002' },
    update: { role: 'KITCHEN_STAFF', name: 'Kitchen Staff' },
    create: { phone: '9000000002', role: 'KITCHEN_STAFF', name: 'Kitchen Staff' },
  });
  console.log('  ✓ demo staff: 9000000001 (super admin), 9000000002 (kitchen)');

  console.log('✅ Seed complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
