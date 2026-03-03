const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://vneyymatkiagdvoejquc.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZuZXl5bWF0a2lhZ2R2b2VqcXVjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDYwMTkxNDIsImV4cCI6MjA2MTU5NTE0Mn0.c52Wrh1v1rW_D_5HSZpgBTL9xZCIx3kw4M01cpw0e7M';

async function testDashboardQuery() {
  console.log('\n=== TESTING DASHBOARD QUERY (with pending orders) ===\n');
  
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  
  // Simulate today's filter
  const now = new Date();
  const startForDay = new Date();
  startForDay.setUTCHours(0, 0, 0, 0);
  const endForDay = new Date();
  endForDay.setUTCHours(23, 59, 59, 999);
  
  console.log('Querying for today:', startForDay.toISOString(), 'to', endForDay.toISOString());
  console.log('');
  
  const { data: orders, error } = await supabase
    .from('orders')
    .select('created_at,total_amount,user_id,status,payment_status')
    .gte('created_at', startForDay.toISOString())
    .lte('created_at', endForDay.toISOString())
    .neq('status', 'cancelled')
    .in('payment_status', ['completed', 'pending'])
    .order('created_at', { ascending: false })
    .limit(100);
  
  if (error) {
    console.error('❌ Query Error:', error.message);
    return;
  }
  
  console.log('✅ Orders fetched:', orders?.length || 0);
  console.log('');
  
  if (orders && orders.length > 0) {
    // Calculate metrics
    const totalRevenue = orders.reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0);
    const uniqueCustomers = new Set(orders.map(o => o.user_id).filter(Boolean)).size;
    
    console.log('TODAY\'S METRICS:');
    console.log('  Total Revenue: ₹' + totalRevenue.toFixed(2));
    console.log('  Total Orders:', orders.length);
    console.log('  Unique Customers:', uniqueCustomers);
    console.log('  Average Order Value: ₹' + (totalRevenue / orders.length).toFixed(2));
    console.log('');
    
    // Payment status breakdown
    const completedCount = orders.filter(o => o.payment_status === 'completed').length;
    const pendingCount = orders.filter(o => o.payment_status === 'pending').length;
    
    console.log('PAYMENT STATUS:');
    console.log('  Completed:', completedCount);
    console.log('  Pending:', pendingCount);
    console.log('');
    
    // Show recent orders
    console.log('RECENT ORDERS (last 5):');
    orders.slice(0, 5).forEach((order, idx) => {
      const time = new Date(order.created_at).toLocaleTimeString();
      console.log(`  ${idx + 1}. ${time} - ₹${order.total_amount} [${order.payment_status}]`);
    });
  } else {
    console.log('⚠️  No orders found for today');
  }
  
  console.log('\n=== TEST COMPLETE ===\n');
  console.log('The dashboard should now show:');
  console.log('✅ Total Revenue: ₹' + (orders ? orders.reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0) : 0).toFixed(2));
  console.log('✅ Total Orders:', orders?.length || 0);
  console.log('✅ Unique Customers:', orders ? new Set(orders.map(o => o.user_id).filter(Boolean)).size : 0);
  console.log('');
  console.log('NOTE: If the app is already running, you may need to:');
  console.log('1. Reload the app (press R in Expo terminal)');
  console.log('2. Or navigate away and back to the Dashboard');
}

testDashboardQuery().catch(console.error);
