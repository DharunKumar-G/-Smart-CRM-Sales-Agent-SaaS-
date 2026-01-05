import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Customer, Order, Interaction } from '../models/index.js';

dotenv.config();

// Sample data generators
const industries = ['Technology', 'Healthcare', 'Finance', 'Retail', 'Manufacturing', 'Education', 'Real Estate', 'Consulting'];
const tiers = ['enterprise', 'mid-market', 'small-business', 'startup'];
const statuses = ['active', 'inactive', 'churned', 'prospect'];
const sources = ['referral', 'website', 'trade-show', 'cold-outreach', 'partner', 'social-media'];
const reps = ['Sarah Johnson', 'Mike Chen', 'Emily Davis', 'James Wilson', 'Lisa Anderson'];

const productCategories = [
  { category: 'Cloud Security', products: ['Enterprise Shield', 'SecureVault Pro', 'CloudGuard Basic'] },
  { category: 'Data Analytics', products: ['Analytics Suite', 'DataInsight Pro', 'Reporting Engine'] },
  { category: 'Collaboration', products: ['TeamSync Pro', 'WorkSpace Plus', 'MeetingHub'] },
  { category: 'Automation', products: ['AutoFlow', 'ProcessBot', 'TaskMaster Pro'] },
  { category: 'Storage', products: ['CloudStore Enterprise', 'DataVault', 'BackupPro'] }
];

const companies = [
  { name: 'TechCorp Industries', tier: 'enterprise' },
  { name: 'Global Finance Partners', tier: 'enterprise' },
  { name: 'HealthFirst Solutions', tier: 'enterprise' },
  { name: 'Meridian Consulting Group', tier: 'enterprise' },
  { name: 'DataDrive Systems', tier: 'mid-market' },
  { name: 'CloudNine Technologies', tier: 'mid-market' },
  { name: 'SecureNet Solutions', tier: 'mid-market' },
  { name: 'Innovation Labs Inc', tier: 'mid-market' },
  { name: 'Quantum Analytics', tier: 'mid-market' },
  { name: 'Velocity Software', tier: 'mid-market' },
  { name: 'BrightPath Marketing', tier: 'small-business' },
  { name: 'LocalServe Retail', tier: 'small-business' },
  { name: 'GreenLeaf Organics', tier: 'small-business' },
  { name: 'FastTrack Logistics', tier: 'small-business' },
  { name: 'PrimeTime Media', tier: 'small-business' },
  { name: 'CraftWorks Studio', tier: 'small-business' },
  { name: 'NextGen Startups', tier: 'startup' },
  { name: 'Disrupt AI', tier: 'startup' },
  { name: 'FutureTech Labs', tier: 'startup' },
  { name: 'BlueWave Digital', tier: 'startup' },
  { name: 'SmartScale Solutions', tier: 'startup' },
  { name: 'Apex Innovations', tier: 'enterprise' },
  { name: 'Sterling Manufacturing', tier: 'enterprise' },
  { name: 'Pinnacle Healthcare', tier: 'enterprise' },
  { name: 'Summit Financial Group', tier: 'mid-market' },
  { name: 'Harbor Tech Solutions', tier: 'mid-market' },
  { name: 'Cornerstone Education', tier: 'small-business' },
  { name: 'Sunrise Hospitality', tier: 'small-business' },
  { name: 'Evergreen Properties', tier: 'small-business' },
  { name: 'Catalyst Ventures', tier: 'startup' }
];

// Utility functions
const randomElement = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const randomDate = (start, end) => new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));

