// Test script to verify Supabase data
const { createClient } = require('@supabase/supabase-js');

// You'll need to add your Supabase credentials here
// This is a test script to verify data

async function testData() {
  console.log('=== TESTING SUPABASE DATA ===\n');
  
  // Read client config from the actual client file
  const fs = require('fs');
  const path = require('path');
  const clientPath = path.join(__dirname, 'supabase', 'client.ts');
  const clientContent = fs.readFileSync(clientPath, 'utf8');
  
  // Extract URL and key (basic parsing)
  const urlMatch = clientContent.match(/supabaseUrl\s*=\s*['"]([^'"]+)['"]/);
  const keyMatch = clientContent.match(/supabaseAnonKey\s*=\s*['"]([^'"]+)['"]/);
  
  if (!urlMatch || !keyMatch) {
    console.error('Could not extract Supabase credentials from client.ts');
    console.log('Please check the client.ts file manually');
    return;
  }
  
  const supabaseUrl = urlMatch[1];
  const supabaseKey = keyMatch[1];
  
  console.log('Supabase URL:', supabaseUrl);
  console.log('');
  
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  // Test 1: Check orders table
  console.log('1. Testing orders table...');
  const { data: orders, error: ordersError } = await supabase
    .from('orders')
    .select('*')
    .limit(5);
  
  if (ordersError) {
    console.error('❌ Orders Error:', ordersError.message);
  } else {
    console.log('✅ Orders fetched:', orders?.length || 0);
    if (orders && orders.length > 0) {
      console.log('Sample order:', {
        id: orders[0].id,
        created_at: orders[0].created_at,
        total_amount: orders[0].total_amount,
        status: orders[0].status,
        payment_status: orders[0].payment_status
      });
    }
  }
  console.log('');
  
  // Test 2: Check non-cancelled orders
  console.log('2. Testing non-cancelled orders...');
  const { data: activeOrders, error: activeError } = await supabase
    .from('orders')
    .select('*')
    .neq('status', 'cancelled')
    .eq('payment_status', 'completed')
    .limit(10);
  
  if (activeError) {
    console.error('❌ Active Orders Error:', activeError.message);
  } else {
    console.log('✅ Active Orders fetched:', activeOrders?.length || 0);
    if (activeOrders && activeOrders.length > 0) {
      const totalRevenue = activeOrders.reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0);
      console.log('Total Revenue from sample:', totalRevenue);
    }
  }
  console.log('');
  
  // Test 3: Check order_items table
  console.log('3. Testing order_items table...');
  const { data: orderItems, error: itemsError } = await supabase
    .from('order_items')
    .select('*')
    .limit(5);
  
  if (itemsError) {
    console.error('❌ Order Items Error:', itemsError.message);
  } else {
    console.log('✅ Order Items fetched:', orderItems?.length || 0);
    if (orderItems && orderItems.length > 0) {
      console.log('Sample item:', {
        order_id: orderItems[0].order_id,
        menu_item_id: orderItems[0].menu_item_id,
        quantity: orderItems[0].quantity,
        price: orderItems[0].price
      });
    }
  }
  console.log('');
  
  // Test 4: Check menu_items table
  console.log('4. Testing menu_items table...');
  const { data: menuItems, error: menuError } = await supabase
    .from('menu_items')
    .select('*')
    .limit(5);
  
  if (menuError) {
    console.error('❌ Menu Items Error:', menuError.message);
  } else {
    console.log('✅ Menu Items fetched:', menuItems?.length || 0);
    if (menuItems && menuItems.length > 0) {
      console.log('Sample menu item:', {
        id: menuItems[0].id,
        name: menuItems[0].name,
        price: menuItems[0].price
      });
    }
  }
  console.log('');
  
  // Test 5: Test today's orders
  console.log('5. Testing today\'s orders...');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const { data: todayOrders, error: todayError } = await supabase
    .from('orders')
    .select('*')
    .neq('status', 'cancelled')
    .eq('payment_status', 'completed')
    .gte('created_at', today.toISOString());
  
  if (todayError) {
    console.error('❌ Today Orders Error:', todayError.message);
  } else {
    console.log('✅ Today\'s Orders:', todayOrders?.length || 0);
    if (todayOrders && todayOrders.length > 0) {
      const todayRevenue = todayOrders.reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0);
      console.log('Today\'s Revenue:', todayRevenue);
    }
  }
  console.log('');
  
  // Test 6: Check RLS policies
  console.log('6. Testing authentication state...');
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    console.log('✅ User authenticated:', user.email);
  } else {
    console.log('⚠️  No user authenticated - RLS might be blocking queries');
    console.log('   Make sure you are logged in to the app');
  }
  
  console.log('\n=== TEST COMPLETE ===');
}

testData().catch(console.error);
