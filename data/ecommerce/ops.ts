export const sellerDashboard = {
  sellerId: 'seller-malabar',
  metrics: {
    totalProducts: 12,
    activeProducts: 9,
    pendingApproval: 2,
    totalOrders: 186,
    pendingOrders: 7,
    totalSales: 428600,
    earnings: 364310,
    pendingSettlements: 48220,
  },
  salesSeries: [
    { day: 'Mon', sales: 18200 },
    { day: 'Tue', sales: 21400 },
    { day: 'Wed', sales: 16800 },
    { day: 'Thu', sales: 24600 },
    { day: 'Fri', sales: 29100 },
    { day: 'Sat', sales: 33400 },
    { day: 'Sun', sales: 22100 },
  ],
  productPerformance: [
    { name: 'Tellicherry Pepper', units: 84, revenue: 29316 },
    { name: 'Nilgiri Frost Tea', units: 61, revenue: 20069 },
    { name: 'Cardamom 8mm', units: 39, revenue: 27261 },
  ],
};

export const sellerOrders = [
  {
    id: 'FB-241228-1842-C',
    parentId: 'FB-241228-1842',
    customer: 'Aisha Rahman',
    city: 'Bengaluru',
    productId: 'p-pepper',
    product: 'Malabar Tellicherry Black Pepper, 200 g',
    qty: 2,
    amount: 698,
    status: 'placed',
    payment: 'Paid (demo)',
  },
  {
    id: 'FB-241227-0771-A',
    parentId: 'FB-241227-0771',
    customer: 'Rahul Menon',
    city: 'Kochi',
    productId: 'p-tea',
    product: 'Nilgiri Frost Whole Leaf Tea, 250 g',
    qty: 1,
    amount: 329,
    status: 'confirmed',
    payment: 'Paid (demo)',
  },
  {
    id: 'FB-241226-0330-B',
    parentId: 'FB-241226-0330',
    customer: 'Sneha Iyer',
    city: 'Chennai',
    productId: 'p-pepper',
    product: 'Malabar Tellicherry Black Pepper, 500 g',
    qty: 1,
    amount: 829,
    status: 'packed',
    payment: 'COD (demo)',
  },
];

export const sellerLedger = [
  { id: 'STL-1902', date: '22 Dec 2026', gross: 84200, commission: 8420, deductions: 640, net: 75140, status: 'Paid' },
  { id: 'STL-1888', date: '15 Dec 2026', gross: 69110, commission: 6911, deductions: 420, net: 61779, status: 'Paid' },
  { id: 'STL-1910', date: '29 Dec 2026', gross: 53800, commission: 5380, deductions: 200, net: 48220, status: 'Pending' },
];

export const adminDashboard = {
  gmv: 18642000,
  orders: 9421,
  products: 1284,
  activeSellers: 86,
  pendingSellers: 5,
  pendingProducts: 17,
  commission: 1864200,
  pendingSettlements: 742800,
  salesSeries: [
    { month: 'Jul', gmv: 18.2 },
    { month: 'Aug', gmv: 21.4 },
    { month: 'Sep', gmv: 19.8 },
    { month: 'Oct', gmv: 24.1 },
    { month: 'Nov', gmv: 27.6 },
    { month: 'Dec', gmv: 31.2 },
  ],
  categoryPerformance: [
    { name: 'Grocery', gmv: 42 },
    { name: 'Electronics', gmv: 21 },
    { name: 'Fashion', gmv: 14 },
    { name: 'Home', gmv: 11 },
    { name: 'Care', gmv: 7 },
    { name: 'Wellness', gmv: 5 },
  ],
  sellerPerformance: [
    { name: 'FinderB Pure', gmv: 48.2, orders: 3120 },
    { name: 'UrbanKart', gmv: 22.4, orders: 1480 },
    { name: 'Malabar Spice Co.', gmv: 11.1, orders: 860 },
    { name: 'Loom & Lane', gmv: 8.6, orders: 410 },
  ],
};

export const adminApprovals = {
  sellers: [
    { id: 'seller-pending', name: 'Coastal Crafts', city: 'Kochi', submitted: '11 Dec 2026', docs: 'GSTIN pending · bank proof uploaded' },
  ],
  products: [
    { id: 'p-ashwa', name: 'Nira Ashwagandha Tablets, 60', seller: 'Nira Wellness', submitted: '18 Dec 2026' },
    { id: 'p-rejected', name: 'Coastal Coir Doormat', seller: 'Coastal Crafts', submitted: '20 Dec 2026' },
  ],
};

export const adminSettlements = [
  { id: 'PAY-4412', seller: 'FinderB Pure', type: 'Owned brand', amount: 482000, status: 'Ready', due: '30 Dec 2026' },
  { id: 'PAY-4413', seller: 'UrbanKart', type: 'Third party', amount: 168400, status: 'Ready', due: '30 Dec 2026' },
  { id: 'PAY-4414', seller: 'Malabar Spice Co.', type: 'Third party', amount: 48220, status: 'Hold', due: '31 Dec 2026' },
  { id: 'PAY-4401', seller: 'Loom & Lane', type: 'Third party', amount: 73600, status: 'Paid', due: '22 Dec 2026' },
];

export const adminSettings = {
  defaultCommission: 10,
  categoryCommission: [
    { category: 'Grocery & Food', rate: 8 },
    { category: 'Personal Care', rate: 12 },
    { category: 'Home & Kitchen', rate: 11 },
    { category: 'Electronics', rate: 9 },
    { category: 'Fashion & Lifestyle', rate: 14 },
    { category: 'Health & Wellness', rate: 12 },
  ],
  productApproval: true,
  sellerApproval: true,
  codEnabled: true,
  returnWindowDays: 7,
};
