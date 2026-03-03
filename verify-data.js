const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://vneyymatkiagdvoejquc.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZuZXl5bWF0a2lhZ2R2b2VqcXVjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDYwMTkxNDIsImV4cCI6MjA2MTU5NTE0Mn0.c52Wrh1v1rW_D_5HSZpgBTL9xZCIx3kw4M01cpw0e7M';

async function testSupabaseData() {
  console.log('\n=== SUPABASE DATA VERIFICATION ===\n');
  
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  
  try {
    // Test 1: Check orders table
    console.log('1. Checking orders table...');
    const { data: allOrders, error: ordersError, count: ordersCount } = await supabase
      .from('orders')
      .select('*', { count: 'exact' })
      .limit(10);
    
    if (ordersError) {
      console.error('   ❌ Error:', ordersError.message);
      console.error('   Code:', ordersError.code);
      console.error('   Details:', ordersError.details);
    } else {
      console.log('   ✅ Total orders in DB:', ordersCount || allOrders?.length || 0);
      if (allOrders && allOrders.length > 0) {
        console.log('   Sample order:', JSON.stringify(allOrders[0], null, 2));
      }
    }
    console.log('');
    
    // Test 2: Check completed orders only
    console.log('2. Checking completed, non-cancelled orders...');
    const { data: completedOrders, error: completedError } = await supabase
      .from('orders')
      .select('id, created_at, total_amount, status, payment_status')
      .neq('status', 'cancelled')
      .eq('payment_status', 'completed');
    
    if (completedError) {
      console.error('   ❌ Error:', completedError.message);
    } else {
      console.log('   ✅ Completed orders:', completedOrders?.length || 0);
      if (completedOrders && completedOrders.length > 0) {
        const totalRevenue = completedOrders.reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0);
        console.log('   Total Revenue: ₹' + totalRevenue.toFixed(2));
        console.log('   Sample orders:');
        completedOrders.slice(0, 3).forEach((order, idx) => {
          console.log(`     ${idx + 1}. ID: ${order.id}, Amount: ₹${order.total_amount}, Status: ${order.status}, Date: ${order.created_at}`);
        });
      }
    }
    console.log('');
    
    // Test 3: Check today's orders
    console.log('3. Checking today\'s orders...');
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const { data: todayOrders, error: todayError } = await supabase
      .from('orders')
      .select('*')
      .neq('status', 'cancelled')
      .eq('payment_status', 'completed')
      .gte('created_at', today.toISOString());
    
    if (todayError) {
      console.error('   ❌ Error:', todayError.message);
    } else {
      console.log('   ✅ Today\'s orders:', todayOrders?.length || 0);
      if (todayOrders && todayOrders.length > 0) {
        const todayRevenue = todayOrders.reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0);
        console.log('   Today\'s Revenue: ₹' + todayRevenue.toFixed(2));
      }
    }
    console.log('');
    
    // Test 4: Check order_items
    console.log('4. Checking order_items table...');
    const { data: orderItems, error: itemsError } = await supabase
      .from('order_items')
      .select('*')
      .limit(5);
    
    if (itemsError) {
      console.error('   ❌ Error:', itemsError.message);
    } else {
      console.log('   ✅ Order items found:', orderItems?.length || 0);
      if (orderItems && orderItems.length > 0) {
        console.log('   Sample item:', JSON.stringify(orderItems[0], null, 2));
      }
    }
    console.log('');
    
    // Test 5: Check menu_items
    console.log('5. Checking menu_items table...');
    const { data: menuItems, error: menuError } = await supabase
      .from('menu_items')
      .select('*')
      .limit(5);
    
    if (menuError) {
      console.error('   ❌ Error:', menuError.message);
    } else {
      console.log('   ✅ Menu items found:', menuItems?.length || 0);
      if (menuItems && menuItems.length > 0) {
        console.log('   First 3 items:');
        menuItems.slice(0, 3).forEach((item, idx) => {
          console.log(`     ${idx + 1}. ${item.name} - ₹${item.price}`);
        });
      }
    }
    console.log('');
    
    // Test 6: Check RLS by trying authenticated call
    console.log('6. Checking authentication...');
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError) {
      console.log('   ⚠️  No active session - RLS might require authentication');
    } else if (user) {
      console.log('   ✅ Authenticated as:', user.email);
    } else {
      console.log('   ℹ️  No user logged in (using anon key)');
    }
    console.log('');
    
    // Test 7: Check table permissions
    console.log('7. Checking table structure...');
    const { data: tableInfo, error: tableError } = await supabase
      .from('orders')
      .select('*')
      .limit(1);
    
    if (tableError) {
      console.error('   ❌ Cannot access orders table:', tableError.message);
      console.error('   This suggests RLS policies might be blocking access');
    } else {
      console.log('   ✅ Orders table is accessible');
    }
    
  } catch (error) {
    console.error('Fatal error:', error);
  }
  
  console.log('\n=== VERIFICATION COMPLETE ===\n');
  console.log('RECOMMENDATIONS:');
  console.log('1. If no orders are showing, check if data exists in Supabase dashboard');
  console.log('2. If RLS errors occur, verify policies allow SELECT for authenticated users');
  console.log('3. Make sure you are logged into the app before viewing dashboard');
  console.log('4. Check that payment_status column has "completed" values');
  console.log('5. Ensure status column does NOT have "cancelled" for orders you want to see');
  console.log('');
}

testSupabaseData().catch(console.error);