// Generate customers
const generateCustomers = () => {
  return companies.map((company, index) => {
    const firstName = ['John', 'Jane', 'Robert', 'Maria', 'David', 'Sarah', 'Michael', 'Linda', 'William', 'Patricia'][index % 10];
    const lastName = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez'][index % 10];
    
    const acquisitionDate = randomDate(new Date('2022-01-01'), new Date('2025-06-01'));
    const lastContactDate = randomDate(acquisitionDate, new Date('2025-12-20'));
    
    // Calculate realistic churn risk based on last contact
    const daysSinceContact = Math.floor((new Date() - lastContactDate) / (1000 * 60 * 60 * 24));
    let churnRiskScore = Math.min(100, Math.max(1, daysSinceContact * 2 + randomInt(-10, 10)));
    
    // Enterprise clients tend to have lower churn risk
    if (company.tier === 'enterprise') churnRiskScore = Math.max(1, churnRiskScore - 20);
    if (company.tier === 'startup') churnRiskScore = Math.min(100, churnRiskScore + 15);
    
    return {
      name: `${firstName} ${lastName}`,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@${company.name.toLowerCase().replace(/\s+/g, '')}.com`,
      phone: `+1-${randomInt(200, 999)}-${randomInt(100, 999)}-${randomInt(1000, 9999)}`,
      company: company.name,
      industry: randomElement(industries),
      tier: company.tier,
      status: company.tier === 'enterprise' ? 'active' : randomElement(statuses),
      acquisitionDate,
      lastContactDate,
      assignedRep: randomElement(reps),
      tags: [company.tier, randomElement(['high-priority', 'needs-attention', 'upsell-potential', 'loyal', 'new'])],
      metadata: {
        source: randomElement(sources),
        notes: `Key contact for ${company.name}. ${randomElement(['Decision maker', 'Technical lead', 'Budget holder', 'Champion user'])}.`
      },
      churnRiskScore
    };
  });
};

// Generate orders for customers
const generateOrders = (customers) => {
  const orders = [];
  let orderCount = 0;
  
  customers.forEach((customer) => {
    // Enterprise customers have more orders
    const numOrders = customer.tier === 'enterprise' ? randomInt(8, 15) :
                      customer.tier === 'mid-market' ? randomInt(4, 10) :
                      customer.tier === 'small-business' ? randomInt(2, 6) :
                      randomInt(1, 3);
    
    for (let i = 0; i < numOrders; i++) {
      orderCount++;
      const categoryInfo = randomElement(productCategories);
      const numItems = randomInt(1, 4);
      const items = [];
      let totalAmount = 0;
      
      for (let j = 0; j < numItems; j++) {
        const quantity = randomInt(1, 50);
        // Enterprise orders have higher unit prices
        const basePrice = customer.tier === 'enterprise' ? randomInt(200, 1000) :
                         customer.tier === 'mid-market' ? randomInt(100, 500) :
                         randomInt(50, 200);
        const unitPrice = basePrice;
        const itemTotal = quantity * unitPrice;
        
        items.push({
          productName: randomElement(categoryInfo.products),
          productCategory: categoryInfo.category,
          quantity,
          unitPrice,
          totalPrice: itemTotal
        });
        
        totalAmount += itemTotal;
      }
      
      // Ensure some enterprise customers have spent over $5000
      if (customer.tier === 'enterprise' && i === 0) {
        totalAmount = Math.max(totalAmount, randomInt(5000, 25000));
      }
      
      const orderDate = randomDate(customer.acquisitionDate, new Date('2025-12-15'));
      
      orders.push({
        customerId: customer._id,
        orderNumber: `ORD-${String(orderCount).padStart(6, '0')}`,
        status: randomElement(['delivered', 'delivered', 'delivered', 'shipped', 'processing', 'confirmed']),
        items,
        totalAmount,
        discount: randomInt(0, 15),
        paymentMethod: randomElement(['credit-card', 'bank-transfer', 'invoice']),
        orderDate,
        deliveryDate: new Date(orderDate.getTime() + randomInt(3, 14) * 24 * 60 * 60 * 1000)
      });
    }
  });
  
  return orders;
};

// Generate interactions
const generateInteractions = (customers) => {
  const interactions = [];
  
  customers.forEach((customer) => {
    const numInteractions = randomInt(2, 8);
    
    for (let i = 0; i < numInteractions; i++) {
      const type = randomElement(['email', 'call', 'meeting', 'demo', 'support']);
      const subjects = {
        email: ['Follow-up on proposal', 'Product update notification', 'Quarterly check-in', 'Invoice inquiry'],
        call: ['Discovery call', 'Product demo follow-up', 'Contract discussion', 'Support issue resolution'],
        meeting: ['Quarterly business review', 'Product roadmap discussion', 'Contract renewal meeting', 'Onboarding session'],
        demo: ['Product demo', 'Feature walkthrough', 'POC presentation', 'New feature showcase'],
        support: ['Technical issue', 'Billing question', 'Feature request', 'Bug report']
      };
      
      interactions.push({
        customerId: customer._id,
        type,
        subject: randomElement(subjects[type]),
        summary: `${type.charAt(0).toUpperCase() + type.slice(1)} with ${customer.name} regarding ${randomElement(['product updates', 'account status', 'new opportunities', 'support needs'])}.`,
        outcome: randomElement(['positive', 'neutral', 'negative', 'pending']),
        scheduledAt: randomDate(customer.acquisitionDate, new Date()),
        duration: randomInt(15, 90),
        performedBy: customer.assignedRep
      });
    }
  });
  
  return interactions;
};

// Main seed function
const seedDatabase = async () => {
  try {
    console.log('🌱 Starting database seed...\n');
    
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/smart-crm');
    console.log('✅ Connected to MongoDB\n');
    
    // Clear existing data
    console.log('🗑️  Clearing existing data...');
    await Customer.deleteMany({});
    await Order.deleteMany({});
    await Interaction.deleteMany({});
    console.log('✅ Existing data cleared\n');
    
    // Generate and insert customers
    console.log('👥 Generating customers...');
    const customerData = generateCustomers();
    const customers = await Customer.insertMany(customerData);
    console.log(`✅ Created ${customers.length} customers\n`);
    
    // Generate and insert orders
    console.log('📦 Generating orders...');
    const orderData = generateOrders(customers);
    const orders = await Order.insertMany(orderData);
    console.log(`✅ Created ${orders.length} orders\n`);
    
    // Generate and insert interactions
    console.log('💬 Generating interactions...');
    const interactionData = generateInteractions(customers);
    const interactions = await Interaction.insertMany(interactionData);
    console.log(`✅ Created ${interactions.length} interactions\n`);
    
    // Print summary
    console.log('=' .repeat(50));
    console.log('📊 SEED SUMMARY');
    console.log('=' .repeat(50));
    console.log(`   Customers: ${customers.length}`);
    console.log(`   Orders: ${orders.length}`);
    console.log(`   Interactions: ${interactions.length}`);
    console.log('=' .repeat(50));
    
    // Print some sample enterprise customers
    console.log('\n🏢 Sample Enterprise Customers:');
    const enterpriseCustomers = customers.filter(c => c.tier === 'enterprise').slice(0, 3);
    enterpriseCustomers.forEach(c => {
      console.log(`   - ${c.company} (${c.name}) - ${c.email}`);
    });
    
    console.log('\n✨ Database seeded successfully!');
    
  } catch (error) {
    console.error('❌ Error seeding database:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\n👋 Disconnected from MongoDB');
    process.exit(0);
  }
};

seedDatabase();
