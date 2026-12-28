import type { EcommerceCategory } from '@/lib/ecommerce/types';

export const ecommerceCategories: EcommerceCategory[] = [
  {
    slug: 'grocery-food',
    name: 'Grocery & Food',
    description: 'Staples, spices, snacks and pantry goods from FinderB Pure and verified kitchens.',
    image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80',
    accent: '#3f6b4a',
    enabled: true,
    subcategories: [
      { slug: 'atta-rice-dal', name: 'Atta, Rice & Dal' },
      { slug: 'spices-masala', name: 'Spices & Masala' },
      { slug: 'oils-ghee', name: 'Oils & Ghee' },
      { slug: 'snacks', name: 'Snacks & Namkeen' },
      { slug: 'beverages', name: 'Tea, Coffee & Beverages' },
    ],
    attributes: [
      { id: 'weight', name: 'Weight', type: 'select', values: ['250 g', '500 g', '1 kg', '5 kg'], variant: true },
      { id: 'diet', name: 'Diet', type: 'select', values: ['Vegetarian', 'Jain'] },
    ],
  },
  {
    slug: 'personal-care',
    name: 'Personal Care',
    description: 'Skin, hair and bath essentials with clear ingredient lists.',
    image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=1200&q=80',
    accent: '#8a5a44',
    enabled: true,
    subcategories: [
      { slug: 'skin', name: 'Skin Care' },
      { slug: 'hair', name: 'Hair Care' },
      { slug: 'bath-body', name: 'Bath & Body' },
      { slug: 'oral', name: 'Oral Care' },
    ],
    attributes: [
      { id: 'size', name: 'Size', type: 'select', values: ['50 ml', '100 ml', '200 ml', '400 ml'], variant: true },
      { id: 'skinType', name: 'Skin type', type: 'select', values: ['All', 'Dry', 'Oily', 'Sensitive'] },
    ],
  },
  {
    slug: 'home-kitchen',
    name: 'Home & Kitchen',
    description: 'Cookware, storage and everyday home pieces built for Indian kitchens.',
    image: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=1200&q=80',
    accent: '#3d5c73',
    enabled: true,
    subcategories: [
      { slug: 'cookware', name: 'Cookware' },
      { slug: 'storage', name: 'Storage' },
      { slug: 'dining', name: 'Dining' },
      { slug: 'cleaning', name: 'Cleaning' },
    ],
    attributes: [
      { id: 'material', name: 'Material', type: 'select', values: ['Steel', 'Cast iron', 'Ceramic', 'Glass'], variant: true },
      { id: 'capacity', name: 'Capacity', type: 'select', values: ['1 L', '2 L', '3 L', '5 L'], variant: true },
    ],
  },
  {
    slug: 'electronics',
    name: 'Electronics',
    description: 'Audio, charging and small electronics from verified sellers.',
    image: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1200&q=80',
    accent: '#215481',
    enabled: true,
    subcategories: [
      { slug: 'audio', name: 'Audio' },
      { slug: 'charging', name: 'Charging' },
      { slug: 'wearables', name: 'Wearables' },
      { slug: 'accessories', name: 'Accessories' },
    ],
    attributes: [
      { id: 'color', name: 'Colour', type: 'select', values: ['Black', 'White', 'Navy', 'Sand'], variant: true },
      { id: 'warranty', name: 'Warranty', type: 'select', values: ['6 months', '1 year'] },
    ],
  },
  {
    slug: 'fashion-lifestyle',
    name: 'Fashion & Lifestyle',
    description: 'Everyday clothing, bags and lifestyle pieces with honest sizing.',
    image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80',
    accent: '#6b4c3b',
    enabled: true,
    subcategories: [
      { slug: 'men', name: 'Men' },
      { slug: 'women', name: 'Women' },
      { slug: 'bags', name: 'Bags' },
      { slug: 'footwear', name: 'Footwear' },
    ],
    attributes: [
      { id: 'size', name: 'Size', type: 'select', values: ['S', 'M', 'L', 'XL'], variant: true },
      { id: 'color', name: 'Colour', type: 'select', values: ['Ivory', 'Indigo', 'Olive', 'Black'], variant: true },
    ],
  },
  {
    slug: 'health-wellness',
    name: 'Health & Wellness',
    description: 'Daily wellness, nutrition and home health from trusted labels.',
    image: 'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&w=1200&q=80',
    accent: '#2f6f62',
    enabled: true,
    subcategories: [
      { slug: 'nutrition', name: 'Nutrition' },
      { slug: 'ayurveda', name: 'Ayurveda' },
      { slug: 'fitness', name: 'Fitness' },
      { slug: 'family-care', name: 'Family Care' },
    ],
    attributes: [
      { id: 'pack', name: 'Pack', type: 'select', values: ['30 tabs', '60 tabs', '200 g', '500 g'], variant: true },
      { id: 'form', name: 'Form', type: 'select', values: ['Tablet', 'Powder', 'Oil'] },
    ],
  },
];
